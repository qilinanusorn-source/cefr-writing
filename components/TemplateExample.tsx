'use client';

import { useEffect, useState } from 'react';
import Sign from './Sign';
import { getLevel } from '@/lib/levels';
import type { ModelAnswer } from '@/lib/models';
import type { Prompt } from '@/lib/prompts';
import SpeakButton from './Speak';

type Item = { prompt: Prompt; model: ModelAnswer };
type Props = { items: Item[]; template: { en: string; th: string }[] };

/** แม่แบบ 4 ย่อหน้า + ตัวอย่างที่เติมแล้ว สุ่มจากหัวข้อที่เคยออกสอบ */
export default function TemplateExample({ items, template }: Props) {
  const [i, setI] = useState(0);
  useEffect(() => setI(Math.floor(Math.random() * items.length)), [items.length]);

  const next = () => {
    if (items.length < 2) return;
    let n = i;
    while (n === i) n = Math.floor(Math.random() * items.length);
    setI(n);
  };

  const { prompt, model } = items[i];
  const lv = getLevel(prompt.level);
  const full = model.paras.map((p) => p.en).join('\n\n');

  return (
    <div className="card" style={{ padding: 16 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span className="tag" style={{ background: lv.color, color: '#fff' }}>ระดับ {lv.n} · {lv.code}</span>
        <span className="muted" style={{ fontSize: 13 }}>ตัวอย่างโจทย์จากรีวิวข้อสอบ</span>
        <button className="btn ghost small" style={{ marginLeft: 'auto' }} onClick={next}>🎲 สุ่มหัวข้อใหม่</button>
      </div>
      <p className="prompt-en" style={{ fontSize: 17 }}>{prompt.prompt_en}</p>
      <p className="prompt-th" style={{ marginBottom: 6 }}>{prompt.prompt_th}</p>
      <p className="helper-side" style={{ marginBottom: 10 }}>{model.side_th}</p>
      <div className="speak-row" style={{ marginBottom: 14 }}>
        <SpeakButton text={full} label="ฟังทั้งเรื่อง" />
        <SpeakButton text={full} label="ช้า ๆ" slow />
      </div>

      {model.paras.map((p, k) => (
        <div key={k} className="tpl-pair">
          <div className="tpl-frame">
            <b>แม่แบบ {k + 1} · {template[k]?.th}</b>
            <div><Sign text={template[k]?.en ?? ''} /></div>
          </div>
          <p className="helper-en" style={{ margin: '8px 0 4px' }}><Sign text={p.en} /></p>
          <p className="helper-th">🇹🇭 {p.th}</p>
          <div className="speak-row">
            <SpeakButton text={p.en} />
            <SpeakButton text={p.en} label="ช้า ๆ" slow />
          </div>
        </div>
      ))}
      <a className="btn small" href={`/write/${prompt.id}`} style={{ textDecoration: 'none', width: '100%', marginTop: 4 }}>
        ✍️ ลองเขียนหัวข้อนี้เอง
      </a>
    </div>
  );
}
