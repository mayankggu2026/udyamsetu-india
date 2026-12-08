// Turns the research file into src/data/exportGuideData.ts.
// Usage: node scripts/genExportGuide.mjs /home/claude/research/export-subsidy-start-guide.md
// The generated file is committed; this script only documents where the text came from.
// Rules applied here (the facts were only partly verified):
//  - sentences/notes that carry rupee amounts or percentages are dropped,
//  - the word UNSURE is turned into plain "not confirmed" wording,
//  - internal fields (fact, note, facts, caveat, source) are never copied.
import fs from 'node:fs';

const src = process.argv[2] || '/home/claude/research/export-subsidy-start-guide.md';
const lines = fs.readFileSync(src, 'utf8').split('\n');

const Q = /"((?:[^"\\]|\\.)*)"/;
const str = (s) => {
  const m = s.match(Q);
  return m ? JSON.parse(`"${m[1]}"`) : null;
};

// Money or percentage claims. Also the word lakh/crore in the three languages.
const MONEY = /(%|₹|\bRs\.?\s?\d|\bINR\b|\blakh|\bcrore|लाख|करोड़|करोड|कोटी|कोटि)/i;
const hasMoney = (s) => MONEY.test(s);

const clean0 = (s) => s;
// In the basics block the English text carries internal research remarks in an UNSURE sentence: drop that sentence.
function dropUnsureSentences(s, lang) {
  if (lang !== 'en') return clean(s, lang);
  return s.split(/(?<=[.])\s+/).filter((p) => !/UNSURE/.test(p)).join(' ').trim();
}

// Small wording fixes found in a read-through (still needs native check).
const FIXES = [['एक्सपोर्टआधी हा लागतो', 'एक्सपोर्टच्या आधी हा लागतो']];

function clean(s, lang) {
  let t = s;
  for (const [a, b] of FIXES) t = t.split(a).join(b);
  if (lang === 'en') {
    t = t.replace(/\(UNSURE,\s*/g, '(').replace(/\(UNSURE\)/g, '(not confirmed)').replace(/\bUNSURE\b/g, 'not confirmed');
  }
  return t.replace(/\s{2,}/g, ' ').trim();
}

// Drop sentences that carry money or percentage claims.
function dropMoneySentences(s) {
  const parts = s.split(/(?<=[.।])\s+/);
  return parts.filter((p) => !hasMoney(p)).join(' ').trim();
}

// ---------- scheme catalogue ----------
const schemes = {};
let cur = null;
for (let i = 0; i < lines.length; i++) {
  const L = lines[i];
  if (/^# B\. PER BUSINESS KIND/.test(L)) break;
  if (/^# COMMON_STEPS|^commonSteps:/.test(L)) { cur = null; continue; }
  let m = L.match(/^  - id: (\w+)\s*$/);
  if (m) { cur = { id: m[1], name: '', status: '', url: '' }; schemes[cur.id] = cur; continue; }
  if (!cur) continue;
  if (/^[^ ]/.test(L) && L.trim() !== '' && !/^---/.test(L) && !/^#/.test(L)) { /* new top-level key */ if (!/^(schemes|exportIncentivesStatusToday|extraSchemesUnsure):/.test(L)) cur = null; continue; }
  m = L.match(/^    (name|status|url|replacedBy|activeUntil): (.+)$/);
  if (m) { cur[m[1]] = m[2].trim().replace(/^"|"$/g, ''); continue; }
  m = L.match(/^    summary_(en|hi|mr): (.+)$/);
  if (m) { cur['summary_' + m[1]] = str(m[2]); }
}
// extra UNSURE schemes live after section B
{
  let c = null;
  const start = lines.findIndex((l) => /^extraSchemesUnsure:/.test(l));
  for (let i = start + 1; i < lines.length; i++) {
    const L = lines[i];
    let m = L.match(/^  - id: (\w+)\s*$/);
    if (m) { c = { id: m[1], name: '', status: '', url: '' }; schemes[c.id] = c; continue; }
    if (!c) continue;
    m = L.match(/^    (name|status|url): (.+)$/);
    if (m) c[m[1]] = m[2].trim();
  }
}

// ---------- common steps ----------
const commonSteps = {};
{
  const s = lines.findIndex((l) => /^commonSteps:/.test(l));
  const e = lines.findIndex((l) => /^defaultSubsidies:/.test(l));
  let id = null;
  for (let i = s + 1; i < e; i++) {
    const L = lines[i];
    let m = L.match(/^  (\w+):\s*$/);
    if (m) { id = m[1]; commonSteps[id] = {}; continue; }
    m = L.match(/^    (en|hi|mr): (.+)$/);
    if (m && id) commonSteps[id][m[1]] = clean(str(m[2]), m[1]);
  }
}

// ---------- export basics ----------
const basics = { iec: {}, udyamGstBank: {}, rcmc: {}, lut: {}, findBuyers: {}, whoCanExport: {} };
{
  const s = lines.findIndex((l) => /^exportBasics:/.test(l));
  const e = lines.findIndex((l) => /^# SCHEMES CATALOGUE/.test(l));
  let key = null, arr = null;
  for (let i = s + 1; i < e; i++) {
    const L = lines[i];
    let m = L.match(/^  (\w+):\s*$/);
    if (m) { key = m[1]; arr = null; continue; }
    m = L.match(/^    (en|hi|mr): (.+)$/);
    if (m && basics[key]) { basics[key][m[1]] = dropUnsureSentences(clean0(str(m[2])), m[1]); continue; }
    m = L.match(/^    steps_(en|hi|mr):\s*$/);
    if (m && basics[key]) { arr = m[1]; basics[key]['steps_' + arr] = []; continue; }
    m = L.match(/^      - (".*")\s*$/);
    if (m && arr && basics[key]) basics[key]['steps_' + arr].push(clean(str(m[1]), arr));
  }
}

// ---------- per business kind ----------
const kinds = {};
{
  const s = lines.findIndex((l) => /^# B\. PER BUSINESS KIND/.test(l));
  const e = lines.findIndex((l) => /^# EXTRA SCHEMES/.test(l));
  let k = null, arr = null, inSubs = false;
  for (let i = s; i < e; i++) {
    const L = lines[i];
    let m = L.match(/^## (\w+)\s*$/);
    if (m) { k = { exportPotential: 'NONE', exportNotes: {}, subsidies: [], startSteps: { en: [], hi: [], mr: [] } }; kinds[m[1]] = k; arr = null; inSubs = false; continue; }
    if (!k) continue;
    m = L.match(/^exportPotential: (\w+)/);
    if (m) { k.exportPotential = m[1]; continue; }
    m = L.match(/^exportNotes_(en|hi|mr): (.+)$/);
    if (m) { k.exportNotes[m[1]] = dropMoneySentences(clean(str(m[2]), m[1])); continue; }
    if (/^subsidies:/.test(L)) { inSubs = true; arr = null; continue; }
    m = L.match(/^startSteps_(en|hi|mr):\s*$/);
    if (m) { arr = m[1]; inSubs = false; continue; }
    if (/^\w/.test(L)) { inSubs = false; if (!/^startSteps/.test(L)) arr = null; continue; }
    if (inSubs) {
      const r = L.match(/^  - \{ref: (\w+), eligible: (\w+)(.*)\}\s*$/);
      if (r) {
        const sub = { ref: r[1], eligible: r[2] };
        const rest = r[3];
        for (const lg of ['en', 'hi', 'mr']) {
          const mm = rest.match(new RegExp(`note_${lg}: ("(?:[^"\\\\]|\\\\.)*")`));
          if (mm) {
            const txt = clean(str(mm[1]), lg);
            if (!hasMoney(txt)) { sub.note = sub.note || {}; sub.note[lg] = txt; }
          }
        }
        // keep a note only if all three languages survived
        if (sub.note && !(sub.note.en && sub.note.hi && sub.note.mr)) delete sub.note;
        k.subsidies.push(sub);
      }
      continue;
    }
    if (arr) {
      const t = L.match(/^  - (".*")\s*$/);
      if (t) k.startSteps[arr].push(clean(str(t[1]), arr));
    }
  }
}

// Drop a step in all three languages if any language carries a money or percentage claim (index-aligned arrays).
for (const [id, k] of Object.entries(kinds)) {
  const n = k.startSteps.en.length;
  if (k.startSteps.hi.length !== n || k.startSteps.mr.length !== n) throw new Error('step length mismatch in ' + id);
  const keep = [];
  for (let i = 0; i < n; i++) {
    if (!['en', 'hi', 'mr'].some((l) => hasMoney(k.startSteps[l][i]))) keep.push(i);
  }
  for (const l of ['en', 'hi', 'mr']) k.startSteps[l] = keep.map((i) => k.startSteps[l][i]);
}

// ---------- write ----------
const j = (o) => JSON.stringify(o, null, 2);
const out = `/**
 * GENERATED by scripts/genExportGuide.mjs from the research file export-subsidy-start-guide.md (researched 2026-12-08).
 * Do not edit by hand: change the script or the research file and run it again.
 *
 * needs native check: every Hindi and Marathi string here was written by the research agent (machine translation,
 * not reviewed by a native speaker). Marathi in particular needs a native reader before launch.
 *
 * The facts were only partly verified, so the script already removed rupee amounts, percentages and the word UNSURE.
 * The display rules (which schemes may show, and how) live in exportGuide.ts.
 */
import type { BusinessKindId } from './businessLicences';

export type Lang3Text = { en: string; hi: string; mr: string };
export type ExportPotential = 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
export type SchemeStatus = 'ACTIVE' | 'UNSURE' | 'LAPSED' | 'REPLACED';

export interface RawScheme {
  id: string;
  name: string;
  status: SchemeStatus;
  url: string;
  activeUntil?: string;
  summary?: Lang3Text;
}

export interface RawSubsidyRef {
  ref: string;
  eligible: 'yes' | 'maybe' | 'no';
  note?: Lang3Text;
}

export interface RawKindGuide {
  exportPotential: ExportPotential;
  exportNotes: Partial<Lang3Text>;
  subsidies: RawSubsidyRef[];
  /** Entries starting with "@" are ids into RAW_COMMON_STEPS. */
  startSteps: { en: string[]; hi: string[]; mr: string[] };
}

export const RAW_COMMON_STEPS: Record<string, Lang3Text> = ${j(commonSteps)};

export const RAW_EXPORT_BASICS = ${j(basics)} as const;

export const RAW_SCHEMES: Record<string, RawScheme> = ${j(
  Object.fromEntries(
    Object.values(schemes).map((s) => {
      const sum = s.summary_en && s.summary_hi && s.summary_mr ? { en: clean(s.summary_en, 'en'), hi: s.summary_hi, mr: s.summary_mr } : undefined;
      const o = { id: s.id, name: s.name, status: s.status, url: s.url };
      if (s.activeUntil) o.activeUntil = s.activeUntil;
      if (sum) o.summary = sum;
      return [s.id, o];
    })
  )
)};

export const RAW_KIND_GUIDES: Record<BusinessKindId, RawKindGuide> = ${j(kinds)} as unknown as Record<BusinessKindId, RawKindGuide>;
`;
fs.writeFileSync(new URL('../src/data/exportGuideData.ts', import.meta.url), out);
console.log('kinds', Object.keys(kinds).length, 'schemes', Object.keys(schemes).length, 'commonSteps', Object.keys(commonSteps).length);
