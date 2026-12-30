import data from '@/data/answer-families.json';
import { ALL } from './speaking';

export type Family = {
  id: string; icon: string; name: string; th: string; tip: string; core: string;
  /** โครงคำตอบฝั่งตรงข้าม (คำถามแบบเลือก A/B) */
  coreB?: string;
  slots: Record<string, string>;
  items: { id: string; fill: Record<string, string>; fillB?: Record<string, string> }[];
  vocab: FamilyVocab;
};
export type EnTh = { en: string; th: string };
export type Alt = { base: string; th: string; opts: EnTh[] };
export type FamilyVocab = {
  alts: Alt[];
  altsB?: Alt[];
  upgrade: { basic: string; b2: string; th: string }[];
  reasons: EnTh[];
  examples: EnTh[];
  words: EnTh[];
};
export const FAMILIES = data as unknown as Family[];

const Q = new Map(ALL.map((s) => [s.id, s]));
export const question = (id: string) => Q.get(id);

/** แยกโครงคำตอบเป็นชิ้น: ข้อความคงที่ กับช่องที่ต้องเปลี่ยน */
export function pieces(core: string): { slot?: string; text: string }[] {
  return core.split(/(\{[A-Z]+\})/).filter(Boolean).map((p) => (/^\{[A-Z]+\}$/.test(p) ? { slot: p.slice(1, -1), text: '' } : { text: p }));
}

export function fillAnswer(f: Family, fill: Record<string, string>) {
  return pieces(f.core).map((p) => (p.slot ? fill[p.slot] ?? '' : p.text)).join('');
}

export function familyOf(id: string) {
  const f = FAMILIES.find((x) => x.items.some((i) => i.id === id));
  if (!f) return null;
  return {
    id: f.id,
    icon: f.icon,
    name: f.name,
    siblings: f.items.filter((i) => i.id !== id).map((i) => ({ id: i.id, q: Q.get(i.id)?.q ?? i.id })),
  };
}
