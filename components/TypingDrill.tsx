'use client';

import { useMemo, useRef, useState } from 'react';
import SpeakButton from './Speak';

type Para = { en: string; th?: string };

/** ฝึกพิมพ์ตามคำตอบสำเร็จรูป: ตัวถูกเป็นสีเข้ม ตัวผิดเป็นแดง ที่เหลือเป็นสีจาง + สถิติความเร็ว/ความแม่นยำ */
export default function TypingDrill({ paras }: { paras: Para[] }) {
  const target = useMemo(() => paras.map((p) => p.en).join('\n'), [paras]);
  const words = useMemo(() => (target.match(/[A-Za-z0-9]+(?:['-][A-Za-z0-9]+)*/g) ?? []).length, [target]);
  const [typed, setTyped] = useState('');
  const [start, setStart] = useState<number | null>(null);
  const [end, setEnd] = useState<number | null>(null);
  const [memory, setMemory] = useState(false);
  const [showTh, setShowTh] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);

  let errors = 0;
  for (let i = 0; i < typed.length; i++) if (typed[i] !== target[i]) errors++;
  const done = typed.length >= target.length;
  const minutes = start ? ((end ?? Date.now()) - start) / 60000 : 0;
  const correctChars = typed.length - errors;
  const wpm = minutes > 0.05 ? Math.round(correctChars / 5 / minutes) : 0;
  const accuracy = typed.length ? Math.round((correctChars / typed.length) * 100) : 100;
  const progress = Math.round((typed.length / target.length) * 100);

  function onChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    if (done) return;
    // ไม่สนช่องว่างซ้ำตอนขึ้นย่อหน้า และไม่ให้พิมพ์เกินความยาว
    const v = e.target.value.replace(/\r/g, '').slice(0, target.length);
    if (!start && v) setStart(Date.now());
    setTyped(v);
    if (v.length >= target.length) setEnd(Date.now());
  }

  function reset() {
    setTyped('');
    setStart(null);
    setEnd(null);
    requestAnimationFrame(() => ta.current?.focus());
  }

  // รวมตัวอักษรสถานะเดียวกันเป็นช่วง ๆ เพื่อลดจำนวน element
  const segments: { cls: string; text: string }[] = [];
  for (let i = 0; i < target.length; i++) {
    const cls = i < typed.length ? (typed[i] === target[i] ? 'ok' : 'bad') : i === typed.length ? 'cur' : 'todo';
    let ch = target[i];
    if (cls === 'bad' && ch === ' ') ch = '·';
    if (memory && cls === 'todo' && /[A-Za-z0-9]/.test(ch)) ch = '_';
    const last = segments[segments.length - 1];
    if (last && last.cls === cls && cls !== 'cur') last.text += ch;
    else segments.push({ cls, text: ch });
  }

  return (
    <div className="card drill">
      <div className="drill-bar">
        <span className="stat">{progress}%</span>
        <span className="stat">⚡ {wpm} คำ/นาที</span>
        <span className={`stat ${accuracy < 90 ? 'warn' : 'good'}`}>🎯 {accuracy}%</span>
        <span className="stat">{words} คำ</span>
        <span className="toggles">
          <label className="toggle"><input type="checkbox" checked={memory} onChange={() => setMemory((m) => !m)} /> ท่องจำ</label>
          <label className="toggle"><input type="checkbox" checked={showTh} onChange={() => setShowTh((m) => !m)} /> แปลไทย</label>
        </span>
      </div>
      <div className="progress" style={{ margin: '6px 0 10px' }}><i style={{ width: `${progress}%`, background: 'var(--accent)' }} /></div>

      <div className="drill-target" onClick={() => ta.current?.focus()} aria-hidden>
        {segments.map((s, i) => (
          <span key={i} className={`d-${s.cls}`}>{s.text}</span>
        ))}
      </div>

      <textarea
        ref={ta}
        className="drill-input"
        value={typed}
        onChange={onChange}
        placeholder="พิมพ์ตามข้อความด้านบน (ขึ้นย่อหน้าใหม่กด Enter) — นาฬิกาเริ่มเมื่อพิมพ์ตัวแรก"
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        lang="en"
        readOnly={done}
      />

      {done && (
        <div className="drill-done">
          🎉 พิมพ์ครบแล้ว · {Math.max(1, Math.round(minutes * 60))} วินาที · {wpm} คำ/นาที · แม่นยำ {accuracy}%
          {errors > 0 && <span> · ผิด {errors} ตัวอักษร</span>}
          <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>
            สนามจริงมี 20 นาที เขียน ~160 คำ = ต้องพิมพ์อย่างน้อย 10 คำ/นาที (รวมเวลาคิด)
          </div>
        </div>
      )}

      <div className="actions">
        <button className="btn ghost" onClick={reset}>เริ่มพิมพ์ใหม่</button>
        <SpeakButton text={target} label="ฟังทั้งเรื่อง" className="btn ghost" />
        <SpeakButton text={target} label="ช้า ๆ" slow className="btn ghost" />
      </div>

      {showTh && (
        <ol className="drill-th">
          {paras.map((p, i) => p.th && <li key={i}>{p.th}</li>)}
        </ol>
      )}
    </div>
  );
}
