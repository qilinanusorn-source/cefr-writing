import { EXAM_VOCAB } from './vocab';
import { getLevel } from './levels';

export type Check = { ok: boolean; label: string; tip: string };
export type Analysis = {
  words: number;
  paragraphs: number;
  sentences: number;
  avgSentence: number;
  diversity: number;
  linking: string[];
  advanced: string[];
  checks: Check[];
  points: number;
  maxPoints: number;
  band: string;
};

const LINKING = [
  'however', 'moreover', 'furthermore', 'in addition', 'therefore', 'consequently', 'as a result',
  'for example', 'for instance', 'such as', 'firstly', 'secondly', 'finally', 'in conclusion', 'to sum up',
  'in summation', 'ultimately', 'overall', 'on the other hand', 'although', 'whereas', 'nevertheless',
  'because', 'while', 'besides', 'thus', 'in contrast', 'similarly', 'additionally',
];

const ADVANCED = new Set(
  EXAM_VOCAB.filter((v) => v.tag === 'exam' || v.tag === 'academic').map((v) => v.w.toLowerCase()),
);

function has(text: string, re: RegExp) {
  return re.test(text);
}

export function countWords(text: string) {
  return (text.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) ?? []).length;
}

export function countParagraphs(text: string) {
  return text.split(/\n+/).filter((p) => countWords(p) >= 3).length;
}

export function analyze(text: string, levelN: number): Analysis {
  const level = getLevel(levelN);
  const lower = ` ${text.toLowerCase().replace(/\s+/g, ' ')} `;
  const tokens = (text.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) ?? []).map((t) => t.toLowerCase());
  const words = tokens.length;
  const paragraphs = countParagraphs(text);
  const sentenceList = text.split(/[.!?]+/).map((s) => s.trim()).filter((s) => countWords(s) >= 2);
  const sentences = sentenceList.length;
  const avgSentence = sentences ? Math.round((words / sentences) * 10) / 10 : 0;
  const diversity = words ? Math.round((new Set(tokens).size / words) * 100) / 100 : 0;
  const linking = LINKING.filter((l) => lower.includes(` ${l} `) || lower.includes(` ${l},`));
  const advanced = [...new Set(tokens.filter((t) => ADVANCED.has(t)))];
  const lowerStarts = sentenceList.filter((s) => /^[a-z]/.test(s)).length;
  const lowercaseI = (text.match(/(^|\s)i(\s|')/g) ?? []).length;

  const checks: Check[] = [
    { ok: words >= level.targetWords, label: `จำนวนคำ ≥ ${level.targetWords} (ได้ ${words})`, tip: 'ข้อสอบจริงควรเขียนประมาณ 150 คำขึ้นไป ใน 20 นาที' },
    { ok: paragraphs >= 3, label: `อย่างน้อย 3 ย่อหน้า (ได้ ${paragraphs})`, tip: 'แบ่งเป็น บทนำ / เหตุผล 1 / เหตุผล 2 / สรุป' },
    { ok: has(lower, /\b(in my opinion|i (strongly )?(believe|think|prefer|agree|disagree)|from my perspective|personally)\b/), label: 'บอกจุดยืนชัดเจน', tip: 'เช่น In my opinion, ... / I strongly believe that ...' },
    { ok: has(lower, /\b(for example|for instance|such as)\b/), label: 'มีการยกตัวอย่าง', tip: 'โจทย์มักสั่งว่า "Use specific reasons and examples"' },
    { ok: has(lower, /\b(in conclusion|to sum up|overall|in summation|ultimately|in short)\b/), label: 'มีย่อหน้าสรุป', tip: 'ขึ้นต้นด้วย In conclusion, / To sum up,' },
    { ok: linking.length >= 4, label: `ใช้คำเชื่อม ≥ 4 แบบ (ได้ ${linking.length})`, tip: 'Firstly, Furthermore, However, For example, In conclusion' },
    { ok: advanced.length >= (levelN >= 4 ? 3 : 2), label: `คำศัพท์ระดับสูง ≥ ${levelN >= 4 ? 3 : 2} คำ (ได้ ${advanced.length})`, tip: 'ลองใช้ beneficial, essential, crucial, enhance, perspective' },
    { ok: diversity >= 0.5 || words < 40, label: `ใช้คำไม่ซ้ำ (${Math.round(diversity * 100)}%)`, tip: 'ถ้าใช้คำเดิมบ่อย แตะคำแล้วดู synonyms ในพจนานุกรม' },
    { ok: avgSentence >= 9 && avgSentence <= 25, label: `ความยาวประโยคเหมาะสม (เฉลี่ย ${avgSentence} คำ)`, tip: 'ประโยคสั้นเกินไปดูง่ายไป ยาวเกินไปเสี่ยงผิดไวยากรณ์' },
    { ok: lowerStarts === 0 && lowercaseI === 0, label: 'ตัวพิมพ์ใหญ่ถูกต้อง', tip: 'ขึ้นต้นประโยคด้วยตัวใหญ่ และเขียน "I" ตัวใหญ่เสมอ' },
  ];

  let points = checks.filter((c) => c.ok).length;
  if (words >= 150) points += 1;
  if (paragraphs >= 4) points += 1;
  const maxPoints = checks.length + 2;
  const ratio = points / maxPoints;
  const band = words < 30 ? 'A1' : ratio < 0.35 ? 'A2' : ratio < 0.55 ? 'B1-' : ratio < 0.7 ? 'B1' : ratio < 0.82 ? 'B1+' : ratio < 0.92 ? 'B2-' : 'B2';

  return { words, paragraphs, sentences, avgSentence, diversity, linking, advanced, checks, points, maxPoints, band };
}
