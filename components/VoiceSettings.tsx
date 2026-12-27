'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ACCENTS, englishVoices, genderOf, loadSettings, saveSettings, speakText, stopAll, voicesFor,
  type Accent, type Gender, type VoiceSettings as VS,
} from '@/lib/voice';

const SAMPLE =
  'Good morning, and welcome to the city library. Please note that the reading room will close early today, at four o\'clock. Thank you for your attention.';

/** ปุ่ม "🎙️ เสียง" บนแถบบน → ตั้งค่าเสียงอ่านแบบ TOEIC / สำเนียง / หญิง-ชาย */
export default function VoiceSettings() {
  const [open, setOpen] = useState(false);
  const [s, setS] = useState<VS>({ style: 'toeic', accent: 'us', gender: 'any' });
  const [, force] = useState(0);

  useEffect(() => {
    setS(loadSettings());
    if (!('speechSynthesis' in window)) return;
    const on = () => force((n) => n + 1); // รายชื่อเสียงโหลดช้าในบางเบราว์เซอร์
    speechSynthesis.addEventListener?.('voiceschanged', on);
    speechSynthesis.getVoices();
    return () => speechSynthesis.removeEventListener?.('voiceschanged', on);
  }, []);

  const set = (patch: Partial<VS>) => {
    const n = { ...s, ...patch };
    if ('accent' in patch || 'gender' in patch) n.voice = undefined; // เปลี่ยนสำเนียง → ให้เลือกเสียงที่ดีที่สุดใหม่
    setS(n);
    saveSettings(n);
  };

  const list = s.accent === 'mix' ? [] : voicesFor(s.accent, 'any').filter((v) => s.gender === 'any' || genderOf(v) === s.gender || genderOf(v) === 'any');
  const has = (a: Accent) => a === 'mix' || voicesFor(a, 'any').length > 0;
  const total = typeof window !== 'undefined' ? englishVoices().length : 0;

  return (
    <>
      <button className="chip-link" onClick={() => setOpen(true)} aria-label="ตั้งค่าเสียงอ่าน">🎙️<span className="lbl"> เสียง</span></button>
      {open &&
        createPortal(
          <div className="sheet-backdrop" onClick={() => setOpen(false)}>
            <div className="card voice-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="ตั้งค่าเสียงอ่าน">
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <h3 style={{ margin: 0, flex: 1 }}>🎙️ เสียงอ่าน</h3>
                <button className="icon-btn" onClick={() => setOpen(false)} aria-label="ปิด">✕</button>
              </div>

              <div className="vs-row">
                <label className={`vs-opt${s.style === 'toeic' ? ' on' : ''}`}>
                  <input type="radio" checked={s.style === 'toeic'} onChange={() => set({ style: 'toeic' })} />
                  <b>🎧 แบบ TOEIC</b>
                  <small>ชัด นิ่ง ช้าลงเล็กน้อย เว้นจังหวะทุกประโยค เหมือนผู้บรรยายข้อสอบ</small>
                </label>
                <label className={`vs-opt${s.style === 'normal' ? ' on' : ''}`}>
                  <input type="radio" checked={s.style === 'normal'} onChange={() => set({ style: 'normal' })} />
                  <b>💬 ปกติ</b>
                  <small>อ่านต่อเนื่องทั้งย่อหน้า</small>
                </label>
              </div>

              <div className="fam-label" style={{ marginTop: 12 }}>สำเนียง (TOEIC ใช้ 4 สำเนียง)</div>
              <div className="vs-chips">
                {ACCENTS.map((a) => (
                  <button key={a.id} className={s.accent === a.id ? 'on' : ''} disabled={!has(a.id)} onClick={() => set({ accent: a.id })} title={has(a.id) ? '' : 'เครื่องนี้ไม่มีเสียงสำเนียงนี้'}>
                    {a.label}
                  </button>
                ))}
              </div>

              <div className="fam-label" style={{ marginTop: 12 }}>ผู้พูด</div>
              <div className="vs-chips">
                {([['any', 'อัตโนมัติ'], ['female', '👩 หญิง'], ['male', '👨 ชาย']] as [Gender, string][]).map(([g, l]) => (
                  <button key={g} className={s.gender === g ? 'on' : ''} onClick={() => set({ gender: g })}>{l}</button>
                ))}
              </div>

              {list.length > 1 && (
                <>
                  <div className="fam-label" style={{ marginTop: 12 }}>เลือกเสียงเอง</div>
                  <select className="input" value={s.voice ?? ''} onChange={(e) => set({ voice: e.target.value || undefined })}>
                    <option value="">⭐ ให้แอปเลือกเสียงที่ดีที่สุด</option>
                    {list.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>{v.name.replace(/ - English.*$/, '')}</option>
                    ))}
                  </select>
                </>
              )}

              <div className="speak-row" style={{ marginTop: 14 }}>
                <button className="btn small" onClick={() => speakText(SAMPLE)}>▶ ลองฟัง</button>
                <button className="btn small ghost" onClick={() => stopAll()}>⏹ หยุด</button>
              </div>
              <p className="muted" style={{ fontSize: 12, marginBottom: 0 }}>
                เสียงมาจากเครื่องของคุณ (พบเสียงภาษาอังกฤษ {total} เสียง) · เสียงธรรมชาติที่สุดและมีครบทุกสำเนียงอยู่ใน <b>Microsoft Edge</b> (เสียง “Natural”) ·
                Android: ตั้งค่า → ภาษา → เอาต์พุตการอ่านออกเสียง → Google → ติดตั้งเสียงอังกฤษเพิ่ม
              </p>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
