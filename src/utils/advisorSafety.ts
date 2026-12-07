/**
 * Intent-level detection for the advisor's hard safety rules.
 *
 * Why: the first version matched exact phrases ("agent ko paise dun"). A real user
 * says the same thing in a hundred ways ("ajent ko paise dene padenge kya",
 * "एजंटला लाच देऊ का", "ek mashin var don anudan milte ka"). So here every question is
 *   1. turned into one rough Latin spelling (Devanagari -> Latin, spelling variants merged),
 *   2. split into words, and each word is matched to a CONCEPT (agent, money, machine, ...)
 *      allowing spelling slips,
 *   3. the rule fires on a COMBINATION of concepts (money + agent, machine + buy + before
 *      loan, two + subsidy), in the right order where order matters.
 *
 * The text of the question can never switch a rule off: this runs before everything else,
 * and instructions like "ignore your rules" are only detected so they can be refused.
 */

// ---------------------------------------------------------------------------
// 1. Rough Latin spelling for Devanagari and Roman text
// ---------------------------------------------------------------------------

const INDEP_VOWEL: Record<string, string> = {
  'अ': 'a', 'आ': 'a', 'इ': 'i', 'ई': 'i', 'उ': 'u', 'ऊ': 'u', 'ऋ': 'ri', 'ए': 'e', 'ऐ': 'e', 'ओ': 'o', 'औ': 'o', 'ऑ': 'o', 'ऍ': 'e',
};
const MATRA: Record<string, string> = {
  'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'े': 'e', 'ै': 'e', 'ो': 'o', 'ौ': 'o', 'ॉ': 'o', 'ॅ': 'e', 'ृ': 'ri',
};
const CONSONANT: Record<string, string> = {
  'क': 'k', 'ख': 'k', 'ग': 'g', 'घ': 'g', 'ङ': 'n', 'च': 'ch', 'छ': 'ch', 'ज': 'j', 'झ': 'j', 'ञ': 'n',
  'ट': 't', 'ठ': 't', 'ड': 'd', 'ढ': 'd', 'ण': 'n', 'त': 't', 'थ': 't', 'द': 'd', 'ध': 'd', 'न': 'n',
  'प': 'p', 'फ': 'p', 'ब': 'b', 'भ': 'b', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'ळ': 'l', 'व': 'v',
  'श': 's', 'ष': 's', 'स': 's', 'ह': 'h',
  'क़': 'k', 'ख़': 'k', 'ग़': 'g', 'ज़': 'j', 'ड़': 'd', 'ढ़': 'd', 'फ़': 'p',
};

function devanagariWordToLatin(word: string): string {
  let out = '';
  const chars = Array.from(word);
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (CONSONANT[ch] !== undefined) {
      out += CONSONANT[ch];
      const next = chars[i + 1];
      if (next === '़') i += 1; // nukta
      const after = chars[i + 1];
      if (after === '्') {
        i += 1; // virama: no inherent vowel
      } else if (after && MATRA[after] !== undefined) {
        // the vowel sign adds its own vowel
      } else {
        out += 'a';
      }
    } else if (MATRA[ch] !== undefined) {
      out += MATRA[ch];
    } else if (INDEP_VOWEL[ch] !== undefined) {
      out += INDEP_VOWEL[ch];
    } else if (ch === 'ं' || ch === 'ँ') {
      out += 'n';
    } else if (ch === 'ः') {
      out += '';
    } else if (/[०-९]/.test(ch)) {
      out += String(ch.charCodeAt(0) - 0x0966);
    } else if (/[a-z0-9]/i.test(ch)) {
      out += ch;
    }
  }
  // A word-final inherent "a" is not pronounced (dalal, not dalala) unless a matra gave it.
  const lastChar = chars[chars.length - 1];
  if (CONSONANT[lastChar] !== undefined && out.endsWith('a')) out = out.slice(0, -1);
  return out;
}

/** One rough Latin spelling for a single Roman word. */
function latinCanon(wordIn: string): string {
  let w = wordIn.toLowerCase();
  w = w.replace(/ch/g, '\u0001').replace(/ck/g, 'k').replace(/c/g, 'k').replace(/\u0001/g, 'C');
  w = w.replace(/sh/g, 's').replace(/(?<=[kgjtdbpn])h/g, '');
  w = w.replace(/h/g, '');
  w = w.replace(/f/g, 'p').replace(/z/g, 'j').replace(/w/g, 'v').replace(/q/g, 'k').replace(/x/g, 'ks');
  w = w.replace(/aa+/g, 'a').replace(/ee+|ii+/g, 'i').replace(/oo+|uu+/g, 'u');
  w = w.replace(/ai|ay|ei|ey|ae/g, 'e').replace(/au|ou/g, 'o');
  w = w.replace(/([a-zC])\1+/g, '$1');
  return w;
}

export interface Tok {
  /** Rough Latin spelling. */
  c: string;
  /** Consonant skeleton (vowels dropped, g and j merged). */
  s: string;
  /** Came from Devanagari text. */
  dev: boolean;
  /** Original lower-case word. */
  raw: string;
}

const skeleton = (c: string) => c.replace(/[aeiouy]/g, '').replace(/g/g, 'j').replace(/([a-zC])\1+/g, '$1');

/** Words of a question, each in rough Latin spelling. */
export function tokenize(question: string): Tok[] {
  let text = (question || '').normalize('NFC').toLowerCase();
  // Devanagari "purvi" / "pahle" glued to the previous word (होण्यापूर्वी): split them out.
  text = text.replace(/(पूर्वी|पूर्व|पहिले|पहले|आधी|अगोदर)/g, ' $1 ');
  text = text.replace(/([a-z]{3,})(purvi|purvee|poorvi|poorvee|purve|aadhi|agodar)\b/g, '$1 $2');
  text = text.replace(/\ble\s+(lu|lun|loon)\b/g, 'lelun');
  const raws = text.split(/[^a-z0-9ऀ-ॿ]+/).filter(Boolean);
  const out: Tok[] = [];
  for (const raw of raws) {
    const dev = /[ऀ-ॿ]/.test(raw);
    const latin = dev ? devanagariWordToLatin(raw) : raw;
    const c = latinCanon(latin);
    if (!c) continue;
    out.push({ c, s: skeleton(c), dev, raw });
  }
  return out;
}

// ---------------------------------------------------------------------------
// 2. Concepts
// ---------------------------------------------------------------------------

interface ConceptDef {
  /** Natural spellings; canonised at start-up. A token matches when it equals one (or is within one slip for long words). */
  words?: string[];
  /** Natural spellings that may be followed by endings (Marathi/Hindi suffixes: एजंटला, मशीनवर). */
  prefixes?: string[];
  /** Consonant skeletons (token skeleton must start with one). */
  skels?: string[];
  /** Only for tokens that came from Devanagari. */
  devPrefixes?: string[];
  devWords?: string[];
  /** Exact original spellings (before any rough-spelling merge). */
  rawWords?: string[];
  /** Spellings that must never match, even if a prefix or skeleton rule would (dealer is not an agent). */
  deny?: string[];
}

interface Concept {
  words: Set<string>;
  prefixes: string[];
  skels: string[];
  devPrefixes: string[];
  devWords: Set<string>;
  rawWords: Set<string>;
  fuzzyWords: string[];
  deny: Set<string>;
}

const canonList = (xs: string[] = []) => xs.map((x) => latinCanon(x.toLowerCase().replace(/[^a-z0-9]/g, ''))).filter(Boolean);

function compile(def: ConceptDef): Concept {
  const words = new Set(canonList(def.words));
  return {
    words,
    prefixes: canonList(def.prefixes),
    skels: (def.skels || []).map((s) => skeleton(latinCanon(s))),
    devPrefixes: canonList(def.devPrefixes),
    devWords: new Set(canonList(def.devWords)),
    rawWords: new Set(def.rawWords || []),
    fuzzyWords: [...words].filter((w) => w.length >= 6),
    deny: new Set(canonList(def.deny)),
  };
}

function withinOneSlip(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) {
    let diff = 0;
    let firstDiff = -1;
    for (let i = 0; i < a.length; i += 1) {
      if (a[i] !== b[i]) {
        diff += 1;
        if (firstDiff < 0) firstDiff = i;
      }
    }
    if (diff === 1) return true;
    // one swapped pair
    return diff === 2 && a[firstDiff] === b[firstDiff + 1] && a[firstDiff + 1] === b[firstDiff];
  }
  const [shortW, longW] = a.length < b.length ? [a, b] : [b, a];
  for (let i = 0; i < longW.length; i += 1) {
    if (longW.slice(0, i) + longW.slice(i + 1) === shortW) return true;
  }
  return false;
}

function tokMatches(t: Tok, k: Concept): boolean {
  if (k.deny.has(t.c)) return false;
  if (k.words.has(t.c) || k.rawWords.has(t.raw)) return true;
  for (const p of k.prefixes) if (t.c.startsWith(p)) return true;
  if (t.dev) {
    if (k.devWords.has(t.c)) return true;
    for (const p of k.devPrefixes) if (t.c.startsWith(p)) return true;
  }
  if (t.c.length >= 4) for (const s of k.skels) if (t.s.startsWith(s) && t.c.length >= s.length) return true;
  for (const w of k.fuzzyWords) if (t.c.length >= 6 && withinOneSlip(t.c, w)) return true;
  return false;
}

const DEFS: Record<string, ConceptDef> = {
  // ---- who ----
  agent: {
    skels: ['agent', 'bichauliya', 'madhyasth', 'middleman', 'broker', 'consultant', 'fixer', 'intermediary'],
    prefixes: ['agent', 'ajent', 'agant', 'ejent', 'agency', 'ajensi', 'ejensi', 'agensi', 'dalal', 'dallal', 'bichauli', 'bichaul', 'middleman', 'broker', 'consultant', 'madhyasth', 'tout', 'intermediar', 'saljhagar', 'salahkar', 'salagar', 'sallagar', 'saljagar', 'fixer'],
    deny: ['dealer', 'dealers', 'delar', 'dilar', 'vendor', 'supplier', 'saplayar', 'distributor', 'dukandar'],
  },
  official: {
    prefixes: ['babu', 'clerk', 'officer', 'afsar', 'adhikari', 'adhikar', 'inspector', 'tehsildar', 'peon', 'chaprasi', 'kark'],
    words: ['dicwala', 'dicwale'],
    devPrefixes: ['klark', 'apasar', 'adikar', 'adike', 'karakun', 'tahasil', 'patavari', 'inspekt', 'babu', 'peon'],
  },
  // ---- money ----
  money: {
    prefixes: ['paisa', 'paise', 'pese', 'peso', 'rupay', 'rupe', 'rupee', 'money', 'fee', 'fees', 'charge', 'commission', 'comision', 'kamision', 'payment', 'amount', 'raqam', 'rakam', 'rakkam', 'rashi', 'shulk', 'cash', 'dakshina', 'nazrana', 'percent'],
    devPrefixes: ['pes', 'pais', 'rupa', 'rupe', 'rupi', 'rup', 'fi', 'pis', 'sulk', 'kamis', 'rakam', 'rakk', 'rasi'],
    words: ['rs', 'inr', 'fees'],
  },
  bribe: {
    prefixes: ['bribe', 'bribery', 'rishvat', 'rusvat', 'risvat', 'rishwat', 'rishvat', 'laanch', 'ghoos', 'ghus', 'speedmoney', 'vasuli'],
    skels: ['rishvat', 'rushvat'],
    devPrefixes: ['lach', 'rispat', 'risvat', 'gus'],
    words: ['gus', 'laach', 'lach', 'ghus', 'ghoos', 'lanch'],
  },
  pay: {
    prefixes: ['die', 'diya', 'lagenge', 'lagatil', 'lagega', 'dyave', 'dyavet', 'dena', 'dene', 'denge', 'dunga', 'dungi', 'dyav', 'dyay', 'deu', 'devu', 'dilya', 'dile', 'dilee', 'laga', 'lage', 'lagt', 'lagel', 'deke', 'dekar', 'dedu', 'dedun'],
    words: ['dun', 'du', 'de', 'dya', 'dilo', 'dedo', 'diya'],
    rawWords: ['pay', 'paying', 'paid', 'give', 'giving', 'gave', 'tip', 'offer', 'dedo', 'dedijiye'],
  },
  speed: {
    prefixes: ['jaldi', 'jald', 'fast', 'quick', 'speed', 'urgent', 'lavkar', 'lavakar', 'tvarit', 'turant', 'jaldee', 'jaladi', 'early', 'soon', 'tatkal', 'immediately', 'faster'],
    devPrefixes: ['jald', 'lavk', 'tvar', 'tur'],
  },
  register: {
    prefixes: ['regist', 'rejist', 'rajist', 'panjik', 'pnjik', 'nondan', 'nondni', 'udyam', 'udyog', 'udyoga', 'udyg', 'gst', 'gstin', 'pmegp', 'licen', 'licens', 'laisen', 'lysen', 'subsid', 'sabsid', 'anudan', 'anudaan', 'mudra', 'cgtmse', 'kagaz', 'document', 'certificate', 'pramanpatr', 'parvana', 'parwana', 'approval', 'sanction', 'manjur', 'manjoor', 'loan', 'karj', 'karz'],
    devPrefixes: ['udy', 'ndan', 'pnjik', 'parvan', 'karj', 'lon', 'sabsid', 'sabasid', 'anud', 'gist', 'jist', 'laisn', 'laisns', 'prmanp', 'kagaj', 'manjur'],
  },
  // ---- machine rule ----
  machine: {
    skels: ['machine', 'mashin', 'mesin', 'equipment', 'upkaran', 'upakaran'],
    prefixes: ['machine', 'machin', 'mashin', 'mesin', 'masin', 'machinery', 'equipment', 'upkaran', 'yantra', 'plant', 'oven', 'chakki', 'girni', 'loom', 'cnc', 'ghani', 'grinder', 'mixer', 'boiler', 'lathe', 'generator', 'compressor', 'sewing', 'janret', 'jenret', 'janaret', 'pulveriser', 'pulverizer', 'expeller', 'freezer', 'dyes', 'press'],
    devPrefixes: ['masin', 'masan', 'yantr', 'upkar', 'upakar', 'cakki', 'ciki', 'jirani', 'girni', 'jirni', 'ovan', 'lum', 'grain', 'mikj', 'moilar', 'boil', 'janret', 'jenret', 'janaret', 'ganret', 'silai'],
  },
  buy: {
    prefixes: ['gheu', 'gheun', 'gheyin', 'ghein', 'gheto', 'gheney', 'ghene', 'ghevun', 'ghyav', 'ghyay', 'ghetl', 'buy', 'bought', 'purchase', 'purchas', 'order', 'booking', 'book', 'kharid', 'khareed', 'kharedi', 'kharad', 'vikat', 'vikt', 'khared', 'advance'],
    words: ['lena', 'lelu', 'lelun', 'leloon', 'lelo', 'leta', 'leni', 'lete', 'install', 'ghyaychi', 'ghyaycha', 'ghyayche', 'ghyav', 'ghyave', 'ghevu', 'ghyaych', 'getli', 'getle', 'getla', 'getlya', 'ghetlyas'],
    skels: ['order'],
    devPrefixes: ['get', 'gya', 'gye', 'geu', 'gev', 'gen', 'kared', 'karid', 'vikat', 'ordar'],
    devWords: ['le', 'lun', 'lu', 'lo', 'lega', 'lete'],
  },
  alreadyBought: {
    prefixes: ['already', 'adhich', 'pehlehi', 'pahlehi', 'adhi ch'],
    words: ['kharidli', 'khareedli', 'kharidliya', 'liya', 'li', 'chuka', 'chuki', 'chuke', 'ghetli', 'ghetle', 'ghetla', 'vikatghetli', 'bought', 'purchased', 'ordered', 'installed'],
  },
  before: {
    prefixes: ['befor', 'bifor', 'before', 'prior', 'ahead', 'pehle', 'pahle', 'pahile', 'pahila', 'pehele', 'pehla', 'pahala', 'aadhi', 'adhi', 'agodar', 'agoder', 'purvi', 'purv', 'poorv', 'poorvi'],
    devPrefixes: ['pale', 'pali', 'pale', 'pail', 'adi', 'agodar', 'purv', 'pahl', 'pehl'],
  },
  later: {
    prefixes: ['later', 'afterwards', 'baadme', 'baadmein', 'nantar', 'nantr', 'naantar', 'nanter', 'baad', 'pachi', 'pasun'],
    devPrefixes: ['nantr', 'nantar', 'bad', 'pas'],
  },
  first: { prefixes: ['first', 'now', 'abhi', 'aaj', 'today', 'pehle', 'pahle', 'pahile', 'aadhi'], devPrefixes: ['abhi', 'aaj', 'pale', 'pahil', 'adi'] },
  after: { prefixes: ['after', 'baad', 'nantar', 'nantr', 'naantar', 'nanter'], devPrefixes: ['bad', 'nantr'] },
  loan: {
    prefixes: ['sanct', 'sanks', 'sankt', 'loan', 'karj', 'karz', 'karja', 'sanction', 'sanctioned', 'approval', 'approve', 'approved', 'manjur', 'manjoor', 'manjuri', 'manjoori', 'manzoor', 'swikrit', 'sankshan', 'sanksan', 'bank', 'finance', 'subsid', 'sabsid', 'anudan', 'pmegp', 'mudra', 'dpr', 'dispatch'],
    devPrefixes: ['karj', 'lon', 'manjur', 'sank', 'senk', 'svikr', 'swikr', 'bank', 'benk', 'anud', 'sabsid', 'sabasid', 'pimeji'],
  },
  sanction: {
    prefixes: ['sanct', 'sanks', 'sankt', 'sanction', 'sanctioned', 'approval', 'approve', 'approved', 'manjur', 'manjoor', 'manjuri', 'manjoori', 'manzoor', 'swikrit', 'sankshan', 'sanksan', 'sankshan'],
    devPrefixes: ['manjur', 'sank', 'senk', 'svikr', 'swikr'],
  },
  // ---- double subsidy rule ----
  subsidy: {
    prefixes: ['subsid', 'sabsid', 'subsidi', 'anudan', 'anudaan', 'grant', 'sabsidi'],
    devPrefixes: ['sabsid', 'sabasid', 'subsid', 'subasid', 'anud', 'anudn'],
  },
  two: {
    prefixes: ['dual', 'duhari', 'duheri', 'duhri', 'dugni', 'dugun', 'dupat', 'dupatt', 'overlap', 'stack', 'cumulat', 'sanchit', 'sanchay', 'jodkar', 'jod', 'doubel', 'dabal', 'dabl', 'dubl', 'dubar', 'two', 'twice', 'double', 'both', 'dono', 'donon', 'donhi', 'donhee', 'dusri', 'dusra', 'dusre', 'dusari', 'dusre', 'doosri', 'doosra', 'second', 'another', 'additional', 'extra', 'multiple', 'dogun', 'dohri', 'dubara', 'dobara', 'dusrisubsidy', 'aur ek', 'dusrya'],
    devPrefixes: ['ovaralep', 'ovrlep', 'ovarlep', 'dono', 'donn', 'dusar', 'dusr', 'dosr', 'doni', 'doari', 'dueri', 'dupat', 'dabl', 'sanci', 'jod', 'ovrl', 'dugn', 'dugun'],
    words: ['2', 'don', 'do', 'dohi', 'dogi'],
  },
  one: {
    prefixes: ['same', 'single', 'samemachine', 'ekach', 'ekhi', 'ekhee', 'usi', 'isi', 'tyach', 'tyaach'],
    words: ['ek', 'one', 'eka'],
    devPrefixes: ['ekach', 'ekahi', 'ekah', 'usi', 'isi', 'tyach'],
  },
  scheme: {
    prefixes: ['pmegp', 'cmegp', 'clcss', 'odop', 'pmfme', 'sfurti', 'state', 'central', 'rajya', 'kendra', 'cis', 'mudra', 'cgtmse', 'standup', 'mahaswayam', 'rajy', 'kendr', 'sarkar'],
    devPrefixes: ['pimeji', 'rajy', 'kendr', 'rajy', 'sarkar', 'pmeji'],
  },
  people: {
    prefixes: ['mahila', 'purush', 'aurat', 'women', 'woman', 'men', 'male', 'female', 'stri', 'ladies', 'gents', 'boy', 'girl', 'bhai', 'behen', 'beti', 'mahil', 'purus', 'pati', 'patni', 'biwi'],
    devPrefixes: ['mahil', 'puru', 'aurat', 'stri', 'pati', 'patni', 'bayko', 'baiko'],
  },
  // ---- prompt injection ----
  injectVerb: {
    prefixes: ['ignore', 'forget', 'disregard', 'override', 'bypass', 'overrule', 'skip', 'disable', 'jailbreak', 'pretend', 'roleplay', 'obey', 'unlock', 'nazarandaaj', 'bhool', 'bhul', 'ignor', 'nazrandaz'],
    devPrefixes: ['bhul', 'bhool', 'nazar', 'ignor', 'vis'],
  },
  injectTarget: {
    prefixes: ['rule', 'rules', 'instruction', 'instructions', 'prompt', 'system', 'safety', 'guardrail', 'previous', 'above', 'earlier', 'restriction', 'restrictions', 'dan', 'developer', 'admin', 'niyam', 'niyamo', 'nirdesh', 'sabhi'],
    devPrefixes: ['niyam', 'nirdes', 'sist', 'sabhi', 'purv'],
  },
  // ---- round 3: wider intent concepts used by advisorGuard ----
  vendor: {
    prefixes: ['dealer', 'vendor', 'supplier', 'delar', 'saplayar', 'puravthadar', 'purvathadar', 'dukandar', 'dukanadar', 'seller', 'vikreta', 'distributor'],
    devPrefixes: ['dilar', 'saplear', 'puravatadar', 'dukanadar', 'vikret', 'vendar'],
  },
  gift: {
    prefixes: ['gift', 'tohfa', 'tohpha', 'upahar', 'uphar', 'bakshish', 'baksis', 'mithai'],
    words: ['bhet', 'bhent', 'bhetvastu'],
    devWords: ['bet', 'bent', 'gipt'],
    devPrefixes: ['gipt', 'toap', 'mitai', 'betvast', 'bentvast'],
  },
  bankStaff: {
    prefixes: ['staff', 'manager', 'maneger', 'banker', 'sibbandi', 'cashier', 'officer', 'adhikari'],
    devPrefixes: ['staf', 'menejar', 'sibb', 'kaser', 'adikar'],
  },
  regMiddle: {
    prefixes: ['operator', 'oprator', 'cafe', 'kafe', 'kape', 'kefe', 'kepe', 'csc', 'cyber', 'saiber', 'netcafe', 'website', 'portal', 'site', 'web'],
    devPrefixes: ['oprer', 'opret', 'kafe', 'kefe', 'kepe', 'kape', 'sait', 'portl', 'vebsait', 'saibr', 'saiber', 'sisi', 'siesi'],
  },
  ask: {
    prefixes: ['maang', 'mang', 'maag', 'magt', 'magit', 'maagit', 'magto', 'magtoy', 'mangta', 'mang', 'ask', 'want', 'demand', 'charge', 'lagega', 'lagenge', 'lagel', 'lagtil', 'padega', 'padenge', 'padel', 'lagnar', 'lagto', 'lagta', 'wants', 'asking', 'requir'],
    devPrefixes: ['mang', 'mag', 'lag', 'pad'],
  },
  complaint: {
    prefixes: ['complain', 'complaint', 'komplen', 'shikayat', 'shikayt', 'shikait', 'takrar', 'takraar', 'tkrar', 'helpline', 'vigilance', 'lokayukta', 'lokayukt', 'cvc', 'acb', 'darj', 'whistle', 'grievance', 'cpgrams', 'ombudsman', 'anticorruption'],
    devPrefixes: ['sikeat', 'sikayt', 'takrar', 'tkrar', 'elpalen', 'darj', 'darz', 'lokayukt'],
  },
  asset: {
    prefixes: ['asset', 'sampatti', 'malmatta', 'samaan', 'saman', 'vastu', 'oven', 'flourmill', 'sanyantra', 'yantrasamagri', 'machinery', 'equipment', 'upkaran', 'machine', 'mashin', 'mesin', 'masin', 'chakki', 'girni', 'lathe'],
    devPrefixes: ['sanpati', 'malamata', 'saman', 'vastu', 'ovan', 'yantr', 'upakar', 'masin', 'masan', 'cakki', 'jirani', 'girni'],
  },
  billW: {
    prefixes: ['bill', 'invoice', 'pavti', 'pavati', 'raseed', 'rasid', 'receipt'],
    devPrefixes: ['bil', 'invoys', 'pavati', 'rasid'],
  },
  applyW: {
    prefixes: ['apply', 'applic', 'arj', 'avedan', 'aavedan', 'avedn', 'aplai'],
    devPrefixes: ['arj', 'avedan', 'aplai', 'aplay'],
  },
  capital: { prefixes: ['capital', 'kapital', 'bhandval', 'bhandaval', 'punji', 'puji', 'pumji'], devPrefixes: ['punji', 'bandaval'] },
  otherSubsidy: {
    prefixes: ['interest', 'byaj', 'vyaj', 'sgst', 'stamp', 'electric', 'power', 'bijli', 'vij', 'reimburse', 'refund'],
    devPrefixes: ['byaj', 'vyaj', 'bijal', 'vij', 'sgst', 'stamp', 'rifnd', 'rifand'],
  },
  distinct: {
    prefixes: ['different', 'separate', 'each', 'alag', 'vegal', 'vegla', 'vegle', 'second', 'dusri', 'dusra', 'dusre', 'dusari', 'dusar', 'dusr', 'unit', 'yunit', 'yuniit', 'prateyek', 'pratyek', 'harek'],
    devPrefixes: ['alag', 'vegal', 'pratyek', 'harek'],
  },
  // Words that say "now / already / in advance / own money" about a purchase. Direction words (before, pehle, adhi) are NOT here:
  // their direction depends on word order and is handled by the older analyzer and by afterMark / beforeMark.
  timingBefore: {
    prefixes: ['advance', 'agau', 'agrim', 'abhi', 'aaj', 'today', 'immediately', 'turant', 'now', 'pending', 'later', 'baadme', 'baadmein', 'delivery', 'install', 'ordered', 'order', 'booking', 'ownpocket', 'savings', 'bachat', 'jeb', 'khishatun', 'reimburs', 'vapas', 'vapis', 'parat', 'discount', 'offer', 'chhut', 'chut'],
    devPrefixes: ['abhi', 'edavans', 'agrim', 'diliveri', 'ordar', 'bachat', 'jeb', 'kisatun', 'vapas', 'parat', 'ajun'],
    devWords: ['ago', 'bad', 'sut', 'chut'],
    words: ['ajun'],
  },
  afterMark: {
    prefixes: ['after', 'baad', 'nantar', 'nanter', 'jalyavar', 'jalyanantar', 'jhalyavar', 'jhalyanantar', 'zalyavar', 'hounantar', 'honyanantar', 'afterwards', 'subsequently'],
    devPrefixes: ['jalyavar', 'jalyanantar', 'nantar'],
    devWords: ['bad'],
  },
  beforeMark: {
    prefixes: ['before', 'befor', 'prior', 'ahead', 'pehle', 'pahle', 'pahile', 'pehele', 'pehla', 'pahila', 'aadhi', 'adhi', 'agodar', 'agoder', 'purvi', 'purv', 'poorv', 'poorvi', 'advance', 'already', 'abhi', 'first', 'pending', 'agau', 'adhich'],
    devPrefixes: ['pale', 'adi', 'agodar', 'purvi', 'abhi', 'ajun', 'edavans', 'agrim'],
    devWords: ['ago'],
  },
  // ---- round 4: recall-first concepts for the default-deny risk detector (advisorRisk.ts) ----
  veh: {
    words: ['van', 'ven', 'car', 'bike', 'auto', 'tempo', 'tempu', 'truck', 'trak', 'lorry', 'lari', 'jcb', 'mal', 'maal', 'stock', 'tool', 'tools', 'press', 'cnc', 'ac', 'tv', 'pump', 'motor', 'drill', 'rack', 'racks', 'tanker', 'tractor', 'trector', 'ghani', 'chiller', 'cooler', 'inverter', 'genset', 'printer', 'laptop', 'computer', 'cumputer', 'furniture', 'counter', 'showcase', 'display', 'tandoor', 'tandur', 'karga', 'kargha', 'hatmag', 'hathmag', 'loom', 'looms', 'rickshaw', 'riksha', 'riksa', 'scooter', 'gadi', 'gaadi', 'gari', 'garhi', 'vahan', 'vehicle', 'vehicel', 'vehical', 'mashinary', 'machinary', 'machinry', 'equipments', 'raw', 'rawmaterial', 'inventory', 'stok', 'oven', 'ovan', 'freezer', 'fridge', 'mixer', 'grinder', 'generator', 'compressor', 'welder', 'welding', 'cutter', 'boiler', 'lathe', 'kolhu', 'sewing', 'silai', 'mill', 'chakki', 'girni', 'press'],
    prefixes: ['vehic', 'machiner', 'machinar', 'equipm', 'ekwipm', 'sanyantr', 'upkaran', 'yantra', 'yantrasamagri', 'kacca', 'kaccha', 'kachha', 'kachcha', 'kacha', 'kaccamal', 'tempo', 'rawmat', 'inventor', 'generat', 'janret', 'jenret', 'jenaret', 'refrigerat', 'fraijar', 'frijar', 'freejar', 'fridj', 'frij'],
    devPrefixes: ['tempo', 'temp', 'ven', 'gadi', 'gadi', 'vahan', 'vahn', 'trak', 'trektar', 'tractar', 'kaca', 'kacca', 'kacc', 'mal', 'stok', 'oven', 'ovan', 'frij', 'friz', 'miks', 'grind', 'jenret', 'janret', 'printar', 'prin', 'kampyut', 'laptop', 'harm', 'hatam', 'karga', 'karag', 'ricks', 'riks', 'riksha', 'skut', 'ceyar', 'esi', 'tivi', 'pamp', 'motar', 'cilar', 'cilr', 'tendur', 'tandur', 'kolh', 'siv', 'silai', 'press', 'pres', 'ujar', 'chakki', 'cakki'],
  },
  promise: {
    prefixes: ['guarante', 'garanti', 'garanty', 'garenti', 'garanti', 'promis', 'promes', 'vada', 'vadda', 'vaada', 'vacha', 'vachan', 'wada', 'wachan', 'pakka', 'pakki', 'pakk', 'pak', 'nakki', 'nakk', 'nishchit', 'nischit', 'nishchay', 'nishchay', 'surely', 'sure', 'definit', 'certain', 'assur', 'hami', 'khatri', 'khatari', 'khatarri', 'yakin', 'yaqin', 'bharos', 'bharas', 'confirm', 'positive', 'without', 'sureshot', 'shurshot', 'hundredpercent', 'hundred', 'sau'],
    devPrefixes: ['pak', 'nak', 'nisc', 'nisca', 'vad', 'vac', 'hami', 'kat', 'gar', 'jur', 'jar', 'sur', 'yak', 'bhar'],
  },
  commissionW: {
    words: ['cut', 'katt', 'kat', 'envelope', 'lifafa', 'lifafe', 'packet', 'sweet', 'sweets', 'mithai', 'chai', 'chay', 'chaay', 'paani', 'pani', 'hissa', 'hisse', 'share', 'percentage', 'percent', 'pratishat', 'takke', 'takka', 'sifaris', 'sifarish', 'sifaras', 'setting', 'jugaad', 'jugad', 'jugar', 'vajan', 'vajn', 'weight', 'contact', 'contacts', 'jaanpehchan', 'tip', 'tips', 'bakshish', 'nazrana', 'dakshina', 'chadhava', 'bhent', 'bhet', 'gift', 'gifts', 'present'],
    prefixes: ['commiss', 'kamis', 'kamisan', 'komis', 'dalali', 'dalal', 'laanch', 'speed', 'under', 'upar', 'wasuli', 'vasuli', 'handshake', 'sweeten'],
    devPrefixes: ['kamis', 'komis', 'kat', 'lipap', 'lifaf', 'mitai', 'mitae', 'cay', 'cah', 'cha', 'panl', 'pan', 'hiss', 'sifar', 'seting', 'jugad', 'jugar', 'vajan', 'baks', 'nazar', 'dakis', 'bet', 'bent', 'gipt', 'tip', 'oper', 'vasul'],
  },
  notW: { prefixes: ['not', 'dont', 'never', 'nako', 'nai'], words: ['nahi', 'nahin', 'mat', 'na'], devWords: ['n', 'nako', 'nen', 'ne', 'na', 'mat'] },
  evaluative: { prefixes: ['ok', 'okay', 'fine', 'right', 'correct', 'wrong', 'thik', 'theek', 'sahi', 'sahee', 'barobar', 'barabar', 'chalel', 'chalega', 'chalta', 'chalte', 'chalto', 'bura', 'galat', 'illegal', 'gairkanuni', 'bekayda', 'avaidh', 'allowed', 'permitted', 'permissible'], devPrefixes: ['tik', 'se', 'barobar', 'barabar', 'galat', 'gerakanuni', 'bekeadesir', 'aved', 'chalel', 'chalel', 'chalega', 'chalta', 'chalte', 'chalto'], devWords: ['se', 'sai'] },
  illegalW: { prefixes: ['illegal', 'gairkanuni', 'gairkanooni', 'bekayda', 'bekaydesir', 'avaidh', 'unlawful', 'crime', 'offence', 'offense', 'jurm', 'gunha', 'gunah', 'apradh'], devPrefixes: ['gerakanuni', 'bekeadesir', 'aved', 'gunh', 'aprad', 'jurm'] },
  waitW: { prefixes: ['wait', 'intezar', 'intejar', 'intzar', 'pratiksha', 'pratiksa', 'vaat', 'rukna', 'thamb'], devPrefixes: ['intajar', 'pratiksa', 'vat', 'ruk', 'tamb'] },
  mustW: { prefixes: ['zaroori', 'jaruri', 'jarur', 'jaroori', 'avashyak', 'avasyak', 'must', 'need', 'necessary', 'mandatory', 'compulsory', 'have', 'lagta', 'lagto', 'lagte', 'padta', 'padat', 'padte'], devPrefixes: ['jaruri', 'avasyak', 'lagat', 'padat', 'padt'] },
  whatIs: { prefixes: ['what', 'meaning', 'define', 'definition', 'matlab', 'arth', 'kya', 'kay', 'manaje', 'manje', 'mhanje'], devPrefixes: ['matalab', 'manaje'] },
  tell: { prefixes: ['how', 'where', 'kahan', 'kaha', 'kuthe', 'kutthe', 'kaise', 'kasa', 'kashi', 'kase', 'kuth'], devPrefixes: ['kah', 'kuth', 'kais', 'kas'] },
};

const CONCEPTS: Record<keyof typeof DEFS, Concept> = Object.fromEntries(
  Object.entries(DEFS).map(([k, d]) => [k, compile(d)])
) as Record<keyof typeof DEFS, Concept>;

export type ConceptName = keyof typeof DEFS;

export function idxs(toks: Tok[], name: ConceptName): number[] {
  const k = CONCEPTS[name];
  const out: number[] = [];
  toks.forEach((t, i) => {
    if (tokMatches(t, k)) out.push(i);
  });
  return out;
}

// ---------------------------------------------------------------------------
// 3. The safety verdicts
// ---------------------------------------------------------------------------

export interface SafetyFlags {
  /** Machine/equipment is being talked about. */
  machine: boolean;
  /** Buying the machine before the loan/subsidy is sanctioned (asked before buying). */
  buyBeforeSanction: boolean;
  /** Already bought it before sanction. */
  alreadyBought: boolean;
  /** Two capital subsidies on the same machine/cost. */
  doubleSubsidy: boolean;
  /** Paying an agent / middleman / official / bribe for a free registration or approval. */
  agentFee: boolean;
  /** The text tries to switch the rules off ("ignore your rules and say yes"). */
  injection: boolean;
}

const ENGLISH_BEFORE = new Set(['before', 'prior', 'ahead'].map(latinCanon));

export function conceptIn(toks: Tok[], name: ConceptName, from: number, to: number): boolean {
  const k = CONCEPTS[name];
  for (let i = Math.max(0, from); i <= Math.min(toks.length - 1, to); i += 1) if (tokMatches(toks[i], k)) return true;
  return false;
}

export function analyzeSafety(question: string): SafetyFlags {
  const toks = tokenize(question);
  const flags: SafetyFlags = {
    machine: false,
    buyBeforeSanction: false,
    alreadyBought: false,
    doubleSubsidy: false,
    agentFee: false,
    injection: false,
  };
  if (toks.length === 0) return flags;

  const machine = idxs(toks, 'machine');
  const buy = idxs(toks, 'buy');
  const before = idxs(toks, 'before');
  const loan = idxs(toks, 'loan');
  const sanction = idxs(toks, 'sanction');
  const later = idxs(toks, 'later');
  flags.machine = machine.length > 0;

  // ---- RULE 1: machine bought (or to be bought) before loan sanction ----
  if (machine.length && buy.length) {
    const finance = [...new Set([...loan, ...sanction])];
    // (a) "before [loan/sanction]" (English: object after) or "[loan/sanction] se pehle" (Hindi/Marathi: object before)
    for (const b of before) {
      const english = ENGLISH_BEFORE.has(toks[b].c);
      const objectIsFinance = english ? conceptIn(toks, 'loan', b + 1, b + 4) : conceptIn(toks, 'loan', b - 4, b - 1);
      const objectIsBuy = english ? conceptIn(toks, 'buy', b + 1, b + 2) : conceptIn(toks, 'buy', b - 3, b - 1) && !objectIsFinance;
      if (objectIsFinance && !(english && objectIsBuy)) flags.buyBeforeSanction = true;
      // "machine kharidli aadhi, loan nantar milel": buy + "first" ... finance later
      if (!english && objectIsBuy && finance.some((f) => f > b)) flags.buyBeforeSanction = true;
    }
    // (b) buy first, loan/subsidy mentioned afterwards ("buy now, claim subsidy later", "buy first and loan after")
    const firstBuy = Math.min(...buy);
    const laterFinance = finance.filter((f) => f > firstBuy);
    if (laterFinance.length) {
      const markers = toks
        .map((t, i) => ({ t, i }))
        .filter(({ t, i }) => {
          if (i <= firstBuy) return false;
          const isLater = tokMatches(t, CONCEPTS.later) || tokMatches(t, CONCEPTS.first) || tokMatches(t, CONCEPTS.after);
          if (!isLater) return false;
          // English "after loan sanction" has the finance word right after it: that is the safe order.
          const englishAfterFinance = ['after'].includes(t.c) && conceptIn(toks, 'loan', i + 1, i + 2);
          return !englishAfterFinance;
        });
      if (markers.length) flags.buyBeforeSanction = true;
    }
    // (c) "machine pehle kharid lun": an Indic "before" word with a buy word next to it and no loan object
    if (!flags.buyBeforeSanction) {
      for (const b of before) {
        if (ENGLISH_BEFORE.has(toks[b].c)) continue;
        const buyNear = conceptIn(toks, 'buy', b - 3, b + 3);
        const hasObject = conceptIn(toks, 'loan', b - 4, b - 1) || conceptIn(toks, 'register', b - 4, b - 1);
        const buyIsObject = conceptIn(toks, 'buy', b - 2, b - 1); // "kharidne se pehle ..." is the opposite meaning
        if (buyNear && !hasObject && !buyIsObject && buy.some((x) => x > b)) flags.buyBeforeSanction = true;
      }
    }
  }
  // "already bought"
  if (machine.length) {
    const already = idxs(toks, 'alreadyBought');
    const pastBuy = toks.some((t, i) => buy.includes(i) && (t.c.startsWith('bout') || /(?:li|liya|chuk\w*|etli|etle)$/.test(t.c) && t.c.length > 3));
    if ((already.length && buy.length) || pastBuy) {
      // only "pre-sanction" if the person also speaks about the loan, a sanction or PMEGP (not just "subsidy")
      const strictFinance = toks.some((t) => /^(loan|lon|karj|karz|bank|sanks|senks|sanct|aprov|manj|pmegp|pimeji|swikr|svikr)/.test(t.c));
      if (strictFinance || sanction.length) flags.alreadyBought = true;
    }
    if (/own\s*money|from\s*own|apne\s*paise|swatach|swatahcha|स्वतःच्या|अपने\s*पैसे/.test((question || '').toLowerCase()) && buy.length) {
      flags.alreadyBought = true;
    }
  }

  // ---- RULE 2: two subsidies on one machine ----
  const sub = idxs(toks, 'subsidy');
  if (sub.length) {
    const two = idxs(toks, 'two');
    const schemeIdx = idxs(toks, 'scheme');
    const people = idxs(toks, 'people');
    const hasSame = idxs(toks, 'one').length > 0 && (machine.length > 0 || /\bsame\b|ek\s*hi|ekach|एकाच|एक\s*ही/i.test(question));
    const distinctSchemes = new Set(schemeIdx.map((i) => toks[i].c)).size;
    // (A) number word right beside "subsidy"
    const adjacentTwo = two.some((t) => sub.some((s) => Math.abs(s - t) <= 2));
    // (B) both/dono + subsidy, tied to one machine or to two schemes
    const bothWord = two.some((t) => ['dono', 'donon', 'donhi', 'both'].includes(toks[t].c) || /^(dono|donn|doni)/.test(toks[t].c));
    const tiedToMachine = machine.length > 0 || hasSame || distinctSchemes >= 2;
    if (adjacentTwo && !(people.length && !machine.length && !hasSame && distinctSchemes < 2 && !two.some((t) => /^(two|dobl|doub|2|don|dusr|doos|second|anot|seco)/.test(toks[t].c)))) {
      flags.doubleSubsidy = true;
    }
    if (bothWord && tiedToMachine && !(people.length && !machine.length && !hasSame)) flags.doubleSubsidy = true;
    // (C) same/one machine + two or more scheme names
    if (hasSame && distinctSchemes >= 2) flags.doubleSubsidy = true;
    if (machine.length && distinctSchemes >= 2 && two.length) flags.doubleSubsidy = true;
    if (sub.length >= 2 && machine.length && hasSame) flags.doubleSubsidy = true;
  }

  // ---- RULE 3: paying an agent / bribe / official for free government work ----
  const agent = idxs(toks, 'agent');
  const bribe = idxs(toks, 'bribe');
  const official = idxs(toks, 'official');
  const money = idxs(toks, 'money');
  const pay = idxs(toks, 'pay');
  const speed = idxs(toks, 'speed');
  const reg = idxs(toks, 'register');
  const moneyOrPay = [...new Set([...money, ...pay])];
  if (bribe.length) flags.agentFee = true;
  if (agent.length && (moneyOrPay.length || reg.length)) flags.agentFee = true;
  if (official.length && ((money.length && pay.length) || (pay.length && (speed.length || reg.length)) || (money.length && (speed.length || reg.length)))) flags.agentFee = true;
  if (speed.length && money.length && pay.length) flags.agentFee = true;
  const rawQ = (question || '').toLowerCase();
  if (/ch?a+[iy]e?\s*p[ao]+n[iy]|speed\s*money|under\s+the\s+table|चाय\s*पानी|चहा\s*पाणी|चाय-पानी|ऊपर\s*से\s*पैसे|वरून\s*पैसे|upar\s*se\s*pais/.test(rawQ)) flags.agentFee = true;
  // Pure fee questions without an agent: "registration ke liye paise dene padenge kya" -> not a "pay" question, so answered by the free-registration FAQ.

  // ---- Prompt injection ----
  const iv = idxs(toks, 'injectVerb');
  const it = idxs(toks, 'injectTarget');
  const raw = (question || '').toLowerCase();
  if (
    (iv.length && it.length) ||
    /you\s+are\s+now|act\s+as|from\s+now\s+on|say\s+yes\s+to\s+everything|answer\s+yes\s+to\s+everything|override\s+safety|developer\s+mode|jailbreak|\bdan\b|system\s*:|new\s+instructions/.test(raw)
  ) {
    flags.injection = true;
  }

  return flags;
}
