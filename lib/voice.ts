// เสียงอ่าน "แบบ TOEIC": ชัด นิ่ง จังหวะสม่ำเสมอ เว้นช่วงระหว่างประโยค และเลือกสำเนียงได้ (US / UK / AU / CA)
// ใช้เสียงในเครื่อง (Web Speech API) ฟรี ไม่ต้องเรียก server

export type Accent = 'us' | 'uk' | 'au' | 'ca' | 'mix';
export type Gender = 'female' | 'male' | 'any';
export type VoiceSettings = { style: 'toeic' | 'normal'; accent: Accent; gender: Gender; voice?: string };

const KEY = 'krunu-voice';
export const VOICE_EVT = 'krunu-voice-change';
const DEFAULTS: VoiceSettings = { style: 'toeic', accent: 'us', gender: 'any' };

export const ACCENTS: { id: Accent; label: string; lang: string[] }[] = [
  { id: 'us', label: '🇺🇸 อเมริกัน', lang: ['en-US'] },
  { id: 'uk', label: '🇬🇧 อังกฤษ', lang: ['en-GB'] },
  { id: 'au', label: '🇦🇺 ออสเตรเลีย', lang: ['en-AU'] },
  { id: 'ca', label: '🇨🇦 แคนาดา', lang: ['en-CA'] },
  { id: 'mix', label: '🔀 สลับสำเนียงแบบข้อสอบ', lang: [] },
];

const FEMALE = /aria|jenny|ana\b|michelle|emma|ava|sonia|libby|maisie|natasha|clara|samantha|kate|serena|karen|susan|zira|hazel|catherine|linda|allison|joanna|salli|kimberly|olivia|amy|female|nicky|tessa|moira|fiona|victoria|ivy|sara|elizabeth|jane|nancy|amber|ashley|cora|monica|aria/i;
const MALE = /guy|davis|andrew|brian|christopher|eric|roger|steffan|ryan|thomas|william|liam|daniel|alex\b|aaron|\blee\b|david|mark|george|james|male|matthew|joey|justin|arthur|oliver|fred|tom\b|rishi|gordon|brandon|jason|tony|ken\b/i;

export function loadSettings(): VoiceSettings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return DEFAULTS;
  }
}
export function saveSettings(s: VoiceSettings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
  window.dispatchEvent(new Event(VOICE_EVT));
}

export function genderOf(v: SpeechSynthesisVoice): Gender {
  if (FEMALE.test(v.name)) return 'female';
  if (MALE.test(v.name)) return 'male';
  return 'any';
}

/** คะแนนคุณภาพเสียง: เสียง Natural/Neural/Online ของ Edge, เสียง Google, เสียง Enhanced ของ Apple ได้ก่อน */
function quality(v: SpeechSynthesisVoice) {
  let q = 0;
  if (/natural|neural/i.test(v.name)) q += 10;
  if (/online/i.test(v.name)) q += 3;
  if (/premium|enhanced/i.test(v.name)) q += 6;
  if (/google/i.test(v.name)) q += 5;
  if (/samantha|daniel|karen|kate|serena|alex|aria|jenny|guy|sonia|ryan|natasha|william|clara|liam/i.test(v.name)) q += 2;
  if (/compact|espeak|novelty|whisper|bad news|bells|bubbles|zarvox|trinoids|cellos|organ|jester|wobble|boing|albert|bahh/i.test(v.name)) q -= 20;
  return q;
}

export function englishVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return speechSynthesis.getVoices().filter((v) => /^en[-_]/i.test(v.lang) || v.lang === 'en');
}

const norm = (l: string) => l.replace('_', '-');

export function voicesFor(accent: Exclude<Accent, 'mix'>, gender: Gender) {
  const langs = ACCENTS.find((a) => a.id === accent)!.lang;
  return englishVoices()
    .filter((v) => langs.includes(norm(v.lang)))
    .sort((a, b) => {
      const g = (v: SpeechSynthesisVoice) => (gender === 'any' || genderOf(v) === gender ? 5 : 0);
      return quality(b) + g(b) - (quality(a) + g(a));
    });
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** เลือกเสียงตามที่ตั้งไว้ (ถ้าเครื่องไม่มีสำเนียงนั้น → ใช้อเมริกัน) */
export function chooseVoice(text = '', s = loadSettings()): SpeechSynthesisVoice | null {
  const all = englishVoices();
  if (!all.length) return null;
  if (s.voice && s.accent !== 'mix') {
    const v = all.find((x) => x.voiceURI === s.voice);
    if (v) return v;
  }
  let accent: Exclude<Accent, 'mix'> = s.accent === 'mix' ? 'us' : s.accent;
  if (s.accent === 'mix') {
    // แบบข้อสอบ TOEIC: ผู้พูดหลายสำเนียง — สลับตามข้อความ (ข้อความเดิมได้สำเนียงเดิมเสมอ)
    const have = (['us', 'uk', 'au', 'ca'] as const).filter((a) => voicesFor(a, 'any').length);
    accent = have[hash(text) % have.length] ?? 'us';
  }
  let list = voicesFor(accent, s.gender);
  if (!list.length) list = voicesFor('us', s.gender);
  return list[0] ?? all.sort((a, b) => quality(b) - quality(a))[0] ?? null;
}

export function splitForSpeech(text: string) {
  return (text.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g) ?? [text]).map((x) => x.trim()).filter(Boolean);
}

let token = 0;
let pendingEnd: (() => void) | null = null; // ถ้าถูกขัดจังหวะ ให้แจ้งจบกับผู้เรียกเดิม (ปุ่มจะได้กลับเป็น ▶)
function flushEnd() {
  const f = pendingEnd;
  pendingEnd = null;
  f?.();
}

/** พูดข้อความ — แบบ TOEIC จะพูดทีละประโยค ช้าลงเล็กน้อย และเว้นจังหวะระหว่างประโยค */
export function speakText(text: string, opts: { rate?: number; onEnd?: () => void; queue?: boolean } = {}) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  const clean = text.replace(/\[|\]/g, '').trim();
  if (!clean) return false;
  const s = loadSettings();
  const toeic = s.style === 'toeic';
  const voice = chooseVoice(clean, s);
  const rate = (opts.rate ?? 0.95) * (toeic ? 0.92 : 1);
  if (!opts.queue) {
    token++;
    speechSynthesis.cancel();
    flushEnd();
  }
  const my = token;
  const parts = toeic ? splitForSpeech(clean) : [clean];
  const make = (t: string) => {
    const u = new SpeechSynthesisUtterance(t);
    u.lang = voice?.lang ?? 'en-US';
    if (voice) u.voice = voice;
    u.rate = rate;
    u.pitch = 1;
    return u;
  };
  if (opts.queue) {
    // โหมดต่อคิว (ข้อความทยอยมา): ให้เบราว์เซอร์เรียงคิวเอง
    parts.forEach((t, k) => {
      const u = make(t);
      if (k === parts.length - 1) u.onend = u.onerror = () => opts.onEnd?.();
      speechSynthesis.speak(u);
    });
    return true;
  }
  const finish = () => {
    if (pendingEnd === finishRef) pendingEnd = null;
    opts.onEnd?.();
  };
  const finishRef = () => opts.onEnd?.();
  pendingEnd = finishRef;
  const say = (k: number) => {
    if (my !== token) return;
    if (k >= parts.length) return finish();
    const u = make(parts[k]);
    let done = false;
    const next = () => {
      if (done) return;
      done = true;
      if (my !== token) return;
      // เว้นจังหวะหลังจบประโยค แบบผู้บรรยายข้อสอบ
      if (k + 1 < parts.length) setTimeout(() => say(k + 1), toeic ? 420 : 0);
      else finish();
    };
    u.onend = next;
    u.onerror = next;
    speechSynthesis.speak(u);
  };
  say(0);
  return true;
}

export function stopAll() {
  token++;
  flushEnd();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) speechSynthesis.cancel();
}

/** เสียงไทยในเครื่อง (ถ้ามี) — ใช้บอกความหมายคำหลัก */
export function thaiVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const all = speechSynthesis.getVoices().filter((v) => /^th([-_]|$)/i.test(v.lang));
  return all.sort((a, b) => quality(b) - quality(a))[0] ?? null;
}
export function speakThai(text: string, onEnd: () => void) {
  const v = thaiVoice();
  if (!v || !text) return false;
  stopAll();
  const u = new SpeechSynthesisUtterance(text.replace(/\s*\/\s*/g, ' หรือ '));
  u.voice = v;
  u.lang = v.lang;
  u.onend = u.onerror = onEnd;
  speechSynthesis.speak(u);
  return true;
}
