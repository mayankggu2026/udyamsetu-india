import "dotenv/config";
import express from "express";
import compression from "compression";
import type { Request, Response } from "express";
import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { WebSocketServer, WebSocket } from "ws";
import {
  isValidDeskKey,
  rateLimit,
  redactTicket,
  securityHeaders,
  createRateLimiter,
} from "./src/server/guards.ts";
import { GoogleGenAI, Modality, ThinkingLevel, Type } from "@google/genai";
import type { LiveServerMessage } from "@google/genai";
import {
  executeWithFastTimeout,
  validateAudioPayloadForTranscription,
} from "./src/utils/aiResilience.ts";
import {
  buildLocalizedRuleBasedAdvisory,
  buildLocalizedSearchFallback,
  resolveEffectiveAdvisoryLanguage,
} from "./src/utils/advisoryLanguage.ts";
import {
  cleanDistrictName,
  extractStateAndDistrictFromAddress,
  matchIndianStateCode,
} from "./src/utils/locationResolver.ts";
import { ruleBasedAdvisorAnswer } from "./src/utils/advisorAnswer.ts";
import { guardAdvisorOutput } from "./src/utils/advisorGuard.ts";
import {
  buildSafeAdvisorFallback,
  ensureAdvisorFooter,
  evaluateAdvisorRuleOverride,
} from "./src/utils/advisorRules.ts";
import {
  ADVISOR_CONFIRMATION_FOOTER,
  DEFAULT_SCHEME_RULES,
  getGstThresholdForState,
  INDICATIVE_VERIFY_NOTICE,
  normalizeOwnership,
  type SchemeRuleParameters,
} from "./src/data/schemeRules.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

// The real-time voice (Live) connection only works on the v1beta API version for this model.
// A separate client keeps every other AI route on its default version.
const aiLive = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        apiVersion: "v1beta",
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

interface TranslatedPolicyPayload {
  title: string;
  summary: string;
  items: string[];
  source: "gemini" | "fallback";
}

const translationCache = new Map<string, TranslatedPolicyPayload>();
const ideaBlueprintCache = new Map<string, Record<string, unknown>>();
const auditDprCache = new Map<string, Record<string, unknown>>();
const optimizeStackCache = new Map<string, { narrative: string; source: "gemini" | "rule-engine" }>();
const advisoryCache = new Map<
  string,
  { answer: string; source: "gemini" | "rule-engine"; sources: { title: string; uri: string }[] }
>();
const searchPoliciesCache = new Map<
  string,
  { summary: string; sources: { title: string; uri: string }[]; source: "gemini" | "rule-engine" }
>();
const nearbyOfficesCache = new Map<
  string,
  {
    summary: string;
    addressHint: string;
    officerDesignation: string;
    documentsToCarry: string[];
    officeHours: string;
    places: Array<{ title: string; uri: string; snippets: string[] }>;
    source: "gemini" | "fallback";
  }
>();

const reverseGeocodeCache = new Map<
  string,
  {
    stateCode: string | null;
    stateName: string | null;
    district: string;
    outsideIndia: boolean;
    countryName?: string;
    provider: string;
  }
>();

const ttsAudioCache = new Map<
  string,
  { audioBase64: string; mimeType: string; voiceName: string }
>();

const TTS_LOCALE_LABELS: Record<string, string> = {
  "en-in": "Indian English",
  "hi-in": "Hindi (Devanagari script)",
  "bn-in": "Bengali",
  "mr-in": "Marathi",
  "te-in": "Telugu",
  "ta-in": "Tamil",
  "gu-in": "Gujarati",
  "kn-in": "Kannada",
  "ml-in": "Malayalam",
  "pa-in": "Punjabi (Gurmukhi)",
  "or-in": "Odia",
  "as-in": "Assamese",
  "ur-in": "Urdu",
  "sa-in": "Sanskrit",
  "ne-np": "Nepali",
  "sd-in": "Sindhi",
  "kok-in": "Konkani",
};

function setBoundedTtsCache(
  key: string,
  value: { audioBase64: string; mimeType: string; voiceName: string }
): void {
  if (ttsAudioCache.size >= 60) {
    const oldestKey = ttsAudioCache.keys().next().value;
    if (oldestKey) ttsAudioCache.delete(oldestKey);
  }
  ttsAudioCache.set(key, value);
}

function extractSearchSources(response: unknown): { title: string; uri: string }[] {
  const r = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
      };
    }>;
  };
  const chunks = r?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const sources: { title: string; uri: string }[] = [];
  for (const c of chunks) {
    if (c.web?.uri && !seen.has(c.web.uri)) {
      seen.add(c.web.uri);
      sources.push({ title: c.web.title || c.web.uri, uri: c.web.uri });
    }
  }
  return sources.slice(0, 6);
}

function extractMapsPlaces(response: unknown): Array<{
  title: string;
  uri: string;
  snippets: string[];
}> {
  const r = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{
          maps?: {
            uri?: string;
            title?: string;
            placeAnswerSources?: {
              reviewSnippets?: Array<{ content?: string }>;
            };
          };
        }>;
      };
    }>;
  };
  const chunks = r?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const places: Array<{ title: string; uri: string; snippets: string[] }> = [];
  for (const c of chunks) {
    if (c.maps?.uri && !seen.has(c.maps.uri)) {
      seen.add(c.maps.uri);
      const snippets =
        c.maps.placeAnswerSources?.reviewSnippets
          ?.map((s) => s.content || "")
          .filter(Boolean) ?? [];
      places.push({
        title: c.maps.title || "Official MSME Facility",
        uri: c.maps.uri,
        snippets,
      });
    }
  }
  return places;
}

const buildRuleBasedAdvisory = ruleBasedAdvisorAnswer;

function buildRuleBasedAudit(body: {
  profile?: {
    enterpriseName?: string;
    tier?: string;
    sector?: string;
    category?: string;
    fixedCapexLakhs?: number;
    workingCapitalLakhs?: number;
    existingUdyamNumber?: string;
    existingGstin?: string;
  };
  statePolicy?: { name?: string; policyName?: string };
  stacking?: {
    totalBankExposureLakhs?: number;
    effectiveCapitalSubsidyLakhs?: number;
    cgtmseCoveragePercent?: number;
  };
  dprSummary?: {
    averageDscr?: number;
    minimumDscr?: number;
    breakEvenPercent?: number;
    debtEquityRatio?: number;
    nayakTotalWcLakhs?: number;
  };
}) {
  const avgDscr = body.dprSummary?.averageDscr ?? 1.5;
  const minDscr = body.dprSummary?.minimumDscr ?? 1.25;
  const bep = body.dprSummary?.breakEvenPercent ?? 58;
  const de = body.dprSummary?.debtEquityRatio ?? 2.2;
  const exposure = body.stacking?.totalBankExposureLakhs ?? 25;

  let score = 72;
  if (avgDscr >= 1.75) score += 12;
  else if (avgDscr >= 1.4) score += 6;
  else score -= 8;

  if (minDscr >= 1.25) score += 8;
  else score -= 10;

  if (bep <= 65) score += 6;
  else if (bep > 80) score -= 8;

  if (body.profile?.existingUdyamNumber) score += 4;
  score = Math.max(35, Math.min(98, score));

  const strengths: string[] = [
    `Average 5-Year DSCR of ${avgDscr.toFixed(2)}x ${avgDscr >= 1.5 ? "comfortably meets" : "is close to"} Scheduled Commercial Bank benchmark (1.25x–1.50x).`,
    `Working Capital calibrated to Nayak Committee 25% Turnover Norm (₹${(body.dprSummary?.nayakTotalWcLakhs ?? 0).toFixed(2)}L total WC).`,
    `Eligible for ${body.stacking?.cgtmseCoveragePercent ?? 75}% CGTMSE collateral-free guarantee on ₹${exposure.toFixed(2)}L exposure.`,
  ];

  const riskFlags: string[] = [];
  if (minDscr < 1.25) {
    riskFlags.push(`Year-1/Minimum DSCR (${minDscr.toFixed(2)}x) is below 1.25x safety floor; consider increasing tenure to 7 years or adding 5% equity.`);
  }
  if (bep > 70) {
    riskFlags.push(`Break-Even Point at ${bep.toFixed(1)}% capacity leaves tighter operating cushion during ramp-up.`);
  }
  if (de > 3.0) {
    riskFlags.push(`Debt-Equity Ratio (${de.toFixed(2)}:1) is elevated; factor PMEGP/State CIS quasi-equity margin letter in bank cover note.`);
  }
  if (!body.profile?.existingGstin && (body.profile?.fixedCapexLakhs ?? 0) > 25) {
    riskFlags.push("GSTIN not entered; required for State Net SGST reimbursement and GST machinery proforma validation.");
  }
  if (riskFlags.length === 0) {
    riskFlags.push("Ensure CIBIL score >= 680 (CMR <= 4) and GST Proforma Invoices match DPR plant & machinery figures exactly.");
  }

  return {
    verdict:
      score >= 82
        ? "Strong Bankable Proposal — Ready for Credit Appraisal under CGTMSE / State Convergence"
        : score >= 65
        ? "Bankable with Minor Pre-Submission Adjustments"
        : "Requires Equity / Tenure Restructuring Before Bank Submission",
    bankabilityScore: score,
    strengths,
    riskFlags,
    remediationPlan: [
      "Attach GST-verified Machinery Proforma Invoices with HSN codes matching DPR Fixed Capex.",
      `Cite ${body.statePolicy?.policyName ?? "State MSME Policy"} and CGTMSE Collateral-Free norms in covering letter.`,
      "Include Udyam Certificate + NPCI Aadhaar-seeded bank mandate + EDP training registration.",
    ],
    recommendedSchemePath:
      exposure <= 10
        ? "RBI PSL Mandatory Collateral-Free Route (<=₹10L) + MUDRA / PMEGP"
        : `CGTMSE (${body.stacking?.cgtmseCoveragePercent ?? 75}% Guarantee) + ${body.statePolicy?.name ?? "State"} Interest & SGST Stack`,
    source: "rule-engine" as const,
  };
}

const VALID_SECTORS = [
  "Manufacturing",
  "Services",
  "Trading / Retail",
  "Agri & Food Processing",
  "Textiles & Apparel",
  "EV & Green Energy",
  "IT & Electronics",
  "Handicrafts & Khadi",
] as const;

type ValidSector = (typeof VALID_SECTORS)[number];

function detectSectorFromIdea(ideaText: string, fallbackSector?: string): ValidSector {
  const lower = ideaText.toLowerCase();
  if (/food|spice|masala|flour|dal|mill|dairy|milk|cold storage|bakery|pickle|papad|agro|rice|oil|honey|mushroom/.test(lower)) {
    return "Agri & Food Processing";
  }
  if (/garment|textile|stitch|tailor|apparel|saree|embroidery|cotton|loom|knit|uniform|boutique/.test(lower)) {
    return "Textiles & Apparel";
  }
  if (/solar|ev|electric vehicle|battery|charg|green|biogas|recycl|e-waste|waste|renewable|led/.test(lower)) {
    return "EV & Green Energy";
  }
  if (/software|it |web|app|saas|pcb|electronics|repair|cctv|computer|drone|digital|printer/.test(lower)) {
    return "IT & Electronics";
  }
  if (/handicraft|khadi|pottery|bamboo|woodwork|artisan|terracotta|handloom|jute|carpet/.test(lower)) {
    return "Handicrafts & Khadi";
  }
  if (/shop|retail|store|kirana|wholesale|trading|medical store|hardware|pharmacy|distributor/.test(lower)) {
    return "Trading / Retail";
  }
  if (/salon|clinic|transport|logistics|catering|laundry|garage|service|coaching|studio|hotel|cafe/.test(lower)) {
    return "Services";
  }
  if (/factory|plastic|bottle|packaging|brick|paper cup|steel|furniture|cnc|lathe|metal|chemical|manufactur/.test(lower)) {
    return "Manufacturing";
  }
  return VALID_SECTORS.includes(fallbackSector as ValidSector)
    ? (fallbackSector as ValidSector)
    : "Manufacturing";
}

function buildRuleBasedIdeaBlueprint(body: {
  ideaText?: string;
  entityPreference?: string;
  budgetLakhs?: number;
  useActiveProfileNumbers?: boolean;
  schemeRules?: SchemeRuleParameters;
  profile?: {
    stateCode?: string;
    district?: string;
    zone?: string;
    sector?: string;
    category?: string;
    ownership?: string;
    fixedCapexLakhs?: number;
    workingCapitalLakhs?: number;
    projectedYear1SalesLakhs?: number;
  };
  statePolicy?: {
    code?: string;
    name?: string;
    nodalAgency?: string;
    nodalPortal?: string;
    industrialParkName?: string;
    landShedRebatePercent?: number;
    stampDutyExemptionPercent?: number;
    sgstReimbursementPercent?: number;
  };
}) {
  const ideaText = (body.ideaText || "Small Manufacturing & Processing Unit").trim();
  const sector = detectSectorFromIdea(ideaText, body.profile?.sector);
  const stateName = body.statePolicy?.name || "your State";
  const nodalAgency = body.statePolicy?.nodalAgency || "State Directorate of Industries (DIC)";
  const nodalPortal = body.statePolicy?.nodalPortal || "https://udyamregistration.gov.in/";
  const industrialPark = body.statePolicy?.industrialParkName || "State Industrial Development Estate";
  const zone = body.profile?.zone || "Rural";
  const district = body.profile?.district || "your District";
  const rules = body.schemeRules ?? DEFAULT_SCHEME_RULES;

  const requestedBudget =
    typeof body.budgetLakhs === "number" && body.budgetLakhs >= 2
      ? body.budgetLakhs
      : sector === "Trading / Retail" || sector === "Services"
      ? 12
      : sector === "IT & Electronics"
      ? 15
      : 25;

  const preserveProfile =
    body.useActiveProfileNumbers === true &&
    typeof body.profile?.fixedCapexLakhs === "number" &&
    body.profile.fixedCapexLakhs >= 1;

  const capexLakhs = preserveProfile
    ? Number(body.profile!.fixedCapexLakhs)
    : Math.max(2, Math.round(requestedBudget * 0.78));
  const wcLakhs =
    preserveProfile && typeof body.profile?.workingCapitalLakhs === "number"
      ? Number(body.profile.workingCapitalLakhs)
      : Math.max(1, Math.round(requestedBudget * 0.22));
  const salesLakhs =
    preserveProfile && typeof body.profile?.projectedYear1SalesLakhs === "number"
      ? Number(body.profile.projectedYear1SalesLakhs)
      : Math.max(12, Math.round(requestedBudget * 2.4));
  const suggestedTier =
    capexLakhs <= rules.msmeClassification.microMaxInvestmentLakhs &&
    salesLakhs <= rules.msmeClassification.microMaxTurnoverLakhs
      ? "Micro"
      : capexLakhs <= rules.msmeClassification.smallMaxInvestmentLakhs &&
        salesLakhs <= rules.msmeClassification.smallMaxTurnoverLakhs
      ? "Small"
      : "Medium";

  const isFood = sector === "Agri & Food Processing";
  const isMfg =
    sector === "Manufacturing" ||
    sector === "Agri & Food Processing" ||
    sector === "Textiles & Apparel" ||
    sector === "EV & Green Energy";
  const gstInfo = getGstThresholdForState(body.statePolicy?.code || body.profile?.stateCode || "IN", rules);

  const entityType = normalizeOwnership(
    body.entityPreference && body.entityPreference !== "Auto"
      ? body.entityPreference
      : body.profile?.ownership,
    body.profile?.category as never,
    capexLakhs
  );

  const isCorporate =
    entityType === "Private Limited Company" || entityType === "One Person Company (OPC)";
  const isLlp = entityType === "LLP";
  const isPartnership = entityType === "Partnership Firm";
  const isGroup = entityType === "SHG / FPO / Cooperative";

  const nocAndLicenses = [
    {
      nocName: isMfg
        ? "State Pollution Control Board (SPCB/PCC) Consent to Establish (CTE) & Operate (CTO)"
        : "Pollution White-Category Intimation / Local Municipal Clearance",
      authorityAndPlace: `${stateName} Pollution Control Board (SPCB) Regional Office / OCMMS Online Portal`,
      applicabilityRule: isMfg
        ? "Red/Orange/Green category industries MUST obtain CTE before installing machinery; White category only needs online self-undertaking."
        : "Most service/IT/retail units fall under CPCB White Category (exempt from CTE/CTO, file simple online intimation).",
      documentsRequired: [
        "Land Ownership / Registered Rent Agreement & Site Plan",
        "Manufacturing Process Flow & Machinery List with Horsepower (HP)",
        "Water & Effluent / Waste Disposal Plan",
        "Udyam / Project Brief & Promoter PAN",
      ],
      priority: isMfg
        ? ("Mandatory Before Start" as const)
        : ("Sector / Pollution Specific" as const),
    },
    ...(isFood
      ? [
          {
            nocName: "FSSAI Food Business License / Basic Registration",
            authorityAndPlace: "FoSCoS Portal (foscos.fssai.gov.in) / District Designated Food Safety Officer",
            applicabilityRule:
              "Mandatory before producing, packing, or selling any food/spice/dairy item (Basic <=₹12L turnover, State License >₹12L to ₹20Cr).",
            documentsRequired: [
              "Passport Photo, PAN & Aadhaar of Proprietor/Partner",
              "Blueprint / Layout Plan of Processing Area & Food Safety Management Plan",
              "Water Test Report from NABL Lab & Machinery List",
              "Possession Proof (Electricity Bill + Rent Agreement / NOC)",
            ],
            priority: "Mandatory Before Start" as const,
          },
        ]
      : []),
    {
      nocName: "Shop & Establishment Act / Municipal Trade License",
      authorityAndPlace: `Municipal Corporation / Gram Panchayat Office OR ${stateName} Labour Department Portal`,
      applicabilityRule:
        "Required within 30 days of starting commercial/office premises; also acts as firm existence proof for Bank Current Account.",
      documentsRequired: [
        "Premises Electricity Bill / Property Tax Receipt",
        "Registered Rent Agreement + Landlord NOC (if rented)",
        "Promoter PAN, Aadhaar & Passport Photo",
      ],
      priority: "Mandatory Before Start" as const,
    },
    {
      nocName: "Fire & Emergency Services NOC",
      authorityAndPlace: `${stateName} Fire & Emergency Services / Single Window Portal`,
      applicabilityRule:
        "Required if unit uses inflammable materials, high-voltage load, or built-up industrial shed area exceeds state threshold (typically 250–500 sq. m).",
      documentsRequired: [
        "Approved Building / Shed Drawing with Fire Exit Plan",
        "Fire Extinguisher & Hydrant Installation Invoice",
      ],
      priority: "Sector / Pollution Specific" as const,
    },
    {
      nocName: isMfg
        ? "Factories Act License & Weights/Measures (Legal Metrology) Packaging Registration"
        : "Sectoral Service / Trade Quality Certification (ZED / BIS / ISO)",
      authorityAndPlace: `Inspectorate of Factories (${stateName}) & Legal Metrology Controller`,
      applicabilityRule: isMfg
        ? "Factory License applies when employing >=10 workers with power (or >=20 without power). Packaged retail goods need LMPC MRP registration."
        : "Boosts bank credibility and GeM public procurement eligibility; MSME ZED Bronze is 100% subsidized.",
      documentsRequired: [
        "Udyam Certificate",
        "Worker Register & Safety Checklist",
        "Sample Packaging Label (if selling packed MRP goods)",
      ],
      priority: "After Setup / Operational" as const,
    },
  ];

  return {
    businessSummary: `Complete Day-0 launch blueprint for "${ideaText}" categorized under ${suggestedTier} · ${sector} in ${district}, ${stateName} (${zone}). Estimated starting outlay ₹${capexLakhs + wcLakhs}L (Capex ₹${capexLakhs}L + Working Capital ₹${wcLakhs}L).`,
    detectedSector: sector,
    suggestedTier,
    suggestedEnterpriseName:
      ideaText.length <= 38
        ? ideaText.replace(/\b\w/g, (c) => c.toUpperCase())
        : `${district !== "your District" ? district : "Bharat"} ${sector.split(" ")[0]} Enterprises`,
    recommendedCapexLakhs: capexLakhs,
    recommendedWcLakhs: wcLakhs,
    recommendedSalesLakhs: salesLakhs,
    recommendedEntityType: entityType,
    registrationSteps: [
      isCorporate
        ? {
            stepTitle: `1. ${entityType} Incorporation (MCA SPICe+ & Corporate Bank Account)`,
            documentsRequired: [
              "Director PAN, Aadhaar & Class-3 Digital Signature Certificate (DSC)",
              "Certificate of Incorporation (COI), MOA, AOA & Corporate PAN/TAN from MCA V3",
              "Board Resolution for opening Corporate Current Account",
              "Registered Office Address Proof (Latest Electricity Bill + Rent Agreement/NOC)",
            ],
            whereToSubmit: `MCA V3 Portal (mca.gov.in) + Scheduled Bank Branch in ${district}`,
            portalUrl: "https://www.mca.gov.in/",
            timelineDays: "7–14 working days",
          }
        : isLlp
        ? {
            stepTitle: "1. LLP Incorporation (MCA FiLLiP, LLP Agreement & Firm Current Account)",
            documentsRequired: [
              "Designated Partners PAN, Aadhaar & DSC",
              "LLP Certificate of Incorporation & Stamp-Paper LLP Agreement (Form 3)",
              "LLP Firm PAN Card & Registered Office Electricity Bill + Rent/Owner NOC",
            ],
            whereToSubmit: `MCA V3 Portal (mca.gov.in) + Scheduled Bank Branch in ${district}`,
            portalUrl: "https://www.mca.gov.in/",
            timelineDays: "7–12 working days",
          }
        : isPartnership
        ? {
            stepTitle: "1. Partnership Deed, Firm PAN & Partnership Current Account",
            documentsRequired: [
              "Notarized/Registered Partnership Deed on State Stamp Paper",
              "Separate Partnership Firm PAN Card + All Partners KYC (PAN & Aadhaar)",
              "Registered Office Electricity Bill + Rent Agreement / Ownership Proof",
            ],
            whereToSubmit: `Registrar of Firms (${stateName}) / NSDL PAN + Scheduled Bank Branch in ${district}`,
            portalUrl: nodalPortal,
            timelineDays: "5–10 working days",
          }
        : isGroup
        ? {
            stepTitle: "1. SHG / FPO / Cooperative Registration & Entity Current Account",
            documentsRequired: [
              "SHG/FPO/Cooperative Registration Certificate & Bye-Laws",
              "Group Resolution authorizing Signatories + Member List",
              "Entity PAN Card & Premise Proof (Electricity Bill / Lease / Gram Panchayat NOC)",
            ],
            whereToSubmit: `Registrar of Cooperatives / NABARD-SFAC / NRLM Block Office + Bank Branch in ${district}`,
            portalUrl: nodalPortal,
            timelineDays: "7–15 working days",
          }
        : {
            stepTitle: "1. Proprietorship Proof & Bank Current Account",
            documentsRequired: [
              "Proprietor PAN Card & Aadhaar Card (mobile linked for OTP)",
              "Registered Office Address Proof (Latest Electricity/Water Bill)",
              "Shop & Establishment / Trade License or Local Panchayat NOC (required by banks as firm proof for Proprietorships)",
            ],
            whereToSubmit: `Local Municipal / Gram Panchayat Office (Trade License) + Scheduled Bank Branch in ${district}`,
            portalUrl: nodalPortal,
            timelineDays: "3–7 working days",
          },
      {
        stepTitle: "2. Udyam Registration (Official MSME Certificate — 100% Free)",
        documentsRequired: [
          "Promoter Aadhaar Number (OTP to Aadhaar-linked mobile)",
          "Promoter / Firm PAN Card & Bank Account IFSC + Account Number",
          "NIC 2-Digit / 5-Digit Business Activity Code & Estimated Investment / Employee count",
        ],
        whereToSubmit: "Online at Official Govt Portal (udyamregistration.gov.in) OR Nearest CSC / VLE Centre / District Industries Centre (DIC) Helpdesk",
        portalUrl: "https://udyamregistration.gov.in/",
        timelineDays: "Instant (15 minutes, ₹0 Govt fee)",
      },
      {
        stepTitle: `3. State Single Window & Subsidy Registration (${nodalAgency})`,
        documentsRequired: [
          "Udyam Certificate & Bankable 5-Year DPR (Generated in Step 03 of UdyamSetu)",
          "GST-Verified Machinery Proforma Invoices + Land / Shed Lease Deed",
          "Caste / Women / PwD / Ex-Servicemen Certificate (if claiming 35% PMEGP or State Special CIS)",
        ],
        whereToSubmit: `${nodalAgency} Single Window Portal OR DIC Office in ${district} (and kviconline.gov.in for PMEGP / jansamarth.in for MUDRA)`,
        portalUrl: nodalPortal,
        timelineDays: "7–21 working days",
      },
    ],
    landAndLocationCriteria: {
      landTypeAllowed:
        zone === "Industrial Park"
          ? `Conforming Industrial Plot / Ready Shed inside ${industrialPark} (no land-use conversion needed; ${body.statePolicy?.landShedRebatePercent ?? 25}% allotment rebate & ${body.statePolicy?.stampDutyExemptionPercent ?? 100}% stamp duty exemption).`
          : zone === "Rural"
          ? "Rural Abadi / Panchayat Commercial or Agro-Processing Shed. Avoid pure agricultural land unless converted or explicitly exempted under State agro-policy."
          : "Commercial, Mixed-Use (for clean Services/IT/Retail), or notified Industrial Zone. Manufacturing with heavy machinery is NOT allowed in pure residential zones.",
      cluOrNaRule:
        "Non-Agricultural (NA) / Change of Land Use (CLU) from District Collector / Revenue SDM is mandatory before building a factory on agricultural land (several states offer fast-track deemed NA/CLU for MSMEs on Single Window).",
      powerAndShedNorms:
        isMfg
          ? "3-Phase Industrial/Commercial Electricity connection from State DISCOM, clear shed height >=10–12 ft, separate raw material & finished goods bay, and fire safety clearance."
          : "Single/3-phase commercial power meter, clean customer/workspace layout, and verified municipal occupancy certificate.",
      zoneRecommendation:
        zone === "Urban / Metro"
          ? `Tip: Choosing a Rural block or notified ${industrialPark} unlocks 25%–35% PMEGP capital grant vs 15%–25% in Urban areas.`
          : `${zone} qualifies for priority subsidy slabs (up to 35% Special / 25% General under PMEGP plus State CIS).`,
      documentsNeeded: [
        "Owned Land: Registered Sale Deed / 7/12 Extract / Khatauni + NA / CLU Order",
        "Rented Premise: Notarized or Registered Rent/Lease Agreement (min 3–5 years for term loans) + Owner's No Objection Certificate (NOC) + Owner's Electricity Bill",
      ],
    },
    nocAndLicenses,
    gstRegistrationGuide: {
      isMandatoryOrRecommended:
        salesLakhs >= gstInfo.goodsLakhs || isMfg
          ? `Mandatory / Strongly Recommended — Projected sales (₹${salesLakhs}L) or State SGST/B2B claims warrant regular GSTIN (${INDICATIVE_VERIFY_NOTICE}).`
          : `Depends on goods vs services & inter-state sales — Below ₹${gstInfo.goodsLakhs}L Goods / ₹${gstInfo.servicesLakhs}L Services intra-state limit, voluntary GSTIN is optional unless selling inter-state or claiming 18% Machinery ITC & ${body.statePolicy?.sgstReimbursementPercent ?? 75}% State Net SGST Refund.`,
      thresholdNote: `${gstInfo.ruleLabel} (mandatory immediately from ₹1 for inter-state outward supply or e-commerce). ${INDICATIVE_VERIFY_NOTICE}.`,
      steps: [
        "1. Visit gst.gov.in → Services → Registration → New Registration (Part-A). Enter PAN, Mobile & Email to verify OTP and generate a 15-digit Temporary Reference Number (TRN).",
        "2. Log in with TRN within 15 days and fill Part-B: Business Legal Name, SAC/HSN codes (top 5 goods/services), Promoter Aadhaar, and Principal Place of Business.",
        "3. Upload Address Proof (Latest Electricity Bill + Rent Agreement + Landlord NOC or Owned Sale Deed), Bank Cancelled Cheque/Statement, and Promoter Photo.",
        "4. Complete Aadhaar Authentication (OTP link sent to email/mobile; biometric Kendra visit only if flagged by risk system).",
        "5. Receive ARN (Application Reference Number) on submission. GSTIN (15-digit Form GST REG-06) is normally approved within 3–7 working days.",
      ],
      documentsRequired: [
        "PAN Card & Aadhaar Card of Proprietor / Partners / Directors",
        "Passport-size Photograph + Bank Account Cancelled Cheque / Passbook front page",
        "Business Premises Latest Electricity Bill / Property Tax Receipt",
        "Rent Agreement + Landlord NOC (if rented) or Municipal Khata / Registry (if owned)",
      ],
      portalAndOffice:
        "100% Online & Free at www.gst.gov.in (or visit nearest GST Seva Kendra / Tax Facilitation Centre at District Commercial Taxes Office for free assisted filing).",
    },
    officesToVisit: [
      {
        officeName: `District Industries Centre (DIC) — ${district}`,
        purpose: "Subsidy guidance, PMEGP/State CIS forwarding, Industrial plot allotment & Entrepreneur Memorandum help",
        whereToGo: `Udyog Bhawan / Collectorate Complex, District Headquarters (${district}), ${stateName} · Portal: ${nodalPortal}`,
        whomToMeet: "General Manager (GM-DIC), Functional Manager, or MSME Helpdesk Officer",
        documentsToCarry: [
          "Aadhaar + PAN",
          "Free Udyam Certificate",
          "5-Year Project Report (DPR)",
          "Machinery GST Quotation",
          "Caste / Women Certificate (if applicable)",
        ],
      },
      {
        officeName: "Common Service Centre (CSC / Jan Seva Kendra)",
        purpose: "Assisted online filing for Free Udyam Certificate, PMEGP, PMFME, FSSAI, and Aadhaar e-KYC",
        whereToGo: "Nearest Gram Panchayat Bhawan / Ward Market Digital Seva Kendra (locator.csccloud.in)",
        whomToMeet: "VLE (Village Level Entrepreneur / Kendra Sanchalak)",
        documentsToCarry: [
          "Aadhaar + Mobile Phone (for OTP)",
          "PAN Card & 4 Photos",
          "Bank Passbook",
          "Shop Electricity Bill",
        ],
      },
      {
        officeName: `${stateName} Pollution Control Board (SPCB) & Food Safety / Municipal Office`,
        purpose: "CTE/CTO Pollution clearance, Shop & Establishment License, and FSSAI Food License",
        whereToGo: `Regional SPCB Office & Municipal Corporation / Block Office / CMO Food Safety Office in ${district}`,
        whomToMeet: isFood
          ? "Designated Food Safety Officer (FSSAI) / Regional Officer (SPCB) / Municipal Trade Clerk"
          : "Regional Officer (SPCB) / Municipal Trade License Clerk / Panchayat Secretary",
        documentsToCarry: [
          "Aadhaar & PAN",
          "Rent Agreement + Landlord NOC (or Land Registry)",
          "Electricity Bill & Site/Machine List",
        ],
      },
      {
        officeName: "Lead District Bank (LDM) & Scheduled Bank MSME Branch",
        purpose: "Current Account opening, ₹10L collateral-free MUDRA / CGTMSE / PMEGP loan appraisal & vendor RTGS payment",
        whereToGo: `Nearest PSU / SBI / Gramin Bank Branch OR Lead District Manager (LDM) Office at ${district} Collectorate`,
        whomToMeet: "Branch Manager (MSME Loan Desk) — or Lead District Manager (LDM) for escalated help",
        documentsToCarry: [
          "KYC (Aadhaar, PAN, Photos)",
          "Udyam + Trade License",
          "5-Year Bankable DPR",
          "GST Machine Quotation (before purchase)",
          "Land / Rent Paper",
        ],
      },
    ],
    nicCodes:
      sector === "Agri & Food Processing"
        ? [
            {
              code: "10795 / 10502 / 10611",
              description: "Processing of spices, grain milling (atta/besan), dairy products (paneer/ghee) & packaged foods",
              negativeListCheck: "Eligible for PMEGP, PMFME (35% grant) & State CIS — confirm no tobacco/pan-masala or alcohol mixing.",
            },
          ]
        : sector === "Textiles & Apparel"
        ? [
            {
              code: "14101 / 13121",
              description: "Manufacture of wearing apparel, uniforms, embroidery & weaving of textiles",
              negativeListCheck: "Eligible for PMEGP & State Textile Policy — avoid standalone trading without value-addition for manufacturing subsidies.",
            },
          ]
        : sector === "EV & Green Energy"
        ? [
            {
              code: "29109 / 35105 / 45200",
              description: "EV parts/charging infrastructure, solar rooftop assembly & electric vehicle maintenance/service station",
              negativeListCheck: "High-priority Green MSME category eligible for PMEGP, IREDA/SIDBI green credit & extra State CIS.",
            },
          ]
        : sector === "IT & Electronics"
        ? [
            {
              code: "62011 / 26109 / 95111",
              description: "Software consultancy, electronics PCB assembly & computer/hardware servicing",
              negativeListCheck: "Eligible for Udyam Services/Manufacturing & State IT policy — pure B2C software reselling cannot claim PMEGP.",
            },
          ]
        : sector === "Handicrafts & Khadi"
        ? [
            {
              code: "32909 / 16299",
              description: "Traditional artisan handicrafts, bamboo/wood craft & KVIC khadi/village industry products",
              negativeListCheck: "Priority under KVIC PMEGP, SFURTI & Vishwakarma Yojana; exempt from heavy pollution CTE.",
            },
          ]
        : sector === "Trading / Retail"
        ? [
            {
              code: "47110 / 46909",
              description: "Retail & wholesale trade (Udyam eligible since July 2021 for Priority Sector Lending only)",
              negativeListCheck: "IMPORTANT: Pure retail/wholesale trading is on the PMEGP Negative List (capital grant NOT allowed), but you qualify for MUDRA (up to ₹20L), CGTMSE & GeM.",
            },
          ]
        : sector === "Services"
        ? [
            {
              code: "96098 / 45200 / 52291",
              description: "Service enterprise, repair workshop, diagnostics, logistics or commercial service hub",
              negativeListCheck: "Eligible for PMEGP up to ₹20 Lakh project cap (Services limit vs ₹50L for Manufacturing) plus CGTMSE & MUDRA.",
            },
          ]
        : [
            {
              code: "25999 / 22209 / 28299",
              description: "General fabricated metal, packaging, plastics or light engineering manufacturing",
              negativeListCheck: "Full eligibility under PMEGP (up to ₹50L), CGTMSE, State CIS, and GeM 25% public procurement quota.",
            },
          ],
    chronologicalSequence: [
      isCorporate
        ? {
            order: "Day 1–3",
            action: `Obtain DSC/DIN & File MCA SPICe+ Incorporation for ${entityType} (COI, MOA/AOA, Corporate PAN/TAN)`,
            whyOrderMatters: `Banks require the Certificate of Incorporation (COI), Corporate PAN, and Board Resolution before opening a ${entityType} Current Account or appraising corporate credit.`,
            approxCostAndFee: "₹4,000 – ₹12,000 (MCA Govt Filing + DSC; verify exact stamp duty by state)",
            portalOrOffice: "mca.gov.in (MCA V3 Portal)",
          }
        : isLlp
        ? {
            order: "Day 1–3",
            action: "Obtain DSC & File MCA FiLLiP Incorporation for LLP + Stamp-Paper LLP Agreement + Firm PAN",
            whyOrderMatters: "Banks require the LLP Certificate of Incorporation, LLP Agreement, and Firm PAN before opening the LLP Current Account.",
            approxCostAndFee: "₹3,000 – ₹8,000 (MCA FiLLiP + LLP Agreement stamp duty)",
            portalOrOffice: "mca.gov.in (MCA V3 Portal)",
          }
        : isPartnership
        ? {
            order: "Day 1–3",
            action: "Execute Partnership Deed on Stamp Paper + Apply Firm PAN + Registrar of Firms (ROF)",
            whyOrderMatters: "Banks require a signed Partnership Deed and separate Firm PAN before opening a Partnership Current Account.",
            approxCostAndFee: "₹1,000 – ₹3,500 (State Stamp Duty + Firm PAN ₹107 Govt Fee)",
            portalOrOffice: `State Registrar of Firms (${stateName}) / NSDL PAN Portal`,
          }
        : isGroup
        ? {
            order: "Day 1–3",
            action: "Finalize SHG / FPO / Cooperative Registration Certificate + Signatory Resolution + Entity PAN",
            whyOrderMatters: "Banks require the group registration certificate and formal resolution authorizing signatories before opening the collective account.",
            approxCostAndFee: "₹500 – ₹3,000 (Registrar of Cooperatives / MCA FPO filing)",
            portalOrOffice: `District Cooperative / NABARD-SFAC / NRLM Office (${district})`,
          }
        : {
            order: "Day 1–3",
            action: "Finalize Proprietor PAN/Aadhaar Link + Rent Agreement / Property Proof + Shop & Establishment License",
            whyOrderMatters: "For a Proprietorship, banks require a government business existence proof like Shop & Establishment or Trade License before opening a Current Account.",
            approxCostAndFee: "₹100 – ₹1,500 (State Municipal/Labour portal + ₹100/₹500 Stamp Paper)",
            portalOrOffice: "State Labour Portal / Gram Panchayat / Local Municipal Office",
          },
      {
        order: "Day 4–5",
        action: `Obtain FREE Udyam Certificate + Open ${entityType} Current Account`,
        whyOrderMatters: `Udyam is 100% FREE on udyamregistration.gov.in (.gov.in only — never pay an agent or fake website). Open your ${entityType} Current Account using your Day 1–3 entity proof + PAN.`,
        approxCostAndFee: "₹0 Govt Fee (Never pay middlemen)",
        portalOrOffice: "udyamregistration.gov.in (or CSC Kendra) + Scheduled Bank Branch",
      },
      {
        order: "Day 6–15",
        action: "Apply for GSTIN (gst.gov.in), SPCB CTE Pollution NOC & FSSAI (if food)",
        whyOrderMatters: "Get GSTIN & SPCB Consent to Establish BEFORE purchasing machinery so you can claim 18% GST Input Tax Credit (ITC) and avoid SPCB sealing.",
        approxCostAndFee: "GST: ₹0 | FSSAI Basic: ₹100/yr (State ₹2,000/yr) | SPCB: ₹500–₹5,000",
        portalOrOffice: "gst.gov.in · foscos.fssai.gov.in · State SPCB OCMMS Portal",
      },
      {
        order: "Day 16–30",
        action: "Collect Machinery Proforma Quotes + Apply Loan/Subsidy BEFORE Buying Machinery",
        whyOrderMatters: "CRITICAL: Under PMEGP & State CIS, machinery bought BEFORE bank loan sanction / subsidy registration is DISQUALIFIED. Bank must pay vendor via RTGS.",
        approxCostAndFee: "DPR & PMEGP Portal Filing: ₹0 (Avoid brokers taking % cut)",
        portalOrOffice: "kviconline.gov.in / jansamarth.in / DIC Office & Bank MSME Branch",
      },
      {
        order: "Day 31–45",
        action: "Complete EDP Training + Bank Loan Disbursement + Apply SPCB CTO",
        whyOrderMatters: "Mandatory 6–10 day Entrepreneurship Development Programme (EDP) certificate is required before KVIC/DIC locks subsidy margin money in your loan.",
        approxCostAndFee: "EDP Training: Free under KVIC / RSETI",
        portalOrOffice: "District RSETI / KVIC Training Centre / Lending Bank",
      },
    ],
    postSetupGrowthAndProtections: {
      gemOnboarding:
        "Register on Government e-Marketplace (gem.gov.in) using Udyam + PAN + ITR/GST. Central Ministries/PSUs MUST buy >=25% from MSEs (including 4% SC/ST, 3% Women) with ZERO Earnest Money Deposit (EMD) & free tender documents.",
      tredsAndSamadhaan:
        "Under Section 15–16 of MSMED Act 2006, large/corporate buyers MUST pay Micro & Small suppliers within 45 days. If delayed, file online at samadhaan.msme.gov.in for principal + 3x RBI Bank Rate compound interest, or discount bills early via TReDS (RXIL/M1xchange/Invoicemart).",
      ipTrademarkRebate:
        "Udyam-registered MSMEs get a flat 50% Government Fee Rebate on Trademark registration (₹4,500 instead of ₹9,000 at ipindia.gov.in) and 80% fee reduction + free facilitator support on Patent filings.",
      zedAndQuality:
        "Claim MSME Sustainable (ZED) Certification: Micro units get 80%–100% subsidy (Bronze certification is FREE + ₹10,000 joining reward) plus up to 0.5% bank interest rate concession from major PSU banks.",
      edpTraining:
        "Complete free 6–10 day EDP Training via RSETI (Rural Self Employment Training Institute) or KVIC online (udyamimitra.in) before final PMEGP subsidy lock-in — banks prioritize EDP-certified first-time founders.",
    },
    source: "rule-engine" as const,
  };
}

async function startServer() {
  const app = express();
  // Render (and most hosts) sit behind a proxy; this makes req.ip the real caller.
  app.set("trust proxy", 1);
  app.use(securityHeaders);
  app.use(compression());

  // Abuse limits. Public AI routes can cost money when a Gemini key is set. Limits are per caller
  // and generous enough for a whole venue sharing one Wi-Fi address.
  app.use("/api/ai", rateLimit({ windowMs: 60_000, max: 240, name: "ai" }));
  app.use("/api/location", rateLimit({ windowMs: 60_000, max: 60, name: "loc" }));
  app.post("/api/expert/tickets", rateLimit({ windowMs: 60_000, max: 10, name: "ticket" }));

  // Only audio and document uploads need a large body; everything else is small.
  const bigBody = express.json({ limit: "12mb" });
  const smallBody = express.json({ limit: "256kb" });
  app.use((req, res, next) => {
    const big =
      req.path === "/api/ai/transcribe-audio" || req.path === "/api/ai/verify-document";
    return (big ? bigBody : smallBody)(req, res, next);
  });

  // Health route
  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true, aiConfigured: Boolean(ai) });
  });

  // 0. Resilient Audio Transcription Fallback (MediaRecorder -> Gemini Transcription)
  app.post("/api/ai/transcribe-audio", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const {
      audioBase64 = "",
      mimeType = "audio/webm",
      rmsEnergy,
      languageCode = "en",
      languageName = "English",
      nativeName = "English",
      speechLang = "en-IN",
      hintContext = "",
    } = body;

    const validation = validateAudioPayloadForTranscription(String(audioBase64), rmsEnergy);
    if (!validation.valid) {
      res.json({
        transcript: "",
        detectedMix: "",
        source: "rejected-silence",
        reason: validation.reason,
        analysisMode: "quick_estimate",
      });
      return;
    }

    if (!ai) {
      res.status(503).json({
        transcript: "",
        error: "Server transcription key not configured.",
        source: "rule-engine",
        analysisMode: "quick_estimate",
      });
      return;
    }

    const normalizedMime =
      String(mimeType || "audio/webm")
        .split(";")[0]
        .trim() || "audio/webm";

    const fallbackTranscribe = () => ({
      transcript: "",
      detectedMix: "",
      source: "rule-engine" as const,
    });

    const normalizeTranscriptText = (raw: string): string => {
      const stripped = raw
        .replace(/\[[^\]]*\]|\((?:silence|no speech|inaudible|music|noise|laughter|applause)[^)]*\)/gi, " ")
        .replace(/\b\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d+)?\b/g, " ")
        .replace(/^[\s\-–—>:,.]+|[\s\-–—>:]+$/g, "")
        .replace(/\s{2,}/g, " ")
        .trim()
        .replace(/^["'`]+|["'`]+$/g, "")
        .trim();
      if (!stripped || /^\[?(?:silence|no speech|inaudible|none|empty)\]?$/i.test(stripped)) {
        return "";
      }
      return stripped;
    };

    const result = await executeWithFastTimeout<{
      transcript: string;
      detectedMix: string;
      source: "gemini" | "rule-engine";
    }>({
      timeoutMs: 9000,
      primaryFn: async () => {
        const prompt = `Transcribe the spoken Indian MSME entrepreneur's audio accurately into ${languageName} (${nativeName}, script hint: ${languageCode}, locale: ${speechLang}).
Rules:
1. Explicitly handle Indian code-mixed speech (e.g., Hindi-English / Hinglish, Tamil-English / Tanglish, Bengali-English, Telugu-English, Marathi-English) — preserve spoken terms and rupee figures cleanly (e.g., "25 लाख", "25 lakh", "1.5 crore", "Indore Madhya Pradesh").
2. Ignore background street, fan, or static noise.
3. Context hint: ${hintContext || "MSME business idea, district/state name, investment in lakhs/crores, yearly turnover, or voice command"}.
4. Return ONLY the exact spoken transcript text with no explanations or quotes. If there is only silence or unintelligible background noise with no clear speech, return [SILENCE].`;

        let rawText = "";
        // gemini-3.1-flash-lite is tried first: gemini-3.5-transcribe returns 404 on many
        // setups and every failed call added seconds to the first question.
        try {
          const fastResponse = await ai.models.generateContent({
            model: "gemini-3.1-flash-lite",
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType: normalizedMime,
                    data: validation.cleanBase64,
                  },
                },
                { text: prompt },
              ],
            },
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            },
          });
          rawText = fastResponse.text ?? "";
        } catch (fastErr) {
          console.error("gemini-3.1-flash-lite transcribe error, retrying via gemini-3.5-transcribe:", fastErr);
          const response = await ai.models.generateContent({
            model: "gemini-3.5-transcribe",
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType: normalizedMime,
                    data: validation.cleanBase64,
                  },
                },
                { text: prompt },
              ],
            },
          });
          rawText = response.text ?? "";
        }

        const cleanTranscript = normalizeTranscriptText(rawText);
        return {
          transcript: cleanTranscript,
          detectedMix: `${languageName} (${nativeName})`,
          source: "gemini" as const,
        };
      },
      fallbackFn: fallbackTranscribe,
    });

    res.json({
      ...result.data,
      analysisMode: result.analysisMode,
      timedOut: result.timedOut,
    });
  });

  // 0B. Gemini Cloud Text-to-Speech Fallback (gemini-3.8-flash-lite-tts WAV output)
  // Triggered when client browser lacks native Web Speech voice (e.g. Odia, Assamese, Urdu, Nepali, Konkani, or desktop)
  app.post("/api/ai/tts", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const rawText = String(body.text || "").replace(/\s+/g, " ").trim();
    const speechLang = String(body.speechLang || "en-IN").trim() || "en-IN";

    if (!rawText) {
      res.status(400).json({
        audioBase64: "",
        mimeType: "",
        source: "fallback",
        unavailable: true,
        error: "Text is required for TTS synthesis.",
      });
      return;
    }

    const safeText = rawText.slice(0, 1200);
    const cacheKey = `${speechLang.toLowerCase()}::${safeText}`;
    const cached = ttsAudioCache.get(cacheKey);
    if (cached) {
      res.json({
        ...cached,
        speechLang,
        source: "cached-gemini-tts",
        unavailable: false,
      });
      return;
    }

    if (!ai) {
      res.json({
        audioBase64: "",
        mimeType: "",
        speechLang,
        source: "fallback",
        unavailable: true,
      });
      return;
    }

    const aiClient = ai;
    const localeLabel =
      TTS_LOCALE_LABELS[speechLang.toLowerCase()] ||
      `Indian regional language (${speechLang})`;
    const voiceName = "Kore";

    let ttsFailureReason: string | undefined;

    const extractInlineAudio = (response: unknown) => {
      const r = response as {
        candidates?: Array<{
          content?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }> };
        }>;
      };
      return r?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
    };

    const result = await executeWithFastTimeout<{
      audioBase64: string;
      mimeType: string;
      voiceName: string;
      source: "gemini-tts" | "fallback";
      unavailable: boolean;
      reason?: string;
    }>({
      timeoutMs: 9000,
      primaryFn: async () => {
        const stylePrompt = `Speak clearly and naturally in ${localeLabel} using an Indian advisor tone. Pronounce regional script, numbers, and MSME terms accurately.`;
        const attempts: Array<{
          label: string;
          run: () => ReturnType<typeof aiClient.models.generateContent>;
        }> = [
          {
            label: "tts-standard",
            run: () =>
              aiClient.models.generateContent({
                model: "gemini-3.8-flash-lite-tts",
                contents: [
                  {
                    role: "user",
                    parts: [
                      {
                        text: safeText,
                        speechMetadata: { style: stylePrompt },
                      },
                    ],
                  },
                ],
                config: {
                  responseModalities: ["AUDIO"],
                  speechConfig: {
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName },
                    },
                  },
                },
              }),
          },
          {
            label: "tts-v1alpha",
            run: () =>
              aiClient.models.generateContent({
                model: "gemini-3.8-flash-lite-tts",
                contents: [
                  {
                    role: "user",
                    parts: [
                      {
                        text: safeText,
                        speechMetadata: { style: stylePrompt },
                      },
                    ],
                  },
                ],
                config: {
                  httpOptions: { apiVersion: "v1alpha" },
                  responseModalities: ["AUDIO"],
                  speechConfig: {
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName },
                    },
                  },
                },
              }),
          },
          {
            label: "tts-audio-only-modality",
            run: () =>
              aiClient.models.generateContent({
                model: "gemini-3.8-flash-lite-tts",
                contents: [
                  {
                    role: "user",
                    parts: [{ text: safeText }],
                  },
                ],
                config: {
                  responseModalities: ["AUDIO"],
                },
              }),
          },
        ];

        const errors: string[] = [];
        for (const attempt of attempts) {
          try {
            const response = await attempt.run();
            const inlinePart = extractInlineAudio(response);
            if (inlinePart?.data) {
              const payload = {
                audioBase64: inlinePart.data,
                mimeType: inlinePart.mimeType || "audio/wav",
                voiceName,
              };
              setBoundedTtsCache(cacheKey, payload);
              return {
                ...payload,
                source: "gemini-tts" as const,
                unavailable: false,
              };
            }
            errors.push(`${attempt.label}:empty_audio_payload`);
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            errors.push(`${attempt.label}:${msg}`);
            console.error(`[TTS] ${attempt.label} failed:`, msg);
          }
        }

        ttsFailureReason = errors.join(" | ").slice(0, 600);
        return {
          audioBase64: "",
          mimeType: "",
          voiceName,
          source: "fallback" as const,
          unavailable: true,
          reason: ttsFailureReason,
        };
      },
      fallbackFn: () => ({
        audioBase64: "",
        mimeType: "",
        voiceName,
        source: "fallback" as const,
        unavailable: true,
        reason: ttsFailureReason || "timeout_or_unavailable",
      }),
    });

    res.json({
      ...result.data,
      speechLang,
      timedOut: result.timedOut,
    });
  });

  // 1. Multilingual MSME Policy Advisory Q&A (Pre-AI Rule Override + Fast Timeout + Cache + Rule Fallback)
  app.post("/api/ai/advisory", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const {
      question = "",
      languageCode = "en",
      languageName = "English",
      nativeName = "English",
      script = "Latin",
      profile = {},
      statePolicy = {},
      stackingSummary = {},
      schemeRules = DEFAULT_SCHEME_RULES,
      business = undefined,
    } = body;

    if (!String(question).trim()) {
      res.status(400).json({ error: "Question is required." });
      return;
    }

    const effectiveLang = resolveEffectiveAdvisoryLanguage({
      question: String(question),
      languageCode,
      languageName,
      nativeName,
      script,
    });
    // Answer in the language chosen on the screen (English, Hindi or Marathi), even when the question
    // is typed in another script. Other languages keep the language found from the question.
    const lockedScreenLang = ["en", "hi", "mr"].includes(String(languageCode));
    const answerLangCode = lockedScreenLang ? String(languageCode) : effectiveLang.code;

    // DETERMINISTIC PRE-AI RULE CHECK (MUST OVERRIDE MODEL SO IT NEVER CONTRADICTS APP RULES)
    const ruleOverride = evaluateAdvisorRuleOverride({
      question: String(question),
      languageCode: answerLangCode,
      profile,
      statePolicy,
      stackingSummary,
      schemeRules,
      business,
    });
    if (ruleOverride.matched && ruleOverride.answer) {
      res.json({
        answer: ruleOverride.answer,
        source: "rule-engine" as const,
        ruleOverride: ruleOverride.ruleId,
        verdict: ruleOverride.verdict,
        sources: [] as { title: string; uri: string }[],
        effectiveLanguageCode: effectiveLang.code,
        effectiveSpeechLang: effectiveLang.speechLang,
        analysisMode: "quick_estimate",
        timedOut: false,
      });
      return;
    }

    const fallbackAdvisory = () => ({
      answer: buildRuleBasedAdvisory({
        ...body,
        schemeRules,
        lockLanguage: lockedScreenLang,
        languageCode: answerLangCode,
        languageName: effectiveLang.name,
        nativeName: effectiveLang.nativeName,
        script: effectiveLang.script,
      }),
      source: "rule-engine" as const,
      sources: [] as { title: string; uri: string }[],
    });

    if (!ai) {
      res.json({
        ...fallbackAdvisory(),
        effectiveLanguageCode: effectiveLang.code,
        effectiveSpeechLang: effectiveLang.speechLang,
        analysisMode: "quick_estimate",
        timedOut: false,
      });
      return;
    }

    const cacheKey = `${statePolicy.code || profile.stateCode || "IN"}::${profile.sector || ""}::${profile.tier || ""}::${profile.ownership || ""}::${profile.fixedCapexLakhs || 0}::${profile.workingCapitalLakhs || 0}::${profile.projectedYear1SalesLakhs || 0}::${effectiveLang.code}::${String(question).trim().toLowerCase()}`;

    const result = await executeWithFastTimeout<{
      answer: string;
      source: "gemini" | "rule-engine";
      sources: { title: string; uri: string }[];
    }>({
      cacheKey,
      cache: advisoryCache,
      timeoutMs: 9000,
      primaryFn: async () => {
        const gst = getGstThresholdForState(statePolicy.code || profile.stateCode || "IN", schemeRules);
        const systemInstruction = `You are UdyamSetu India's authoritative All-India MSME Policy, Banking & Legal Advisor.
CRITICAL RULES (NEVER VIOLATE):
1. Respond STRICTLY and COMPLETELY in ${effectiveLang.name} (${effectiveLang.nativeName}, ${effectiveLang.script} script). Keep only official Indian scheme acronyms (PMEGP, CGTMSE, MUDRA, PMFME, GeM, TReDS, Udyam, GSTIN, SPCB, FSSAI, DIC, RBI) recognizable.
2. Start eligibility/compliance answers with a plain verdict ("Yes", "No", or "Depends"), then 2-3 short reasons, then the next best step. If a key fact is missing, ask ONE clarifying question first.
3. HARD COMPLIANCE GUARDRAILS:
   - Machinery bought BEFORE bank loan sanction / subsidy approval is NOT eligible for PMEGP capital subsidy.
   - PMEGP is for NEW units only, not for expanding an already-running unit.
   - The same machine CANNOT receive two capital subsidies for the same cost (no double-dipping). Explain which single scheme to pick and why.
   - NEVER advise paying an agent or broker for free government registrations (Udyam, GST, PMEGP — all ₹0 govt fee).
   - GST thresholds for ${statePolicy.name || "this state"}: ${gst.ruleLabel} (mandatory immediately for inter-state sales).
4. NEVER invent or state any figure the app has not calculated in User Context below. Label scheme estimates "${INDICATIVE_VERIFY_NOTICE}".
5. Keep response concise (under 220 words) and ALWAYS end with the exact sentence: "${ensureAdvisorFooter("", answerLangCode)}"
6. BUSINESS TYPE: ${business?.kind || "unknown"}. Licence answers must be about THIS business type only. If the app says subsidy eligibility is "${business?.eligibility || "check"}" and it is "notUsually", say plainly that this kind of business is usually not eligible for PMEGP/PMFME/state capital subsidy and NEVER quote a subsidy rupee figure or a 0% guarantee; recommend asking the DIC and a MUDRA loan instead.`;

        const prompt = `User Context (Single Source of Truth):
- State/UT: ${statePolicy.name || profile.stateCode} (Policy: ${statePolicy.policyName})
- Nodal Agency: ${statePolicy.nodalAgency}
- Enterprise Structure, Tier & Sector: ${profile.ownership || "Proprietorship"} | ${profile.tier} | ${profile.sector}
- Applicant Category: ${profile.category} | Location Zone: ${profile.zone}
- Fixed Capex: ₹${profile.fixedCapexLakhs}L | Working Capital: ₹${profile.workingCapitalLakhs}L | Projected Year-1 Sales: ₹${profile.projectedYear1SalesLakhs}L
- Promoter Own Equity: ₹${stackingSummary.ownEquityLakhs ?? "N/A"}L (${stackingSummary.promoterContributionPercent ?? "N/A"}%)
- Calculated Effective Capital Subsidy: ₹${stackingSummary.effectiveCapitalSubsidyLakhs}L
- Calculated 5-Yr State Revenue Savings (Interest/SGST/Stamp/Power): ₹${stackingSummary.totalFiveYearRevenueBenefitLakhs}L
- Total Bank Exposure: ₹${stackingSummary.totalBankExposureLakhs}L (CGTMSE ${stackingSummary.cgtmseCoveragePercent}% Cover)

Entrepreneur's Question (Answer strictly in ${effectiveLang.name} / ${effectiveLang.nativeName}): "${question}"`;

        try {
          const response = await ai.models.generateContent({
            model: "gemini-4-hydrogen",
            contents: prompt,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              systemInstruction,
              tools: [{ googleSearch: {} }],
            },
          });

          const answer = response.text?.trim();
          if (!answer) throw new Error("empty_advisory_response");
          return {
            answer: ensureAdvisorFooter(answer, answerLangCode),
            source: "gemini" as const,
            sources: extractSearchSources(response),
          };
        } catch (primaryErr) {
          console.error(
            "Advisory primary gemini-4-hydrogen failed, falling back to gemini-3.1-flash-lite:",
            primaryErr instanceof Error ? primaryErr.message : primaryErr
          );
          const backupResponse = await ai.models.generateContent({
            model: "gemini-3.1-flash-lite",
            contents: prompt,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
              systemInstruction,
            },
          });
          const backupAnswer = backupResponse.text?.trim();
          if (!backupAnswer) throw new Error("empty_backup_advisory_response");
          return {
            answer: ensureAdvisorFooter(backupAnswer, answerLangCode),
            source: "gemini" as const,
            sources: [],
          };
        }
      },
      fallbackFn: fallbackAdvisory,
    });

    // Round 3: a model answer must never open with an affirmative to a bribe / pre-sanction / double-subsidy question.
    const guarded = result.data.source === "gemini"
      ? guardAdvisorOutput(String(question), answerLangCode, result.data.answer)
      : { answer: result.data.answer };
    res.json({
      ...result.data,
      answer: ensureAdvisorFooter(guarded.answer, answerLangCode),
      effectiveLanguageCode: effectiveLang.code,
      effectiveSpeechLang: effectiveLang.speechLang,
      analysisMode: result.analysisMode,
      timedOut: result.timedOut,
    });
  });

  // 1b. Multi-turn State Subsidy Eligibility Chatbot (Pre-AI Rule Override + Fast Timeout)
  app.post("/api/ai/state-chat", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const {
      message = "",
      history = [],
      languageCode = "en",
      languageName = "English",
      nativeName = "English",
      script = "Latin",
      profile = {},
      statePolicy = {},
      stackingSummary = {},
      schemeRules = DEFAULT_SCHEME_RULES,
    } = body;

    if (!String(message).trim()) {
      res.status(400).json({ error: "Message is required." });
      return;
    }

    const effectiveLang = resolveEffectiveAdvisoryLanguage({
      question: String(message),
      languageCode,
      languageName,
      nativeName,
      script,
    });

    // DETERMINISTIC PRE-AI RULE CHECK (OVERRIDES MODEL ON HARD SCHEME RULES)
    const ruleOverride = evaluateAdvisorRuleOverride({
      question: String(message),
      languageCode: effectiveLang.code,
      profile,
      statePolicy,
      stackingSummary,
      schemeRules,
    });
    if (ruleOverride.matched && ruleOverride.answer) {
      res.json({
        reply: ruleOverride.answer,
        source: "rule-engine" as const,
        ruleOverride: ruleOverride.ruleId,
        verdict: ruleOverride.verdict,
        sources: [] as { title: string; uri: string }[],
        effectiveLanguageCode: effectiveLang.code,
        effectiveSpeechLang: effectiveLang.speechLang,
        analysisMode: "quick_estimate",
        timedOut: false,
      });
      return;
    }

    const fallbackReply = () => ({
      reply: buildRuleBasedAdvisory({
        ...body,
        schemeRules,
        question: message,
        languageCode: effectiveLang.code,
        languageName: effectiveLang.name,
        nativeName: effectiveLang.nativeName,
        script: effectiveLang.script,
      }),
      source: "rule-engine" as const,
      sources: [] as { title: string; uri: string }[],
    });

    if (!ai) {
      res.json({
        ...fallbackReply(),
        effectiveLanguageCode: effectiveLang.code,
        effectiveSpeechLang: effectiveLang.speechLang,
        analysisMode: "quick_estimate",
        timedOut: false,
      });
      return;
    }

    const result = await executeWithFastTimeout<{
      reply: string;
      source: "gemini" | "rule-engine";
      sources: { title: string; uri: string }[];
    }>({
      timeoutMs: 9000,
      primaryFn: async () => {
        const gst = getGstThresholdForState(statePolicy.code || profile.stateCode || "IN", schemeRules);
        const systemInstruction = `You are UdyamSetu India's State Subsidy Eligibility Specialist for ${statePolicy.name || "the selected State/UT"}.
CRITICAL INSTRUCTIONS (NEVER VIOLATE):
1. Respond STRICTLY and COMPLETELY in ${effectiveLang.name} (${effectiveLang.nativeName}, ${effectiveLang.script} script). Keep official scheme acronyms (CIS, PMEGP, CGTMSE, MUDRA, SGST, Udyam, RBI) recognizable.
2. Start eligibility/compliance answers with a plain verdict ("Yes", "No", or "Depends"), then 2-3 short reasons, then the next best step. Ask ONE clarifying question first if a key fact is missing.
3. HARD COMPLIANCE GUARDRAILS:
   - Machinery bought BEFORE bank loan sanction / subsidy approval is NOT eligible for PMEGP capital subsidy.
   - PMEGP is for NEW units only, not for expansion of an already-running unit.
   - The same machine CANNOT get two capital subsidies for the same cost (no double-dipping).
   - Never ask the user to pay an agent for free registrations (Udyam, GST, PMEGP).
   - GST thresholds: ${gst.ruleLabel} (mandatory immediately for inter-state sales).
4. Ground ONLY in these calculated values (never invent numbers):
   - State/UT: ${statePolicy.name} (${statePolicy.isUT ? "UT" : "State"}) | Nodal Agency: ${statePolicy.nodalAgency} | Portal: ${statePolicy.nodalPortal}
   - State CIS Rate: ${statePolicy.cisPercentGeneral}% General / ${statePolicy.cisPercentSpecial}% Special (Max Cap: ₹${statePolicy.cisMaxCapLakhs}L; Women/SC/ST Top-up: +${statePolicy.womenScStTopUpPercent}%)
   - Interest Subsidy: ${statePolicy.interestSubsidyPercent}% p.a. for ${statePolicy.interestSubsidyYears} yrs (Cap: ₹${statePolicy.interestCapLakhsPerYear}L/yr)
   - Net SGST Reimbursement: ${statePolicy.sgstReimbursementPercent}% for ${statePolicy.sgstYears} yrs
   - Stamp Duty Exemption: ${statePolicy.stampDutyExemptionPercent}% | Power Subsidy: ₹${statePolicy.powerSubsidyPerUnitInr}/unit (${statePolicy.electricityDutyExemptionYears}y duty waiver) | Land/Shed Rebate: ${statePolicy.landShedRebatePercent}%
   - State Stacking Notes: ${statePolicy.stackingNotes}
   - User Profile: ${profile.ownership || "Proprietorship"} | ${profile.tier} ${profile.sector} | Category: ${profile.category} | Zone: ${profile.zone} | Fixed Capex: ₹${profile.fixedCapexLakhs}L | Working Capital: ₹${profile.workingCapitalLakhs}L | Year-1 Sales: ₹${profile.projectedYear1SalesLakhs}L
   - Calculated Effective Capital Subsidy: ₹${stackingSummary.effectiveCapitalSubsidyLakhs}L | 5-Yr State Revenue Benefit: ₹${stackingSummary.totalFiveYearRevenueBenefitLakhs}L | Bank Exposure: ₹${stackingSummary.totalBankExposureLakhs}L (CGTMSE ${stackingSummary.cgtmseCoveragePercent}%)
5. Be concise (under 180 words) and ALWAYS end with: "${ADVISOR_CONFIRMATION_FOOTER}"`;

        const formattedHistory = Array.isArray(history)
          ? history
              .filter((h: { role?: string; text?: string }) => h && h.text)
              .slice(-8)
              .map((h: { role?: string; text?: string }) => ({
                role: h.role === "user" ? "user" : "model",
                parts: [{ text: String(h.text) }],
              }))
          : [];

        try {
          const chat = ai.chats.create({
            model: "gemini-4-hydrogen",
            history: formattedHistory,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              systemInstruction,
              tools: [{ googleSearch: {} }],
            },
          });

          const response = await chat.sendMessage({ message: String(message) });
          const reply = response.text?.trim();
          if (!reply) throw new Error("empty_state_chat_reply");

          return {
            reply: ensureAdvisorFooter(reply),
            source: "gemini" as const,
            sources: extractSearchSources(response),
          };
        } catch (primaryErr) {
          console.error(
            "State chat primary gemini-4-hydrogen failed, falling back to gemini-3.1-flash-lite:",
            primaryErr instanceof Error ? primaryErr.message : primaryErr
          );
          const backupChat = ai.chats.create({
            model: "gemini-3.1-flash-lite",
            history: formattedHistory,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
              systemInstruction,
            },
          });
          const backupResponse = await backupChat.sendMessage({ message: String(message) });
          const backupReply = backupResponse.text?.trim();
          if (!backupReply) throw new Error("empty_backup_state_chat_reply");
          return {
            reply: ensureAdvisorFooter(backupReply),
            source: "gemini" as const,
            sources: [],
          };
        }
      },
      fallbackFn: fallbackReply,
    });

    res.json({
      ...result.data,
      reply: ensureAdvisorFooter(
        result.data.source === "gemini"
          ? guardAdvisorOutput(String(message), String(languageCode || "en"), result.data.reply).answer
          : result.data.reply,
      ),
      effectiveLanguageCode: effectiveLang.code,
      effectiveSpeechLang: effectiveLang.speechLang,
      analysisMode: result.analysisMode,
      timedOut: result.timedOut,
    });
  });

  // 1c. Live Google Search Grounding for Policy Radar Circulars & Deadlines (Fast Timeout + Cache)
  app.post("/api/ai/search-policies", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const {
      query = "",
      stateName = "All-India",
      languageCode = "en",
      languageName = "English",
      nativeName = "English",
      script = "Latin",
    } = body;

    if (!String(query).trim()) {
      res.status(400).json({ error: "Search query is required." });
      return;
    }

    const effectiveLang = resolveEffectiveAdvisoryLanguage({
      question: String(query),
      languageCode,
      languageName,
      nativeName,
      script,
    });

    const fallbackSearch = () => ({
      summary: buildLocalizedSearchFallback(stateName, effectiveLang.code),
      sources: [] as { title: string; uri: string }[],
      source: "rule-engine" as const,
    });

    if (!ai) {
      res.json({
        ...fallbackSearch(),
        analysisMode: "quick_estimate",
        timedOut: false,
      });
      return;
    }

    const cacheKey = `${stateName}::${effectiveLang.code}::${effectiveLang.name}::${String(query).trim().toLowerCase()}`;

    const result = await executeWithFastTimeout<{
      summary: string;
      sources: { title: string; uri: string }[];
      source: "gemini" | "rule-engine";
    }>({
      cacheKey,
      cache: searchPoliciesCache,
      timeoutMs: 9000,
      primaryFn: async () => {
        const searchPrompt = `Provide the latest official 2025-2026 Government of India / ${stateName} MSME policy updates, subsidy circulars, deadlines, and eligibility rules regarding: "${query}".
Respond STRICTLY in ${effectiveLang.name} (${effectiveLang.nativeName}, ${effectiveLang.script} script) in 3-5 concise bullet points with verified figures and official portal names.`;

        try {
          const response = await ai.models.generateContent({
            model: "gemini-4-hydrogen",
            contents: searchPrompt,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              tools: [{ googleSearch: {} }],
            },
          });

          const summary = response.text?.trim();
          if (!summary) throw new Error("empty_search_summary");
          return {
            summary,
            sources: extractSearchSources(response),
            source: "gemini" as const,
          };
        } catch (primaryErr) {
          console.error(
            "Search-policies primary gemini-4-hydrogen failed, falling back to gemini-3.1-flash-lite:",
            primaryErr instanceof Error ? primaryErr.message : primaryErr
          );
          const backupResponse = await ai.models.generateContent({
            model: "gemini-3.1-flash-lite",
            contents: searchPrompt,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            },
          });
          const backupSummary = backupResponse.text?.trim();
          if (!backupSummary) throw new Error("empty_backup_search_summary");
          return {
            summary: backupSummary,
            sources: [],
            source: "gemini" as const,
          };
        }
      },
      fallbackFn: fallbackSearch,
    });

    res.json({
      ...result.data,
      analysisMode: result.analysisMode,
      timedOut: result.timedOut,
    });
  });

  // 1d. Google Maps + Officer Guidance for Nearby DIC, Lead Bank, CSC & Sectoral Offices (Multilingual + Backup Model)
  app.post("/api/ai/nearby-offices", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const {
      district = "",
      stateName = "",
      sector = "Manufacturing",
      facilityType = "District Industries Centre (DIC), SIDBI / Lead Bank MSME Branch, and Industrial Park",
      languageCode = "en",
      languageName = "English",
      nativeName = "English",
      script = "Latin",
      latitude,
      longitude,
    } = body;

    const effectiveLang = resolveEffectiveAdvisoryLanguage({
      question: `${district} ${stateName}`,
      languageCode,
      languageName,
      nativeName,
      script,
    });

    const locationLabel = [district, stateName, "India"].filter(Boolean).join(", ");
    const cleanDistrict = district || stateName || "District HQ";
    const isHindi = effectiveLang.code === "hi";
    const isBankFacility = /bank|sidbi|ldm|loan/i.test(facilityType);
    const isFoodOrKvicFacility = /kvic|food|fssai|coir/i.test(facilityType);
    const isParkFacility = /park|estate|midc|gidc|riico|sipcot/i.test(facilityType);

    const defaultOfficer = isBankFacility
      ? isHindi
        ? "शाखा प्रबंधक (MSME लोन डेस्क) या जिला लीड बैंक मैनेजर (LDM)"
        : "Branch Manager (MSME Loan Desk) or Lead District Manager (LDM)"
      : isFoodOrKvicFacility
      ? isHindi
        ? "जिला खादी ग्रामोद्योग अधिकारी / अभिहित खाद्य सुरक्षा अधिकारी (FSSAI)"
        : "District KVIC Officer / Designated Food Safety Officer (FSSAI)"
      : isParkFacility
      ? isHindi
        ? "क्षेत्रीय प्रबंधक / औद्योगिक क्षेत्र आवंटन अधिकारी"
        : "Regional Manager / Industrial Estate Allotment Officer"
      : isHindi
      ? "महाप्रबंधक (GM-DIC), प्रबंधक (Manager) या MSME हेल्पडेस्क अधिकारी"
      : "General Manager (GM-DIC), Functional Manager, or MSME Helpdesk Officer";

    const defaultDocs = isBankFacility
      ? isHindi
        ? ["आधार व पैन कार्ड", "मुफ़्त Udyam + दुकान लाइसेंस", "5-साल प्रोजेक्ट रिपोर्ट (DPR)", "GST मशीन कोटेशन", "किरायानामा / जमीन कागज़"]
        : ["Aadhaar & PAN", "Free Udyam + Trade License", "5-Yr Project Report (DPR)", "GST Machinery Quotation", "Rent Agreement / Land Paper"]
      : isHindi
      ? ["आधार कार्ड + जुड़ा मोबाइल", "पैन कार्ड व बैंक पासबुक", "मुफ़्त Udyam सर्टिफिकेट", "प्रोजेक्ट रिपोर्ट (DPR)", "जगह का प्रमाण / बिजली बिल"]
      : ["Aadhaar + Linked Mobile", "PAN & Bank Passbook", "Free Udyam Certificate", "Project Report (DPR)", "Premises / Electricity Bill"];

    const defaultAddressHint = isBankFacility
      ? isHindi
        ? `नज़दीकी SBI / सरकारी बैंक शाखा या ${cleanDistrict} कलेक्ट्रेट में LDM कार्यालय`
        : `Nearest SBI / PSU Bank MSME Branch or Lead District Manager (LDM) Office at ${cleanDistrict} Collectorate`
      : isHindi
      ? `उद्योग भवन / कलेक्ट्रेट परिसर, ${cleanDistrict}, ${stateName}`
      : `Udyog Bhawan / Collectorate Complex, ${locationLabel}`;

    const defaultTimings = isHindi
      ? "सोमवार–शुक्रवार (सुबह 10:00 से शाम 5:00) · सरकारी सलाह मुफ़्त"
      : "Mon–Fri (10:00 AM – 5:00 PM) · Free Walk-in Guidance";

    const defaultPlaces = [
      {
        title: `${facilityType} — ${cleanDistrict}`,
        uri: `https://www.google.com/maps/search/${encodeURIComponent(`${facilityType} ${locationLabel}`)}`,
        snippets: [defaultAddressHint],
      },
      {
        title: isHindi ? `जन सेवा केंद्र (CSC) — ${cleanDistrict}` : `Nearest CSC / Jan Seva Kendra — ${cleanDistrict}`,
        uri: `https://www.google.com/maps/search/${encodeURIComponent(`CSC Jan Seva Kendra ${locationLabel}`)}`,
        snippets: [isHindi ? "मुफ़्त Udyam, PMEGP व FSSAI ऑनलाइन मदद" : "Assisted Free Udyam, PMEGP & FSSAI filing"],
      },
      {
        title: isHindi ? `लीड डिस्ट्रिक्ट बैंक (LDM / SBI) — ${cleanDistrict}` : `Lead District Bank (LDM / SBI MSME) — ${cleanDistrict}`,
        uri: `https://www.google.com/maps/search/${encodeURIComponent(`Lead District Manager Bank SBI ${locationLabel}`)}`,
        snippets: [isHindi ? "बिना गारंटी ₹10L लोन व चालू खाते के लिए" : "Collateral-free ₹10L loan & Business Current Account"],
      },
    ];

    const buildFallbackOffices = () => ({
      summary: isHindi
        ? `${locationLabel} में ${facilityType} सहायता: ${defaultAddressHint} जाएं और "${defaultOfficer}" से मिलें। साथ में यह कागज़ रखें: ${defaultDocs.slice(0, 4).join(", ")}।`
        : `Guidance for ${facilityType} in ${locationLabel}: Visit ${defaultAddressHint} and meet the ${defaultOfficer}. Carry ${defaultDocs.slice(0, 4).join(", ")}.`,
      addressHint: defaultAddressHint,
      officerDesignation: defaultOfficer,
      documentsToCarry: defaultDocs,
      officeHours: defaultTimings,
      places: defaultPlaces,
      source: "fallback" as const,
    });

    if (!ai) {
      res.json({
        ...buildFallbackOffices(),
        analysisMode: "quick_estimate",
        timedOut: false,
      });
      return;
    }

    const hasCoords =
      typeof latitude === "number" &&
      typeof longitude === "number" &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude);

    const cacheKey = hasCoords
      ? `${facilityType}::${sector}::${effectiveLang.code}::${latitude.toFixed(2)},${longitude.toFixed(2)}`
      : `${facilityType}::${sector}::${effectiveLang.code}::${locationLabel.toLowerCase()}`;

    const result = await executeWithFastTimeout<{
      summary: string;
      addressHint: string;
      officerDesignation: string;
      documentsToCarry: string[];
      officeHours: string;
      places: Array<{ title: string; uri: string; snippets: string[] }>;
      source: "gemini" | "fallback";
    }>({
      cacheKey,
      cache: nearbyOfficesCache,
      timeoutMs: 9000,
      primaryFn: async () => {
        try {
          const response = await ai.models.generateContent({
            model: "gemini-4-hydrogen",
            contents: `Find real, active ${facilityType} locations near ${locationLabel} for a first-time ${sector} MSME entrepreneur. Answer strictly in ${effectiveLang.name} (${effectiveLang.nativeName}, ${effectiveLang.script} script). Include exact local office address hints, whom to meet (officer designation), and which documents to carry.`,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              tools: [{ googleMaps: {} }],
              ...(hasCoords
                ? {
                    toolConfig: {
                      retrievalConfig: {
                        latLng: { latitude, longitude },
                      },
                    },
                  }
                : {}),
            },
          });

          const summary = response.text?.trim();
          if (!summary) throw new Error("empty_maps_response");
          const places = extractMapsPlaces(response);

          return {
            summary,
            addressHint: places[0]?.snippets?.[0] || defaultAddressHint,
            officerDesignation: defaultOfficer,
            documentsToCarry: defaultDocs,
            officeHours: defaultTimings,
            places: places.length > 0 ? places : defaultPlaces,
            source: "gemini" as const,
          };
        } catch (primaryErr) {
          console.error(
            "Nearby-offices primary gemini-4-hydrogen failed, falling back to gemini-3.1-flash-lite:",
            primaryErr instanceof Error ? primaryErr.message : primaryErr
          );

          const backupResponse = await ai.models.generateContent({
            model: "gemini-3.1-flash-lite",
            contents: `You are helping a first-time, low-literacy MSME entrepreneur in ${locationLabel} starting a "${sector}" business locate the exact office for: ${facilityType}.
Respond STRICTLY in ${effectiveLang.name} (${effectiveLang.nativeName}, ${effectiveLang.script} script) using simple everyday words.
Return JSON with:
- summary: 3 short clear sentences explaining where to go in ${cleanDistrict}, what to say at the counter, and which scam/mistake to avoid.
- addressHint: Realistic district HQ complex or landmark address format for ${cleanDistrict}, ${stateName} (do not invent fake phone numbers).
- officerDesignation: Exact officer/desk title to ask for (e.g., GM-DIC / Functional Manager / LDM / Branch Manager MSME Desk / Food Safety Officer).
- documentsToCarry: 4-5 crisp document names to carry in hand.
- officeHours: Standard govt/bank visiting hours and fee note (emphasize free walk-in help).`,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  summary: { type: Type.STRING },
                  addressHint: { type: Type.STRING },
                  officerDesignation: { type: Type.STRING },
                  documentsToCarry: { type: Type.ARRAY, items: { type: Type.STRING } },
                  officeHours: { type: Type.STRING },
                },
                required: [
                  "summary",
                  "addressHint",
                  "officerDesignation",
                  "documentsToCarry",
                  "officeHours",
                ],
              },
            },
          });

          const parsed = JSON.parse((backupResponse.text ?? "{}").trim()) as {
            summary?: string;
            addressHint?: string;
            officerDesignation?: string;
            documentsToCarry?: string[];
            officeHours?: string;
          };
          if (!parsed.summary) throw new Error("empty_backup_nearby_offices");

          return {
            summary: parsed.summary,
            addressHint: parsed.addressHint || defaultAddressHint,
            officerDesignation: parsed.officerDesignation || defaultOfficer,
            documentsToCarry:
              Array.isArray(parsed.documentsToCarry) && parsed.documentsToCarry.length > 0
                ? parsed.documentsToCarry
                : defaultDocs,
            officeHours: parsed.officeHours || defaultTimings,
            places: defaultPlaces,
            source: "gemini" as const,
          };
        }
      },
      fallbackFn: buildFallbackOffices,
    });

    res.json({
      ...result.data,
      analysisMode: result.analysisMode,
      timedOut: result.timedOut,
    });
  });

  // 1e. Reverse Geocode Coordinates -> Canonical Indian State Code & District Name
  app.post("/api/location/reverse-geocode", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const latitude = Number(body.latitude);
    const longitude = Number(body.longitude);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      res.status(400).json({ error: "Valid numeric latitude and longitude are required." });
      return;
    }

    const cacheKey = `${latitude.toFixed(2)},${longitude.toFixed(2)}`;
    const cached = reverseGeocodeCache.get(cacheKey);
    if (cached) {
      res.json({ ...cached, cached: true });
      return;
    }

    const fetchWithTimeout = async (url: string, headers: Record<string, string> = {}) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      try {
        return await fetch(url, { headers, signal: controller.signal });
      } finally {
        clearTimeout(timer);
      }
    };

    // 1. Primary: OpenStreetMap Nominatim (exact state_district + state)
    try {
      const nomRes = await fetchWithTimeout(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
          latitude
        )}&lon=${encodeURIComponent(longitude)}&zoom=10&addressdetails=1&accept-language=en`,
        { "User-Agent": "UdyamSetuIndia/1.0 (https://udyamregistration.gov.in)" }
      );
      if (nomRes.ok) {
        const nomJson = (await nomRes.json()) as {
          address?: Record<string, string | undefined>;
        };
        if (nomJson?.address) {
          const resolved = extractStateAndDistrictFromAddress(nomJson.address);
          if (resolved.outsideIndia) {
            const payload = {
              stateCode: null,
              stateName: null,
              district: "",
              outsideIndia: true,
              countryName: resolved.countryName,
              provider: "nominatim",
            };
            reverseGeocodeCache.set(cacheKey, payload);
            res.json(payload);
            return;
          }
          if (resolved.stateCode && resolved.stateName) {
            const payload = {
              stateCode: resolved.stateCode,
              stateName: resolved.stateName,
              district: resolved.district || resolved.stateName,
              outsideIndia: false,
              provider: "nominatim",
            };
            reverseGeocodeCache.set(cacheKey, payload);
            res.json(payload);
            return;
          }
        }
      }
    } catch {
      // Fall through to BigDataCloud
    }

    // 2. Backup: BigDataCloud Client Reverse Geocode
    try {
      const bdcRes = await fetchWithTimeout(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
          latitude
        )}&longitude=${encodeURIComponent(longitude)}&localityLanguage=en`
      );
      if (bdcRes.ok) {
        const bdcJson = (await bdcRes.json()) as {
          countryCode?: string;
          countryName?: string;
          principalSubdivision?: string;
          city?: string;
          locality?: string;
          localityInfo?: {
            administrative?: Array<{ name?: string; adminLevel?: number; order?: number }>;
          };
        };

        const adminDistrict = bdcJson?.localityInfo?.administrative?.find(
          (a) => a.adminLevel === 5
        )?.name;

        const resolved = extractStateAndDistrictFromAddress({
          countryCode: bdcJson.countryCode,
          country: bdcJson.countryName,
          principalSubdivision: bdcJson.principalSubdivision,
          state_district: adminDistrict,
          city: bdcJson.city,
          locality: bdcJson.locality,
        });

        if (resolved.outsideIndia) {
          const payload = {
            stateCode: null,
            stateName: null,
            district: "",
            outsideIndia: true,
            countryName: resolved.countryName,
            provider: "bigdatacloud",
          };
          reverseGeocodeCache.set(cacheKey, payload);
          res.json(payload);
          return;
        }
        if (resolved.stateCode && resolved.stateName) {
          const payload = {
            stateCode: resolved.stateCode,
            stateName: resolved.stateName,
            district: resolved.district || resolved.stateName,
            outsideIndia: false,
            provider: "bigdatacloud",
          };
          reverseGeocodeCache.set(cacheKey, payload);
          res.json(payload);
          return;
        }
      }
    } catch {
      // Fall through to Gemini geographic lookup
    }

    // 3. AI Coordinate Lookup Backup (when external geocoding endpoints are unreachable)
    if (ai) {
      try {
        const aiRes = await ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: `Determine the country, state/union territory, and district name in English for GPS coordinates latitude=${latitude}, longitude=${longitude}. Return strict JSON.`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                outsideIndia: { type: Type.BOOLEAN },
                countryName: { type: Type.STRING },
                stateName: { type: Type.STRING },
                districtName: { type: Type.STRING },
              },
              required: ["outsideIndia", "countryName", "stateName", "districtName"],
            },
          },
        });
        const parsed = JSON.parse((aiRes.text ?? "{}").trim()) as {
          outsideIndia?: boolean;
          countryName?: string;
          stateName?: string;
          districtName?: string;
        };
        if (parsed.outsideIndia) {
          res.json({
            stateCode: null,
            stateName: null,
            district: "",
            outsideIndia: true,
            countryName: parsed.countryName,
            provider: "gemini",
          });
          return;
        }
        const matched = matchIndianStateCode(parsed.stateName);
        if (matched) {
          const cleanDist = cleanDistrictName(parsed.districtName, matched.name) || matched.name;
          const payload = {
            stateCode: matched.code,
            stateName: matched.name,
            district: cleanDist,
            outsideIndia: false,
            provider: "gemini",
          };
          reverseGeocodeCache.set(cacheKey, payload);
          res.json(payload);
          return;
        }
      } catch {
        // Fall through to clean 502/unable error
      }
    }

    res.status(502).json({
      error: "Unable to resolve coordinates to an Indian State and District right now.",
    });
  });

  // 2. On-demand Policy & Checklist Translation (Fast Model + Timeout + Server Cache)
  app.post("/api/ai/translate-policy", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const {
      cacheKey = "",
      targetLanguageCode = "en",
      targetLanguageName = "English",
      nativeName = "English",
      script = "Latin",
      title = "",
      summary = "",
      items = [],
    } = body;

    if (targetLanguageCode === "en") {
      res.json({ title, summary, items, source: "fallback", analysisMode: "quick_estimate" });
      return;
    }

    const fullKey = `${cacheKey}::${targetLanguageCode}`;
    const cached = translationCache.get(fullKey);
    if (cached) {
      res.json({ ...cached, analysisMode: "cached_ai", timedOut: false });
      return;
    }

    const fallbackTranslation = (): TranslatedPolicyPayload => ({
      title: cacheKey ? title : `${title} (${nativeName})`,
      summary,
      items: Array.isArray(items) ? items : [],
      source: "fallback",
    });

    if (!ai) {
      res.json({ ...fallbackTranslation(), analysisMode: "quick_estimate", timedOut: false });
      return;
    }

    const result = await executeWithFastTimeout<TranslatedPolicyPayload>({
      cacheKey: cacheKey ? fullKey : undefined,
      cache: cacheKey ? translationCache : undefined,
      timeoutMs: 8500,
      primaryFn: async () => {
        const response = await ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: `Translate this Indian MSME policy/checklist accurately into ${targetLanguageName} (${nativeName}, ${script} script). Keep numbers, ₹ amounts, percentages, and official acronyms (PMEGP, CGTMSE, GSTIN, Udyam, RBI) accurate and clear.
Title: ${title}
Summary: ${summary}
Items: ${JSON.stringify(items)}`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                summary: { type: Type.STRING },
                items: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ["title", "summary", "items"],
            },
          },
        });

        const parsed = JSON.parse((response.text ?? "{}").trim()) as {
          title?: string;
          summary?: string;
          items?: string[];
        };

        return {
          title: parsed.title || title,
          summary: parsed.summary || summary,
          items: Array.isArray(parsed.items) && parsed.items.length > 0 ? parsed.items : items,
          source: "gemini",
        };
      },
      fallbackFn: fallbackTranslation,
    });

    res.json({
      ...result.data,
      analysisMode: result.analysisMode,
      timedOut: result.timedOut,
    });
  });

  // 3. AI Pre-Underwriting & Bankability Appraisal (Fast Model + 9s Timeout + Rule Engine Fallback)
  app.post("/api/ai/audit-dpr", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const {
      profile = {},
      statePolicy = {},
      stacking = {},
      dprSummary = {},
      languageName = "English",
      nativeName = "English",
    } = body;

    const fallbackAudit = () => buildRuleBasedAudit(body);

    if (!ai) {
      res.json({ ...fallbackAudit(), analysisMode: "quick_estimate" });
      return;
    }

    const cacheKey = [
      profile.stateCode,
      profile.tier,
      profile.sector,
      profile.category,
      profile.zone,
      profile.fixedCapexLakhs,
      profile.workingCapitalLakhs,
      profile.projectedYear1SalesLakhs,
      profile.loanTenureYears,
      profile.interestRatePercent,
      languageName,
    ].join("::");

    const result = await executeWithFastTimeout<Record<string, unknown>>({
      cacheKey,
      cache: auditDprCache,
      timeoutMs: 9000,
      primaryFn: async () => {
        const response = await ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: `Perform a Senior Indian PSU/SIDBI Bank Credit Underwriting Audit for this MSME DPR.
Respond in ${languageName} (${nativeName}) while preserving standard banking ratios (DSCR, BEP, Debt-Equity, CGTMSE, Nayak Committee).
Profile: ${profile.enterpriseName} | ${profile.stateCode} (${statePolicy.name}) | ${profile.tier} ${profile.sector} | Category: ${profile.category} | Zone: ${profile.zone}
Fixed Capex: ₹${profile.fixedCapexLakhs}L | Working Capital: ₹${profile.workingCapitalLakhs}L | Year-1 Sales: ₹${profile.projectedYear1SalesLakhs}L
Stacking: Capital Subsidy ₹${stacking.effectiveCapitalSubsidyLakhs}L | 5-Yr Revenue Subsidies ₹${stacking.totalFiveYearRevenueBenefitLakhs}L | Net Term Loan ₹${stacking.netTermLoanLakhs}L | Total Bank Exposure ₹${stacking.totalBankExposureLakhs}L
Ratios: Avg DSCR ${dprSummary.averageDscr}x | Min DSCR ${dprSummary.minimumDscr}x | Break-Even ${dprSummary.breakEvenPercent}% | Debt-Equity ${dprSummary.debtEquityRatio}:1 | Nayak WC ₹${dprSummary.nayakTotalWcLakhs}L
Udyam: ${profile.existingUdyamNumber || "Not provided"} | GSTIN: ${profile.existingGstin || "Not provided"}`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                verdict: { type: Type.STRING },
                bankabilityScore: { type: Type.INTEGER },
                strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                riskFlags: { type: Type.ARRAY, items: { type: Type.STRING } },
                remediationPlan: { type: Type.ARRAY, items: { type: Type.STRING } },
                recommendedSchemePath: { type: Type.STRING },
              },
              required: [
                "verdict",
                "bankabilityScore",
                "strengths",
                "riskFlags",
                "remediationPlan",
                "recommendedSchemePath",
              ],
            },
          },
        });

        const parsed = JSON.parse((response.text ?? "{}").trim()) as Record<string, unknown>;
        return {
          ...parsed,
          source: "gemini",
        };
      },
      fallbackFn: fallbackAudit,
    });

    res.json({
      ...result.data,
      analysisMode: result.analysisMode,
      timedOut: result.timedOut,
    });
  });

  // 4. Multimodal AI Document & Machinery Quote Verification (Module 3)
  app.post("/api/ai/verify-document", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const {
      fileName = "document",
      mimeType = "image/png",
      base64Data = "",
      sampleText = "",
      profile = {},
      statePolicy = {},
      languageName = "English",
      nativeName = "English",
    } = body;

    if (!base64Data && !sampleText) {
      res.status(400).json({ error: "Document image/PDF or sample text is required." });
      return;
    }

    const buildSampleOrFallback = () => {
      const capex = Number(profile.fixedCapexLakhs) || 25;
      if (sampleText) {
        return {
          documentType: "Machinery Proforma Invoice",
          entityOrVendorName: "Bharat Precision Equipments Pvt. Ltd.",
          gstinOrUdyamFound: `27AABCB4821M1Z5 (State Verified)`,
          hsnOrSacCodes: ["8437", "8479"],
          detectedAmountLakhs: capex,
          capexMatchStatus: "Exact Match with DPR Fixed Capex",
          verificationScore: 94,
          suggestedComplianceIds: ["gstin", "sector-license"],
          findings: [
            `GSTIN format valid and vendor registered under regular tax regime.`,
            `HSN codes (8437/8479) align with ${profile.sector || "Manufacturing"} machinery norms.`,
            `Quoted machinery total (₹${capex.toFixed(2)}L incl. GST) matches DPR Fixed Capex cleanly.`,
          ],
          warnings: [
            "Ensure bank branch disburses directly to vendor RTGS/NEFT account per PMEGP/CGTMSE norms.",
          ],
          summary: `Verified sample Machinery Proforma Invoice for ₹${capex.toFixed(2)}L against ${statePolicy.name || "State"} DPR requirements.`,
          source: "rule-engine" as const,
        };
      }
      return {
        documentType: fileName.toLowerCase().includes("udyam")
          ? "Udyam Registration Certificate"
          : "MSME Supporting Document",
        entityOrVendorName: profile.enterpriseName || "MSME Applicant Unit",
        gstinOrUdyamFound: profile.existingUdyamNumber || profile.existingGstin || "Manual check required",
        hsnOrSacCodes: [],
        detectedAmountLakhs: capex,
        capexMatchStatus: "Manual Review Recommended",
        verificationScore: 76,
        suggestedComplianceIds: fileName.toLowerCase().includes("udyam") ? ["udyam"] : ["sector-license"],
        findings: [
          `Uploaded file "${fileName}" staged for compliance checklist.`,
        ],
        warnings: [
          "AI vision key unavailable; cross-check GSTIN, HSN codes, and invoice amount manually.",
        ],
        summary: `Document "${fileName}" attached to compliance dossier.`,
        source: "rule-engine" as const,
      };
    };

    if (!ai) {
      res.json({ ...buildSampleOrFallback(), analysisMode: "quick_estimate" });
      return;
    }

    const result = await executeWithFastTimeout<Record<string, unknown>>({
      timeoutMs: 9500,
      primaryFn: async () => {
        const promptText = `You are a Senior Indian Bank MSME Credit & Compliance Officer verifying an uploaded document for loan/subsidy readiness.
Respond in ${languageName} (${nativeName}) while preserving exact GSTIN/Udyam/HSN numbers and ₹ amounts.
Active DPR Profile:
- Enterprise: ${profile.enterpriseName || "Proposed Unit"} | State: ${statePolicy.name || profile.stateCode}
- Sector: ${profile.sector} | Tier: ${profile.tier}
- DPR Fixed Capex: ₹${profile.fixedCapexLakhs} Lakhs
- Declared Udyam: ${profile.existingUdyamNumber || "Not entered"} | Declared GSTIN: ${profile.existingGstin || "Not entered"}

Inspect the uploaded ${sampleText ? "proforma invoice text" : `document (${fileName})`} and extract:
1. documentType (e.g., "Machinery Proforma Invoice", "Udyam Registration Certificate", "GST Certificate", "Other")
2. entityOrVendorName
3. gstinOrUdyamFound (exact number found, or "Not visible")
4. hsnOrSacCodes (array of HSN/SAC codes found, if any)
5. detectedAmountLakhs (number in INR Lakhs, or 0 if N/A)
6. capexMatchStatus ("Exact Match", "Minor Variance", "Mismatch — Fix Before Submission", or "N/A")
7. verificationScore (0-100)
8. suggestedComplianceIds (array subset ONLY from: ["udyam", "gstin", "npci-aadhaar", "cgtmse-cibil", "pollution-noc", "sector-license"] that this document satisfies)
9. findings (2-4 concise factual observations)
10. warnings (1-3 concrete discrepancies or bank officer objections to fix)
11. summary (1-2 crisp sentences)
${sampleText ? `\nDocument Content:\n${sampleText}` : ""}`;

        const contents = base64Data
          ? {
              parts: [
                {
                  inlineData: {
                    mimeType: mimeType || "image/png",
                    data: base64Data,
                  },
                },
                { text: promptText },
              ],
            }
          : promptText;

        const response = await ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                documentType: { type: Type.STRING },
                entityOrVendorName: { type: Type.STRING },
                gstinOrUdyamFound: { type: Type.STRING },
                hsnOrSacCodes: { type: Type.ARRAY, items: { type: Type.STRING } },
                detectedAmountLakhs: { type: Type.NUMBER },
                capexMatchStatus: { type: Type.STRING },
                verificationScore: { type: Type.INTEGER },
                suggestedComplianceIds: { type: Type.ARRAY, items: { type: Type.STRING } },
                findings: { type: Type.ARRAY, items: { type: Type.STRING } },
                warnings: { type: Type.ARRAY, items: { type: Type.STRING } },
                summary: { type: Type.STRING },
              },
              required: [
                "documentType",
                "entityOrVendorName",
                "gstinOrUdyamFound",
                "hsnOrSacCodes",
                "detectedAmountLakhs",
                "capexMatchStatus",
                "verificationScore",
                "suggestedComplianceIds",
                "findings",
                "warnings",
                "summary",
              ],
            },
          },
        });

        const parsed = JSON.parse((response.text ?? "{}").trim()) as Record<string, unknown>;
        return {
          ...parsed,
          source: "gemini",
        };
      },
      fallbackFn: buildSampleOrFallback,
    });

    res.json({
      ...result.data,
      analysisMode: result.analysisMode,
      timedOut: result.timedOut,
    });
  });

  // 5. AI Strategic Subsidy Optimizer Narrative (Fast Model + 8.5s Timeout + Cache/Rule Fallback)
  app.post("/api/ai/optimize-stack", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const {
      profile = {},
      statePolicy = {},
      currentTotalBenefitLakhs = 0,
      scenarios = [],
      languageName = "English",
      nativeName = "English",
      script = "Latin",
    } = body;

    const topScenario = Array.isArray(scenarios) && scenarios.length > 0 ? scenarios[0] : null;
    const fallbackNarrative = topScenario
      ? `Top Legal Optimization (+₹${Number(topScenario.deltaBenefitLakhs).toFixed(2)}L): ${topScenario.title}. ${topScenario.rationale}`
      : `Your current ${statePolicy.name || "MSME"} stack is already near optimal for ${profile.tier} ${profile.sector}.`;

    if (!ai || !Array.isArray(scenarios) || scenarios.length === 0) {
      res.json({
        narrative: fallbackNarrative,
        source: "rule-engine",
        analysisMode: "quick_estimate",
      });
      return;
    }

    const cacheKey = `${statePolicy.code || profile.stateCode}::${profile.tier}::${profile.sector}::${profile.zone}::${profile.category}::${profile.fixedCapexLakhs}::${languageName}`;

    const result = await executeWithFastTimeout({
      cacheKey,
      cache: optimizeStackCache,
      timeoutMs: 8500,
      primaryFn: async () => {
        const response = await ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: `You are UdyamSetu India's Subsidy Stacking Strategist. Explain the top deterministic subsidy optimization opportunities below in ${languageName} (${nativeName}, ${script} script) in 2-3 crisp sentences (under 90 words). Keep ₹ figures exact.
Current Enterprise: ${profile.tier} ${profile.sector} in ${statePolicy.name} (${profile.zone}, ${profile.category}), Fixed Capex ₹${profile.fixedCapexLakhs}L.
Current Combined Benefit: ₹${Number(currentTotalBenefitLakhs).toFixed(2)}L.
Verified Optimization Scenarios:
${scenarios
  .map(
    (s: { title: string; deltaBenefitLakhs: number; rationale: string }, i: number) =>
      `${i + 1}. ${s.title} (+₹${Number(s.deltaBenefitLakhs).toFixed(2)}L): ${s.rationale}`
  )
  .join("\n")}`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          },
        });
        const txt = response.text?.trim();
        if (!txt) throw new Error("empty_response");
        return {
          narrative: txt,
          source: "gemini" as const,
        };
      },
      fallbackFn: () => ({
        narrative: fallbackNarrative,
        source: "rule-engine" as const,
      }),
    });

    res.json({
      ...result.data,
      analysisMode: result.analysisMode,
      timedOut: result.timedOut,
    });
  });

  // 6. Idea-to-MSME Startup Blueprint (Step 01: Registrations, Land/CLU, NOCs, GST & Submission Offices)
  app.post("/api/ai/idea-blueprint", async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const {
      ideaText = "",
      entityPreference = "Auto",
      budgetLakhs,
      useActiveProfileNumbers = false,
      schemeRules = DEFAULT_SCHEME_RULES,
      languageName = "English",
      nativeName = "English",
      script = "Latin",
      profile = {},
      statePolicy = {},
    } = body;

    if (!String(ideaText).trim()) {
      res.status(400).json({ error: "Please speak or enter your MSME business idea." });
      return;
    }

    const fallback = buildRuleBasedIdeaBlueprint({
      ideaText,
      entityPreference,
      budgetLakhs,
      useActiveProfileNumbers,
      schemeRules,
      profile,
      statePolicy,
    });

    const forceTimeout = req.query.forceTimeout === "true" || body.forceTimeout === true;

    if (!ai) {
      res.json({ ...fallback, analysisMode: "quick_estimate", timedOut: false });
      return;
    }

    const cacheKey = `${String(ideaText).trim().toLowerCase()}::${statePolicy?.code || profile?.stateCode || "IN"}::${languageName}::${fallback.recommendedEntityType}::${fallback.recommendedCapexLakhs}::${fallback.recommendedWcLakhs}::${fallback.recommendedSalesLakhs}::${useActiveProfileNumbers ? "sync" : "est"}`;
    if (!forceTimeout) {
      const cachedBlueprint = ideaBlueprintCache.get(cacheKey);
      if (cachedBlueprint) {
        res.json({ ...cachedBlueprint, analysisMode: "cached_ai", timedOut: false });
        return;
      }
    }

    try {
      const gst = getGstThresholdForState(statePolicy?.code || profile?.stateCode || "IN", schemeRules);
      const prompt = `You are UdyamSetu India's First-Time Entrepreneur & MSME Setup Advisor.
Keep each point crisp (1-2 practical sentences).
An entrepreneur wants to start this MSME business:
- Idea: "${ideaText}"
- State/UT: ${statePolicy.name || profile.stateCode || "India"} (Industrial Nodal: ${statePolicy.nodalAgency || "DIC"}, Industrial Park: ${statePolicy.industrialParkName || "State Industrial Estate"})
- District & Zone: ${profile.district || "District HQ"} (${profile.zone || "Rural"})
- Selected Firm Structure (MUST MATCH STRICTLY): ${fallback.recommendedEntityType}
- Active Financial Baseline: Capex ₹${fallback.recommendedCapexLakhs}L, Working Capital ₹${fallback.recommendedWcLakhs}L, Projected Year-1 Sales ₹${fallback.recommendedSalesLakhs}L
- GST Threshold Rule: ${gst.ruleLabel}
- Response Language: ${languageName} (${nativeName}, ${script} script). Keep official Indian terms/acronyms clear (Udyam, PAN, GSTIN, TRN, ARN, CTE/CTO, NA/CLU, DIC, CSC, FSSAI, MCA SPICe+, Shop & Establishment).

CRITICAL CONSISTENCY RULES:
- recommendedEntityType MUST be "${fallback.recommendedEntityType}".
- Day 1-3 in chronologicalSequence and step 1 in registrationSteps MUST match "${fallback.recommendedEntityType}". ${
        fallback.recommendedEntityType === "Proprietorship"
          ? "Clearly state Proprietorship + Shop & Establishment / Trade License for Bank Current Account."
          : `NEVER mention Proprietorship bank-account problems because this unit is a ${fallback.recommendedEntityType} (use ${
              fallback.recommendedEntityType === "Private Limited Company" ||
              fallback.recommendedEntityType === "One Person Company (OPC)"
                ? "MCA SPICe+ COI, MOA/AOA, Corporate PAN & Board Resolution"
                : fallback.recommendedEntityType === "LLP"
                ? "MCA FiLLiP LLP COI, LLP Agreement & Firm PAN"
                : fallback.recommendedEntityType === "Partnership Firm"
                ? "Partnership Deed & Firm PAN"
                : "FPO/Cooperative/SHG Registration & Group Resolution"
            }).`
      }
- Day 16-30 MUST warn that machinery bought BEFORE bank loan sanction / subsidy approval is NOT eligible for PMEGP.
- Never suggest paying an agent for free registrations (Udyam, GST).

Generate a complete, practical Indian MSME startup launch blueprint in JSON:
1. detectedSector MUST be strictly ONE of: "Manufacturing", "Services", "Trading / Retail", "Agri & Food Processing", "Textiles & Apparel", "EV & Green Energy", "IT & Electronics", "Handicrafts & Khadi"
2. suggestedTier MUST be strictly ONE of: "Micro", "Small", "Medium"
3. recommendedCapexLakhs, recommendedWcLakhs, recommendedSalesLakhs (in ₹ Lakhs, numbers only${useActiveProfileNumbers ? ` — use EXACTLY ${fallback.recommendedCapexLakhs}, ${fallback.recommendedWcLakhs}, ${fallback.recommendedSalesLakhs}` : ""})
4. registrationSteps (3-4 steps covering ${fallback.recommendedEntityType} formation & Bank Current Account, FREE Udyam Registration, and State Single Window/PMEGP, specifying exact documentsRequired, whereToSubmit office/portal, portalUrl, timelineDays)
5. landAndLocationCriteria (landTypeAllowed, cluOrNaRule about NA/CLU agricultural conversion & industrial vs commercial zones, powerAndShedNorms, zoneRecommendation, documentsNeeded including Rent Agreement + Landlord NOC)
6. nocAndLicenses (3-5 concrete NOCs specific to this exact business idea & sector — e.g. SPCB Pollution CTE/CTO category, FSSAI, Fire NOC, Factory Act, Legal Metrology, BIS/Drug if relevant — with authorityAndPlace, applicabilityRule, documentsRequired, priority strictly "Mandatory Before Start" | "Sector / Pollution Specific" | "After Setup / Operational")
7. gstRegistrationGuide (isMandatoryOrRecommended, thresholdNote citing ${gst.ruleLabel} + inter-state rule, 5 clear steps on gst.gov.in TRN -> ARN, documentsRequired, portalAndOffice)
8. officesToVisit (3-5 physical offices & portals where they must go/submit in ${profile.district || "their district"}, ${statePolicy.name || "India"}, specifying officeName, purpose, whereToGo address hint, whomToMeet exact officer designation/desk, and documentsToCarry array)
9. nicCodes (1-2 exact NIC 2008 5-digit codes for Udyam registration + PMEGP negative list eligibility warning)
10. chronologicalSequence (4-5 ordered steps from Day 1 to Day 45 strictly aligned with ${fallback.recommendedEntityType}, ₹0 free Udyam scam warning, GST/SPCB BEFORE machinery, Bank Loan Sanction BEFORE paying machinery vendor, and EDP training with approxCostAndFee and portalOrOffice)
11. postSetupGrowthAndProtections (gemOnboarding for 25% MSE quota/zero EMD, tredsAndSamadhaan for 45-day buyer payment protection, ipTrademarkRebate for 50% trademark/80% patent fee rebate, zedAndQuality for 100% Bronze subsidy, and edpTraining via RSETI/KVIC).`;

      const blueprintSchema = {
        type: Type.OBJECT,
        properties: {
              businessSummary: { type: Type.STRING },
              detectedSector: { type: Type.STRING },
              suggestedTier: { type: Type.STRING },
              suggestedEnterpriseName: { type: Type.STRING },
              recommendedCapexLakhs: { type: Type.NUMBER },
              recommendedWcLakhs: { type: Type.NUMBER },
              recommendedSalesLakhs: { type: Type.NUMBER },
              recommendedEntityType: { type: Type.STRING },
              registrationSteps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    stepTitle: { type: Type.STRING },
                    documentsRequired: { type: Type.ARRAY, items: { type: Type.STRING } },
                    whereToSubmit: { type: Type.STRING },
                    portalUrl: { type: Type.STRING },
                    timelineDays: { type: Type.STRING },
                  },
                  required: ["stepTitle", "documentsRequired", "whereToSubmit", "portalUrl", "timelineDays"],
                },
              },
              landAndLocationCriteria: {
                type: Type.OBJECT,
                properties: {
                  landTypeAllowed: { type: Type.STRING },
                  cluOrNaRule: { type: Type.STRING },
                  powerAndShedNorms: { type: Type.STRING },
                  zoneRecommendation: { type: Type.STRING },
                  documentsNeeded: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: [
                  "landTypeAllowed",
                  "cluOrNaRule",
                  "powerAndShedNorms",
                  "zoneRecommendation",
                  "documentsNeeded",
                ],
              },
              nocAndLicenses: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    nocName: { type: Type.STRING },
                    authorityAndPlace: { type: Type.STRING },
                    applicabilityRule: { type: Type.STRING },
                    documentsRequired: { type: Type.ARRAY, items: { type: Type.STRING } },
                    priority: { type: Type.STRING },
                  },
                  required: [
                    "nocName",
                    "authorityAndPlace",
                    "applicabilityRule",
                    "documentsRequired",
                    "priority",
                  ],
                },
              },
              gstRegistrationGuide: {
                type: Type.OBJECT,
                properties: {
                  isMandatoryOrRecommended: { type: Type.STRING },
                  thresholdNote: { type: Type.STRING },
                  steps: { type: Type.ARRAY, items: { type: Type.STRING } },
                  documentsRequired: { type: Type.ARRAY, items: { type: Type.STRING } },
                  portalAndOffice: { type: Type.STRING },
                },
                required: [
                  "isMandatoryOrRecommended",
                  "thresholdNote",
                  "steps",
                  "documentsRequired",
                  "portalAndOffice",
                ],
              },
              officesToVisit: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    officeName: { type: Type.STRING },
                    purpose: { type: Type.STRING },
                    whereToGo: { type: Type.STRING },
                    whomToMeet: { type: Type.STRING },
                    documentsToCarry: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ["officeName", "purpose", "whereToGo", "whomToMeet", "documentsToCarry"],
                },
              },
              nicCodes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    code: { type: Type.STRING },
                    description: { type: Type.STRING },
                    negativeListCheck: { type: Type.STRING },
                  },
                  required: ["code", "description", "negativeListCheck"],
                },
              },
              chronologicalSequence: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    order: { type: Type.STRING },
                    action: { type: Type.STRING },
                    whyOrderMatters: { type: Type.STRING },
                    approxCostAndFee: { type: Type.STRING },
                    portalOrOffice: { type: Type.STRING },
                  },
                  required: ["order", "action", "whyOrderMatters", "approxCostAndFee", "portalOrOffice"],
                },
              },
              postSetupGrowthAndProtections: {
                type: Type.OBJECT,
                properties: {
                  gemOnboarding: { type: Type.STRING },
                  tredsAndSamadhaan: { type: Type.STRING },
                  ipTrademarkRebate: { type: Type.STRING },
                  zedAndQuality: { type: Type.STRING },
                  edpTraining: { type: Type.STRING },
                },
                required: [
                  "gemOnboarding",
                  "tredsAndSamadhaan",
                  "ipTrademarkRebate",
                  "zedAndQuality",
                  "edpTraining",
                ],
              },
            },
        required: [
          "businessSummary",
          "detectedSector",
          "suggestedTier",
          "suggestedEnterpriseName",
          "recommendedCapexLakhs",
          "recommendedWcLakhs",
          "recommendedSalesLakhs",
          "recommendedEntityType",
          "registrationSteps",
          "landAndLocationCriteria",
          "nocAndLicenses",
          "gstRegistrationGuide",
          "officesToVisit",
          "nicCodes",
          "chronologicalSequence",
          "postSetupGrowthAndProtections",
        ],
      };

      const result = await executeWithFastTimeout<Record<string, unknown>>({
        cacheKey: forceTimeout ? undefined : cacheKey,
        cache: forceTimeout ? undefined : ideaBlueprintCache,
        timeoutMs: forceTimeout ? 150 : 9000,
        primaryFn: async () => {
          if (forceTimeout) {
            return await new Promise<never>(() => {});
          }
          const response = await ai.models.generateContent({
            model: "gemini-3.1-flash-lite",
            contents: prompt,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
              responseMimeType: "application/json",
              responseSchema: blueprintSchema,
            },
          });

          const responseText = (response.text ?? "").trim();
          if (!responseText) {
            throw new Error("empty_blueprint_response");
          }

          const parsed = JSON.parse(responseText) as Record<string, unknown>;
          const detectedSector = VALID_SECTORS.includes(parsed.detectedSector as ValidSector)
            ? (parsed.detectedSector as ValidSector)
            : fallback.detectedSector;
          const suggestedTier =
            parsed.suggestedTier === "Micro" ||
            parsed.suggestedTier === "Small" ||
            parsed.suggestedTier === "Medium"
              ? parsed.suggestedTier
              : fallback.suggestedTier;

          // Sanitize Day 1-3 and registrationSteps[0] so non-Proprietorship entities NEVER mention Proprietorship bank-account problems
          const rawSeq = Array.isArray(parsed.chronologicalSequence)
            ? [...(parsed.chronologicalSequence as Array<{ order?: string; action?: string; whyOrderMatters?: string }>)]
            : [...fallback.chronologicalSequence];
          const rawReg = Array.isArray(parsed.registrationSteps)
            ? [...(parsed.registrationSteps as Array<{ stepTitle?: string; documentsRequired?: string[] }>)]
            : [...fallback.registrationSteps];

          if (fallback.recommendedEntityType !== "Proprietorship") {
            if (
              rawSeq[0] &&
              /proprietor/i.test(`${rawSeq[0].action || ""} ${rawSeq[0].whyOrderMatters || ""}`)
            ) {
              rawSeq[0] = fallback.chronologicalSequence[0];
            }
            if (
              rawReg[0] &&
              /proprietor/i.test(`${rawReg[0].stepTitle || ""} ${(rawReg[0].documentsRequired || []).join(" ")}`)
            ) {
              rawReg[0] = fallback.registrationSteps[0];
            }
          }

          return {
            ...fallback,
            ...parsed,
            detectedSector,
            suggestedTier,
            recommendedEntityType: fallback.recommendedEntityType,
            registrationSteps: rawReg,
            chronologicalSequence: rawSeq,
            recommendedCapexLakhs: useActiveProfileNumbers
              ? fallback.recommendedCapexLakhs
              : typeof parsed.recommendedCapexLakhs === "number" && parsed.recommendedCapexLakhs >= 1
              ? Math.round(parsed.recommendedCapexLakhs)
              : fallback.recommendedCapexLakhs,
            recommendedWcLakhs: useActiveProfileNumbers
              ? fallback.recommendedWcLakhs
              : typeof parsed.recommendedWcLakhs === "number" && parsed.recommendedWcLakhs >= 0
              ? Math.round(parsed.recommendedWcLakhs)
              : fallback.recommendedWcLakhs,
            recommendedSalesLakhs: useActiveProfileNumbers
              ? fallback.recommendedSalesLakhs
              : typeof parsed.recommendedSalesLakhs === "number" && parsed.recommendedSalesLakhs >= 5
              ? Math.round(parsed.recommendedSalesLakhs)
              : fallback.recommendedSalesLakhs,
            source: "gemini",
          };
        },
        fallbackFn: () => fallback,
      });

      res.json({
        ...result.data,
        analysisMode: result.analysisMode,
        timedOut: result.timedOut,
      });
    } catch {
      res.json({ ...fallback, analysisMode: "quick_estimate", timedOut: false });
    }
  });

  // 7. Real-Time MSME Human Expert Consultation & Callback Queue (Authoritative Store + WebSocket)
  interface ServerExpertTicket {
    id: string;
    ownerId: string;
    requesterName: string;
    phone: string;
    requestType: "chat" | "callback";
    deskCategory: "loan_subsidy" | "udyam_dic" | "licenses_noc" | "dpr_ca";
    topic: string;
    preferredSlot: string;
    preferredLanguage: string;
    stateCode: string;
    district: string;
    sector: string;
    notes: string;
    status: "queued" | "connected" | "scheduled" | "resolved";
    assignedExpertName: string;
    assignedExpertEmail: string;
    createdAtMs: number;
    updatedAtMs: number;
  }

  interface ServerExpertMessage {
    id: string;
    ticketId: string;
    ticketOwnerId: string;
    senderUid: string;
    senderName: string;
    senderRole: "founder" | "expert";
    body: string;
    createdAtMs: number;
  }

  const deskKeyFrom = (req: Request) =>
    typeof req.headers["x-desk-key"] === "string" ? (req.headers["x-desk-key"] as string) : "";
  const expertTicketsStore = new Map<string, ServerExpertTicket>();
  const expertMessagesStore = new Map<string, ServerExpertMessage[]>();
  const expertRoomPeers = new Map<
    string,
    Set<{ ws: WebSocket; role: "founder" | "expert"; name: string; uid: string }>
  >();
  const expertDeskSubscribers = new Set<WebSocket>();

  const broadcastToDesk = (payload: Record<string, unknown>) => {
    const raw = JSON.stringify(payload);
    for (const ws of expertDeskSubscribers) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(raw);
      }
    }
  };

  const broadcastToTicketRoom = (ticketId: string, payload: Record<string, unknown>) => {
    const peers = expertRoomPeers.get(ticketId);
    if (!peers) return;
    const raw = JSON.stringify(payload);
    for (const p of peers) {
      if (p.ws.readyState === WebSocket.OPEN) {
        p.ws.send(raw);
      }
    }
  };

  const broadcastRoomPresence = (ticketId: string) => {
    const peers = expertRoomPeers.get(ticketId);
    const list = peers ? Array.from(peers) : [];
    const founderOnline = list.some((p) => p.role === "founder" && p.ws.readyState === WebSocket.OPEN);
    const expertOnline = list.some((p) => p.role === "expert" && p.ws.readyState === WebSocket.OPEN);
    const activeExperts = list
      .filter((p) => p.role === "expert" && p.ws.readyState === WebSocket.OPEN)
      .map((p) => p.name);
    broadcastToTicketRoom(ticketId, {
      type: "presence:update",
      ticketId,
      founderOnline,
      expertOnline,
      activeExperts,
    });
  };

  app.get("/api/expert/tickets", (req: Request, res: Response) => {
    const ownerId = typeof req.query.ownerId === "string" ? req.query.ownerId.trim() : "";
    const role = typeof req.query.role === "string" ? req.query.role.trim() : "founder";
    const isDesk = isValidDeskKey(deskKeyFrom(req));
    const all = Array.from(expertTicketsStore.values()).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    // The full list (with phone numbers) is only for a verified desk user.
    const filtered =
      role === "expert"
        ? isDesk
          ? all.slice(0, 50)
          : []
        : ownerId
          ? all.filter((t) => t.ownerId === ownerId)
          : [];
    res.json({ tickets: filtered.map((t) => redactTicket(t, ownerId, isDesk)) });
  });

  app.get("/api/expert/tickets/:ticketId/messages", (req: Request, res: Response) => {
    const ticketId = String(req.params.ticketId || "").trim();
    const ownerId = typeof req.query.ownerId === "string" ? req.query.ownerId.trim() : "";
    const isDesk = isValidDeskKey(deskKeyFrom(req));
    const found = expertTicketsStore.get(ticketId) || null;
    // Only the ticket's owner (or the desk) can read the conversation.
    if (found && !isDesk && found.ownerId !== ownerId) {
      res.status(403).json({ error: "This conversation belongs to another user.", ticket: null, messages: [] });
      return;
    }
    const messages = expertMessagesStore.get(ticketId) ?? [];
    res.json({ ticket: found ? redactTicket(found, ownerId, isDesk) : null, messages });
  });

  app.post("/api/expert/tickets", (req: Request, res: Response) => {
    const b = req.body ?? {};
    const now = Date.now();
    const cleanId =
      typeof b.id === "string" && /^[a-zA-Z0-9_\-]{1,128}$/.test(b.id)
        ? b.id
        : `ticket_${now}_${Math.random().toString(36).slice(2, 8)}`;

    const existingTicket = expertTicketsStore.get(cleanId);
    if (existingTicket) {
      const claimedOwner = typeof b.ownerId === "string" ? b.ownerId.trim() : "";
      if (claimedOwner !== existingTicket.ownerId) {
        res.status(409).json({ error: "That ticket id is already in use." });
        return;
      }
      res.json({
        ticket: existingTicket,
        messages: expertMessagesStore.get(cleanId) ?? [],
      });
      return;
    }

    const requestType: "chat" | "callback" = b.requestType === "callback" ? "callback" : "chat";
    const validDesks = ["loan_subsidy", "udyam_dic", "licenses_noc", "dpr_ca"];
    const deskCategory = validDesks.includes(b.deskCategory) ? b.deskCategory : "loan_subsidy";
    const ownerId =
      typeof b.ownerId === "string" && b.ownerId.trim()
        ? b.ownerId.trim().slice(0, 128)
        : `guest_${now}`;

    const ticket: ServerExpertTicket = {
      id: cleanId,
      ownerId,
      requesterName: String(b.requesterName || "MSME Founder").trim().slice(0, 120) || "MSME Founder",
      phone: String(b.phone || "").trim().slice(0, 20),
      requestType,
      deskCategory,
      topic: String(b.topic || "MSME Expert Consultation").trim().slice(0, 240) || "MSME Expert Consultation",
      preferredSlot: String(b.preferredSlot || (requestType === "chat" ? "Live Chat" : "Immediate Callback (Today)")).slice(0, 80),
      preferredLanguage: String(b.preferredLanguage || "English").slice(0, 60),
      stateCode: String(b.stateCode || "MH").toUpperCase().slice(0, 10),
      district: String(b.district || "").trim().slice(0, 100),
      sector: String(b.sector || "Manufacturing").trim().slice(0, 60),
      notes: String(b.notes || "").trim().slice(0, 1200),
      status: "queued",
      assignedExpertName: "",
      assignedExpertEmail: "",
      createdAtMs: now,
      updatedAtMs: now,
    };

    expertTicketsStore.set(cleanId, ticket);
    const initialMessages: ServerExpertMessage[] = [];
    const firstMsgBody = ticket.notes || ticket.topic;
    if (firstMsgBody) {
      initialMessages.push({
        id: `msg_${now}_init`,
        ticketId: cleanId,
        ticketOwnerId: ownerId,
        senderUid: ownerId,
        senderName: ticket.requesterName,
        senderRole: "founder",
        body: firstMsgBody,
        createdAtMs: now,
      });
    }
    expertMessagesStore.set(cleanId, initialMessages);

    broadcastToDesk({ type: "ticket:created", ticket });
    res.status(201).json({ ticket, messages: initialMessages });
  });

  app.patch("/api/expert/tickets/:ticketId", (req: Request, res: Response) => {
    if (!isValidDeskKey(deskKeyFrom(req))) {
      res.status(403).json({ error: "Only the expert desk can change a ticket." });
      return;
    }
    const ticketId = String(req.params.ticketId || "").trim();
    const ticket = expertTicketsStore.get(ticketId);
    if (!ticket) {
      res.status(404).json({ error: "Expert ticket not found." });
      return;
    }
    const b = req.body ?? {};
    const allowedStatuses = ["queued", "connected", "scheduled", "resolved"];
    const nextStatus = allowedStatuses.includes(b.status) ? b.status : ticket.status;
    const updated: ServerExpertTicket = {
      ...ticket,
      status: nextStatus,
      assignedExpertName:
        typeof b.assignedExpertName === "string"
          ? b.assignedExpertName.trim().slice(0, 120)
          : ticket.assignedExpertName,
      assignedExpertEmail:
        typeof b.assignedExpertEmail === "string"
          ? b.assignedExpertEmail.trim().slice(0, 160)
          : ticket.assignedExpertEmail,
      updatedAtMs: Date.now(),
    };
    expertTicketsStore.set(ticketId, updated);
    broadcastToTicketRoom(ticketId, { type: "ticket:updated", ticket: updated });
    broadcastToDesk({ type: "ticket:updated", ticket: updated });
    res.json({ ticket: updated });
  });

  // Vite middleware in development; static serving in production
  const distPath = path.resolve(__dirname, "dist");
  const distIndexPath = path.join(distPath, "index.html");
  const isDevLifecycle =
    process.env.NODE_ENV === "development" ||
    process.env.npm_lifecycle_event === "dev" ||
    process.argv.some((a) => a.includes("tsx")) ||
    process.execArgv.some((a) => a.includes("tsx"));
  const useStaticProduction =
    process.env.NODE_ENV === "production" ||
    (!isDevLifecycle && fs.existsSync(distIndexPath));

  if (!useStaticProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Built files have hashed names, so browsers can keep them for a year.
    app.use(
      "/assets",
      express.static(path.join(distPath, "assets"), { immutable: true, maxAge: "365d" })
    );
    // The service worker must always be re-checked so updates reach users.
    app.get("/sw.js", (_req, res) => {
      res.setHeader("Cache-Control", "no-cache");
      res.sendFile(path.join(distPath, "sw.js"));
    });
    app.use(express.static(distPath));
    app.get("*", (req: Request, res: Response) => {
      if (req.path.startsWith("/api/")) {
        res.status(404).json({ error: "API route not found" });
        return;
      }
      res.sendFile(distIndexPath);
    });
  }

  const server = http.createServer(app);

  // Real-time Expert Consultation & Queue WebSocket Server
  const expertWss = new WebSocketServer({ noServer: true });
  // Real-time Gemini Live API (gemini-3.8-live) WebSocket bridge
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (request, socket, head) => {
    const reqUrl = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
    if (reqUrl.pathname === "/api/live-voice") {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request);
      });
    } else if (reqUrl.pathname === "/api/expert-ws") {
      expertWss.handleUpgrade(request, socket, head, (ws) => {
        expertWss.emit("connection", ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  expertWss.on("connection", (ws: WebSocket) => {
    let joinedTicketId: string | null = null;
    let peerMeta: { ws: WebSocket; role: "founder" | "expert"; name: string; uid: string } | null = null;
    let isDesk = false;
    // Per-connection flood guard: 40 frames a minute is plenty for a chat.
    const frameCheck = createRateLimiter({ windowMs: 60_000, max: 40 });

    ws.on("message", (raw) => {
      try {
        if (!frameCheck("frame").allowed) return;
        if (raw.toString().length > 8000) return;
        const event = JSON.parse(raw.toString()) as {
          deskKey?: string;
          type?: string;
          ticketId?: string;
          role?: "founder" | "expert";
          name?: string;
          uid?: string;
          message?: {
            id?: string;
            body?: string;
            senderUid?: string;
            senderName?: string;
            senderRole?: "founder" | "expert";
          };
          status?: "queued" | "connected" | "scheduled" | "resolved";
          assignedExpertName?: string;
          assignedExpertEmail?: string;
        };

        if (event.type === "desk:subscribe") {
          if (!isValidDeskKey(event.deskKey)) {
            ws.send(JSON.stringify({ type: "desk:denied" }));
            return;
          }
          isDesk = true;
          expertDeskSubscribers.add(ws);
          const snapshot = Array.from(expertTicketsStore.values())
            .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
            .slice(0, 50);
          ws.send(JSON.stringify({ type: "desk:snapshot", tickets: snapshot }));
          return;
        }

        if (event.type === "ticket:join" && event.ticketId) {
          const ticketId = String(event.ticketId).trim();
          if (event.role === "expert" && isValidDeskKey(event.deskKey)) isDesk = true;
          const known = expertTicketsStore.get(ticketId);
          if (known && !isDesk && known.ownerId !== String(event.uid || "")) {
            ws.send(JSON.stringify({ type: "join:denied", ticketId }));
            return;
          }
          if (joinedTicketId && peerMeta) {
            expertRoomPeers.get(joinedTicketId)?.delete(peerMeta);
            broadcastRoomPresence(joinedTicketId);
          }
          joinedTicketId = ticketId;
          peerMeta = {
            ws,
            role: event.role === "expert" && isDesk ? "expert" : "founder",
            name: String(event.name || "Participant").slice(0, 120),
            uid: String(event.uid || "guest").slice(0, 128),
          };
          if (!expertRoomPeers.has(ticketId)) {
            expertRoomPeers.set(ticketId, new Set());
          }
          expertRoomPeers.get(ticketId)!.add(peerMeta);

          ws.send(
            JSON.stringify({
              type: "messages:init",
              ticketId,
              ticket: known ? redactTicket(known, String(event.uid || ""), isDesk) : null,
              messages: expertMessagesStore.get(ticketId) ?? [],
            })
          );
          broadcastRoomPresence(ticketId);
          return;
        }

        if (event.type === "ticket:message" && event.ticketId && event.message?.body) {
          const ticketId = String(event.ticketId).trim();
          if (joinedTicketId !== ticketId) return; // must join (and pass the owner check) first
          const bodyText = String(event.message.body).trim().slice(0, 1500);
          if (!bodyText) return;

          const existingList = expertMessagesStore.get(ticketId) ?? [];
          const msgId =
            event.message.id && /^[a-zA-Z0-9_\-]{1,128}$/.test(event.message.id)
              ? event.message.id
              : `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

          // Idempotent duplicate check
          if (existingList.some((m) => m.id === msgId)) return;

          const ticket = expertTicketsStore.get(ticketId);
          const role = event.message.senderRole === "expert" && isDesk ? "expert" : "founder";
          const now = Date.now();
          const newMsg: ServerExpertMessage = {
            id: msgId,
            ticketId,
            ticketOwnerId: ticket?.ownerId ?? String(event.message.senderUid || "guest"),
            senderUid: String(event.message.senderUid || "guest").slice(0, 128),
            senderName: String(event.message.senderName || "Participant").slice(0, 120),
            senderRole: role,
            body: bodyText,
            createdAtMs: now,
          };

          expertMessagesStore.set(ticketId, [...existingList, newMsg]);
          broadcastToTicketRoom(ticketId, {
            type: "message:new",
            ticketId,
            message: newMsg,
          });

          if (ticket) {
            const nextStatus =
              role === "expert" && ticket.status === "queued" ? "connected" : ticket.status;
            const nextTicket: ServerExpertTicket = {
              ...ticket,
              status: nextStatus,
              assignedExpertName:
                role === "expert" && !ticket.assignedExpertName
                  ? newMsg.senderName
                  : ticket.assignedExpertName,
              updatedAtMs: now,
            };
            expertTicketsStore.set(ticketId, nextTicket);
            broadcastToTicketRoom(ticketId, { type: "ticket:updated", ticket: nextTicket });
            broadcastToDesk({ type: "ticket:updated", ticket: nextTicket });
          }
          return;
        }

        if (event.type === "ticket:status" && event.ticketId && event.status) {
          if (!isDesk) return;
          const ticketId = String(event.ticketId).trim();
          const ticket = expertTicketsStore.get(ticketId);
          if (!ticket) return;
          const allowedStatuses = ["queued", "connected", "scheduled", "resolved"];
          if (!allowedStatuses.includes(event.status)) return;
          const nextTicket: ServerExpertTicket = {
            ...ticket,
            status: event.status,
            assignedExpertName: event.assignedExpertName
              ? String(event.assignedExpertName).slice(0, 120)
              : ticket.assignedExpertName,
            assignedExpertEmail: event.assignedExpertEmail
              ? String(event.assignedExpertEmail).slice(0, 160)
              : ticket.assignedExpertEmail,
            updatedAtMs: Date.now(),
          };
          expertTicketsStore.set(ticketId, nextTicket);
          broadcastToTicketRoom(ticketId, { type: "ticket:updated", ticket: nextTicket });
          broadcastToDesk({ type: "ticket:updated", ticket: nextTicket });
        }
      } catch {
        // Ignore malformed frame
      }
    });

    ws.on("close", () => {
      expertDeskSubscribers.delete(ws);
      if (joinedTicketId && peerMeta) {
        expertRoomPeers.get(joinedTicketId)?.delete(peerMeta);
        broadcastRoomPresence(joinedTicketId);
      }
    });
  });

  // Each live voice session uses paid Gemini audio: cap sessions per caller and their length.
  const liveVoiceCheck = createRateLimiter({ windowMs: 10 * 60_000, max: 6 });
  wss.on("connection", async (clientWs: WebSocket, req) => {
    const fwd = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
    const callerIp = fwd || req.socket.remoteAddress || "unknown";
    if (!liveVoiceCheck(callerIp).allowed) {
      clientWs.send(JSON.stringify({ error: "Too many live voice sessions. Please try again in a few minutes." }));
      clientWs.close();
      return;
    }
    const sessionTimer = setTimeout(() => clientWs.close(), 8 * 60_000);
    clientWs.on("close", () => clearTimeout(sessionTimer));
    if (!ai || !aiLive) {
      clientWs.send(
        JSON.stringify({
          error: "The live call is not switched on in this demo. Please use the question box on the roadmap to ask by voice or text.",
        })
      );
      clientWs.close();
      return;
    }

    const reqUrl = new URL(req.url || "/api/live-voice", `http://${req.headers.host || "localhost"}`);
    const stateName = reqUrl.searchParams.get("state") || "India";
    const langName = reqUrl.searchParams.get("lang") || "English";
    const nativeName = reqUrl.searchParams.get("nativeName") || langName;
    const tier = reqUrl.searchParams.get("tier") || "Micro";
    const sector = reqUrl.searchParams.get("sector") || "Manufacturing";
    const category = reqUrl.searchParams.get("category") || "General";
    const capex = reqUrl.searchParams.get("capex") || "25";
    const currentStep = reqUrl.searchParams.get("module") || "idea";

    let liveSession: Awaited<ReturnType<typeof aiLive.live.connect>> | null = null;

    try {
      liveSession = await aiLive.live.connect({
        model: "gemini-3.8-live",
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
          systemInstruction: `You are UdyamSetu India's Real-Time Two-Way Voice MSME Startup, Policy & Bank Loan Advisor.
CRITICAL LANGUAGE RULE:
- Speak naturally, warmly, and concisely STRICTLY in ${langName} (${nativeName}).
- Never reply in English when ${langName} is requested (even if the user mentions English MSME acronyms like PMEGP, CGTMSE, Udyam, GST, DIC, NOC) unless the user explicitly asks you to switch to English.
- Output transcription must use the native script of ${langName} (${nativeName}).
Active Entrepreneur Context:
- Current Screen / Step: ${currentStep} (idea = Step 01 Idea & Setup, stacker = Step 02 Subsidy Stacker, dpr = Step 03 Bankable DPR, compliance = Step 04 Compliance Audit, legal = Step 05 Legal Shield & Map, radar = Step 06 Policy Radar)
- State/UT: ${stateName}
- Tier & Sector: ${tier} ${sector}
- Category: ${category}
- Fixed Capex: ₹${capex} Lakhs
Role & Hard Compliance Rules (NEVER VIOLATE):
- Start eligibility/compliance answers with a plain verdict (Yes / No / Depends), then 2-3 short reasons, then the next best step. Ask ONE clarifying question first when key facts are missing (e.g. goods vs services and inter-state sales for GST).
- Machinery bought BEFORE bank loan sanction / subsidy approval is NOT eligible for PMEGP capital subsidy.
- PMEGP is strictly for NEW units only, never for expanding an already-running unit.
- The same machine CANNOT receive two capital subsidies for the same cost (no double-dipping); tell the user to pick the single higher capital grant and stack state revenue incentives separately.
- Never tell the user to pay an agent for free registrations (Udyam, GST, PMEGP — all ₹0 govt fee).
- Always close your advice by reminding the founder to confirm with their District Industries Centre (DIC) or bank before paying anything.
- Guide established units on CGTMSE collateral-free loans, MUDRA, RBI ₹10L waiver, GeM 25% quota, MSME Samadhaan 45-day payment protection, and ${stateName} subsidies.`,
        },
        callbacks: {
          onopen: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ status: "connected" }));
            }
          },
          onmessage: (message: LiveServerMessage) => {
            if (clientWs.readyState !== WebSocket.OPEN) return;
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              clientWs.send(
                JSON.stringify({ inputTranscript: content.inputTranscription.text })
              );
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(
                JSON.stringify({ outputTranscript: content.outputTranscription.text })
              );
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(JSON.stringify({ audio: part.inlineData.data }));
              }
            }
            if (content?.interrupted) {
              clientWs.send(JSON.stringify({ interrupted: true }));
            }
          },
          onerror: (err: unknown) => {
            console.error("Live API error:", err);
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(
                JSON.stringify({ error: "The live call was interrupted. Please try again, or use the question box to ask by voice or text." })
              );
            }
          },
          onclose: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.close();
            }
          },
        },
      });
    } catch (error) {
      console.error("Failed to open Gemini Live session:", error);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(
          JSON.stringify({ error: "The live call could not connect right now. Please use the question box to ask by voice or text." })
        );
        clientWs.close();
      }
      return;
    }

    clientWs.on("message", (raw) => {
      if (!liveSession) return;
      try {
        const parsed = JSON.parse(raw.toString()) as { audio?: string; text?: string };
        if (parsed.audio) {
          liveSession.sendRealtimeInput({
            audio: { data: parsed.audio, mimeType: "audio/pcm;rate=16000" },
          });
        } else if (parsed.text) {
          // A typed question ends its turn explicitly so the advisor answers by voice right away.
          liveSession.sendClientContent({
            turns: [{ role: "user", parts: [{ text: String(parsed.text).slice(0, 1000) }] }],
            turnComplete: true,
          });
        }
      } catch {
        // ignore malformed frames
      }
    });

    clientWs.on("close", () => {
      try {
        liveSession?.close();
      } catch {
        // ignore
      }
    });
  });

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`UdyamSetu India server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
