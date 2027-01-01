'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { miniLines, miniOf } from '@/lib/mini';
import { keyPics, type KeyPic } from '@/lib/keys';
import { buildScenes } from '@/lib/pictures';
import { cartoonOf, type Bg } from '@/lib/cartoon';
import { speakText, speakThai, stopAll, thaiVoice } from '@/lib/voice';
import CartoonScene from './CartoonScene';
import { KeyCards, KeyText } from './KeyCards';

export type PlaySet = { id: string; icon: string; name: string; items: { id: string; q: string; th: string }[] };
type Track = PlaySet['items'][number] & { icon: string; set: string };
type Line = { en: string; cue: string; cueTh: string; keys: KeyPic[]; th?: string };
type Opts = { ver: 'mix' | '0' | '1' | '2'; rate: number; keysFirst: boolean; thai: boolean; repeat: boolean; loop: boolean };
const DEF: Opts = { ver: 'mix', rate: 0.9, keysFirst: true, thai: true, repeat: true, loop: true };
const KEY = 'krunu-play';
/** ภาพหน้าปกคลิป = คำหลักของประโยคเปิด */
const cover = (t: Track) => keyPics(miniOf(t.id)?.open ?? '', 1, false)[0]?.e ?? t.icon;
const words = (t: string) => t.split(/\s+/).length;

function shuffled<T>(a: T[]) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export default function PlaylistPlayer({ sets }: { sets: PlaySet[] }) {
  const [pl, setPl] = useState('all');
  const base = useMemo<Track[]>(
    () => sets.filter((s) => pl === 'all' || s.id === pl).flatMap((s) => s.items.map((i) => ({ ...i, icon: s.icon, set: s.name }))),
    [sets, pl],
  );
  const [mixed, setMixed] = useState<Track[] | null>(null); // สุ่มลำดับ
  const list = mixed ?? base;
  const [n, setN] = useState(0); // คลิปที่
  const [k, setK] = useState(0); // ฉากที่
  const [playing, setPlaying] = useState(false);
  const [hot, setHot] = useState(-1);
  const [turn, setTurn] = useState(false); // ถึงตาผู้เรียนพูดตาม
  const [drive, setDrive] = useState(false);
  const [o, setO] = useState<Opts>(DEF);
  const [ready, setReady] = useState(false);
  const [hasThai, setHasThai] = useState(false);
  const rowRef = useRef<HTMLButtonElement>(null);
  const track = list[Math.min(n, list.length - 1)];
  const v = o.ver === 'mix' ? n % 3 : Number(o.ver);

  const lines = useMemo<Line[]>(() => {
    const it = miniOf(track.id);
    return [
      { en: track.q, th: track.th, cue: '❓', cueTh: 'คำถาม', keys: [] },
      ...(it ? miniLines(it, v).map((l) => ({ ...l, keys: keyPics(l.en, 3, false) })) : []),
    ];
  }, [track, v]);
  const toons = useMemo(() => {
    let prev: Bg | undefined;
    return lines.map((l) => {
      const sc = buildScenes([{ en: l.en }])[0];
      const c = cartoonOf(sc, prev);
      prev = c.bg;
      return { c, pics: sc.pics };
    });
  }, [lines]);

  // จำค่าที่ตั้งไว้ + คลิปล่าสุด · ลิงก์ ?set=tech เปิดชุดนั้น, ?drive=1 เข้าโหมดขับรถ
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || '{}');
      if (s.o) setO({ ...DEF, ...s.o });
      const want = q.get('set');
      const set = want && sets.some((x) => x.id === want) ? want : sets.some((x) => x.id === s.pl) ? s.pl : 'all';
      setPl(set);
      if (set === s.pl && typeof s.id === 'string') {
        const at = sets.filter((x) => set === 'all' || x.id === set).flatMap((x) => x.items).findIndex((x) => x.id === s.id);
        if (at > 0) setN(at);
      }
    } catch {}
    if (q.get('drive')) setDrive(true);
    setReady(true);
    const voices = () => setHasThai(!!thaiVoice());
    voices();
    window.speechSynthesis?.addEventListener?.('voiceschanged', voices);
    return () => window.speechSynthesis?.removeEventListener?.('voiceschanged', voices);
  }, [sets]);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ o, pl, id: track.id }));
    } catch {}
  }, [o, pl, track.id, ready]);

  const jump = useCallback((i: number, play = true) => {
    setN(i);
    setK(0);
    if (play) setPlaying(true);
  }, []);
  const step = useCallback((d: number) => jump((n + d + list.length) % list.length, playing), [jump, n, list.length, playing]);
  const pick = (id: string) => {
    setPl(id);
    setMixed(null);
    jump(0, playing);
  };
  const shuffle = () => {
    setMixed(mixed ? null : shuffled(base));
    jump(0, playing);
  };

  // ตัวเดินเรื่อง: คำหลัก (อังกฤษ+ไทย) → ทั้งประโยค → เว้นให้พูดตาม → ฉาก/คลิปถัดไป
  useEffect(() => {
    if (!playing) return;
    let live = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const wait = (ms: number) => new Promise<void>((r) => timers.push(setTimeout(r, ms)));
    const say = (start: (end: () => void) => boolean, est: number) =>
      new Promise<void>((r) => {
        if (start(r)) timers.push(setTimeout(r, est * 2.5 + 4000)); // กันค้างถ้าเบราว์เซอร์ไม่แจ้งจบ
        else timers.push(setTimeout(r, est));
      });
    const en = (t: string) => say((end) => speakText(t, { rate: o.rate, onEnd: end }), (words(t) * 420) / o.rate + 500);
    const line = lines[Math.min(k, lines.length - 1)];
    (async () => {
      if (o.keysFirst && k > 0) {
        for (let i = 0; i < line.keys.length; i++) {
          setHot(i);
          await en(line.keys[i].w);
          if (!live) return;
          if (o.thai && hasThai) await say((end) => speakThai(line.keys[i].th, end), 900);
          if (!live) return;
          await wait(150);
          if (!live) return;
        }
      }
      setHot(-1);
      const t0 = Date.now();
      await en(line.en);
      if (!live) return;
      if (o.repeat && k > 0) {
        setTurn(true);
        await wait(Math.min(9000, Math.max(1800, (Date.now() - t0) * 1.15)));
        if (!live) return;
        setTurn(false);
      }
      await wait(k === 0 ? 1200 : 500);
      if (!live) return;
      if (k < lines.length - 1) return setK(k + 1);
      await wait(1200);
      if (!live) return;
      if (n < list.length - 1) jump(n + 1);
      else if (o.loop) {
        // วนรอบใหม่ (เพลย์ลิสต์ที่มีคลิปเดียวก็เริ่มซ้ำได้)
        jump(0);
      } else setPlaying(false);
    })();
    return () => {
      live = false;
      timers.forEach(clearTimeout);
      setHot(-1);
      setTurn(false);
      stopAll();
    };
  }, [playing, k, n, lines, list.length, o.rate, o.keysFirst, o.thai, o.repeat, o.loop, hasThai, jump]);

  // กันจอดับระหว่างเล่น (จอดับแล้วเสียงของเบราว์เซอร์มักหยุด)
  useEffect(() => {
    if (!playing || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let off = false;
    const ask = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock.request('screen').then((l) => { if (off) void l.release(); else lock = l; }).catch(() => {});
    };
    ask();
    document.addEventListener('visibilitychange', ask);
    return () => {
      off = true;
      document.removeEventListener('visibilitychange', ask);
      lock?.release().catch(() => {});
    };
  }, [playing]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^(INPUT|SELECT|TEXTAREA|BUTTON|A)$/.test((e.target as HTMLElement).tagName)) return;
      if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  // เลื่อนรายการให้เห็นคลิปที่กำลังเล่น (เลื่อนเฉพาะกล่องรายการ)
  useEffect(() => {
    const r = rowRef.current;
    const box = r?.parentElement?.parentElement;
    if (r && box) box.scrollTop = r.offsetTop - box.offsetTop - 60;
  }, [n, list]);

  const line = lines[Math.min(k, lines.length - 1)];
  const toon = toons[Math.min(k, toons.length - 1)];
  const set = <K extends keyof Opts>(key: K, val: Opts[K]) => setO((s) => ({ ...s, [key]: val }));
  const next = list[(n + 1) % list.length];

  return (
    <div className="no-tr">
      <div className="yt">
        <div className="yt-main">
          <div className="yt-stage" onClick={() => setPlaying((p) => !p)}>
            <div className="yt-tag"><span>{line.cue} {line.cueTh}</span><span>แบบ {v + 1}</span></div>
            <div className="yt-scene" key={`${n}-${k}`}>
              {k === 0 ? (
                <>
                  <div className="yt-big">{cover(track)}</div>
                  <p className="yt-q">{track.q}</p>
                  <p className="clip-th">{track.th}</p>
                </>
              ) : (
                <>
                  <div className="yt-toon"><CartoonScene c={toon.c} pics={toon.pics} /></div>
                  <KeyCards keys={line.keys} hot={hot} />
                  <p className="clip-text"><KeyText text={line.en} keys={line.keys} /></p>
                </>
              )}
            </div>
            {turn && <div className="yt-turn">🎙️ พูดตาม</div>}
            {!playing && <div className="yt-play" aria-hidden>▶</div>}
          </div>
          <div className="yt-bar">{lines.map((_, i) => <button key={i} className={i < k ? 'done' : i === k ? 'now' : ''} onClick={() => setK(i)} aria-label={`ฉากที่ ${i + 1}`} />)}</div>
          <div className="yt-ctrl">
            <button onClick={() => step(-1)} aria-label="คลิปก่อนหน้า">⏮</button>
            <button className="play" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'หยุด' : 'เล่น'}>{playing ? '⏸' : '▶'}</button>
            <button onClick={() => step(1)} aria-label="คลิปถัดไป">⏭</button>
            <button className={mixed ? 'on' : ''} aria-pressed={!!mixed} onClick={shuffle}>🔀 สุ่ม</button>
            <button className={o.loop ? 'on' : ''} aria-pressed={o.loop} onClick={() => set('loop', !o.loop)}>🔁 วน</button>
            <button className="drive" onClick={() => { setPlaying(false); setDrive(true); }}>🚗 โหมดขับรถ</button>
          </div>
          <h1 className="yt-title">{track.q}</h1>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>{track.icon} {track.set} · คลิป {n + 1}/{list.length} · ต่อไป: {next.q}</p>
          <details className="yt-set">
            <summary>⚙️ ตั้งค่าการเล่น</summary>
            <label>แบบคำตอบ
              <select className="input" value={o.ver} onChange={(e) => set('ver', e.target.value as Opts['ver'])}>
                <option value="mix">สลับ 1 → 2 → 3</option><option value="0">แบบ 1</option><option value="1">แบบ 2</option><option value="2">แบบ 3</option>
              </select>
            </label>
            <label>ความเร็ว
              <select className="input" value={o.rate} onChange={(e) => set('rate', Number(e.target.value))}>
                <option value={0.7}>ช้า</option><option value={0.9}>ปกติ</option><option value={1.05}>เร็ว</option>
              </select>
            </label>
            <label><input type="checkbox" checked={o.keysFirst} onChange={() => set('keysFirst', !o.keysFirst)} /> อ่านคำหลักก่อนทั้งประโยค</label>
            <label><input type="checkbox" checked={o.thai && hasThai} disabled={!hasThai} onChange={() => set('thai', !o.thai)} /> บอกความหมายไทยด้วยเสียง{!hasThai && ' (เครื่องนี้ไม่มีเสียงไทย)'}</label>
            <label><input type="checkbox" checked={o.repeat} onChange={() => set('repeat', !o.repeat)} /> เว้นช่วงให้พูดตาม</label>
          </details>
        </div>

        <aside className="yt-list">
          <div className="yt-sets">
            <button className={pl === 'all' ? 'on' : ''} onClick={() => pick('all')}>ทั้งหมด</button>
            {sets.map((s) => <button key={s.id} className={pl === s.id ? 'on' : ''} onClick={() => pick(s.id)}>{s.icon} {s.name}</button>)}
          </div>
          <ol>
            {list.map((t, i) => (
              <li key={t.id}>
                <button ref={i === n ? rowRef : undefined} className={i === n ? 'on' : ''} aria-current={i === n} onClick={() => jump(i)}>
                  <span className="no">{i === n ? (playing ? '🔊' : '▶') : i + 1}</span>
                  <span className="thumb">{cover(t)}</span>
                  <span className="tx"><b>{t.q}</b><small>{t.th}</small></span>
                </button>
              </li>
            ))}
          </ol>
        </aside>
      </div>

      {drive && createPortal(
        <Drive track={track} n={n} total={list.length} playing={playing} turn={turn} repeat={o.repeat}
          onPlay={() => setPlaying((p) => !p)} onStep={step} onRepeat={() => set('repeat', !o.repeat)}
          onClose={() => { setPlaying(false); setDrive(false); }} />,
        document.body,
      )}
    </div>
  );
}

/** โหมดขับรถ: เสียงเป็นหลัก จอมืด ไม่มีภาพเคลื่อนไหวหรือประโยคให้อ่าน ปุ่มใหญ่ */
function Drive({ track, n, total, playing, turn, repeat, onPlay, onStep, onRepeat, onClose }: {
  track: Track; n: number; total: number; playing: boolean; turn: boolean; repeat: boolean;
  onPlay: () => void; onStep: (d: number) => void; onRepeat: () => void; onClose: () => void;
}) {
  const [ok, setOk] = useState(false);
  if (!ok) {
    return (
      <div className="drive-ui no-tr" role="dialog" aria-label="โหมดขับรถ">
        <div className="drive-start">
          <div style={{ fontSize: 64 }}>🚗</div>
          <h2>โหมดขับรถ — ฟังอย่างเดียว</h2>
          <p>กดเริ่มก่อนออกรถ แล้ววางมือถือไว้ ระบบเล่นต่อกันเองทุกข้อ</p>
          <p><b>อย่ามองหรือแตะจอขณะรถเคลื่อนที่</b> โหมดนี้จึงไม่แสดงวิดีโอ</p>
          <p className="sm">เปิดจอค้างไว้ ถ้าล็อกจอหรือสลับแอป เสียงอาจหยุด</p>
          <button className="go" onClick={() => { setOk(true); if (!playing) onPlay(); }}>▶ เริ่มฟัง</button>
          <button className="exit" onClick={onClose}>กลับไปดูคลิป</button>
        </div>
      </div>
    );
  }
  return (
    <div className="drive-ui no-tr" role="dialog" aria-label="โหมดขับรถ">
      <div className="drive-top"><span>{track.icon} {track.set} · {n + 1}/{total}</span><button className="exit" onClick={onClose}>ออก</button></div>
      <div className="drive-state">{!playing ? 'หยุดอยู่' : turn ? '🎙️ พูดตาม' : '🔊 กำลังฟัง'}</div>
      <button className="drive-play" onClick={onPlay} aria-label={playing ? 'หยุด' : 'เล่น'}>{playing ? '⏸' : '▶'}</button>
      <div className="drive-row">
        <button onClick={() => onStep(-1)} aria-label="ข้อก่อนหน้า">⏮</button>
        <button onClick={() => onStep(1)} aria-label="ข้อถัดไป">⏭</button>
      </div>
      <button className={`drive-rep${repeat ? ' on' : ''}`} aria-pressed={repeat} onClick={onRepeat}>🎙️ เว้นช่วงพูดตาม: {repeat ? 'เปิด' : 'ปิด'}</button>
    </div>
  );
}
