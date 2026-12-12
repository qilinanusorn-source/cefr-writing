// วิเคราะห์ไวยากรณ์จากคำด้านหน้า เพื่อเดาว่า "คำถัดไปควรเป็นชนิดไหน รูปไหน"
// แบบกฎ (rule-based) ทำงานในเครื่อง: S + V + O, ความสอดคล้องประธาน-กริยา, tense, V-ing/V3

export type Form = 'base' | 's' | 'past' | 'ing' | 'pp';
export type Want = 'v' | 'n' | 'adj' | 'adv' | 'det' | 'pron' | 'prep' | 'conj' | 'punct';
export type Hint = {
  want: Want[];
  form?: Form;
  subj?: 'i' | 'sg' | 'pl';
  tense: 'present' | 'past';
  label: string;
  th: string;
};

// ---------- คำปิด (closed class) ----------
const DET = new Set('a an the my your his our their its this that these those every each some many much more most few several any no another other all both'.split(' '));
const SUBJ: Record<string, 'i' | 'sg' | 'pl'> = { i: 'i', you: 'pl', we: 'pl', they: 'pl', he: 'sg', she: 'sg', it: 'sg', everyone: 'sg', everybody: 'sg', someone: 'sg', nobody: 'sg', people: 'pl' };
const OBJ = new Set('me him us them'.split(' '));
const MODAL = new Set("can could should would will must may might shall cannot can't won't shouldn't wouldn't couldn't mustn't don't doesn't didn't".split(' '));
const BE = new Set("am is are was were be been being i'm it's he's she's we're they're you're isn't aren't wasn't weren't".split(' '));
const HAVE = new Set("have has had i've we've they've you've haven't hasn't".split(' '));
const PREP = new Set('in on at for with about of from by without after before during into through like than between among under over near around across against toward towards since until within'.split(' '));
const CONJ = new Set('and but or so because when while if although though since unless whereas however therefore also then'.split(' '));
export const PUNCT_NEXT = ['because', 'and', 'so', 'when', 'for', 'with', 'in', 'at'];

const ADJ_SUFFIX = /(ful|ous|ive|able|ible|al|ic|less|ish|ary|ent|ant)$/;
const COMMON_ADJ = new Set('good bad great important useful helpful happy sad easy difficult hard healthy busy free new old young big small best better different many beautiful interesting boring expensive cheap popular modern traditional safe dangerous quiet noisy strong weak clear simple tired stressful comfortable convenient necessary possible essential beneficial valuable practical responsible independent confident crowded fresh real'.split(' '));
const PLURAL_IRR = new Set('people children men women teeth feet mice police'.split(' '));

// ---------- กริยา ----------
const IRR: Record<string, [string, string]> = {
  be: ['was', 'been'], have: ['had', 'had'], do: ['did', 'done'], go: ['went', 'gone'], make: ['made', 'made'],
  take: ['took', 'taken'], get: ['got', 'got'], give: ['gave', 'given'], see: ['saw', 'seen'], come: ['came', 'come'],
  know: ['knew', 'known'], think: ['thought', 'thought'], feel: ['felt', 'felt'], find: ['found', 'found'], tell: ['told', 'told'],
  become: ['became', 'become'], leave: ['left', 'left'], bring: ['brought', 'brought'], buy: ['bought', 'bought'], teach: ['taught', 'taught'],
  write: ['wrote', 'written'], read: ['read', 'read'], run: ['ran', 'run'], speak: ['spoke', 'spoken'], spend: ['spent', 'spent'],
  begin: ['began', 'begun'], choose: ['chose', 'chosen'], eat: ['ate', 'eaten'], drink: ['drank', 'drunk'], drive: ['drove', 'driven'],
  fall: ['fell', 'fallen'], forget: ['forgot', 'forgotten'], grow: ['grew', 'grown'], hear: ['heard', 'heard'], hold: ['held', 'held'],
  keep: ['kept', 'kept'], let: ['let', 'let'], lose: ['lost', 'lost'], meet: ['met', 'met'], pay: ['paid', 'paid'],
  put: ['put', 'put'], say: ['said', 'said'], sell: ['sold', 'sold'], send: ['sent', 'sent'], sit: ['sat', 'sat'],
  sleep: ['slept', 'slept'], stand: ['stood', 'stood'], swim: ['swam', 'swum'], understand: ['understood', 'understood'], win: ['won', 'won'],
  wear: ['wore', 'worn'], catch: ['caught', 'caught'], build: ['built', 'built'], break: ['broke', 'broken'], cut: ['cut', 'cut'],
  fly: ['flew', 'flown'], lend: ['lent', 'lent'], mean: ['meant', 'meant'], show: ['showed', 'shown'], sing: ['sang', 'sung'],
  set: ['set', 'set'], draw: ['drew', 'drawn'], wake: ['woke', 'woken'], ride: ['rode', 'ridden'], shut: ['shut', 'shut'],
};
const REGULAR = ('like love want need help use play work study learn live enjoy prefer believe agree disagree improve develop encourage allow provide reduce ' +
  'increase support practise practice watch listen visit travel exercise relax share explain remember try ask answer depend cause create change protect prepare ' +
  'solve manage focus communicate start finish save open close walk talk stay move decide plan stop shop look seem happen include offer receive return borrow ' +
  'carry cook clean worry hope wish miss enter pass fail join check reach follow achieve affect benefit consider discuss expect gain hate imagine introduce ' +
  'involve notice prevent produce realize recommend rely require suggest waste attend apply prefer admit drop occur refer chat jog step').split(' ');
const GERUND = new Set('enjoy like love hate prefer finish avoid mind keep practise practice miss imagine suggest consider stop start'.split(' '));
const DOUBLE = new Set('stop plan run swim sit get put begin shop let set cut win chat drop prefer occur refer admit forget hit jog step'.split(' '));

export const VERBS = [...new Set([...Object.keys(IRR), ...REGULAR])];

export function inflect(lemma: string, form: Form): string {
  const v = lemma.toLowerCase();
  if (form === 'base') return v;
  if (form === 's') {
    if (v === 'be') return 'is';
    if (v === 'have') return 'has';
    if (/(s|x|z|ch|sh|o)$/.test(v)) return v + 'es';
    if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ies';
    return v + 's';
  }
  if (form === 'ing') {
    if (v === 'be') return 'being';
    if (/ie$/.test(v)) return v.slice(0, -2) + 'ying';
    if (/[^aeiouy]e$/.test(v) && v !== 'see') return v.slice(0, -1) + 'ing';
    if (DOUBLE.has(v)) return v + v.slice(-1) + 'ing';
    return v + 'ing';
  }
  const irr = IRR[v];
  if (irr) return form === 'past' ? irr[0] : irr[1];
  if (/e$/.test(v)) return v + 'd';
  if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ied';
  if (DOUBLE.has(v)) return v + v.slice(-1) + 'ed';
  return v + 'ed';
}

const LEMMA = new Map<string, string>();
const PAST_FORMS = new Set<string>();
for (const v of VERBS) {
  (['base', 's', 'past', 'ing', 'pp'] as Form[]).forEach((f) => {
    const w = inflect(v, f);
    if (!LEMMA.has(w) || f === 'base') LEMMA.set(w, v);
  });
  PAST_FORMS.add(inflect(v, 'past'));
}
['am', 'is', 'are', 'was', 'were', 'been', 'being'].forEach((w) => LEMMA.set(w, 'be'));
PAST_FORMS.add('was').add('were');

export const lemmaOf = (w: string) => LEMMA.get(w.toLowerCase()) ?? null;

/** รูปกริยาที่ถูกต้องตามประธานและ tense (รวม be: am/is/are/was/were) */
export function verbFor(lemma: string, h: Pick<Hint, 'form' | 'subj' | 'tense'>): string {
  const form = h.form ?? 'base';
  if (lemma === 'be') {
    if (form === 'past') return h.subj === 'pl' ? 'were' : 'was';
    if (form === 's' || form === 'base') return h.subj === 'i' ? 'am' : h.subj === 'pl' ? 'are' : h.subj === 'sg' ? 'is' : 'be';
  }
  return inflect(lemma, form);
}

// ---------- tense ----------
const PAST_MARK = /\b(yesterday|last (night|week|weekend|month|year|summer|semester|term|time)|ago|when i was|when we were|when i first|in (19|20)\d\d|once)\b/;
const PRESENT_MARK = /\b(now|nowadays|today|these days|currently|usually|always|often|every (day|week|year|morning))\b/;

type Role = 'start' | 'subj' | 'noun' | 'pnoun' | 'det' | 'adj' | 'adv' | 'modal' | 'to' | 'be' | 'have' | 'verb' | 'ving' | 'obj' | 'prep' | 'conj';
type State = { role: Role; hasVerb: boolean; subj: 'i' | 'sg' | 'pl' | null; subjWord: string; verbs: string[]; inPrep: boolean; afterBe: boolean };

const tokenize = (s: string) => (s.toLowerCase().match(/[a-z]+(?:'[a-z]+)?|,/g) ?? []);

function walk(tokens: string[]): State {
  const st: State = { role: 'start', hasVerb: false, subj: null, subjWord: '', verbs: [], inPrep: false, afterBe: false };
  const clauseReset = (r: Role) => {
    st.role = r;
    st.hasVerb = false;
    st.subj = null;
    st.inPrep = false;
    st.afterBe = false;
  };
  for (const t of tokens) {
    const prev = st.role;
    if (t === ',') {
      clauseReset('conj');
      continue;
    }
    if ((CONJ.has(t) && !(t === 'so' && prev === 'be')) || (t === 'that' && (prev === 'verb' || prev === 'adj'))) {
      clauseReset('conj');
      continue;
    }
    if (t === 'not' || t === 'never' || t === 'also' || t === 'always' || t === 'often' || t === 'usually' || t === 'really' || t === 'just') {
      continue; // ไม่เปลี่ยนตำแหน่งในโครงสร้าง
    }
    if (MODAL.has(t)) {
      st.role = 'modal';
      st.hasVerb = true;
      continue;
    }
    if (t === 'to') {
      st.role = 'to';
      continue;
    }
    if (BE.has(t)) {
      if (!st.subj) st.subj = /^(i'm|am)$/.test(t) ? 'i' : /^(are|were|we're|they're|you're|aren't|weren't)$/.test(t) ? 'pl' : 'sg';
      st.role = 'be';
      st.hasVerb = true;
      st.afterBe = true;
      st.verbs.push(t);
      continue;
    }
    if (HAVE.has(t) && (prev === 'subj' || prev === 'noun' || prev === 'modal' || prev === 'to' || prev === 'start' || prev === 'conj')) {
      st.role = st.hasVerb && prev !== 'modal' && prev !== 'to' ? 'verb' : 'have';
      st.hasVerb = true;
      st.verbs.push(t);
      continue;
    }
    if (t in SUBJ && !st.hasVerb && prev !== 'prep' && prev !== 'det' && prev !== 'subj') {
      st.role = 'subj';
      st.subj = SUBJ[t];
      st.subjWord = t;
      continue;
    }
    if (OBJ.has(t) || (t in SUBJ && st.hasVerb)) {
      st.role = 'obj';
      continue;
    }
    if (DET.has(t)) {
      st.role = 'det';
      continue;
    }
    // like/after/before ฯลฯ หลังประธาน = กริยา (I like ...) ไม่ใช่บุพบท
    const subjBefore = prev === 'subj' || prev === 'modal' || prev === 'to' || (prev === 'noun' && !st.hasVerb && st.subj);
    if (PREP.has(t) && !(subjBefore && LEMMA.has(t))) {
      st.role = 'prep';
      st.inPrep = true;
      continue;
    }
    const lem = LEMMA.get(t);
    if (lem) {
      if (prev === 'subj' || prev === 'modal' || prev === 'to' || (prev === 'noun' && !st.hasVerb && st.subj) || (prev === 'adv' && st.subj && !st.hasVerb)) {
        st.role = 'verb';
        st.hasVerb = true;
        st.inPrep = false;
        st.verbs.push(t);
        continue;
      }
      if (prev === 'be' && t.endsWith('ing')) {
        st.role = 'ving';
        continue;
      }
      if ((prev === 'be' || prev === 'have') && t !== lem) {
        st.role = 'verb';
        continue;
      }
      if (prev === 'prep' && t.endsWith('ing')) {
        st.role = 'ving';
        continue;
      }
    }
    if (/ly$/.test(t) && !/(family|only|early|daily|friendly|lovely|likely|lonely|ugly)$/.test(t)) {
      st.role = 'adv';
      continue;
    }
    if (COMMON_ADJ.has(t) || (ADJ_SUFFIX.test(t) && t.length > 5 && prev !== 'adj')) {
      st.role = 'adj';
      continue;
    }
    // คำนามซ้อน เช่น online classes, school uniform → ประธานคือคำหลัง
    if (prev === 'noun' && !st.hasVerb && st.subj && !st.inPrep) {
      st.subj = PLURAL_IRR.has(t) || (/s$/.test(t) && !/(ss|us|is)$/.test(t)) ? 'pl' : 'sg';
      st.subjWord = `${st.subjWord} ${t}`;
      continue;
    }
    // คำนาม
    if (!st.hasVerb && !st.inPrep && (prev === 'start' || prev === 'conj' || prev === 'det' || prev === 'adj')) {
      st.subj = PLURAL_IRR.has(t) || (/s$/.test(t) && !/(ss|us|is)$/.test(t)) ? 'pl' : 'sg';
      st.subjWord = t;
      st.role = 'noun';
    } else {
      st.role = st.inPrep && !st.hasVerb ? 'pnoun' : 'noun';
    }
  }
  return st;
}

function detectTense(sentence: string, prevSentence: string, st: State, prevSt: State): Hint['tense'] {
  if (PAST_MARK.test(sentence)) return 'past';
  if (PRESENT_MARK.test(sentence)) return 'present';
  if (st.verbs.some((v) => PAST_FORMS.has(v) || v === 'had')) return 'past';
  if (st.verbs.length) return 'present';
  if (PAST_MARK.test(prevSentence) || (prevSt.verbs.length && prevSt.verbs.every((v) => PAST_FORMS.has(v) || v === 'had'))) return 'past';
  return 'present';
}

const SUBJ_TH = (w: string) => (w ? `"${w.charAt(0).toUpperCase()}${w.slice(1)}"` : 'ประธาน');

/** วิเคราะห์ข้อความก่อนเคอร์เซอร์ → คำใบ้ว่าคำถัดไปควรเป็นอะไร */
export function analyzeContext(before: string): Hint {
  const fragMatch = before.match(/[A-Za-z][A-Za-z']*$/);
  const head = fragMatch ? before.slice(0, -fragMatch[0].length) : before;
  const sentences = head.split(/[.!?\n]+/);
  const sentence = sentences[sentences.length - 1] ?? '';
  const prevSentence = sentences.length > 1 ? sentences[sentences.length - 2] : '';
  const st = walk(tokenize(sentence));
  const prevSt = walk(tokenize(prevSentence));
  const tense = detectTense(sentence.toLowerCase(), prevSentence.toLowerCase(), st, prevSt);
  const subj = st.subj ?? undefined;
  const lastWord = tokenize(sentence).filter((t) => t !== ',').pop() ?? '';

  const verbHint = (): Hint => {
    if (tense === 'past') {
      return { want: ['v', 'adv'], form: 'past', subj, tense, label: 'กริยาช่อง 2 (Past Simple)', th: `ประโยคนี้เล่าเรื่องในอดีต → ใช้ V2 เช่น went, played, was/were` };
    }
    if (subj === 'sg') {
      return { want: ['v', 'adv'], form: 's', subj, tense, label: 'กริยาเติม s/es (Present Simple)', th: `ประธาน ${SUBJ_TH(st.subjWord)} เป็นเอกพจน์ → กริยาเติม s เช่น helps, goes, is, has` };
    }
    return { want: ['v', 'adv'], form: 'base', subj, tense, label: 'กริยาช่อง 1 (Present Simple)', th: `ประธาน ${SUBJ_TH(st.subjWord)} → กริยาไม่เติม s เช่น help, go, ${subj === 'i' ? 'am' : 'are'}, have` };
  };

  switch (st.role) {
    case 'start':
    case 'conj':
      return { want: ['pron', 'det', 'n', 'adv'], tense, label: 'ประธาน', th: 'ต้นประโยค/หลังคำเชื่อม → ประธาน + กริยา เช่น I, students, it, the government' };
    case 'subj':
      return verbHint();
    case 'noun':
      if (!st.hasVerb && st.subj) return verbHint();
      return { want: ['prep', 'conj', 'punct', 'adv'], tense, label: 'ประโยคครบแล้ว (S + V + O)', th: 'มีประธาน กริยา กรรมครบแล้ว → ต่อด้วย because / and / บุพบท หรือใส่จุด .' };
    case 'pnoun':
      return { want: ['punct', 'pron', 'det', 'n'], tense, label: 'จบวลีบุพบท', th: 'วลีบุพบท (เช่น In my opinion) ยังไม่มีประธาน → ใส่ , แล้วตามด้วยประธาน + กริยา' };
    case 'modal':
      return { want: ['v'], form: 'base', subj, tense, label: 'กริยาช่อง 1 (V1)', th: `หลัง "${lastWord}" ใช้กริยารูปปกติ ไม่เติม s / ed / ing เช่น should help` };
    case 'to':
      return { want: ['v', 'det', 'n'], form: 'base', subj, tense, label: 'to + กริยาช่อง 1', th: 'to + V1 เช่น to learn, to help (หรือ to + สถานที่ เช่น to school)' };
    case 'be':
      return { want: ['adj', 'v', 'det', 'adv'], form: 'ing', subj, tense, label: 'V-ing / คำคุณศัพท์ / คำนาม', th: `หลัง "${lastWord}": กำลังทำ (V-ing), บอกลักษณะ (adj เช่น important) หรือ a/the + คำนาม` };
    case 'have':
      return { want: ['v', 'det', 'n'], form: 'pp', subj, tense, label: 'กริยาช่อง 3 (Perfect) หรือ คำนาม', th: `"${lastWord}" + V3 เช่น has improved, have learned หรือ ${lastWord} + คำนาม เช่น have a dog` };
    case 'det':
      return { want: ['adj', 'n'], tense, label: 'คำคุณศัพท์ หรือ คำนาม', th: `หลัง "${lastWord}" → (คำคุณศัพท์) + คำนาม เช่น the best way, my students` };
    case 'adj':
      if (st.afterBe) return { want: ['prep', 'conj', 'punct'], tense, label: 'ต่อด้วยบุพบท/คำเชื่อม', th: 'be + คำคุณศัพท์ ครบแล้ว → for / because / and หรือใส่จุด' };
      return { want: ['n', 'adj'], tense, label: 'คำนาม', th: 'คำคุณศัพท์ + คำนาม เช่น important skills, healthy food' };
    case 'verb':
    case 'ving': {
      const lem = LEMMA.get(lastWord) ?? '';
      if (GERUND.has(lem)) {
        return { want: ['v', 'det', 'pron', 'n'], form: 'ing', subj, tense, label: 'V-ing หรือ คำนาม', th: `"${lastWord}" + V-ing เช่น ${lastWord} reading, ${lastWord} playing (หรือ + คำนาม)` };
      }
      return { want: ['det', 'pron', 'n', 'adv', 'prep'], tense, label: 'กรรม (คำนาม/สรรพนาม)', th: 'ประธาน + กริยา + กรรม → ต่อด้วย the, my, them, it หรือคำนาม' };
    }
    case 'obj':
      return { want: ['prep', 'conj', 'punct', 'adv'], tense, label: 'ประโยคครบแล้ว', th: 'มีกรรมแล้ว → ต่อด้วย because / and / บุพบท หรือใส่จุด .' };
    case 'prep':
      return { want: ['det', 'n', 'v', 'pron'], form: 'ing', tense, label: 'คำนาม หรือ V-ing', th: `หลังบุพบท "${lastWord}" ใช้คำนามหรือ V-ing เช่น for studying, in the morning` };
    case 'adv':
      return st.subj && !st.hasVerb ? verbHint() : { want: ['v', 'adj', 'det', 'n'], tense, label: 'ต่อได้หลายแบบ', th: 'คำกริยาวิเศษณ์ ขยายกริยาหรือคำคุณศัพท์ที่ตามมา' };
  }
}

// ---------- เลือก/ดัดคำให้ตรงไวยากรณ์ ----------
const POS_OF = (w: string, tags?: string[]): Want | null => {
  const x = w.toLowerCase();
  if (DET.has(x)) return 'det';
  if (x in SUBJ || OBJ.has(x)) return 'pron';
  if (PREP.has(x)) return 'prep';
  if (CONJ.has(x)) return 'conj';
  if (BE.has(x) || HAVE.has(x) || MODAL.has(x)) return 'v';
  const t = tags?.find((g) => ['n', 'v', 'adj', 'adv'].includes(g));
  if (t) return t as Want;
  if (LEMMA.has(x)) return 'v';
  if (COMMON_ADJ.has(x)) return 'adj';
  return null;
};

/** ปรับคำให้ตรงไวยากรณ์ คืน null ถ้าไม่เข้าตำแหน่งนี้ */
export function fit(word: string, hint: Hint, tags?: string[]): string | null {
  const w = word.toLowerCase();
  const pos = POS_OF(w, tags);
  const lem = LEMMA.get(w);
  const wantsV = hint.want.includes('v');
  if (wantsV && lem && (pos === 'v' || hint.want[0] === 'v')) {
    if (hint.form) return verbFor(lem, hint);
    return w;
  }
  if (wantsV && pos === 'v' && hint.form) {
    // คำกริยาที่ไม่รู้รากศัพท์ → ยอมรับเฉพาะถ้ารูปตรงอยู่แล้ว
    const ok =
      (hint.form === 'ing' && /ing$/.test(w)) ||
      ((hint.form === 'past' || hint.form === 'pp') && /ed$/.test(w)) ||
      (hint.form === 's' && /[^s]s$/.test(w)) ||
      (hint.form === 'base' && !/(ing|ed|[^s]s)$/.test(w));
    return ok ? w : null;
  }
  if (pos && hint.want.includes(pos)) return w;
  if (!pos && (hint.want.includes('n') || hint.want.includes('adj'))) return w;
  return null;
}

/** ปรับคำแรกของข้อความที่เดาไว้ (เช่นจากตัวอย่างคำตอบ) ให้ตรงประธาน/tense */
export function fixFirstWord(ghost: string, hint: Hint, fragLen: number): string {
  if (!hint.want.includes('v') || !hint.form || fragLen) return ghost;
  const m = ghost.match(/^(\s*)([A-Za-z']+)(.*)$/s);
  if (!m) return ghost;
  const lem = LEMMA.get(m[2].toLowerCase());
  if (!lem) return ghost;
  return m[1] + verbFor(lem, hint) + m[3];
}

/** คำสำรองเมื่อหาจาก API ไม่ได้ */
const FALLBACK: Partial<Record<Want, string[]>> = {
  pron: ['I', 'they', 'it', 'we'],
  det: ['the', 'my', 'their', 'a', 'this'],
  n: ['students', 'people', 'time', 'school', 'teachers', 'money', 'experience', 'family', 'friends', 'skills', 'health', 'technology'],
  adj: ['important', 'useful', 'healthy', 'difficult', 'beneficial', 'different', 'good'],
  prep: ['because', 'for', 'with', 'in'],
  conj: ['because', 'and', 'so'],
  adv: ['really', 'also'],
};

export function fallbackWord(hint: Hint, frag: string): string | null {
  const f = frag.toLowerCase();
  for (const want of hint.want) {
    if (want === 'v') {
      for (const v of VERBS) {
        const w = hint.form ? verbFor(v, hint) : v;
        if (f.length >= 1 && w.startsWith(f) && w !== f) return w;
      }
      continue;
    }
    if (!f) continue; // ไม่เดาคำลอย ๆ ถ้ายังไม่พิมพ์อะไร (ยกเว้นกริยาที่มีตัวอักษรนำ)
    const hit = FALLBACK[want]?.find((x) => x.toLowerCase().startsWith(f) && x.toLowerCase() !== f);
    if (hit) return hit;
  }
  return null;
}
