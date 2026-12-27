'use client';

import { useEffect, useState } from 'react';
import Sign from './Sign';
import type { ModelAnswer } from '@/lib/models';
import SpeakButton from './Speak';
import MemoryClip from './MemoryClip';

type Props = {
  model: ModelAnswer;
  isUniversal: boolean;
  paragraphs: number;
  examMode: boolean;
  locked: boolean;
  onInsert: (text: string) => void;
};

/** ตัวช่วย "เขียนอะไรต่อดี" — แสดงตัวอย่างคำตอบทีละย่อหน้า ตามจำนวนย่อหน้าที่เขียนไปแล้ว */
export default function ModelHelper({ model, isUniversal, paragraphs, examMode, locked, onInsert }: Props) {
  const total = model.paras.length;
  const [step, setStep] = useState(0);
  const [showEn, setShowEn] = useState(!examMode);
  const [all, setAll] = useState(false);

  useEffect(() => {
    setStep(Math.min(paragraphs, total - 1));
  }, [paragraphs, total]);

  const p = model.paras[step];

  return (
    <details className="card helper" open={!examMode}>
      <summary>
        💡 ไม่รู้จะเขียนอะไร? ดูตัวอย่างคำตอบ
        {examMode && <span className="muted" style={{ fontWeight: 400 }}> (ลองเองก่อนนะ)</span>}
      </summary>

      <div className="helper-side">{model.side_th}</div>
      {!isUniversal && (
        <div style={{ margin: '0 0 10px' }}>
          <MemoryClip paras={model.paras} title={model.side_th} className="btn small" />
        </div>
      )}

      {!all ? (
        <div className="helper-step">
          <div className="helper-nav">
            <button className="icon-btn" disabled={step === 0} onClick={() => setStep(step - 1)} aria-label="ย่อหน้าก่อน">‹</button>
            <b style={{ flex: 1, textAlign: 'center' }}>
              ย่อหน้า {step + 1}/{total}
              {step === Math.min(paragraphs, total - 1) && paragraphs < total && <span className="tag" style={{ marginLeft: 6 }}>เขียนถัดไป</span>}
            </b>
            <button className="icon-btn" disabled={step === total - 1} onClick={() => setStep(step + 1)} aria-label="ย่อหน้าถัดไป">›</button>
          </div>
          <p className="helper-th">🇹🇭 {p.th}</p>
          {showEn ? (
            <>
              <p className="helper-en"><Sign text={p.en} /></p>
              <div className="speak-row">
                <SpeakButton text={p.en} />
                <SpeakButton text={p.en} label="ช้า ๆ" slow />
              </div>
            </>
          ) : (
            <button className="btn ghost small" style={{ width: '100%' }} onClick={() => setShowEn(true)}>
              แสดงประโยคภาษาอังกฤษ
            </button>
          )}
          <div className="actions" style={{ marginTop: 8 }}>
            <button className="btn ghost small" onClick={() => setAll(true)}>ดูทั้งเรื่อง</button>
            <button
              className="btn small"
              disabled={locked}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => {
                onInsert(p.en);
                if (step < total - 1) setStep(step + 1);
              }}
            >
              ใส่ย่อหน้านี้
            </button>
          </div>
        </div>
      ) : (
        <div className="helper-step">
          {model.paras.map((x, i) => (
            <div key={i} style={{ marginBottom: 10 }}>
              <p className="helper-th">{i + 1}. {x.th}</p>
              <p className="helper-en"><Sign text={x.en} /></p>
            </div>
          ))}
          <div className="speak-row" style={{ marginBottom: 8 }}>
            <SpeakButton text={model.paras.map((x) => x.en).join('\n\n')} label="ฟังทั้งเรื่อง" />
            <SpeakButton text={model.paras.map((x) => x.en).join('\n\n')} label="ช้า ๆ" slow />
          </div>
          <button className="btn ghost small" style={{ width: '100%' }} onClick={() => setAll(false)}>ดูทีละย่อหน้า</button>
        </div>
      )}

      <p className="muted" style={{ fontSize: 12, margin: '4px 0 10px' }}>
        {isUniversal
          ? 'แก้ข้อความใน [ ] ให้ตรงหัวข้อ'
          : 'ใช้เป็นแนวทาง แล้วเปลี่ยนตัวอย่างให้เป็นเรื่องของตัวเอง — ถ้าลอกทั้งหมด ผลตรวจจะสูงเกินจริง และสนามจริงไม่มีตัวช่วย'}
        {' · '}<a href="/tips">อ่านเทคนิคการเขียน</a>
      </p>
    </details>
  );
}
