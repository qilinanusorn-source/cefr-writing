import data from '@/data/speaking-mini.json';

/**
 * โครงเดียวใช้ทุกข้อ: คำเชื่อม (สีแดง) คงที่เสมอ
 *   [เปิด] The main reason is that … because … For example, … It also … However, … Overall, I believe …
 * ท่อนหลังคำเชื่อมใช้ซ้ำได้หลายคำถาม → จำ 4 ชุด (แก้ข้อความได้ที่ data/speaking-mini.json)
 */
export type MiniGroup = { g: number; icon: string; name: string; why: string; ex: string; who: string; whyTh: string; exTh: string; use: string };
export type MiniItem = {
  id: string; g: number; open: string; who?: string;
  /** ข้อที่ท่อนรวมใช้ไม่พอดี → ใส่ข้อความเฉพาะข้อทับได้ */
  why?: string; ex?: string; also?: string; but?: string; end?: string;
  person?: boolean;
};
/** hl = ส่วนที่เปลี่ยนตามคำถาม */
export type MiniPart = { text: string; hl?: boolean };

/** ท่อนที่พูดเหมือนกันทุกข้อ */
export const MINI_FIXED = {
  reason: 'makes life easier and more enjoyable',
  also: 'It also has a positive effect on daily life.',
  but: 'it may not suit everyone',
  end: 'it is a great choice',
};

export const MINI_GROUPS = data.groups as MiniGroup[];
export const MINI_ITEMS = data.items as MiniItem[];
export const miniOf = (id: string) => MINI_ITEMS.find((i) => i.id === id);
export const miniGroup = (g: number) => MINI_GROUPS.find((x) => x.g === g)!;

const words = (t: string, who: string) =>
  t.replace('{WHO}', who).replace('{THEY}', who === 'I' ? 'I' : 'they').replace('{THEIR}', who === 'I' ? 'my' : 'their');
export const miniWhy = (g: MiniGroup, it?: MiniItem) => it?.why ?? words(g.why, it?.who ?? g.who);
export const miniEx = (g: MiniGroup, it?: MiniItem) => it?.ex ?? words(g.ex, it?.who ?? g.who);

export function miniParts(it: MiniItem): MiniPart[] {
  const g = miniGroup(it.g);
  return [
    { text: it.open, hl: true },
    { text: ` The main reason is that ${it.person ? 'she' : 'it'} ${MINI_FIXED.reason}, because ` },
    { text: miniWhy(g, it), hl: true },
    { text: '. For example, ' },
    { text: miniEx(g, it), hl: true },
    { text: `. ${it.also ?? MINI_FIXED.also} However, ${it.but ?? MINI_FIXED.but}. Overall, I believe ${it.end ?? MINI_FIXED.end}.` },
  ];
}

export const miniText = (it: MiniItem) => miniParts(it).map((p) => p.text).join('');
