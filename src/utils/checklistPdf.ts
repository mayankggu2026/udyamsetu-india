import { COMPLIANCE_ITEMS } from '../data/demoPresets';
import { EnterpriseProfile, MsmeSector, StatePolicyRecord } from '../types/msme';
import { escapeHtml, printA4HtmlDocument } from './printablePdf';

export type EntityType =
  | 'Proprietorship'
  | 'Partnership Firm'
  | 'LLP'
  | 'Private Limited Company'
  | 'One Person Company (OPC)'
  | 'SHG / FPO / Cooperative';

export const ENTITY_TYPES: EntityType[] = [
  'Proprietorship',
  'Partnership Firm',
  'LLP',
  'Private Limited Company',
  'One Person Company (OPC)',
  'SHG / FPO / Cooperative',
];

export interface ChecklistDocumentGroup {
  sectionTitle: string;
  items: Array<{
    label: string;
    detail: string;
    status?: 'Verified' | 'Pending' | 'Required';
  }>;
}

const SECTOR_DOCS: Record<MsmeSector, Array<{ label: string; detail: string }>> = {
  'Agri & Food Processing': [
    {
      label: 'FSSAI Basic Registration / State License (FoSCoS)',
      detail: 'Mandatory food business registration via foscos.fssai.gov.in prior to PMFME/bank disbursement.',
    },
    {
      label: 'ODOP / MoFPI Product Alignment & Cold-Chain Spec',
      detail: 'Required for 35% PMFME credit-linked subsidy (up to Rs.10 Lakh) and Agri-Infrastructure support.',
    },
    {
      label: 'CPCB Green/White Category PCB Intimation or CTE',
      detail: 'Effluent/organic waste disposal plan if operating oil mill, dairy, or pulse/grain processing.',
    },
  ],
  Manufacturing: [
    {
      label: 'State PCB Consent to Establish (CTE) / White Exemption',
      detail: 'Verify NIC code under CPCB White/Green/Orange classification via State Single-Window Portal.',
    },
    {
      label: '3-Phase Industrial Power Load Sanction / Feasibility',
      detail: 'Required for State Electricity Duty waiver and Rs./unit power tariff subsidy claims.',
    },
    {
      label: 'GST Proforma Invoices for Plant & Machinery (with HSN)',
      detail: 'Must carry vendor GSTIN, HSN codes, and itemized base + GST breakup matching DPR Fixed Capex.',
    },
  ],
  'Textiles & Apparel': [
    {
      label: 'Textile / Apparel Machinery Quotes & Capacity Chart',
      detail: 'Detailed loom/knitting/stitching machine proforma invoices for CIS and TUFS/State textile incentives.',
    },
    {
      label: 'Dyeing / Processing ETP / ZLD PCB Consent (if applicable)',
      detail: 'Mandatory Zero Liquid Discharge or Common Effluent Treatment tie-up for wet processing; garmenting is usually White/Green.',
    },
    {
      label: 'MSME ZED Bronze & Export/GeM Vendor Registration',
      detail: 'Unlocks CGTMSE fee concession and priority weightage in government uniform/textile tenders.',
    },
  ],
  'EV & Green Energy': [
    {
      label: 'BIS / ARAI / ICAT Component & Battery Safety Standards',
      detail: 'AIS-156 / BIS CRS compliance documentation for EV packs, chargers, or solar/green components.',
    },
    {
      label: 'Battery Waste Management / EPR Registration (CPCB)',
      detail: 'Extended Producer Responsibility portal compliance for battery assembly and energy storage MSMEs.',
    },
    {
      label: 'Green-Tech / RAMP ESG Machinery Proforma Invoices',
      detail: 'Itemized testing bench and assembly line quotes supporting clean-tech State CIS top-ups.',
    },
  ],
  'IT & Electronics': [
    {
      label: 'Shops & Establishment / STPI / Software Unit Registration',
      detail: 'Primary local business establishment registration or IT Park incubation allotment letter.',
    },
    {
      label: 'BIS Compulsory Registration Scheme (CRS) / ESDM Spec',
      detail: 'Required for electronics hardware manufacturing and GeM government IT procurement bids.',
    },
    {
      label: 'IP / Trademark / Software Copyright Filing Receipt',
      detail: 'Enables reimbursement under MSME Innovative (IPR) scheme (up to Rs.1L domestic patent / Rs.10k trademark).',
    },
  ],
  'Handicrafts & Khadi': [
    {
      label: 'Artisan Identity / Pehchan Card or PM Vishwakarma ID',
      detail: 'Required for traditional artisan toolkit e-voucher, 5% concessional loan, and KVIC/Handicrafts marketing grants.',
    },
    {
      label: 'GI (Geographical Indication) / Craft Cluster Certificate',
      detail: 'Strengthens export credit, state craft exhibition subsidies, and GeM artisan onboarding.',
    },
    {
      label: 'Raw Material & Hand-Tool Vendor Quotations',
      detail: 'Itemized quotes for looms, kilns, carving/finishing equipment, and initial working stock.',
    },
  ],
  Services: [
    {
      label: 'Shops & Establishment License / Local ULB Trade License',
      detail: 'Primary municipal/state labor registration for service establishments.',
    },
    {
      label: 'Service Equipment / Software / Vehicle Proforma Invoices',
      detail: 'GST-compliant quotes for fixed assets; verify PMEGP Rs.20L cap for Service sector.',
    },
    {
      label: 'GeM Service Seller Profile & SLA Capability Statement',
      detail: 'Enables participation in 25% mandatory government procurement quota with zero EMD.',
    },
  ],
  'Trading / Retail': [
    {
      label: 'Shops & Establishment Act Registration & Trade License',
      detail: 'Mandatory local commercial premise registration; verify GSTIN if turnover crosses threshold.',
    },
    {
      label: 'CGTMSE Retail Trade / PMMY MUDRA Eligibility Proof',
      detail: 'Confirm inventory/shop fit-out quotes and note PMEGP/State manufacturing-only exclusions where applicable.',
    },
    {
      label: 'Commercial Lease Agreement & Stock Hypothecation List',
      detail: 'Registered shop/godown rent deed and opening inventory valuation for Working Capital CC limit.',
    },
  ],
};

function getEntityDocs(
  entityType: EntityType,
  profile: EnterpriseProfile
): Array<{ label: string; detail: string }> {
  const docs: Array<{ label: string; detail: string }> = [
    {
      label: 'Promoter Aadhaar, PAN & Address KYC (All Authorized Signatories)',
      detail: 'Aadhaar must be mobile-linked for Udyam, JanSamarth, and PFMS e-sign.',
    },
  ];

  if (entityType === 'Proprietorship') {
    docs.push({
      label: 'Sole Proprietorship Declaration & Current Account Mandate',
      detail: 'Proprietor PAN serves as enterprise PAN on Udyam Registration.',
    });
  } else if (entityType === 'Partnership Firm') {
    docs.push({
      label: 'Registered Partnership Deed & Firm PAN Card',
      detail: 'Must clearly state profit/equity sharing ratio and partner borrowing authority.',
    });
  } else if (entityType === 'LLP') {
    docs.push({
      label: 'LLP Certificate of Incorporation, LLP Agreement & Form 3/DPIN',
      detail: 'Designated Partners KYC + Authorization Resolution to avail term loan & CGTMSE.',
    });
  } else if (entityType === 'Private Limited Company') {
    docs.push({
      label: 'COI, MOA, AOA, Company PAN & Board Borrowing Resolution',
      detail: 'Include Shareholding Pattern (CA-certified) and Directors KYC/DIN details.',
    });
  } else if (entityType === 'One Person Company (OPC)') {
    docs.push({
      label: 'OPC Certificate of Incorporation, MOA/AOA & Nominee Consent',
      detail: 'Company PAN + Sole Director KYC and borrowing authorization.',
    });
  } else {
    docs.push({
      label: 'SHG / FPO / Cooperative Registration Certificate & Bye-Laws',
      detail: 'Include Managing Committee Resolution, Member Roster, and Audited Accounts (if existing).',
    });
  }

  if (profile.category === 'Women-Owned (>=51%)') {
    docs.push({
      label: 'Women Ownership Proof (>=51% Equity & Controlling Stake)',
      detail: 'CA-certified shareholding/partnership proof for Women State CIS top-up, Stand-Up India, CGTMSE 85% cover, and GeM 3% quota.',
    });
  } else if (profile.category === 'SC' || profile.category === 'ST' || profile.category === 'OBC') {
    docs.push({
      label: `Valid ${profile.category} Caste / Category Certificate (Tehsildar / SDO)`,
      detail: 'Required for PMEGP 35% Rural grant, Stand-Up India, State SC/ST top-ups, and GeM 4% SC/ST quota.',
    });
  } else if (profile.category === 'Divyangjan (PwD)') {
    docs.push({
      label: 'UDID Card / Government Disability Certificate (>=40%)',
      detail: 'Unlocks PMEGP Special Category 25%-35% subsidy and CGTMSE fee concessions.',
    });
  } else if (profile.category === 'Ex-Servicemen') {
    docs.push({
      label: 'Ex-Servicemen Discharge Book / Zila Sainik Board Certificate',
      detail: 'Required for Special Category margin money and Agniveer/ESM CGTMSE fee waivers.',
    });
  } else if (profile.category === 'Minorities') {
    docs.push({
      label: 'Minority Community Self-Declaration / State Certificate',
      detail: 'Required for Special Category subsidy bracket under PMEGP and NMDFC/State schemes.',
    });
  }

  return docs;
}

export function buildConsolidatedChecklist(
  profile: EnterpriseProfile,
  statePolicy: StatePolicyRecord,
  entityType: EntityType,
  checkedIds: Record<string, boolean>
): ChecklistDocumentGroup[] {
  const coreItems = COMPLIANCE_ITEMS.map((item) => ({
    label: item.title,
    detail: `${item.authority} (Weight ${item.weight} pts) - ${item.remediationSteps[0]}`,
    status: (checkedIds[item.id] ? 'Verified' : 'Pending') as 'Verified' | 'Pending',
  }));

  const entityItems = getEntityDocs(entityType, profile).map((d) => ({
    ...d,
    status: 'Required' as const,
  }));

  const stateItems: ChecklistDocumentGroup['items'] = [
    {
      label: `${statePolicy.name} Single-Window / DIC Registration (${statePolicy.nodalAgency})`,
      detail: `Apply on ${statePolicy.nodalPortal} for ${statePolicy.policyName} eligibility & acknowledgement.`,
      status: 'Required',
    },
    {
      label: `Premises Proof (${profile.zone}) - Registered Lease Deed / Allotment Letter`,
      detail:
        profile.zone === 'Industrial Park'
          ? `Plot/Shed allotment from ${statePolicy.industrialParkName} for ${statePolicy.landShedRebatePercent}% land rebate & ${statePolicy.stampDutyExemptionPercent}% Stamp Duty exemption.`
          : `Minimum 5-7 year registered lease or ownership title + ${profile.zone} zone/rural area certificate (if claiming rural/backward CIS).`,
      status: 'Required',
    },
    {
      label: `State Incentive Claim Forms (${statePolicy.interestSubsidyPercent}% Interest + ${statePolicy.sgstReimbursementPercent}% Net SGST)`,
      detail: `Preserve CA-certified Fixed Capital Investment (FCI) certificate, GST-3B returns, and electricity bills for ${statePolicy.sgstYears}-yr SGST & power duty claims.`,
      status: 'Required',
    },
  ];

  const sectorItems = (SECTOR_DOCS[profile.sector] ?? SECTOR_DOCS.Manufacturing).map((d) => ({
    ...d,
    status: 'Required' as const,
  }));

  const bankItems: ChecklistDocumentGroup['items'] = [
    {
      label: '5-Year Bankable DPR (P&L, DSCR, Amortization & Nayak Committee WC)',
      detail: `Generated in UdyamSetu Module 2 for Fixed Capex Rs.${profile.fixedCapexLakhs}L + WC Rs.${profile.workingCapitalLakhs}L.`,
      status: 'Required',
    },
    {
      label: 'RBI Collateral-Free & CGTMSE Cover Note (if Exposure <= Rs.5 Cr)',
      detail:
        'Attach Udyam Certificate + RBI Master Direction note (mandatory zero collateral <= Rs.10L; CGTMSE guarantee up to Rs.5 Cr).',
      status: 'Required',
    },
    {
      label: '6-Month Bank Statement, Promoter Net Worth & EDP Training Certificate',
      detail: 'EDP certificate is mandatory before PMEGP margin money release (can be completed online via KVIC/RSETI).',
      status: 'Required',
    },
  ];

  return [
    { sectionTitle: '1. Core Regulatory & Loan Readiness Audit', items: coreItems },
    { sectionTitle: `2. Entity Constitution (${entityType}) & Promoter KYC`, items: entityItems },
    { sectionTitle: `3. ${statePolicy.name} State Policy & Premises Documents`, items: stateItems },
    { sectionTitle: `4. Sectoral Permits & Licensing (${profile.sector})`, items: sectorItems },
    { sectionTitle: '5. Bank Credit Appraisal & Subsidy Stacking Dossier', items: bankItems },
  ];
}

export function downloadChecklistPdf(
  profile: EnterpriseProfile,
  statePolicy: StatePolicyRecord,
  entityType: EntityType,
  checkedIds: Record<string, boolean>,
  score: number
): void {
  const groups = buildConsolidatedChecklist(profile, statePolicy, entityType, checkedIds);
  const today = new Date().toLocaleDateString('en-IN');

  const groupsHtml = groups
    .map(
      (g) => `
      <section class="section-box">
        <div class="sec-bar light">${escapeHtml(g.sectionTitle)}</div>
        <div class="checklist-table">
          ${g.items
            .map((item) => {
              const statusTag =
                item.status === 'Verified'
                  ? '✓ [VERIFIED]'
                  : item.status === 'Pending'
                  ? '○ [PENDING]'
                  : '☐ [REQUIRED]';
              const cls =
                item.status === 'Verified'
                  ? 'text-green'
                  : item.status === 'Pending'
                  ? 'text-amber'
                  : 'text-navy';
              return `
              <div class="checklist-row">
                <div class="checklist-head">
                  <span class="${cls}">${escapeHtml(statusTag)} ${escapeHtml(item.label)}</span>
                </div>
                <div class="checklist-sub">${escapeHtml(item.detail)}</div>
              </div>`;
            })
            .join('')}
        </div>
      </section>`
    )
    .join('');

  const bodyHtml = `
    <section class="meta-card">
      <div class="meta-header">
        <div class="meta-name">${escapeHtml(profile.enterpriseName || 'Proposed MSME Enterprise')}</div>
        <div class="meta-grade">${score}/100 Score</div>
      </div>
      <div class="meta-grid">
        <div><strong>Promoter:</strong> ${escapeHtml(profile.promoterName || 'Applicant')} (${escapeHtml(profile.category)})</div>
        <div><strong>State / Zone:</strong> ${escapeHtml(statePolicy.name)} · ${escapeHtml(profile.zone)}</div>
        <div><strong>Capex / WC:</strong> ₹${profile.fixedCapexLakhs}L / ₹${profile.workingCapitalLakhs}L</div>
        <div><strong>Udyam:</strong> ${escapeHtml(profile.existingUdyamNumber || 'Pending')}</div>
        <div class="full-span"><strong>State Policy:</strong> ${escapeHtml(statePolicy.policyName)} (${escapeHtml(statePolicy.nodalAgency)})</div>
      </div>
    </section>
    ${groupsHtml}
  `;

  printA4HtmlDocument({
    documentTitle: `UdyamSetu-Checklist-${statePolicy.code}-${entityType}`,
    bannerTitle: 'UDYAMSETU INDIA — CONSOLIDATED DOCUMENT CHECKLIST',
    bannerSubtitle: `State/UT: ${statePolicy.name} | Entity: ${entityType} | Sector: ${profile.sector} | Tier: ${profile.tier}`,
    bannerMeta: `Generated: ${today} | Readiness Score: ${score}/100`,
    bodyHtml,
    footerLeft: `UdyamSetu India | Checklist for ${statePolicy.name} (${entityType} / ${profile.sector})`,
    footerRight: today,
  });
}
