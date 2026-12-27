'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { signRanges } from './Sign';
import { createPortal } from 'react-dom';
import { buildScenes, firstLetters, picturesFor, PIC_TH, type Scene } from '@/lib/pictures';
import { shortThai, thai } from '@/lib/thai';
import { translate } from '@/lib/lookup';
import { stopSpeaking } from './Speak';
import CartoonScene from './CartoonScene';
import { cartoonOf, type Bg } from '@/lib/cartoon';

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
  const toons = useMemo(() => {
    let prev: Bg | undefined;
    return scenes.map((sc) => {
      const c = cartoonOf(sc, prev);
      prev = c.bg;
      return c;
    });
  }, [scenes]);
  const total = scenes.length;
  const [i, setI] = useState(-1); // -1 = หน้าปก, total = แผนภาพสรุป
  const [playing, setPlaying] = useState(true);
  const [shown, setShown] = useState(0); // จำนวนตัวอักษรที่โชว์แล้ว (ขึ้นตามเสียง)
  const [hide, setHide] = useState<Hide>('full');
  const [peek, setPeek] = useState(false);
  const [rate, setRate] = useState(0.9);
  const [sound, setSound] = useState(true);
  const [th, setTh] = useState<Record<string, string>>({});
  const [showTh, setShowTh] = useState(true);
  const [senTh, setSenTh] = useState<Record<number, string>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);
  const touch = useRef<number | null>(null);

  useEffect(() => {
    try {
      const o = JSON.parse(localStorage.getItem('krunu-clip') || '{}');
      if (o.hide) setHide(o.hide);
      if (o.rate) setRate(o.rate);
      if (typeof o.sound === 'boolean') setSound(o.sound);
      if (typeof o.showTh === 'boolean') setShowTh(o.showTh);
    } catch {}
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      stopSpeaking();
    };
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem('krunu-clip', JSON.stringify({ hide, rate, sound, showTh }));
    } catch {}
  }, [hide, rate, sound, showTh]);

  // คำแปลคำหลัก (จาก LEXiTRON ในเครื่อง)
  useEffect(() => {
    const words = [...new Set(scenes.flatMap((s) => [...s.keys, ...s.pics.map((p) => p.word.toLowerCase())]))];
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

  // คำแปลทั้งประโยค (โหลดฉากปัจจุบันกับฉากถัดไป เก็บแคชไว้ในเครื่อง)
  useEffect(() => {
    if (!showTh) return;
    const ac = new AbortController();
    [i, i + 1].forEach((k) => {
      const sc = scenes[k];
      if (!sc || senTh[k] !== undefined) return;
      translate(sc.en, ac.signal)
        .then((t) => setSenTh((m) => ({ ...m, [k]: t || '' })))
        .catch(() => {});
    });
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, showTh, scenes]);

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
    // เวลาต่อ 1 ตัวอักษร: ค่าเริ่มต้นประมาณจากความเร็ว แล้วปรับตามเสียงจริงหลังจบแต่ละประโยค
    // เล่นเสียงทั้งประโยค จบแล้วไปฉากถัดไป (ไม่ชี้ทีละคำ เพราะเสียงแต่ละเครื่องบอกจังหวะไม่ตรง)
    const est = (s.en.split(/\s+/).length * 420) / rate + 600;
    let done = false;
    const next = () => {
      if (done) return;
      done = true;
      setShown(len);
      timer.current = setTimeout(() => go(i + 1), 1200);
    };
    if (sound && 'speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(s.en);
      u.lang = 'en-US';
      u.rate = rate;
      const v = pickVoice();
      if (v) u.voice = v;
      u.onend = next;
      u.onerror = () => {
        timer.current = setTimeout(next, est);
      };
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
      timer.current = setTimeout(next, est * 2.5 + 4000); // กันค้าง
    } else {
      timer.current = setTimeout(next, est);
    }
    return () => {
      done = true; // กันตัวจับเวลาของฉากเก่าข้ามฉากเอง
      clear();
    };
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
  const progress = (idx: number) => (idx < i ? 1 : idx > i ? 0 : s && shown >= s.en.length ? 1 : 0.5);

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
            <div className="cartoon-wrap" key={`c${i}`}>
              <CartoonScene c={toons[i]} pics={s.pics} />
            </div>
            {!!s.pics.length && (
              <div className="pic-chips">
                {s.pics.map((p, k) => (
                  <span key={k} className={s.no.includes(k) ? 'no' : ''}>
                    {p.e} <b>{p.word}</b> {PIC_TH[p.e] ?? th[p.word.toLowerCase()]}
                  </span>
                ))}
              </div>
            )}
            <p className={`clip-text${hide !== 'full' && !peek ? ' hidden' : ''}`} onClick={() => setPeek((v) => !v)}>
              {hide === 'full' || peek ? (
                <Plain text={s.en} pics={s.pics} />
              ) : (
                textOf(s, false) || <span className="muted">นึกประโยคจากภาพ… (แตะเพื่อดู)</span>
              )}
            </p>
            {showTh && (hide === 'full' || peek) && <p className="clip-th">{senTh[i] ?? '…'}</p>}
            {!!s.keys.length && (
              <div className="clip-keys">
                {s.keys.map((k) => (
                  <span key={k}><b>{k}</b>{(() => { const e = picturesFor(k, 1)[0]?.e; const t = (e && PIC_TH[e]) || th[k]; return t ? <> = {t}</> : null; })()}</span>
                ))}
              </div>
            )}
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
                        <span>{x.pics.map((p) => p.e).join('') || x.cue}</span>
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
        <button onClick={() => setShowTh((v) => !v)} aria-label="คำแปลไทย" className={showTh ? 'on' : ''}>ไทย</button>
      </div>
    </div>
  );
}

/** ประโยคเต็ม คำที่มีภาพขีดเส้นใต้ + ภาพเล็กกำกับ */
function Plain({ text, pics }: { text: string; pics: { i: number; word: string; e: string }[] }) {
  const parts = text.split(/(\s+)/);
  const sr = signRanges(text);
  let pos = 0;
  return (
    <>
      {parts.map((w, k) => {
        if (!/\S/.test(w)) return w;
        const st = text.indexOf(w, pos);
        pos = st + w.length;
        const pic = pics.find((p) => p.i === st);
        const sign = sr.some(([a, b]) => st >= a && st < b);
        const body = sign ? <strong className="sign">{w}</strong> : w;
        return pic ? (
          <span key={k} className="pic"><sup>{pic.e}</sup>{body}</span>
        ) : (
          <span key={k}>{body}</span>
        );
      })}
    </>
  );
}

/** เวที 2D: ตัวละคร (ภาพ) เข้าฉากทีละตัว แล้วขยับตามความหมายของประโยค */
function Stage({ scene, th }: { scene: Scene; th: Record<string, string> }) {
  const pics = scene.pics.length ? scene.pics : [{ e: scene.cue === '•' ? '💬' : scene.cue, i: 0, word: '' }];
  const act = scene.act;
  const D = 0.55; // วินาทีระหว่างตัวละคร
  return (
    <div className={`stage act-${act}`}>
      <div className="stage-verb" style={{ animationDelay: `${pics.length * D}s` }}>
        {ACT_ICON[act]} {scene.verb}
      </div>
      <div className="stage-row">
        {act === 'think' && <div className="bubble-cloud" />}
        {pics.map((p, k) => (
          <div key={k} className="stage-slot">
            {k > 0 && (
              <div className={`conn conn-${act}`} style={{ animationDelay: `${k * D - 0.2}s` }}>
                {act === 'give' && <span className="fly" style={{ animationDelay: `${k * D}s` }}>{pics[k - 1].e}</span>}
                {act === 'versus' && k === 1 ? <b>VS</b> : act === 'together' ? <b>＋</b> : <i />}
              </div>
            )}
            <figure className={`actor a${k} last${k === pics.length - 1 ? '1' : '0'}`} style={{ animationDelay: `${k * D}s` }}>
              <span className="body" style={{ animationDelay: `${k * D + 0.6}s` }}>{p.e}</span>
              {scene.no.includes(k) && <span className="nope" style={{ animationDelay: `${k * D + 0.5}s` }}>✕</span>}
              {act === 'grow' && k === pics.length - 1 && <span className="fx up" style={{ animationDelay: `${k * D + 0.5}s` }}>⬆️</span>}
              {act === 'shrink' && k === pics.length - 1 && <span className="fx down" style={{ animationDelay: `${k * D + 0.5}s` }}>⬇️</span>}
              {p.word && (
                <figcaption>
                  <b>{p.word}</b>
                  <small>{PIC_TH[p.e] ?? th[p.word.toLowerCase()]}</small>
                </figcaption>
              )}
            </figure>
          </div>
        ))}
      </div>
      <div className="ground" />
    </div>
  );
}

const ACT_ICON: Record<string, string> = { move: '🚶', give: '🎁', grow: '📈', shrink: '📉', versus: '⚖️', together: '🤝', think: '💭', link: '➡️' };
