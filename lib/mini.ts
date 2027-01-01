import data from '@/data/speaking-mini.json';

/** ชุด "จำน้อยสุด": โครงเดียว + 4 ตัวอย่าง ใช้ได้ครบทุกคำถาม (แก้ข้อความได้ที่ data/speaking-mini.json) */
export type MiniGroup = { g: number; icon: string; name: string; ex: string; who: string; th: string; use: string };
export type MiniItem = { id: string; g: number; open: string; who?: string; ex?: string; extra: string; person?: boolean; would?: boolean };
/** ชิ้นส่วนคำตอบ: hl = ส่วนที่เปลี่ยนตามคำถาม */
export type MiniPart = { text: string; hl?: boolean };

export const MINI_GROUPS = data.groups as MiniGroup[];
export const MINI_ITEMS = data.items as MiniItem[];
export const miniOf = (id: string) => MINI_ITEMS.find((i) => i.id === id);

export const miniExample = (g: MiniGroup, it?: MiniItem) => it?.ex ?? g.ex.replace('{WHO}', it?.who ?? g.who);

export function miniParts(it: MiniItem): MiniPart[] {
  const g = MINI_GROUPS.find((x) => x.g === it.g)!;
  const own = it.g === 4; // เรื่องส่วนตัว: people's lives → my life, ตัดประโยค Another benefit
  const s = it.person ? 'she' : 'it';
  const makes = it.would ? 'would make' : 'makes';
  const end = it.would ? 'it would be very useful for me' : own ? `${s} means a lot to me` : '';
  return [
    { text: it.open, hl: true },
    { text: ` The main reason is that ${s} ${makes} ${own ? 'my life' : "people's lives"} easier and less stressful. For example, ` },
    { text: `${miniExample(g, it)}.`, hl: true },
    { text: ' ' },
    { text: it.extra, hl: true },
    {
      text: own
        ? ` For these reasons, ${end}.`
        : ' Another benefit is that it has a positive impact on our well-being in the long run. For these reasons, I am convinced that it is a worthwhile choice.',
    },
  ];
}

export const miniText = (it: MiniItem) => miniParts(it).map((p) => p.text).join('');
