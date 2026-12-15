'use client';
// ฝั่งเบราว์เซอร์: เรียก API คลังคำโดยตรง (ไม่ใช้โควตา Vercel) + จำผลไว้ในเครื่อง
// ถ้าเรียกตรงไม่ได้ (เน็ตองค์กรบล็อก ฯลฯ) จะสลับไปใช้ /api/* ของเราเองอัตโนมัติ
import { buildDetail, translateText, localSuggest, mergeSuggest, nextCandidates as dmNext, remoteSuggest, type Candidate, type Suggestion, type WordDetail } from './wordsource';

export { localSuggest };
export type { Candidate, Suggestion, WordDetail };

const mem = new Map<string, unknown>();
let directOk = true; // ถ้าเรียกตรงล้มครั้งหนึ่ง ใช้เส้นทางสำรองตลอด session

const isAbort = (e: unknown) => e instanceof DOMException && e.name === 'AbortError';

function lsGet<T>(k: string, maxAgeMs: number): T | null {
  try {
    const raw = localStorage.getItem(k);
    if (!raw) return null;
    const { t, v } = JSON.parse(raw) as { t: number; v: T };
    return Date.now() - t < maxAgeMs ? v : null;
  } catch {
    return null;
  }
}
function lsSet(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify({ t: Date.now(), v }));
  } catch {
    /* เต็ม/ปิดไว้ → ไม่เป็นไร */
  }
}

async function viaDirect<T>(direct: () => Promise<T>, fallback: () => Promise<T>): Promise<T> {
  if (directOk) {
    try {
      return await direct();
    } catch (e) {
      if (isAbort(e)) throw e;
      directOk = false;
    }
  }
  return fallback();
}

export async function suggest(q: string, signal?: AbortSignal): Promise<Suggestion[]> {
  const key = `s:${q}`;
  if (mem.has(key)) return mem.get(key) as Suggestion[];
  const items = await viaDirect(
    async () => mergeSuggest(localSuggest(q), await remoteSuggest(q, signal)),
    async () => ((await (await fetch(`/api/suggest?q=${encodeURIComponent(q)}`, { signal })).json()).items ?? []) as Suggestion[],
  );
  mem.set(key, items);
  return items;
}

export async function nextCandidates(lc: string, frag: string, signal?: AbortSignal): Promise<Candidate[]> {
  const key = `n:${lc}|${frag}`;
  if (mem.has(key)) return mem.get(key) as Candidate[];
  const list = await viaDirect(
    () => dmNext(lc, frag, signal),
    async () => ((await (await fetch(`/api/next?lc=${encodeURIComponent(lc)}&sp=${encodeURIComponent(frag)}`, { signal })).json()).items ?? []) as Candidate[],
  );
  mem.set(key, list);
  return list;
}

const DAY = 24 * 60 * 60 * 1000;

export async function define(word: string): Promise<WordDetail> {
  const w = word.toLowerCase();
  const key = `d:${w}`;
  if (mem.has(key)) return mem.get(key) as WordDetail;
  const cached = lsGet<WordDetail>(`def:${w}`, 30 * DAY);
  if (cached) {
    mem.set(key, cached);
    return cached;
  }
  const d = await viaDirect(
    () => buildDetail(w),
    async () => (await (await fetch(`/api/define?w=${encodeURIComponent(w)}`)).json()) as WordDetail,
  );
  mem.set(key, d);
  if (d.found) lsSet(`def:${w}`, d);
  return d;
}

/** แปลวลี/ประโยค: จำไว้ในเครื่อง 30 วัน · เรียก MyMemory ตรงจากเบราว์เซอร์ (สำรอง: /api/translate) */
export async function translate(text: string, signal?: AbortSignal): Promise<string> {
  const q = text.replace(/\s+/g, ' ').trim().slice(0, 500);
  const key = `tr:${q.toLowerCase()}`;
  if (mem.has(key)) return mem.get(key) as string;
  const cached = lsGet<string>(key, 30 * DAY);
  if (cached) {
    mem.set(key, cached);
    return cached;
  }
  const t = await viaDirect(
    () => translateText(q, { signal, mymemoryEmail: process.env.NEXT_PUBLIC_MYMEMORY_EMAIL }),
    async () => {
      const r = await fetch(`/api/translate?q=${encodeURIComponent(q)}`, { signal });
      const j = (await r.json()) as { th?: string };
      if (!j.th) throw new Error('translate failed');
      return j.th;
    },
  );
  mem.set(key, t);
  lsSet(key, t);
  return t;
}
