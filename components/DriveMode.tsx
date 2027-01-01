'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { makeTape, type DriveTape } from '@/lib/drive-audio';

type T = { id: string; q: string; th: string; icon: string; set: string };
type Props = {
  list: T[]; start: number; ver: (i: number) => number; rate: number; loop: boolean;
  keysFirst: boolean; repeat: boolean; thai: boolean; onThai: () => void; onRepeat: () => void; onClose: (n: number) => void;
};

/**
 * โหมดขับรถ: เล่นเป็นไฟล์เสียงจริง (<audio> + Media Session) → เสียงเล่นต่อเมื่อสลับไปแอปแผนที่หรือล็อกจอ
 * สั่งหยุด/ข้ามได้จากแถบเพลงของมือถือ หูฟัง หรือปุ่มพวงมาลัย · จอไม่มีภาพเคลื่อนไหวหรือประโยคให้อ่าน
 */
export default function DriveMode({ list, start, ver, rate, loop, keysFirst, repeat, thai, onThai, onRepeat, onClose }: Props) {
  const ref = useRef<HTMLAudioElement>(null);
  const [tape, setTape] = useState<DriveTape | null>(null);
  const [fail, setFail] = useState(false);
  const [retry, setRetry] = useState(0);
  const [began, setBegan] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [turn, setTurn] = useState(false);
  const [n, setN] = useState(start);
  const nRef = useRef(start);
  const beganRef = useRef(false);

  // ประกอบเสียงทั้งเพลย์ลิสต์ไว้ก่อน (ครั้งแรกโหลดไฟล์เสียง แล้วเก็บไว้ในเครื่อง)
  useEffect(() => {
    let live = true;
    let url = '';
    setTape(null);
    setFail(false);
    makeTape(list, { ver, keysFirst, repeat, thai })
      .then((t) => {
        if (!live) return URL.revokeObjectURL(t.url);
        url = t.url;
        setTape(t);
      })
      .catch(() => live && setFail(true));
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [list, ver, keysFirst, repeat, thai, retry]);

  // ใส่เสียงชุดใหม่ → ไปที่ข้อเดิม (และเล่นต่อถ้ากำลังเล่นอยู่)
  useEffect(() => {
    const a = ref.current;
    if (!a || !tape) return;
    a.src = tape.url;
    const ready = () => {
      a.currentTime = tape.starts[nRef.current] ?? 0;
      a.playbackRate = rate;
      if (beganRef.current) a.play().catch(() => {});
    };
    a.addEventListener('loadedmetadata', ready, { once: true });
    a.load();
    return () => a.removeEventListener('loadedmetadata', ready);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tape]);

  const play = useCallback(() => {
    beganRef.current = true;
    setBegan(true);
    ref.current?.play().catch(() => {});
  }, []);
  const go = useCallback(
    (d: number) => {
      const a = ref.current;
      if (!a || !tape) return;
      const i = (nRef.current + d + list.length) % list.length;
      nRef.current = i;
      setN(i);
      a.currentTime = tape.starts[i];
      a.play().catch(() => {});
    },
    [tape, list.length],
  );

  const onTime = () => {
    const a = ref.current;
    if (!a || !tape) return;
    const t = a.currentTime + 0.05;
    let i = tape.starts.length - 1;
    while (i > 0 && tape.starts[i] > t) i--;
    if (i !== nRef.current) {
      nRef.current = i;
      setN(i);
    }
    setTurn(tape.turns.some(([x, y]) => t >= x && t < y));
  };

  // แถบควบคุมเพลงของมือถือ / หูฟัง / รถ
  useEffect(() => {
    if (!('mediaSession' in navigator) || !began) return;
    const t = list[n];
    navigator.mediaSession.metadata = new MediaMetadata({
      title: t.q,
      artist: `ฝึกพูด · ข้อ ${n + 1}/${list.length}`,
      album: t.set,
      artwork: [{ src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }],
    });
  }, [n, list, began]);
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    const on: [MediaSessionAction, () => void][] = [
      ['play', play],
      ['pause', () => ref.current?.pause()],
      ['nexttrack', () => go(1)],
      ['previoustrack', () => go(-1)],
    ];
    on.forEach(([a, f]) => { try { ms.setActionHandler(a, f); } catch {} });
    return () => {
      on.forEach(([a]) => { try { ms.setActionHandler(a, null); } catch {} });
    };
  }, [go, play]);

  useEffect(() => () => { if ('mediaSession' in navigator) navigator.mediaSession.metadata = null; }, []);

  const toggle = () => (playing ? ref.current?.pause() : play());
  const close = () => {
    ref.current?.pause();
    onClose(nRef.current);
  };
  const mins = tape ? Math.round(tape.total / rate / 60) : 0;
  const map = (
    <a className="drive-map" href="https://www.google.com/maps" target="_blank" rel="noopener noreferrer">🗺️ เปิด Google Maps</a>
  );

  return (
    <div className="drive-ui no-tr" role="dialog" aria-label="โหมดขับรถ">
      <audio ref={ref} loop={loop} preload="auto" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onTimeUpdate={onTime} />
      {!began ? (
        <div className="drive-start">
          <div style={{ fontSize: 60 }}>🚗</div>
          <h2>โหมดขับรถ — ฟังไปด้วย ดูแผนที่ไปด้วย</h2>
          <ol>
            <li>กด <b>เริ่มฟัง</b></li>
            <li>สลับไปแอปแผนที่ได้เลย เสียงเล่นต่อเบื้องหลัง</li>
            <li>หยุดหรือข้ามข้อจากแถบเพลงของมือถือ หูฟัง หรือปุ่มในรถ</li>
          </ol>
          <p className="sm">ตั้งค่าให้เสร็จก่อนออกรถ <b>อย่าแตะจอขณะรถเคลื่อนที่</b></p>
          {fail ? (
            <button className="go" onClick={() => setRetry((x) => x + 1)}>โหลดเสียงไม่ได้ · ลองใหม่</button>
          ) : (
            <button className="go" disabled={!tape} onClick={play}>{tape ? '▶ เริ่มฟัง' : 'กำลังเตรียมเสียง…'}</button>
          )}
          {tape && <p className="sm">{list.length} ข้อ · ประมาณ {mins} นาที{loop ? ' แล้ววนใหม่' : ''}</p>}
          {!!tape?.missing && <p className="sm">มี {tape.missing} ท่อนที่แก้ข้อความแล้วแต่ยังไม่มีไฟล์เสียง จึงข้ามไป</p>}
          <button className="exit" onClick={close}>กลับไปดูคลิป</button>
        </div>
      ) : (
        <>
          <div className="drive-top"><span>{list[n].icon} {list[n].set} · {n + 1}/{list.length}</span><button className="exit" onClick={close}>ออก</button></div>
          {map}
          <div className="drive-state">{fail ? 'โหลดเสียงไม่ได้' : !tape ? 'กำลังเตรียมเสียง…' : !playing ? 'หยุดอยู่' : turn ? '🎙️ พูดตาม' : '🔊 กำลังฟัง'}</div>
          <button className="drive-play" onClick={toggle} aria-label={playing ? 'หยุด' : 'เล่น'}>{playing ? '⏸' : '▶'}</button>
          <div className="drive-row">
            <button onClick={() => go(-1)} aria-label="ข้อก่อนหน้า">⏮</button>
            <button onClick={() => go(1)} aria-label="ข้อถัดไป">⏭</button>
          </div>
          <button className={`drive-rep${thai ? ' on' : ''}`} aria-pressed={thai} onClick={onThai}>🇹🇭 พูดไทยก่อน: {thai ? 'เปิด' : 'ปิด'}</button>
          <button className={`drive-rep${repeat ? ' on' : ''}`} aria-pressed={repeat} onClick={onRepeat}>🎙️ เว้นช่วงพูดตาม: {repeat ? 'เปิด' : 'ปิด'}</button>
        </>
      )}
    </div>
  );
}
