// สร้างข้อสอบใหม่จากคลังหัวข้อ (แนวเดียวกับข้อสอบจริง) — ทำงานในเครื่อง ไม่ใช้ server/AI
import gw from '@/data/gen-writing.json';
import gs from '@/data/gen-speaking.json';
import type { ModelAnswer } from './models';
import type { Prompt } from './prompts';

type GW = {
  id: string; th: string; q: string[]; intro: string; thesis: string;
  r1: [string, string, string, string]; r2: [string, string, string]; summary: string; closing: string;
};
type GS = { id: string; q: string; thesis: string; reason: string; example: string; restate: string; summary: string };

export const GEN_WRITING = gw as GW[];
export const GEN_SPEAKING = gs as GS[];

const pick = <T,>(a: T[], r: () => number) => a[Math.floor(r() * a.length)];

/** สุ่มแบบกำหนด seed ได้ (ให้ผลซ้ำได้เมื่อใช้ seed เดิม) */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

export function makeWriting(seed: number): { prompt: Prompt; model: ModelAnswer } {
  const r = rng(seed);
  const t = pick(GEN_WRITING, r);
  const q = pick(t.q, r);
  const opener = pick(['In my opinion,', 'Personally, I believe that'], r);
  const first = pick(['Firstly,', 'To begin with,'], r);
  const second = pick(['Secondly,', 'Furthermore,'], r);
  const add = pick(['In addition,', 'Moreover,'], r);
  const ex = pick(['For example,', 'For instance,'], r);
  const concl = pick(['In conclusion, after considering these points, I strongly believe that', 'To sum up, after considering these points, I am convinced that'], r);
  const [a, b, c, x] = t.r1;
  const [d, e, f] = t.r2;
  const paras = [
    { en: `${t.intro} ${opener} ${t.thesis} for two main reasons.`, th: 'บทนำ: ปูเรื่อง + เลือกข้าง' },
    { en: `${first} ${a} ${b} ${x} ${ex} ${c}`, th: 'เหตุผลที่ 1 + อธิบาย + ตัวอย่าง' },
    { en: `${second} ${d} ${e} ${add} ${f}`, th: 'เหตุผลที่ 2 + รายละเอียดเพิ่ม' },
    { en: `${concl} ${t.thesis}, because ${t.summary}. ${t.closing}`, th: 'สรุป: ย้ำจุดยืน + เหตุผลสั้น ๆ' },
  ];
  return {
    prompt: { id: `gen-${t.id}`, level: 3, title_th: t.th, prompt_en: q, prompt_th: `${t.th} (โจทย์สุ่มแนวข้อสอบ)`, keywords: [] },
    model: { side_th: 'คำตอบสร้างจากแม่แบบ 4 ย่อหน้า', paras },
  };
}

export function makeSpeaking(seed: number) {
  const r = rng(seed);
  const g = pick(GEN_SPEAKING, r);
  return {
    id: g.id,
    q: g.q,
    cat: 'สุ่มแนวข้อสอบ',
    answer: `In my opinion, ${g.thesis}. The main reason is that ${g.reason}. For example, ${g.example}. I strongly believe that ${g.restate}, because ${g.summary}.`,
  };
}

export const genTitle = (id: string) => GEN_WRITING.find((t) => `gen-${t.id}` === id)?.th;
