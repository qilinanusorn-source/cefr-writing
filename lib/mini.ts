import data from '@/data/speaking-mini.json';
import thai from '@/data/speaking-th.json';

/**
 * โครงเดียวใช้ทุกข้อ: คำเชื่อม (สีแดง) คงที่เสมอ
 *   [เปิด] The main reason is that … because … For example, … It also … However, … Overall, I believe …
 * ท่อนหลังคำเชื่อมมี 3 แบบ (ข้อสอบมี 3 ข้อ → ใช้ข้อละแบบ จะได้ไม่ซ้ำ)
 * แก้ข้อความได้ที่ data/speaking-mini.json · v = 0, 1, 2
 */
type Three = (string | null)[];
export type MiniVersion = { reason: string; also: string; but: string; end: string; th: string };
export type MiniGroup = { g: number; icon: string; name: string; why: string[]; ex: string[]; whyTh: string[]; exTh: string[]; who: string; use: string };
export type MiniItem = {
  id: string; g: number; open: string; who?: string; person?: boolean;
  /** ข้อที่ท่อนรวมใช้ไม่พอดี → ใส่ข้อความเฉพาะข้อ (null = ใช้ท่อนรวม) */
  reason?: Three; why?: Three; ex?: Three; also?: Three; but?: Three; end?: Three;
};
/** hl = ส่วนที่เปลี่ยนตามคำถาม */
export type MiniPart = { text: string; hl?: boolean };

export const MINI_VERSIONS = data.versions as MiniVersion[];
export const MINI_GROUPS = data.groups as MiniGroup[];
export const MINI_ITEMS = data.items as MiniItem[];
export const miniOf = (id: string) => MINI_ITEMS.find((i) => i.id === id);
export const miniGroup = (g: number) => MINI_GROUPS.find((x) => x.g === g)!;

const words = (t: string, who: string) =>
  t.replaceAll('{WHO}', who).replaceAll('{THEY}', who === 'I' ? 'I' : 'they').replaceAll('{THEIR}', who === 'I' ? 'my' : 'their');
export const miniWhy = (g: MiniGroup, v: number, it?: MiniItem) => it?.why?.[v] ?? words(g.why[v], it?.who ?? g.who);
export const miniEx = (g: MiniGroup, v: number, it?: MiniItem) => it?.ex?.[v] ?? words(g.ex[v], it?.who ?? g.who);

export function miniParts(it: MiniItem, v: number): MiniPart[] {
  const g = miniGroup(it.g);
  const t = MINI_VERSIONS[v];
  return [
    { text: it.open, hl: true },
    { text: ` The main reason is that ${it.person ? 'she' : 'it'} ${it.reason?.[v] ?? t.reason}, because ` },
    { text: miniWhy(g, v, it), hl: true },
    { text: '. For example, ' },
    { text: miniEx(g, v, it), hl: true },
    { text: `. ${it.person ? 'She' : 'It'} also ${it.also?.[v] ?? t.also}. However, ${it.but?.[v] ?? t.but}. Overall, I believe ${it.end?.[v] ?? t.end}.` },
  ];
}

export const miniText = (it: MiniItem, v: number) => miniParts(it, v).map((p) => p.text).join('');

/** แยกคำตอบเป็นท่อนสั้น ๆ ตามคำสีแดง (ใช้กับคลิปเล่นต่อเนื่อง) */
export type MiniLine = { en: string; th: string; cue: string; cueTh: string };
/** คำแปลไทยทั้งประโยค (แก้ได้ที่ data/speaking-th.json) */
const TH = thai as Record<string, string>;
export function miniLines(it: MiniItem, v: number): MiniLine[] {
  const g = miniGroup(it.g);
  const t = MINI_VERSIONS[v];
  const lines = [
    { cue: '💭', cueTh: 'ตอบคำถาม', en: it.open },
    { cue: '1️⃣', cueTh: 'เหตุผลหลัก', en: `The main reason is that ${it.person ? 'she' : 'it'} ${it.reason?.[v] ?? t.reason},` },
    { cue: '➡️', cueTh: 'เพราะว่า', en: `because ${miniWhy(g, v, it)}.` },
    { cue: '🔍', cueTh: 'ตัวอย่าง', en: `For example, ${miniEx(g, v, it)}.` },
    { cue: '➕', cueTh: 'ข้อดีเพิ่ม', en: `${it.person ? 'She' : 'It'} also ${it.also?.[v] ?? t.also}.` },
    { cue: '🔄', cueTh: 'ข้อควรระวัง', en: `However, ${it.but?.[v] ?? t.but}.` },
    { cue: '🏁', cueTh: 'สรุป', en: `Overall, I believe ${it.end?.[v] ?? t.end}.` },
  ];
  return lines.map((l) => ({ ...l, th: TH[l.en] ?? '' }));
}
