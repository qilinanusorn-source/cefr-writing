'use client';

import { useEffect, useMemo, useState } from 'react';
import Sign from './Sign';
import MemoryClip from './MemoryClip';
import Editor from './Editor';
import SpeakButton from './Speak';
import TypingDrill from './TypingDrill';
import { makeWriting } from '@/lib/generate';
import { getLevel } from '@/lib/levels';

export default function WritingGenerator() {
  const [seed, setSeed] = useState(1);
  const [tab, setTab] = useState<'answer' | 'type' | 'write'>('answer');
  useEffect(() => setSeed(Math.floor(Math.random() * 1e9) + 1), []);
  const { prompt, model } = useMemo(() => makeWriting(seed), [seed]);
  const full = model.paras.map((p) => p.en).join('\n\n');
  const words = (full.match(/[A-Za-z0-9]+(?:['-][A-Za-z0-9]+)*/g) ?? []).length;

  function next() {
    let s = seed;
    let p = prompt.id;
    // สุ่มจนได้หัวข้อใหม่ที่ไม่ซ้ำข้อเดิม
    for (let i = 0; i < 20 && p === prompt.id; i++) {
      s = Math.floor(Math.random() * 1e9) + 1;
      p = makeWriting(s).prompt.id;
    }
    setSeed(s);
    setTab('answer');
  }

  return (
    <>
      <h1>✍️ การเขียน · สร้างข้อสอบเองจากแนว</h1>
      <p className="muted" style={{ marginTop: 0 }}>สุ่มหัวข้อและรูปแบบคำถามแบบเดียวกับข้อสอบจริง พร้อมคำตอบระดับ B2 ตามแม่แบบ 4 ย่อหน้า</p>

      {/* บล็อกคำถาม */}
      <div className="card prompt-box">
        <span className="tag">🎲 โจทย์สุ่ม · {prompt.title_th}</span>
        <p className="prompt-en">{prompt.prompt_en}</p>
        <div className="speak-row" style={{ marginTop: 8 }}>
          <SpeakButton text={prompt.prompt_en} label="ฟังโจทย์" />
          <button className="speak-btn" onClick={next}>🎲 สุ่มข้อใหม่</button>
        </div>
      </div>

      <div className="tabs">
        <button className={tab === 'answer' ? 'on' : ''} onClick={() => setTab('answer')}>💡 คำตอบสำเร็จรูป</button>
        <button className={tab === 'type' ? 'on' : ''} onClick={() => setTab('type')}>⌨️ ฝึกพิมพ์</button>
        <button className={tab === 'write' ? 'on' : ''} onClick={() => setTab('write')}>✍️ เขียนเอง</button>
      </div>

      {tab === 'answer' && (
        <div className="card" style={{ padding: 16 }}>
          <p className="helper-side" style={{ marginTop: 0 }}>{model.side_th} · {words} คำ</p>
          <div style={{ marginBottom: 10 }}><MemoryClip paras={model.paras} title={prompt.title_th} className="btn small" /></div>
          {model.paras.map((p, i) => (
            <div key={i} className="tpl-pair">
              <p className="helper-th">{i + 1}. {p.th}</p>
              <p className="helper-en" style={{ margin: '4px 0 6px' }}><Sign text={p.en} /></p>
            </div>
          ))}
          <div className="speak-row">
            <SpeakButton text={full} label="ฟังทั้งเรื่อง" />
            <SpeakButton text={full} label="ช้า ๆ" slow />
          </div>
        </div>
      )}
      {tab === 'type' && <TypingDrill key={seed} paras={model.paras} />}
      {tab === 'write' && <Editor key={seed} prompt={prompt} level={getLevel(3)} model={model} isUniversal={false} />}
    </>
  );
}
