// โหมดขับรถ: ต่อเสียงทุกข้อเป็น "ไฟล์เสียงเดียว" ในเครื่อง → เล่นเบื้องหลังได้เหมือนแอปเพลง (เปิดแผนที่/ล็อกจอ)
// เสียงอัดไว้ล่วงหน้าใน public/audio (MP3 CBR 24 kHz 40 kbps: 1 เฟรม = 120 ไบต์ = 24 ms จึงต่อไบต์กันได้ตรง ๆ)
import { miniLines, miniOf } from './mini';
import { keyPics } from './keys';

const SRC = '/audio/speaking-v2.mp3';
const SRC_TH = '/audio/speaking-th-v3.mp3'; // คำแปลไทยของคำถาม คำหลัก และทุกประโยค
const FRAME = 120;
const SEC = 0.024;

export type DriveTrack = { id: string; q: string; th?: string };
export type DriveOpts = { ver: (i: number) => number; keysFirst: boolean; repeat: boolean; thai: boolean };
export type DriveTape = { url: string; starts: number[]; turns: [number, number][]; total: number; missing: number };

type Pack = { bytes: Uint8Array; at: Record<string, number[]> };
type Lang = 'en' | 'th';
const packs: Partial<Record<Lang, Promise<Pack>>> = {};

export function loadPack(lang: Lang = 'en'): Promise<Pack> {
  return (packs[lang] ??= Promise.all([
    fetch(lang === 'th' ? SRC_TH : SRC).then((r) => {
      if (!r.ok) throw new Error(`audio ${r.status}`);
      return r.arrayBuffer();
    }),
    lang === 'th' ? import('@/data/speaking-audio-th.json') : import('@/data/speaking-audio.json'),
  ])
    .then(([buf, idx]) => ({ bytes: new Uint8Array(buf), at: idx.default as Record<string, number[]> }))
    .catch((e) => {
      delete packs[lang]; // ให้กดลองใหม่ได้
      throw e;
    }));
}

// เล่นทีละท่อนจากไฟล์เสียงของแอป (ไทยและอังกฤษดังเท่ากัน)
let clip: HTMLAudioElement | null = null;
let clipUrl = '';
/** คืนฟังก์ชันหยุด · done ถูกเรียกครั้งเดียว (ok = false ถ้าไม่มีไฟล์หรือเล่นไม่ได้) */
export function playClip(text: string, lang: Lang, rate: number, done: (ok: boolean) => void): () => void {
  let live = true;
  const end = (ok: boolean) => {
    if (!live) return;
    live = false;
    done(ok);
  };
  loadPack(lang)
    .then(({ bytes, at }) => {
      const a = at[text];
      if (!live) return;
      if (!a) return end(false);
      clip ??= new Audio();
      if (clipUrl) URL.revokeObjectURL(clipUrl);
      clipUrl = URL.createObjectURL(new Blob([bytes.slice(a[0] * FRAME, (a[0] + a[1]) * FRAME)], { type: 'audio/mpeg' }));
      clip.src = clipUrl;
      clip.defaultPlaybackRate = clip.playbackRate = rate;
      clip.onended = () => end(true);
      clip.onerror = () => end(false);
      clip.play().catch(() => end(false));
    })
    .catch(() => end(false));
  return () => {
    if (!live) return;
    live = false;
    clip?.pause();
  };
}
/** โหลดไฟล์เสียงไว้ก่อน จะได้ไม่สะดุด */
export function warmClips(thai: boolean) {
  clip ??= new Audio();
  loadPack('en').catch(() => {});
  if (thai) loadPack('th').catch(() => {});
}

export async function makeTape(tracks: DriveTrack[], o: DriveOpts): Promise<DriveTape> {
  const { bytes, at } = await loadPack();
  const th = o.thai ? await loadPack('th') : null;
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
  const say = (t: string, p: Pack = { bytes, at }) => {
    const a = p.at[t];
    if (!a) {
      missing++;
      return 0;
    }
    parts.push(p.bytes.slice(a[0] * FRAME, (a[0] + a[1]) * FRAME));
    f += a[1];
    return a[1] * SEC;
  };
  tracks.forEach((t, i) => {
    starts.push(f * SEC);
    gap(0.4);
    // ไทยก่อน แล้วตามด้วยอังกฤษ
    if (th && t.th) {
      say(t.th, th);
      gap(0.4);
    }
    say(t.q);
    gap(1.5);
    const it = miniOf(t.id);
    if (!it) return;
    for (const l of miniLines(it, o.ver(i))) {
      if (th && l.th) {
        say(l.th, th);
        gap(0.4);
      }
      if (o.keysFirst)
        for (const k of keyPics(l.en, 3, false)) {
          if (th) {
            say(k.th, th);
            gap(0.15);
          }
          say(k.w);
          gap(0.45);
        }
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
