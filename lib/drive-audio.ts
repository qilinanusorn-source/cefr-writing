// โหมดขับรถ: ต่อเสียงทุกข้อเป็น "ไฟล์เสียงเดียว" ในเครื่อง → เล่นเบื้องหลังได้เหมือนแอปเพลง (เปิดแผนที่/ล็อกจอ)
// เสียงอัดไว้ล่วงหน้าใน public/audio (MP3 CBR 24 kHz 32 kbps: 1 เฟรม = 96 ไบต์ = 24 ms จึงต่อไบต์กันได้ตรง ๆ)
import { miniLines, miniOf } from './mini';
import { keyPics } from './keys';

const SRC = '/audio/speaking-v1.mp3';
const FRAME = 96;
const SEC = 0.024;

export type DriveTrack = { id: string; q: string };
export type DriveOpts = { ver: (i: number) => number; keysFirst: boolean; repeat: boolean };
export type DriveTape = { url: string; starts: number[]; turns: [number, number][]; total: number; missing: number };

type Pack = { bytes: Uint8Array; at: Record<string, number[]> };
let pack: Promise<Pack> | null = null;

export function loadPack(): Promise<Pack> {
  pack ??= Promise.all([
    fetch(SRC).then((r) => {
      if (!r.ok) throw new Error(`audio ${r.status}`);
      return r.arrayBuffer();
    }),
    import('@/data/speaking-audio.json'),
  ])
    .then(([buf, idx]) => ({ bytes: new Uint8Array(buf), at: idx.default as Record<string, number[]> }))
    .catch((e) => {
      pack = null; // ให้กดลองใหม่ได้
      throw e;
    });
  return pack;
}

export async function makeTape(tracks: DriveTrack[], o: DriveOpts): Promise<DriveTape> {
  const { bytes, at } = await loadPack();
  const quiet = bytes.slice(at[''][0] * FRAME, (at[''][0] + 1) * FRAME);
  const parts: BlobPart[] = [];
  const starts: number[] = [];
  const turns: [number, number][] = [];
  let f = 0;
  let missing = 0;
  const gap = (sec: number) => {
    const n = Math.round(sec / SEC);
    const b = new Uint8Array(n * FRAME);
    for (let i = 0; i < n; i++) b.set(quiet, i * FRAME);
    parts.push(b);
    f += n;
  };
  const say = (t: string) => {
    const a = at[t];
    if (!a) {
      missing++;
      return 0;
    }
    parts.push(bytes.slice(a[0] * FRAME, (a[0] + a[1]) * FRAME));
    f += a[1];
    return a[1] * SEC;
  };
  tracks.forEach((t, i) => {
    starts.push(f * SEC);
    gap(0.4);
    say(t.q);
    gap(1.5);
    const it = miniOf(t.id);
    if (!it) return;
    for (const l of miniLines(it, o.ver(i))) {
      if (o.keysFirst) for (const k of keyPics(l.en, 3, false)) if (say(k.w)) gap(0.45);
      const d = say(l.en);
      if (d && o.repeat) {
        const a = f * SEC;
        gap(Math.min(9, Math.max(1.8, d * 1.2)));
        turns.push([a, f * SEC]);
      }
      gap(0.5);
    }
    gap(1.5);
  });
  return { url: URL.createObjectURL(new Blob(parts, { type: 'audio/mpeg' })), starts, turns, total: f * SEC, missing };
}
