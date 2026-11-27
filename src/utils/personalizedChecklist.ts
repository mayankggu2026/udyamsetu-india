import { resolveLanguageSupport } from '../data/languages';
import {
  DEFAULT_SCHEME_RULES,
  getGstThresholdForState,
  SchemeRuleParameters,
} from '../data/schemeRules';
import {
  EnterpriseProfile,
  LanguageCode,
  MsmeSector,
  StatePolicyRecord,
} from '../types/msme';
import { EntityType } from './checklistPdf';
import { DocApprovalStatus, DocIconKey } from './documentStatusMap';
import {
  getChecklistDomainPack,
  getLocalizedChecklistSubmoduleCopy,
  LocalizedItemTemplate,
} from './personalizedChecklistI18n';
import {
  escapeHtml,
  PrintableDocumentPayload,
  printA4HtmlDocument,
} from './printablePdf';

export type ChecklistObligation = 'mandatory' | 'conditional' | 'recommended';

export type ChecklistSectionId =
  | 'identity_kyc'
  | 'business_registration'
  | 'sector_permit'
  | 'credit_subsidy';

export interface PersonalizedChecklistItem {
  id: string;
  docKey?: DocIconKey;
  complianceId?: string;
  sectionId: ChecklistSectionId;
  obligation: ChecklistObligation;
  obligationReason: string;
  title: string;
  issuingAuthority: string;
  portalOrOffice: string;
  portalUrl?: string;
  documentsRequiredToApply: string[];
  feeAndTimeline: string;
  status: DocApprovalStatus;
}

export interface PersonalizedChecklistSection {
  id: ChecklistSectionId;
  numberLabel: string;
  title: string;
  subtitle: string;
  items: PersonalizedChecklistItem[];
}

export interface PersonalizedChecklistCounts {
  total: number;
  mandatoryTotal: number;
  mandatoryIdentity: number;
  mandatoryRegistrations: number;
  mandatoryPermits: number;
  conditionalTotal: number;
  recommendedTotal: number;
  readyCount: number;
  pendingMandatoryCount: number;
}

export interface PersonalizedChecklistReport {
  referenceId: string;
  generatedDate: string;
  stateName: string;
  stateCode: string;
  spcbBoardName: string;
  gstThresholdNote: string;
  isSpecialCategoryGstState: boolean;
  gstMandatoryForUnit: boolean;
  sections: PersonalizedChecklistSection[];
  counts: PersonalizedChecklistCounts;
}

const SPECIAL_CATEGORY_GST_STATES = new Set([
  'AR', 'AS', 'HP', 'JK', 'LA', 'ML', 'MN', 'MZ', 'NL', 'SK', 'TR', 'UK',
]);

const SPCB_BOARD_MAP: Record<string, string> = {
  AP: 'Andhra Pradesh Pollution Control Board (APPCB)',
  AR: 'Arunachal Pradesh State Pollution Control Board (APSPCB)',
  AS: 'Pollution Control Board, Assam (PCBA)',
  BR: 'Bihar State Pollution Control Board (BSPCB)',
  CG: 'Chhattisgarh Environment Conservation Board (CECB)',
  GA: 'Goa State Pollution Control Board (GSPCB)',
  GJ: 'Gujarat Pollution Control Board (GPCB)',
  HR: 'Haryana State Pollution Control Board (HSPCB)',
  HP: 'HP State Pollution Control Board (HPSPCB)',
  JH: 'Jharkhand State Pollution Control Board (JSPCB)',
  KA: 'Karnataka State Pollution Control Board (KSPCB)',
  KL: 'Kerala State Pollution Control Board (KSPCB)',
  MP: 'Madhya Pradesh Pollution Control Board (MPPCB)',
  MH: 'Maharashtra Pollution Control Board (MPCB)',
  MN: 'Manipur Pollution Control Board (MPCB)',
  ML: 'Meghalaya State Pollution Control Board (MSPCB)',
  MZ: 'Mizoram Pollution Control Board (MPCB)',
  NL: 'Nagaland Pollution Control Board (NPCB)',
  OD: 'Odisha State Pollution Control Board (OSPCB)',
  PB: 'Punjab Pollution Control Board (PPCB)',
  RJ: 'Rajasthan State Pollution Control Board (RSPCB)',
  SK: 'Sikkim State Pollution Control Board (SSPCB)',
  TN: 'Tamil Nadu Pollution Control Board (TNPCB)',
  TG: 'Telangana Pollution Control Board (TGPCB)',
  TR: 'Tripura State Pollution Control Board (TSPCB)',
  UP: 'Uttar Pradesh Pollution Control Board (UPPCB)',
  UK: 'Uttarakhand Pollution Control Board (UKPCB)',
  WB: 'West Bengal Pollution Control Board (WBPCB)',
  AN: 'Andaman & Nicobar Pollution Control Committee (ANPCC)',
  CH: 'Chandigarh Pollution Control Committee (CPCC)',
  DN: 'DNH & DD Pollution Control Committee (PCC)',
  DL: 'Delhi Pollution Control Committee (DPCC)',
  JK: 'J&K Pollution Control Committee (JKPCC)',
  LA: 'Ladakh Pollution Control Committee (LPCC)',
  LD: 'Lakshadweep Pollution Control Committee (LPCC)',
  PY: 'Puducherry Pollution Control Committee (PPCC)',
};

export function getStateSpcbName(statePolicy: StatePolicyRecord): string {
  return SPCB_BOARD_MAP[statePolicy.code] || `${statePolicy.name} Pollution Control Board (SPCB)`;
}

function resolveStatus(params: {
  docKey?: DocIconKey;
  complianceId?: string;
  autoApproved?: boolean;
  docStatusMap: Record<string, DocApprovalStatus>;
  checkedIds: Record<string, boolean>;
}): DocApprovalStatus {
  const { docKey, complianceId, autoApproved, docStatusMap, checkedIds } = params;
  if (docKey) {
    const ds = docStatusMap[docKey];
    if (ds === 'approved' || ds === 'submitted' || ds === 'pending') return ds;
  }
  if (complianceId && checkedIds[complianceId]) {
    return 'approved';
  }
  return autoApproved ? 'approved' : 'pending';
}

function applyLocalizedItem(
  base: PersonalizedChecklistItem,
  localized?: LocalizedItemTemplate | null
): PersonalizedChecklistItem {
  if (!localized) return base;
  return {
    ...base,
    title: localized.title,
    obligationReason: localized.obligationReason,
    issuingAuthority: localized.issuingAuthority ?? base.issuingAuthority,
    portalOrOffice: localized.portalOrOffice ?? base.portalOrOffice,
    documentsRequiredToApply: localized.documentsRequiredToApply,
    feeAndTimeline: localized.feeAndTimeline,
  };
}

export function buildPersonalizedChecklist(params: {
  profile: EnterpriseProfile;
  statePolicy: StatePolicyRecord;
  entityType: EntityType;
  language: LanguageCode;
  docStatusMap?: Record<string, DocApprovalStatus>;
  checkedIds?: Record<string, boolean>;
  schemeRules?: SchemeRuleParameters;
}): PersonalizedChecklistReport {
  const {
    profile,
    statePolicy,
    entityType,
    language,
    docStatusMap = {},
    checkedIds = {},
    schemeRules = DEFAULT_SCHEME_RULES,
  } = params;

  const pack = getChecklistDomainPack(language);
  const spcbBoardName = getStateSpcbName(statePolicy);
  const gstInfo = getGstThresholdForState(statePolicy.code, schemeRules);
  const isSpecialGst = gstInfo.isSpecialState;
  const isServiceOrTrade =
    profile.sector === 'Services' ||
    profile.sector === 'IT & Electronics' ||
    profile.sector === 'Trading / Retail';
  const gstGoodsThreshold = gstInfo.goodsLakhs;
  const gstServiceThreshold = gstInfo.servicesLakhs;
  const applicableThreshold = isServiceOrTrade ? gstServiceThreshold : gstGoodsThreshold;
  const gstMandatoryByTurnover = profile.projectedYear1SalesLakhs >= applicableThreshold;
  const gstHasExisting = Boolean(profile.existingGstin?.trim());
  const gstMandatoryForUnit = gstMandatoryByTurnover || profile.fixedCapexLakhs >= 10 || gstHasExisting;

  const gstThresholdNote = pack
    ? pack.gstThresholdNote({
        stateName: statePolicy.name,
        isServiceOrTrade,
        threshold: applicableThreshold,
        salesLakhs: profile.projectedYear1SalesLakhs,
        capexLakhs: profile.fixedCapexLakhs,
        mandatoryByTurnover: gstMandatoryByTurnover,
      })
    : `${statePolicy.name} statutory threshold for ${
        isServiceOrTrade ? 'Services/Trade' : 'Goods Manufacturing'
      } is ₹${applicableThreshold}L/year. With ₹${profile.projectedYear1SalesLakhs}L Year-1 sales & ₹${profile.fixedCapexLakhs}L capex, GSTIN is ${
        gstMandatoryByTurnover
          ? 'statutorily mandatory by turnover'
          : 'strongly required for State SGST reimbursement & ITC on machinery invoices'
      }.`;

  // ---------------------------------------------------------------------------
  // SECTION 1: MANDATORY IDENTITY & PROMOTER KYC PROOFS
  // ---------------------------------------------------------------------------
  const isPowerSector = profile.sector === 'Manufacturing' || profile.sector === 'Agri & Food Processing';

  const premisesBase: PersonalizedChecklistItem = {
    id: 'id-premises-proof',
    docKey: 'placeProof',
    sectionId: 'identity_kyc',
    obligation: 'mandatory',
    obligationReason:
      profile.zone === 'Industrial Park'
        ? `Mandatory to claim ${statePolicy.landShedRebatePercent}% land rebate & ${statePolicy.stampDutyExemptionPercent}% stamp duty waiver at ${statePolicy.industrialParkName}`
        : profile.zone === 'Rural'
        ? 'Mandatory to verify Rural Zone location (unlocks higher 25%–35% PMEGP rural subsidy & Rural CIS)'
        : `Mandatory commercial address proof for ${statePolicy.name} Shop Act, GSTIN & Udyam`,
    title:
      profile.zone === 'Industrial Park'
        ? `${statePolicy.industrialParkName} Allotment / Lease Letter`
        : profile.zone === 'Rural'
        ? 'Registered Land/Shop Lease (5–7 Yr) + Rural Area Certificate'
        : 'Registered Shop/Factory Rent Agreement (with Landlord NOC) or Sale Deed',
    issuingAuthority:
      profile.zone === 'Industrial Park'
        ? statePolicy.nodalAgency
        : profile.zone === 'Rural'
        ? 'Sub-Registrar / Tehsildar / Gram Panchayat'
        : 'Sub-Registrar / Property Owner',
    portalOrOffice:
      profile.zone === 'Industrial Park'
        ? statePolicy.nodalPortal
        : 'Local Sub-Registrar Office / Tehsil',
    portalUrl: profile.zone === 'Industrial Park' ? statePolicy.nodalPortal : undefined,
    documentsRequiredToApply: ['Ownership deed or 5–7 yr Rent Agreement', 'Owner Aadhaar & NOC', 'Latest Utility Bill'],
    feeAndTimeline: `Stamp duty (${statePolicy.stampDutyExemptionPercent}% exemption eligible)`,
    status: resolveStatus({ docKey: 'placeProof', docStatusMap, checkedIds }),
  };

  const localizedPremises = pack
    ? profile.zone === 'Industrial Park'
      ? pack.items.premisesIndustrial(statePolicy)
      : profile.zone === 'Rural'
      ? pack.items.premisesRural(statePolicy)
      : pack.items.premisesUrban(statePolicy)
    : null;

  const identityItems: PersonalizedChecklistItem[] = [
    applyLocalizedItem(
      {
        id: 'id-aadhaar-otp',
        docKey: 'aadhaar',
        sectionId: 'identity_kyc',
        obligation: 'mandatory',
        obligationReason: `Mandatory across ${statePolicy.name} & Central portals for Aadhaar e-Sign, Udyam & PFMS DBT`,
        title: 'Promoter Aadhaar Card (Active Mobile-Linked OTP)',
        issuingAuthority: 'UIDAI',
        portalOrOffice: 'Nearest Aadhaar Seva Kendra / CSC / myAadhaar Portal',
        portalUrl: 'https://myaadhaar.uidai.gov.in/',
        documentsRequiredToApply: ['Original Aadhaar', 'Active mobile number linked for OTP verification'],
        feeAndTimeline: 'Free (Mobile link ₹50 · 2–5 days)',
        status: resolveStatus({ docKey: 'aadhaar', docStatusMap, checkedIds }),
      },
      pack?.items.aadhaar
    ),
    applyLocalizedItem(
      {
        id: 'id-pan-photos',
        docKey: 'pan',
        sectionId: 'identity_kyc',
        obligation: 'mandatory',
        obligationReason: `Mandatory for Udyam PAN validation, current bank account & CIBIL check (${entityType})`,
        title: `${
          entityType === 'Proprietorship'
            ? 'Promoter PAN Card + 4 Passport Photos'
            : 'All Partners / Directors PAN Cards + 4 Photos'
        }`,
        issuingAuthority: 'Income Tax Department (NSDL / UTIITSL)',
        portalOrOffice: 'Protean NSDL / UTIITSL / Local CSC',
        portalUrl: 'https://www.onlineservices.nsdl.com/',
        documentsRequiredToApply: ['Aadhaar Card', 'DOB Proof', '4 recent color passport photographs'],
        feeAndTimeline: '₹107 Govt Fee (e-PAN within 48 hrs)',
        status: resolveStatus({ docKey: 'pan', docStatusMap, checkedIds }),
      },
      pack ? (entityType === 'Proprietorship' ? pack.items.panSingle : pack.items.panMulti) : null
    ),
    applyLocalizedItem(
      {
        id: 'id-bank-npci',
        docKey: 'bankPassbook',
        complianceId: 'npci-aadhaar',
        sectionId: 'identity_kyc',
        obligation: 'mandatory',
        obligationReason: `Mandatory for ${statePolicy.name} CIS / PMEGP DBT disbursement & Term Loan sanction`,
        title: 'NPCI-Aadhaar Linked Bank Account, Passbook & Cancelled Cheque',
        issuingAuthority: 'Scheduled Commercial / Gramin Bank Branch',
        portalOrOffice: 'Bank Branch Desk (submit NPCI DBT Mapper)',
        documentsRequiredToApply: ['Aadhaar & PAN copy', '2 Photos', 'Udyam Cert (for Business Current Account)'],
        feeAndTimeline: 'Zero DBT fee · Same-day NPCI seeding',
        status: resolveStatus({ docKey: 'bankPassbook', complianceId: 'npci-aadhaar', docStatusMap, checkedIds }),
      },
      pack?.items.bankNpCI
    ),
    applyLocalizedItem(premisesBase, localizedPremises),
    applyLocalizedItem(
      {
        id: 'id-electricity-bill',
        docKey: 'electricityBill',
        sectionId: 'identity_kyc',
        obligation: isPowerSector ? 'mandatory' : 'recommended',
        obligationReason: isPowerSector
          ? `Mandatory address & commercial power proof for ${
              statePolicy.powerSubsidyPerUnitInr > 0 ? `₹${statePolicy.powerSubsidyPerUnitInr}/unit` : ''
            } power tariff subsidy & SPCB CTE`
          : `Supports Udyam/GSTIN premise geo-verification in ${statePolicy.name}`,
        title: 'Premises Electricity Bill (< 2 Months Old) / 3-Phase Power Sanction',
        issuingAuthority: `${statePolicy.name} State DISCOM`,
        portalOrOffice: 'Local DISCOM Subdivision / Online Portal',
        documentsRequiredToApply: ['Premises Lease/Deed', 'Consumer CA Number / Load Requirement kW'],
        feeAndTimeline: '₹0 (existing bill) / 7–15 days new load',
        status: resolveStatus({ docKey: 'electricityBill', docStatusMap, checkedIds }),
      },
      pack ? pack.items.electricity(statePolicy, isPowerSector) : null
    ),
  ];

  // Category / Social Quota Proof
  if (profile.category !== 'General') {
    const enCatLabels: Record<string, { title: string; authority: string; docs: string[] }> = {
      SC: {
        title: 'Valid Scheduled Caste (SC) Certificate (Digital Barcoded)',
        authority: 'Tehsildar / SDO / Revenue Department',
        docs: ['Aadhaar Card', 'Ration Card / Parent Caste Proof', 'Ward/Gram Pradhan Verification'],
      },
      ST: {
        title: 'Valid Scheduled Tribe (ST) Certificate (Digital Barcoded)',
        authority: 'Tehsildar / SDO / Tribal Welfare Dept',
        docs: ['Aadhaar Card', 'Family Lineage / Land Record', 'Local Revenue Verification'],
      },
      OBC: {
        title: 'Valid OBC / Non-Creamy Layer Certificate',
        authority: 'Tehsildar / SDO / District e-District',
        docs: ['Aadhaar Card', 'Income Proof', 'Self-Declaration'],
      },
      'Women-Owned (>=51%)': {
        title: 'Women Ownership Proof (≥51% Equity & Controlling Stake)',
        authority: 'Proprietorship Bank Mandate / CA Certificate',
        docs: ['Woman Promoter Aadhaar + PAN', 'Udyam Ownership % Split', 'Partnership/Shareholding Deed (if non-prop)'],
      },
      'Divyangjan (PwD)': {
        title: 'UDID Card / Govt Disability Certificate (≥40%)',
        authority: 'Chief Medical Officer (CMO) / Swavlamban Portal',
        docs: ['Aadhaar Card', 'Medical Board Assessment', 'Passport Photo'],
      },
      'Ex-Servicemen': {
        title: 'Ex-Servicemen Discharge Book & Zila Sainik Board ID',
        authority: 'Zila Sainik Welfare Board / Kendriya Sainik Board',
        docs: ['Discharge Certificate / PPO', 'Service Identity Card', 'Aadhaar'],
      },
      Minorities: {
        title: 'Minority Community Certificate / State Verification',
        authority: 'Tehsildar / State Minority Welfare Dept',
        docs: ['Aadhaar Card', 'Self-Declaration Affidavit', 'Address Proof'],
      },
      'SHG / FPO / Cooperative': {
        title: 'SHG / FPO / Cooperative Group Resolution & Member Aadhaar List',
        authority: 'NABARD / NRLM / Registrar of Cooperatives',
        docs: ['Bylaws & Reg Certificate', 'All Office-Bearers Aadhaar/PAN', 'Loan Authorization Resolution'],
      },
    };
    const catCfg = (pack?.items.categories[profile.category] ?? enCatLabels[profile.category]) || enCatLabels.OBC;
    identityItems.push({
      id: 'id-category-proof',
      docKey: 'categoryCert',
      sectionId: 'identity_kyc',
      obligation: 'mandatory',
      obligationReason: pack
        ? pack.items.categoryReason(profile.category, statePolicy.womenScStTopUpPercent)
        : `Mandatory to claim ${profile.category} elevated subsidy (+${statePolicy.womenScStTopUpPercent}% state top-up / PMEGP 25%–35% / GeM quota)`,
      title: catCfg.title,
      issuingAuthority: catCfg.authority,
      portalOrOffice: `${statePolicy.name} ${pack ? pack.items.categoryPortalSuffix : 'e-District / Tehsil Office'}`,
      documentsRequiredToApply: catCfg.docs,
      feeAndTimeline: pack ? pack.items.categoryFeeTime : '₹0–₹30 Govt e-District fee · 7–15 days',
      status: resolveStatus({ docKey: 'categoryCert', docStatusMap, checkedIds }),
    });
  }

  // ---------------------------------------------------------------------------
  // SECTION 2: MANDATORY BUSINESS REGISTRATIONS (ENTITY + STATE + CENTRAL)
  // ---------------------------------------------------------------------------
  const registrationItems: PersonalizedChecklistItem[] = [];

  if (entityType === 'Proprietorship') {
    registrationItems.push(
      applyLocalizedItem(
        {
          id: 'reg-entity-prop',
          sectionId: 'business_registration',
          obligation: 'recommended',
          obligationReason: 'Standard sole proprietor proof to open Business Current Account at Bank',
          title: 'Sole Proprietorship Declaration + Firm Rubber Stamp',
          issuingAuthority: 'Self-Signed on Business Letterhead (validated by Udyam/Shop Act)',
          portalOrOffice: 'Bank Current Account Opening Desk',
          documentsRequiredToApply: ['Promoter Aadhaar & PAN', 'Udyam Registration OR Shop Act License'],
          feeAndTimeline: '₹0 Govt Fee (Stamp ₹150–₹250) · Same day',
          status: resolveStatus({ docKey: 'udyam', docStatusMap, checkedIds }),
        },
        pack?.items.entityProp
      )
    );
  } else if (entityType === 'Partnership Firm') {
    registrationItems.push(
      applyLocalizedItem(
        {
          id: 'reg-entity-partnership',
          sectionId: 'business_registration',
          obligation: 'mandatory',
          obligationReason: 'Mandatory under Indian Partnership Act for Partnership PAN, Current A/c & CGTMSE bank loan',
          title: 'Registered Partnership Deed & Separate Firm PAN Card',
          issuingAuthority: `${statePolicy.name} Registrar of Firms (RoF) & NSDL`,
          portalOrOffice: `${statePolicy.name} Inspector General of Registration / Sub-Registrar`,
          documentsRequiredToApply: [
            'Draft Deed on Stamp Paper signed by all partners',
            'Capital & profit-sharing ratio',
            'Partner Borrowing Authority clause',
          ],
          feeAndTimeline: 'State Stamp Duty + ₹1,000 RoF fee · 7–14 days',
          status: 'pending',
        },
        pack ? pack.items.entityPartnership(statePolicy.name) : null
      )
    );
  } else if (entityType === 'LLP') {
    registrationItems.push(
      applyLocalizedItem(
        {
          id: 'reg-entity-llp',
          sectionId: 'business_registration',
          obligation: 'mandatory',
          obligationReason: 'Mandatory MCA statutory constitution before LLP Bank Account, Udyam & Term Loan',
          title: 'MCA LLP Certificate of Incorporation (COI), LLP Agreement (Form 3) & DPIN',
          issuingAuthority: 'Ministry of Corporate Affairs (MCA V3 Portal)',
          portalOrOffice: 'mca.gov.in (FiLLiP + Form 3)',
          portalUrl: 'https://www.mca.gov.in/',
          documentsRequiredToApply: [
            'Designated Partners Aadhaar, PAN & DSC',
            'Registered Office NOC & Utility Bill',
            'LLP Agreement stamped within 30 days',
          ],
          feeAndTimeline: '₹500–₹2,000 MCA fee (+ stamp duty) · 5–10 days',
          status: 'pending',
        },
        pack?.items.entityLlp
      )
    );
  } else if (entityType === 'Private Limited Company' || entityType === 'One Person Company (OPC)') {
    registrationItems.push(
      applyLocalizedItem(
        {
          id: 'reg-entity-company',
          sectionId: 'business_registration',
          obligation: 'mandatory',
          obligationReason: `Mandatory MCA corporate charter for ${entityType} bank borrowing, equity & DIPP Startup recognition`,
          title: `${entityType} MCA COI, MOA, AOA, Company PAN/TAN & Board Resolution`,
          issuingAuthority: 'Ministry of Corporate Affairs (Registrar of Companies - RoC)',
          portalOrOffice: 'mca.gov.in (SPICe+ Integrated Form)',
          portalUrl: 'https://www.mca.gov.in/',
          documentsRequiredToApply: [
            'Directors/Nominee Aadhaar, PAN & Class-3 DSC',
            'DIN allotment',
            'Board Borrowing Resolution + CA-certified Shareholding Pattern',
          ],
          feeAndTimeline: 'MCA SPICe+ filing (Zero fee <= ₹15L auth capital) · 5–10 days',
          status: 'pending',
        },
        pack ? pack.items.entityCompany(entityType) : null
      )
    );
  } else {
    registrationItems.push(
      applyLocalizedItem(
        {
          id: 'reg-entity-coop',
          sectionId: 'business_registration',
          obligation: 'mandatory',
          obligationReason: 'Mandatory legal registration for FPO/SHG/Cooperative credit linkage (PMFME / SFAC / NABARD)',
          title: 'SHG / FPO / Cooperative Registration Certificate, Bye-Laws & Committee Resolution',
          issuingAuthority: 'Registrar of Cooperative Societies / RoC (FPO) / SRLM',
          portalOrOffice: `District Cooperative Office / ${statePolicy.name} Rural Livelihood Mission`,
          documentsRequiredToApply: [
            'Registered Bye-Laws',
            'Member Roster (min 10–15 members)',
            'Managing Committee Resolution authorizing loan & subsidy',
          ],
          feeAndTimeline: '₹500–₹1,500 · 10–21 days',
          status: 'pending',
        },
        pack ? pack.items.entityCoop(statePolicy.name) : null
      )
    );
  }

  // 2B. Free Udyam Registration
  registrationItems.push(
    applyLocalizedItem(
      {
        id: 'reg-udyam',
        docKey: 'udyam',
        complianceId: 'udyam',
        sectionId: 'business_registration',
        obligation: 'mandatory',
        obligationReason: `Mandatory baseline MSME identity across ${statePolicy.name} & all Central/RBI collateral-free schemes`,
        title: 'Udyam MSME Registration Certificate (100% Free Govt Portal)',
        issuingAuthority: 'Ministry of MSME, Govt of India',
        portalOrOffice: 'udyamregistration.gov.in (or District DIC / CSC Helpdesk)',
        portalUrl: 'https://udyamregistration.gov.in/',
        documentsRequiredToApply: [
          'Aadhaar + Mobile OTP',
          'PAN Card',
          'Bank Account IFSC',
          `NIC 5-digit Code for ${profile.sector}`,
        ],
        feeAndTimeline: '₹0 (Strictly Free) · Instant online certificate',
        status: resolveStatus({
          docKey: 'udyam',
          complianceId: 'udyam',
          autoApproved: Boolean(profile.existingUdyamNumber?.trim()),
          docStatusMap,
          checkedIds,
        }),
      },
      pack ? pack.items.udyam(statePolicy.name, profile.sector) : null
    )
  );

  // 2C. State Single-Window / DIC Registration
  registrationItems.push(
    applyLocalizedItem(
      {
        id: 'reg-state-dic',
        sectionId: 'business_registration',
        obligation: 'mandatory',
        obligationReason: `Mandatory to lock ${statePolicy.name} CIS (${statePolicy.cisPercentGeneral}%–${statePolicy.cisPercentSpecial}%), ${statePolicy.interestSubsidyPercent}% interest subsidy & SGST incentives`,
        title: `${statePolicy.name} Single-Window / DIC Acknowledgement (${statePolicy.policyName})`,
        issuingAuthority: statePolicy.nodalAgency,
        portalOrOffice: `${statePolicy.nodalPortal} · District Industries Centre (${profile.district || statePolicy.name})`,
        portalUrl: statePolicy.nodalPortal,
        documentsRequiredToApply: [
          'Udyam Certificate',
          'Premises Lease / Allotment Proof',
          'DPR Summary & Capex Estimate',
        ],
        feeAndTimeline: 'Nominal portal fee (₹0–₹1,000) · 3–7 days acknowledgement',
        status: 'pending',
      },
      pack ? pack.items.stateDic(statePolicy, profile.district || statePolicy.name) : null
    )
  );

  // 2D. Shops & Establishment Act / Local Municipal License
  const shopBase: PersonalizedChecklistItem = {
    id: 'reg-shop-act',
    docKey: 'shopAct',
    complianceId: 'sector-license',
    sectionId: 'business_registration',
    obligation: 'mandatory',
    obligationReason: `Mandatory state labor & municipal premise registration within 30 days of starting operations in ${statePolicy.name}`,
    title:
      profile.zone === 'Rural'
        ? `Gram Panchayat NOC / ${statePolicy.name} Shops & Establishment Registration`
        : `${statePolicy.name} Shops & Establishment Act (Gumasta / Labour Dept) + ULB Trade License`,
    issuingAuthority:
      profile.zone === 'Rural'
        ? 'Gram Panchayat / Block Office'
        : `${statePolicy.name} Labour Department & Municipal Corporation`,
    portalOrOffice: `${statePolicy.nodalPortal} / Local Municipal Office`,
    portalUrl: statePolicy.nodalPortal,
    documentsRequiredToApply: [
      'Promoter Photo, Aadhaar & PAN',
      'Shop/Unit Rent Agreement or Ownership Proof',
      'Unit Photograph with Signboard',
    ],
    feeAndTimeline: '₹100–₹1,500 (varies by staff count/ULB) · 3–10 days',
    status: resolveStatus({ docKey: 'shopAct', complianceId: 'sector-license', docStatusMap, checkedIds }),
  };
  registrationItems.push(
    applyLocalizedItem(
      shopBase,
      pack ? (profile.zone === 'Rural' ? pack.items.shopActRural(statePolicy) : pack.items.shopActUrban(statePolicy)) : null
    )
  );

  // 2E. GSTIN Registration
  registrationItems.push(
    applyLocalizedItem(
      {
        id: 'reg-gstin',
        docKey: 'gstin',
        complianceId: 'gstin',
        sectionId: 'business_registration',
        obligation: gstMandatoryForUnit ? 'mandatory' : 'conditional',
        obligationReason: gstThresholdNote,
        title: 'GST Registration Certificate (GSTIN — Goods & Services Tax)',
        issuingAuthority: 'GSTN (CBIC / State Commercial Taxes Dept)',
        portalOrOffice: 'gst.gov.in',
        portalUrl: 'https://www.gst.gov.in/',
        documentsRequiredToApply: [
          'Promoter PAN & Aadhaar e-Sign',
          'Premises Rent Deed + Landlord NOC + Electricity Bill',
          'Bank Cancelled Cheque',
        ],
        feeAndTimeline: '₹0 Govt Portal Fee · 3–7 working days (ARN tracking)',
        status: resolveStatus({
          docKey: 'gstin',
          complianceId: 'gstin',
          autoApproved: Boolean(profile.existingGstin?.trim()),
          docStatusMap,
          checkedIds,
        }),
      },
      pack ? pack.items.gstin(gstThresholdNote) : null
    )
  );

  // ---------------------------------------------------------------------------
  // SECTION 3: MANDATORY STATE & SECTOR-SPECIFIC PERMITS / NOCs
  // ---------------------------------------------------------------------------
  const permitItems: PersonalizedChecklistItem[] = [];

  const highPollutingOrManufacturingSectors: MsmeSector[] = [
    'Manufacturing',
    'Agri & Food Processing',
    'Textiles & Apparel',
    'EV & Green Energy',
  ];
  const needsSpcbMandatory = highPollutingOrManufacturingSectors.includes(profile.sector);

  permitItems.push(
    applyLocalizedItem(
      {
        id: 'permit-spcb',
        docKey: 'spcb',
        complianceId: 'pollution-noc',
        sectionId: 'sector_permit',
        obligation: needsSpcbMandatory ? 'mandatory' : 'conditional',
        obligationReason: needsSpcbMandatory
          ? `Mandatory in ${statePolicy.name} (${spcbBoardName}) before factory commissioning or subsidy release for ${profile.sector}`
          : 'Exempt/White-Category intimation only unless generating trade effluent or DG set emissions',
        title: `${spcbBoardName} — Consent to Establish (CTE) / White Category Certificate`,
        issuingAuthority: spcbBoardName,
        portalOrOffice: `OCMMS Portal / ${statePolicy.nodalPortal}`,
        portalUrl: statePolicy.nodalPortal,
        documentsRequiredToApply: [
          'Site Layout Plan & Distance Certificate',
          'Manufacturing Process Flowchart & Waste/Effluent Plan',
          'Premises Ownership/Lease Deed & Udyam',
        ],
        feeAndTimeline: '₹500–₹5,000 (Micro White-category minimal fee) · 15–30 days',
        status: resolveStatus({ docKey: 'spcb', complianceId: 'pollution-noc', docStatusMap, checkedIds }),
      },
      pack ? pack.items.spcb(spcbBoardName, statePolicy.name, profile.sector, needsSpcbMandatory) : null
    )
  );

  const smallFoodSales = profile.projectedYear1SalesLakhs <= 12;

  const sectorPermitBuilders: Record<MsmeSector, () => PersonalizedChecklistItem[]> = {
    'Agri & Food Processing': () => [
      applyLocalizedItem(
        {
          id: 'sec-fssai',
          docKey: 'fssai',
          complianceId: 'sector-license',
          sectionId: 'sector_permit',
          obligation: 'mandatory',
          obligationReason: '100% Mandatory legal license before selling any food/agri product or claiming 35% PMFME subsidy',
          title: smallFoodSales
            ? 'FSSAI Basic Food Registration (Turnover ≤ ₹12L/yr)'
            : 'FSSAI State Food License (Turnover > ₹12L/yr)',
          issuingAuthority: `Food Safety and Standards Authority of India (${statePolicy.name} FDA)`,
          portalOrOffice: 'foscos.fssai.gov.in (FoSCoS)',
          portalUrl: 'https://foscos.fssai.gov.in/',
          documentsRequiredToApply: [
            'Promoter Aadhaar + Photo',
            'Kitchen/Processing Unit Layout & Water Test Report (for State License)',
            'Food Category List & Premises NOC',
          ],
          feeAndTimeline: smallFoodSales ? '₹100/yr · 7 days' : '₹2,000–₹5,000/yr · 15–30 days',
          status: resolveStatus({ docKey: 'fssai', complianceId: 'sector-license', docStatusMap, checkedIds }),
        },
        pack ? pack.items.fssai(statePolicy.name, smallFoodSales) : null
      ),
      applyLocalizedItem(
        {
          id: 'sec-pmfme-odop',
          sectionId: 'sector_permit',
          obligation: 'recommended',
          obligationReason: `Required if applying for 35% PMFME credit-linked subsidy (up to ₹10L) in ${profile.district || statePolicy.name}`,
          title: 'ODOP Product Verification & Legal Metrology (Packaged Commodity) Weight Registration',
          issuingAuthority: `${statePolicy.name} Horticulture/Food Dept & Legal Metrology`,
          portalOrOffice: 'pmfme.mofpi.gov.in & State Legal Metrology Desk',
          portalUrl: 'https://pmfme.mofpi.gov.in/',
          documentsRequiredToApply: ['Product Label Mockup with Net Weight & MRP', 'Weighing Scale Calibration Receipt'],
          feeAndTimeline: '₹500–₹1,000 · 7–15 days',
          status: 'pending',
        },
        pack ? pack.items.pmfmeOdop(statePolicy.name, profile.district || statePolicy.name) : null
      ),
    ],
    Manufacturing: () => [
      applyLocalizedItem(
        {
          id: 'sec-factory-power',
          sectionId: 'sector_permit',
          obligation: 'mandatory',
          obligationReason: `Mandatory industrial safety & 3-phase power clearance before ${statePolicy.name} power subsidy activation`,
          title: 'Factory Registration / Electrical Inspector Safety & 3-Phase Load Feasibility',
          issuingAuthority: `${statePolicy.name} Directorate of Industrial Safety & DISCOM`,
          portalOrOffice: `${statePolicy.nodalPortal} / District Labour & Electricity Office`,
          portalUrl: statePolicy.nodalPortal,
          documentsRequiredToApply: [
            'Connected kW Motor Load List',
            'Machine Safety Floor Layout Plan',
            'Fire Extinguisher / Basic Fire NOC',
          ],
          feeAndTimeline: '₹500–₹3,000 · 15–21 days',
          status: 'pending',
        },
        pack ? pack.items.factoryPower(statePolicy.name) : null
      ),
    ],
    'Textiles & Apparel': () => [
      applyLocalizedItem(
        {
          id: 'sec-textile-zed',
          sectionId: 'sector_permit',
          obligation: 'conditional',
          obligationReason: 'Mandatory ETP/ZLD tie-up if doing dyeing/bleaching; Garment stitching only needs White-category NOC',
          title: 'Dyeing/Processing ETP Tie-Up (if wet processing) + Free MSME ZED Bronze Certificate',
          issuingAuthority: `${spcbBoardName} & Quality Council of India (QCI ZED)`,
          portalOrOffice: 'zed.msme.gov.in',
          portalUrl: 'https://zed.msme.gov.in/',
          documentsRequiredToApply: ['Udyam Certificate', 'Loom/Sewing Machinery Invoice', 'Unit Geo-tagged Photos'],
          feeAndTimeline: 'ZED Bronze 100% subsidized (₹0 net for Micro) · 5–10 days',
          status: 'pending',
        },
        pack ? pack.items.textileZed(spcbBoardName) : null
      ),
    ],
    'EV & Green Energy': () => [
      applyLocalizedItem(
        {
          id: 'sec-ev-bis-epr',
          sectionId: 'sector_permit',
          obligation: 'mandatory',
          obligationReason: 'Mandatory battery/charger safety & CPCB EPR environmental registration before commercial sale',
          title: 'AIS-156 / BIS CRS Component Test Approval & CPCB Battery Waste EPR Registration',
          issuingAuthority: 'BIS / ARAI / ICAT & Central Pollution Control Board (CPCB)',
          portalOrOffice: 'eprbattery.cpcb.gov.in & bis.gov.in',
          portalUrl: 'https://www.bis.gov.in/',
          documentsRequiredToApply: ['Cell/Pack Technical Spec Sheet', 'Testing Lab Accreditation', 'GSTIN & Udyam'],
          feeAndTimeline: 'Variable BIS/EPR portal fees · 20–45 days',
          status: 'pending',
        },
        pack?.items.evBisEpr
      ),
    ],
    'IT & Electronics': () => [
      applyLocalizedItem(
        {
          id: 'sec-it-esdm',
          sectionId: 'sector_permit',
          obligation: 'conditional',
          obligationReason: 'BIS CRS mandatory for electronic hardware manufacturing; Software/SaaS units only require Shop Act & Startup/GeM',
          title: 'BIS Compulsory Registration (Hardware) / GeM SaaS & MSME IPR Filing',
          issuingAuthority: 'BIS / DPIIT Startup India / GeM Portal',
          portalOrOffice: 'gem.gov.in & ipindia.gov.in',
          portalUrl: 'https://gem.gov.in/',
          documentsRequiredToApply: ['Udyam + PAN', 'IT Product/Service Catalog', 'Cancelled Cheque'],
          feeAndTimeline: 'GeM ₹0 · Startup India ₹0 · 2–7 days',
          status: 'pending',
        },
        pack?.items.itEsdm
      ),
    ],
    'Handicrafts & Khadi': () => [
      applyLocalizedItem(
        {
          id: 'sec-artisan-id',
          sectionId: 'sector_permit',
          obligation: 'mandatory',
          obligationReason: 'Mandatory artisan identity for PM Vishwakarma 5% loan, ₹15k toolkit voucher & KVIC rebates',
          title: 'PM Vishwakarma / Pehchan Artisan Card & Craft Cluster Certificate',
          issuingAuthority: 'Ministry of MSME / O/o Development Commissioner (Handicrafts)',
          portalOrOffice: 'pmvishwakarma.gov.in & Nearest CSC Center',
          portalUrl: 'https://pmvishwakarma.gov.in/',
          documentsRequiredToApply: ['Aadhaar Biometric e-KYC at CSC', 'Bank Passbook', 'Traditional Trade Details'],
          feeAndTimeline: '₹0 Free registration at CSC · 7–15 days',
          status: 'pending',
        },
        pack?.items.artisanId
      ),
    ],
    Services: () => [
      applyLocalizedItem(
        {
          id: 'sec-service-gem',
          sectionId: 'sector_permit',
          obligation: 'recommended',
          obligationReason: 'Unlocks 25% mandatory government procurement quota with Zero EMD exemption using Udyam',
          title: 'GeM Service Seller Onboarding & Local Trade Health/Fire Clearance (if clinic/hospitality)',
          issuingAuthority: 'Government e-Marketplace (GeM) & Local ULB',
          portalOrOffice: 'gem.gov.in',
          portalUrl: 'https://gem.gov.in/',
          documentsRequiredToApply: ['Udyam Number', 'Promoter Aadhaar/PAN', 'Service Pricing & SLA Details'],
          feeAndTimeline: '₹0 Portal Fee · Instant verification',
          status: 'pending',
        },
        pack?.items.serviceGem
      ),
    ],
    'Trading / Retail': () => [
      applyLocalizedItem(
        {
          id: 'sec-trade-weights',
          sectionId: 'sector_permit',
          obligation: 'conditional',
          obligationReason: 'Legal Metrology stamping mandatory if selling weighed groceries/retail goods; FSSAI mandatory if selling food items',
          title: 'Legal Metrology Scale Verification & Food/Drug Retail Permit (if applicable)',
          issuingAuthority: `${statePolicy.name} Controller of Legal Metrology / State FDA`,
          portalOrOffice: 'District Weights & Measures Office / foscos.fssai.gov.in',
          portalUrl: 'https://foscos.fssai.gov.in/',
          documentsRequiredToApply: ['Weighing Scale Purchase Bill', 'Shop Act License', 'Premises Proof'],
          feeAndTimeline: '₹200–₹1,000 · 3–7 days',
          status: 'pending',
        },
        pack ? pack.items.tradeWeights(statePolicy.name) : null
      ),
    ],
  };

  permitItems.push(...(sectorPermitBuilders[profile.sector] ?? sectorPermitBuilders.Manufacturing)());

  // ---------------------------------------------------------------------------
  // SECTION 4: BANK CREDIT APPRAISAL & SUBSIDY DOSSIER
  // ---------------------------------------------------------------------------
  const creditItems: PersonalizedChecklistItem[] = [
    applyLocalizedItem(
      {
        id: 'fin-machinery-quote',
        docKey: 'machineryQuote',
        sectionId: 'credit_subsidy',
        obligation: 'mandatory',
        obligationReason: `Mandatory to disburse Term Loan / PMEGP / CIS against itemized GST invoices (matching ₹${profile.fixedCapexLakhs}L Capex)`,
        title: `Original Vendor GST Proforma Quotations (with HSN Codes) matching ₹${profile.fixedCapexLakhs}L Capex`,
        issuingAuthority: 'Machinery / Equipment / Fit-Out Suppliers (GST Registered)',
        portalOrOffice: 'Signed vendor quotation stamped & addressed to your Enterprise',
        documentsRequiredToApply: ['Enterprise Name & Address', 'Exact machine model specs & warranty'],
        feeAndTimeline: '₹0 · 1–3 days from equipment vendors',
        status: resolveStatus({ docKey: 'machineryQuote', docStatusMap, checkedIds }),
      },
      pack ? pack.items.machineryQuote(profile.fixedCapexLakhs) : null
    ),
    applyLocalizedItem(
      {
        id: 'fin-dpr-cibil',
        docKey: 'dprFile',
        complianceId: 'cgtmse-cibil',
        sectionId: 'credit_subsidy',
        obligation: 'mandatory',
        obligationReason: `Mandatory 5-year Bankable DPR, DSCR & CIBIL (≥700) check for JanSamarth / CGTMSE zero-collateral loan`,
        title: '5-Year Bankable DPR (DSCR + Cashflow) & CGTMSE Collateral-Free Cover Note',
        issuingAuthority: 'Lending Bank / JanSamarth / CGTMSE Trust',
        portalOrOffice: 'jansamarth.in & UdyamSetu Module 2 Export',
        portalUrl: 'https://www.jansamarth.in/',
        documentsRequiredToApply: [
          'UdyamSetu Module 2 Bankable DPR Printout',
          '6-Month Bank Statement & Promoter Net Worth Statement',
          'RBI Zero-Collateral Circular Proof (≤ ₹10L)',
        ],
        feeAndTimeline: 'EDP Training Free (KVIC/RSETI) · 7–15 days bank appraisal',
        status: resolveStatus({ docKey: 'dprFile', complianceId: 'cgtmse-cibil', docStatusMap, checkedIds }),
      },
      pack?.items.dprCibil
    ),
  ];

  const sections: PersonalizedChecklistSection[] = [
    {
      id: 'identity_kyc',
      numberLabel: '01',
      title: pack ? pack.sections.identity_kyc.title : 'Mandatory Identity, Promoter & Premises KYC Proofs',
      subtitle: pack
        ? pack.sections.identity_kyc.subtitle(entityType, profile.category, profile.zone)
        : `Tailored for ${entityType} · ${profile.category} · ${profile.zone} Zone`,
      items: identityItems,
    },
    {
      id: 'business_registration',
      numberLabel: '02',
      title: pack ? pack.sections.business_registration.title : 'Mandatory Business & State Registrations',
      subtitle: pack
        ? pack.sections.business_registration.subtitle(statePolicy.name)
        : `${statePolicy.name} Statutory Filings & Central MSME Identity`,
      items: registrationItems,
    },
    {
      id: 'sector_permit',
      numberLabel: '03',
      title: pack ? pack.sections.sector_permit.title : 'Sector-Mandatory Permits & State Pollution NOCs',
      subtitle: pack
        ? pack.sections.sector_permit.subtitle(profile.sector, statePolicy.name)
        : `${profile.sector} clearances enforced in ${statePolicy.name}`,
      items: permitItems,
    },
    {
      id: 'credit_subsidy',
      numberLabel: '04',
      title: pack ? pack.sections.credit_subsidy.title : 'Bank Loan Appraisal & Subsidy Stacking Dossier',
      subtitle: pack
        ? pack.sections.credit_subsidy.subtitle(profile.fixedCapexLakhs, profile.workingCapitalLakhs)
        : `Supporting ₹${profile.fixedCapexLakhs}L Capex + ₹${profile.workingCapitalLakhs}L Working Capital`,
      items: creditItems,
    },
  ];

  const allItems = sections.flatMap((s) => s.items);
  const mandatoryTotal = allItems.filter((i) => i.obligation === 'mandatory').length;
  const mandatoryIdentity = identityItems.filter((i) => i.obligation === 'mandatory').length;
  const mandatoryRegistrations = registrationItems.filter((i) => i.obligation === 'mandatory').length;
  const mandatoryPermits = permitItems.filter((i) => i.obligation === 'mandatory').length;
  const conditionalTotal = allItems.filter((i) => i.obligation === 'conditional').length;
  const recommendedTotal = allItems.filter((i) => i.obligation === 'recommended').length;
  const readyCount = allItems.filter((i) => i.status === 'approved').length;
  const pendingMandatoryCount = allItems.filter(
    (i) => i.obligation === 'mandatory' && i.status !== 'approved'
  ).length;

  const slug = `${statePolicy.code}-${profile.sector.slice(0, 4).toUpperCase().replace(/[^A-Z]/g, '')}`;

  return {
    referenceId: `US-${slug}-${new Date().getFullYear()}`,
    generatedDate: new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    stateName: statePolicy.name,
    stateCode: statePolicy.code,
    spcbBoardName,
    gstThresholdNote,
    isSpecialCategoryGstState: isSpecialGst,
    gstMandatoryForUnit,
    sections,
    counts: {
      total: allItems.length,
      mandatoryTotal,
      mandatoryIdentity,
      mandatoryRegistrations,
      mandatoryPermits,
      conditionalTotal,
      recommendedTotal,
      readyCount,
      pendingMandatoryCount,
    },
  };
}

export function getChecklistSubmoduleCopy(language: LanguageCode) {
  return getLocalizedChecklistSubmoduleCopy(language);
}

export function buildChecklistSpeechText(
  report: PersonalizedChecklistReport,
  profile: EnterpriseProfile,
  entityType: EntityType,
  language: LanguageCode
): string {
  const pack = getChecklistDomainPack(language);
  const mandatoryTitles = report.sections
    .flatMap((s) => s.items)
    .filter((i) => i.obligation === 'mandatory')
    .slice(0, 6)
    .map((i) => i.title);

  if (pack) {
    return pack.speechSummary({
      report,
      sector: profile.sector,
      entityType,
      mandatoryTitles,
    });
  }

  return `Personalized checklist for ${profile.sector} (${entityType}) in ${report.stateName}. Out of ${report.counts.total} total items, ${report.counts.mandatoryTotal} are strictly mandatory (${report.counts.mandatoryIdentity} identity proofs, ${report.counts.mandatoryRegistrations} business registrations, ${report.counts.mandatoryPermits} sector permits). ${report.counts.readyCount} items are ready and ${report.counts.pendingMandatoryCount} mandatory items remain pending. Key mandatory papers include: ${mandatoryTitles.join(', ')}.`;
}

export function buildPersonalizedChecklistPrintablePayload(params: {
  report: PersonalizedChecklistReport;
  profile: EnterpriseProfile;
  statePolicy: StatePolicyRecord;
  entityType: EntityType;
  score: number;
  language?: LanguageCode;
}): PrintableDocumentPayload {
  const { report, profile, statePolicy, entityType, score, language = 'en' } = params;
  const { effective } = resolveLanguageSupport(language);
  const copy = getLocalizedChecklistSubmoduleCopy(language);

  const sectionHtml = report.sections
    .map((section) => {
      const rowsHtml = section.items
        .map((item) => {
          const checkGlyph =
            item.status === 'approved' ? '[✓]' : item.status === 'submitted' ? '[~]' : '[ ]';
          const oblClass =
            item.obligation === 'mandatory'
              ? 'text-red'
              : item.obligation === 'conditional'
              ? 'text-amber'
              : 'text-navy';
          const statusClass =
            item.status === 'approved'
              ? 'text-green'
              : item.status === 'submitted'
              ? 'text-navy'
              : 'text-amber';

          return `
            <div class="checklist-row">
              <div class="checklist-head">
                <span>${escapeHtml(checkGlyph)} ${escapeHtml(item.title)}</span>
                <span class="${oblClass}">${escapeHtml(copy.obligations[item.obligation])} · <span class="${statusClass}">${escapeHtml(copy.statuses[item.status])}</span></span>
              </div>
              <div class="checklist-sub"><strong>${escapeHtml(copy.whyPrefix)}</strong> ${escapeHtml(item.obligationReason)}</div>
              <div class="checklist-meta">
                <div><strong>${escapeHtml(copy.authorityPrefix)}</strong> ${escapeHtml(item.issuingAuthority)} (${escapeHtml(item.portalOrOffice)})</div>
                <div><strong>${escapeHtml(copy.requiredToApplyPrefix)}</strong> ${escapeHtml(item.documentsRequiredToApply.join(', '))}</div>
                <div><strong>${escapeHtml(copy.feePrefix)}</strong> ${escapeHtml(item.feeAndTimeline)}</div>
              </div>
            </div>
          `;
        })
        .join('');

      return `
        <div class="section-box">
          <div class="sec-bar light">${escapeHtml(section.numberLabel)}. ${escapeHtml(section.title)} — <span style="font-weight:500">${escapeHtml(section.subtitle)}</span></div>
          <div class="checklist-table">${rowsHtml}</div>
        </div>
      `;
    })
    .join('');

  const bodyHtml = `
    <div class="meta-card">
      <div class="meta-header">
        <span class="meta-name">${escapeHtml(profile.enterpriseName || 'Proposed MSME Unit')}</span>
        <span class="meta-grade ${report.counts.pendingMandatoryCount > 0 ? 'warn' : ''}">${escapeHtml(String(score))}/100 · ${escapeHtml(String(report.counts.readyCount))}/${escapeHtml(String(report.counts.total))} ${escapeHtml(copy.readySuffix)}</span>
      </div>
      <div class="meta-grid">
        <div><strong>${escapeHtml(copy.promoterCatLabel)}:</strong> ${escapeHtml(profile.promoterName || 'Applicant')} · ${escapeHtml(profile.category)}</div>
        <div><strong>${escapeHtml(copy.stateDistZoneLabel)}:</strong> ${escapeHtml(statePolicy.name)} (${escapeHtml(profile.district || statePolicy.code)}) · ${escapeHtml(profile.zone)}</div>
        <div><strong>${escapeHtml(copy.sectorEntityLabel)}:</strong> ${escapeHtml(profile.sector)} · ${escapeHtml(entityType)}</div>
        <div><strong>${escapeHtml(copy.capexWcSalesLabel)}:</strong> ₹${escapeHtml(profile.fixedCapexLakhs)}L / ₹${escapeHtml(profile.workingCapitalLakhs)}L / ₹${escapeHtml(profile.projectedYear1SalesLakhs)}L</div>
        <div class="full-span"><strong>${escapeHtml(copy.singleWindowSpcbLabel)}:</strong> ${escapeHtml(statePolicy.nodalAgency)} · ${escapeHtml(report.spcbBoardName)}</div>
        <div class="full-span"><strong>${escapeHtml(copy.gstDeterminationLabel)}:</strong> ${escapeHtml(report.gstThresholdNote)}</div>
      </div>
    </div>

    ${sectionHtml}

    <div class="signoff-box">
      <div class="signoff-sigs">
        <div>
          <div><strong>${escapeHtml(copy.signOffPromoter)}</strong> (${escapeHtml(profile.promoterName || 'Authorized Signatory')})</div>
          <div class="sig-line" style="margin-top:26px">${escapeHtml(copy.sigDateLabel)}</div>
        </div>
        <div>
          <div><strong>${escapeHtml(copy.signOffOfficer)}</strong> (${escapeHtml(statePolicy.code)})</div>
          <div class="sig-line" style="margin-top:26px">${escapeHtml(copy.officerStampLabel)}</div>
        </div>
      </div>
    </div>
  `;

  return {
    documentTitle: `UdyamSetu-Checklist-${statePolicy.code}-${report.referenceId}`,
    langAttr: effective.code,
    bannerTitle: copy.printBannerTitle,
    bannerSubtitle: `${statePolicy.name} (${statePolicy.code}) · ${profile.sector} · ${entityType} · ${copy.refLabel}: ${report.referenceId}`,
    bannerMeta: `${copy.dateLabel}: ${report.generatedDate} · ${copy.mandatorySuffix}: ${report.counts.mandatoryTotal} (${report.counts.pendingMandatoryCount} ${copy.statuses.pending}) · ${score}/100`,
    bodyHtml,
    footerLeft: `${copy.footerNotePrefix} · ${report.referenceId} · ${statePolicy.name} (${profile.sector})`,
    footerRight: 'UdyamSetu India',
  };
}

export function downloadPersonalizedChecklistPdf(params: {
  report: PersonalizedChecklistReport;
  profile: EnterpriseProfile;
  statePolicy: StatePolicyRecord;
  entityType: EntityType;
  score: number;
  language?: LanguageCode;
}): void {
  const payload = buildPersonalizedChecklistPrintablePayload(params);
  printA4HtmlDocument(payload);
}
