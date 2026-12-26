'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { buildScenes, firstLetters, type Scene } from '@/lib/pictures';
import { shortThai, thai } from '@/lib/thai';
import { stopSpeaking } from './Speak';

type Hide = 'full' | 'letters' | 'pics';
type Props = { paras: { en: string; th?: string }[]; title?: string; label?: string; className?: string };

function pickVoice() {
  const vs = typeof window !== 'undefined' ? speechSynthesis.getVoices() : [];
  return vs.find((v) => v.lang === 'en-US' && /natural|google|samantha|aria|jenny/i.test(v.name)) || vs.find((v) => v.lang === 'en-US') || vs.find((v) => v.lang.startsWith('en'));
}

/** ปุ่ม + เครื่องเล่น "คลิปช่วยจำ": ทุกประโยคกลายเป็นฉากภาพ + เสียงอ่าน + ตัวอักษรขึ้นตามเสียง */
export default function MemoryClip({ paras, title, label = '🎬 ดูเป็นคลิปช่วยจำ', className = 'btn ghost small' }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>{label}</button>
      {open && createPortal(<Player paras={paras} title={title} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function Player({ paras, title, onClose }: { paras: Props['paras']; title?: string; onClose: () => void }) {
  const scenes = useMemo(() => buildScenes(paras), [paras]);
  const total = scenes.length;
  const [i, setI] = useState(-1); // -1 = หน้าปก, total = แผนภาพสรุป
  const [playing, setPlaying] = useState(true);
  const [shown, setShown] = useState(0); // จำนวนตัวอักษรที่โชว์แล้ว (ขึ้นตามเสียง)
  const [hide, setHide] = useState<Hide>('full');
  const [peek, setPeek] = useState(false);
  const [rate, setRate] = useState(0.9);
  const [sound, setSound] = useState(true);
  const [th, setTh] = useState<Record<string, string>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);
  const touch = useRef<number | null>(null);

  useEffect(() => {
    try {
      const o = JSON.parse(localStorage.getItem('krunu-clip') || '{}');
      if (o.hide) setHide(o.hide);
      if (o.rate) setRate(o.rate);
      if (typeof o.sound === 'boolean') setSound(o.sound);
    } catch {}
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      stopSpeaking();
    };
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem('krunu-clip', JSON.stringify({ hide, rate, sound }));
    } catch {}
  }, [hide, rate, sound]);

  // คำแปลคำหลัก (จาก LEXiTRON ในเครื่อง)
  useEffect(() => {
    const words = [...new Set(scenes.flatMap((s) => s.keys))];
    let alive = true;
    words.forEach((w) =>
      thai(w).then((r) => {
        const t = shortThai(r, 1);
        // ข้ามคำแปลแบบ "รูปพหูพจน์ของ…" ที่ไม่ช่วยจำ
        if (alive && t && !/ของคำว่า|พหูพจน์|รูปอดีต|กริยาช่องที่/.test(t)) setTh((m) => ({ ...m, [w]: t }));
      }),
    );
    return () => {
      alive = false;
    };
  }, [scenes]);

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    if (tick.current) clearInterval(tick.current);
    timer.current = tick.current = null;
    stopSpeaking();
  };

  const go = useCallback(
    (n: number) => {
      clear();
      setPeek(false);
      setShown(0);
      setI(Math.max(-1, Math.min(total, n)));
    },
    [total],
  );

  // เล่นฉาก: อ่านออกเสียง + ตัวอักษรขึ้นตามเสียง แล้วไปฉากถัดไปเอง
  useEffect(() => {
    if (i < 0 || i >= total) {
      if (i === -1 && playing) timer.current = setTimeout(() => go(0), 1800);
      return clear;
    }
    const s = scenes[i];
    const len = s.en.length;
    if (!playing) {
      setShown(len);
      return clear;
    }
    const words = s.en.split(/\s+/).length;
    const est = ((words * 0.42) / rate + 0.4) * 1000; // เวลาประมาณ ถ้าเครื่องไม่บอกตำแหน่งคำ
    let boundary = false;
    let done = false;
    const next = () => {
      if (done) return;
      done = true;
      setShown(len);
      timer.current = setTimeout(() => go(i + 1), 900);
    };
    const start = Date.now();
    tick.current = setInterval(() => {
      if (!boundary) setShown(Math.min(len, Math.round(((Date.now() - start) / est) * len)));
    }, 60);
    if (sound && 'speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(s.en);
      u.lang = 'en-US';
      u.rate = rate;
      const v = pickVoice();
      if (v) u.voice = v;
      u.onboundary = (e) => {
        boundary = true;
        const end = s.en.indexOf(' ', e.charIndex + 1);
        setShown(end < 0 ? len : end);
      };
      u.onend = next;
      u.onerror = () => {
        timer.current = setTimeout(next, Math.max(0, est - (Date.now() - start)));
      };
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
      timer.current = setTimeout(next, est * 2.2 + 3000); // กันค้าง
    } else {
      timer.current = setTimeout(next, est);
    }
    return clear;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, playing, sound, rate, scenes, total, go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(i + 1);
      else if (e.key === 'ArrowLeft') go(i - 1);
      else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [i, go, onClose]);

  const s: Scene | undefined = scenes[i];
  const progress = (idx: number) => (idx < i ? 1 : idx > i ? 0 : s ? shown / s.en.length : 0);

  const textOf = (sc: Scene, full: boolean) => {
    if (hide === 'full' || peek || full) return sc.en;
    if (hide === 'letters') return firstLetters(sc.en);
    return '';
  };

  return (
    <div
      className="clip"
      role="dialog"
      aria-label="คลิปช่วยจำ"
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        touch.current = null;
        if (Math.abs(dx) > 50) go(i + (dx < 0 ? 1 : -1));
      }}
    >
      <div className="clip-bars">
        {scenes.map((_, k) => (
          <span key={k} className={scenes[k].para !== scenes[k - 1]?.para && k ? 'gap' : ''}>
            <i style={{ transform: `scaleX(${progress(k)})` }} />
          </span>
        ))}
      </div>
      <div className="clip-top">
        <span className="muted">{i >= 0 && i < total ? `${i + 1}/${total}` : ''}</span>
        <button className="clip-x" onClick={onClose} aria-label="ปิด">✕</button>
      </div>

      <div className="clip-stage">
        {i === -1 && (
          <div className="clip-cover" key="cover">
            <div className="clip-pics big">🎬</div>
            <h2>{title || 'คลิปช่วยจำ'}</h2>
            <p>{scenes.length} ฉาก · ดูภาพ ฟังเสียง แล้วพูดตาม</p>
            <div className="clip-road">
              {paras.map((p, k) => (
                <span key={k}>{scenes.find((x) => x.para === k)?.cue || '•'}</span>
              ))}
            </div>
          </div>
        )}

        {s && (
          <div className="clip-scene" key={i}>
            {(i === 0 || scenes[i - 1].para !== s.para) && s.label && <div className="clip-para">ย่อหน้า {s.para + 1} · {s.label}</div>}
            <div className="clip-cue">
              <span>{s.cue}</span>
              {s.cueTh && <b>{s.cueTh}</b>}
            </div>
            <div className="clip-pics">
              {s.pics.map((p, k) => (
                <span key={k} style={{ animationDelay: `${k * 0.25}s` }}>{p}</span>
              ))}
            </div>
            <p className={`clip-text${hide !== 'full' && !peek ? ' hidden' : ''}`} onClick={() => setPeek((v) => !v)}>
              {hide === 'full' || peek ? (
                <>
                  <span>{s.en.slice(0, shown)}</span>
                  <span className="rest">{s.en.slice(shown)}</span>
                </>
              ) : (
                textOf(s, false) || <span className="muted">นึกประโยคจากภาพ… (แตะเพื่อดู)</span>
              )}
            </p>
            <div className="clip-keys">
              {s.keys.map((k) => (
                <span key={k}><b>{k}</b>{th[k] && <> = {th[k]}</>}</span>
              ))}
            </div>
          </div>
        )}

        {i === total && (
          <div className="clip-map" key="map">
            <h2>🗺️ แผนภาพทั้งเรื่อง</h2>
            <p className="muted">ลองมองภาพแล้วเล่าทั้งเรื่องให้ได้ · แตะฉากเพื่อดูซ้ำ</p>
            {paras.map((p, k) => (
              <div key={k} className="map-row">
                <div className="map-label">{p.th ? `${k + 1}. ${p.th.replace(/^\d+\.\s*/, '').split(/[:：]/)[0]}` : `ย่อหน้า ${k + 1}`}</div>
                <div className="map-cells">
                  {scenes.map((x, j) =>
                    x.para === k ? (
                      <button key={j} className="map-cell" onClick={() => go(j)}>
                        <small>{x.cue}</small>
                        <span>{x.pics.join('')}</span>
                        <em>{x.en.split(' ').slice(0, 3).join(' ')}…</em>
                      </button>
                    ) : null,
                  )}
                </div>
              </div>
            ))}
            <button className="btn" style={{ marginTop: 12 }} onClick={() => go(-1)}>↺ ดูอีกรอบ</button>
          </div>
        )}
      </div>

      <div className="clip-ctrl">
        <button onClick={() => go(i - 1)} aria-label="ก่อนหน้า">⏮</button>
        <button className="play" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'หยุด' : 'เล่น'}>{playing ? '⏸' : '▶'}</button>
        <button onClick={() => go(i + 1)} aria-label="ถัดไป">⏭</button>
        <select value={hide} onChange={(e) => setHide(e.target.value as Hide)} aria-label="ระดับการซ่อน">
          <option value="full">👀 ดูเต็ม</option>
          <option value="letters">🔤 ทบทวน: ตัวแรก</option>
          <option value="pics">🧠 ภาพอย่างเดียว</option>
        </select>
        <select value={rate} onChange={(e) => setRate(Number(e.target.value))} aria-label="ความเร็ว">
          <option value={0.7}>ช้า</option>
          <option value={0.9}>ปกติ</option>
          <option value={1.05}>เร็ว</option>
        </select>
        <button onClick={() => setSound((v) => !v)} aria-label="เสียง">{sound ? '🔊' : '🔇'}</button>
      </div>
    </div>
  );
}
