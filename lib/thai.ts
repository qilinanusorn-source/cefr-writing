'use client';
// พจนานุกรมอังกฤษ→ไทย (LEXiTRON, NECTEC) แบบแบ่งไฟล์ตาม 2 ตัวอักษรแรก โหลดเฉพาะไฟล์ที่ใช้ จาก CDN (ไม่เปลือง server)
import { lemmaOf } from './grammar';

export type Sense = [pos: string, th: string];
type Shard = Record<string, Sense[]>;

const loaded = new Map<string, Shard>();
const loading = new Map<string, Promise<Shard>>();

function keyOf(w: string) {
  const a = w[0];
  const b = w[1] && /[a-z]/.test(w[1]) ? w[1] : '_';
  return a + b;
}

function loadShard(k: string): Promise<Shard> {
  if (loaded.has(k)) return Promise.resolve(loaded.get(k)!);
  if (!loading.has(k)) {
    loading.set(
      k,
      fetch(`/dict/${k}.json`)
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({}))
        .then((s: Shard) => {
          loaded.set(k, s);
          return s;
        }),
    );
  }
  return loading.get(k)!;
}

/** รูปพื้นฐานที่น่าจะเป็น: walked→walk, studies→study, students→student, making→make */
function baseForms(w: string): string[] {
  const out = [w];
  const lem = lemmaOf(w);
  if (lem) out.push(lem);
  if (/ies$/.test(w)) out.push(w.slice(0, -3) + 'y');
  if (/(ches|shes|xes|ses|oes)$/.test(w)) out.push(w.slice(0, -2));
  if (/s$/.test(w) && !/ss$/.test(w)) out.push(w.slice(0, -1));
  if (/ied$/.test(w)) out.push(w.slice(0, -3) + 'y');
  if (/ed$/.test(w)) out.push(w.slice(0, -2), w.slice(0, -1), w.slice(0, -3));
  if (/ing$/.test(w)) out.push(w.slice(0, -3), w.slice(0, -3) + 'e', w.slice(0, -4));
  if (/ly$/.test(w)) out.push(w.slice(0, -2), w.slice(0, -3) + 'y');
  return [...new Set(out.filter((x) => x.length > 1))];
}

export type ThaiResult = { head: string; senses: Sense[] } | null;

function find(word: string): { forms: string[]; keys: string[] } {
  const forms = baseForms(word.toLowerCase());
  return { forms, keys: [...new Set(forms.map(keyOf))] };
}

function pick(forms: string[], pos?: string): ThaiResult {
  for (const f of forms) {
    const s = loaded.get(keyOf(f))?.[f];
    if (s?.length) {
      const sorted = pos ? [...s].sort((a, b) => Number(b[0] === pos) - Number(a[0] === pos)) : s;
      return { head: f, senses: sorted };
    }
  }
  return null;
}

/** หาความหมายไทย (โหลดไฟล์ถ้ายังไม่มี) pos = n/v/adj/adv ช่วยเลือกความหมายให้ตรงตำแหน่ง */
export async function thai(word: string, pos?: string): Promise<ThaiResult> {
  const { forms, keys } = find(word);
  await Promise.all(keys.map(loadShard));
  return pick(forms, pos);
}

/** แบบทันที (ใช้ได้เมื่อไฟล์โหลดแล้ว) */
export function thaiSync(word: string, pos?: string): ThaiResult {
  return pick(find(word).forms, pos);
}

export function preload(prefix: string) {
  if (prefix.length >= 1) void loadShard(keyOf(prefix.toLowerCase()));
}

/** ข้อความสั้นสำหรับแสดง เช่น "ไป, หมด" */
export function shortThai(r: ThaiResult, n = 2) {
  if (!r) return '';
  return r.senses.slice(0, n).map((s) => s[1]).join(', ');
}

export const POS_TH: Record<string, string> = { n: 'น.', v: 'ก.', adj: 'คุณ.', adv: 'กริยาวิ.', prep: 'บุพ.', conj: 'สัน.', pron: 'สรรพ.', det: 'นำหน้านาม', idm: 'สำนวน', sl: 'สแลง', abbr: 'ย่อ', int: 'อุทาน', x: '' };
