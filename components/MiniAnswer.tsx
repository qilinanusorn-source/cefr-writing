'use client';

import Link from 'next/link';
import { useState } from 'react';
import { MINI_GROUPS, MINI_ITEMS, miniExample, miniOf, miniParts, miniText, type MiniItem } from '@/lib/mini';
import SpeakButton from './Speak';
import Sign from './Sign';

function Answer({ it }: { it: MiniItem }) {
  const text = miniText(it);
  return (
    <>
      <p className="helper-en answer-text">
        {miniParts(it).map((p, i) => (p.hl ? <span key={i} className="swap"><Sign text={p.text} /></span> : <Sign key={i} text={p.text} />))}
      </p>
      <div className="speak-row">
        <SpeakButton text={text} label="ฟัง" />
        <SpeakButton text={text} label="ช้า ๆ" slow />
        <span className="muted" style={{ fontSize: 12 }}>{text.split(/\s+/).length} คำ</span>
      </div>
    </>
  );
}

/** ใช้ในหน้าฝึกรายข้อ */
export function MiniOne({ id }: { id: string }) {
  const it = miniOf(id);
  if (!it) return null;
  const g = MINI_GROUPS.find((x) => x.g === it.g)!;
  return (
    <div className="fam-core" style={{ marginBottom: 12 }}>
      <div className="fam-label">⚡ คำตอบแบบจำน้อย · ใช้ตัวอย่าง {g.g} {g.icon} {g.name}</div>
      <Answer it={it} />
    </div>
  );
}

/** การ์ดบนสุดของหน้า Speaking */
export default function MiniCard({ qs }: { qs: Record<string, { q: string; th?: string }> }) {
  const [gi, setGi] = useState(1);
  const [pos, setPos] = useState(0);
  const g = MINI_GROUPS.find((x) => x.g === gi)!;
  const items = MINI_ITEMS.filter((i) => i.g === gi);
  const it = items[pos];
  const q = qs[it.id];
  const go = (d: number) => setPos((p) => (p + d + items.length) % items.length);
  return (
    <section id="mini" className="card fam">
      <h2><span>⚡</span> จำน้อยสุด <small className="muted">· 1 โครง + 4 ตัวอย่าง ตอบได้ {MINI_ITEMS.length} ข้อ</small></h2>

      <div className="fam-core">
        <div className="fam-label">1) จำโครงเดียวนี้</div>
        <p className="helper-en" style={{ margin: 0 }}>
          In my opinion, <span className="slot">[คำตอบ]</span>. <Sign text="The main reason is that it makes people's lives easier and less stressful. For example, " />
          <span className="slot">[ตัวอย่าง 1–4]</span>. <span className="slot">[เรื่องจริง 1 ประโยค]</span>{' '}
          <Sign text="Another benefit is that it has a positive impact on our well-being in the long run. For these reasons, I am convinced that it is a worthwhile choice." />
        </p>
        <p className="note" style={{ marginTop: 8 }}>
          💡 [คำตอบ] ยืมคำจากโจทย์: ถาม A หรือ B → “… is better” · ถามว่าควรไหม → “schools / students should …”
        </p>
      </div>

      <div className="fam-label" style={{ marginTop: 12 }}>2) จำตัวอย่าง 4 ประโยค (แตะเพื่อดูว่าใช้กับข้อไหน)</div>
      <div className="mini-groups">
        {MINI_GROUPS.map((x) => (
          <button key={x.g} className={x.g === gi ? 'on' : ''} aria-pressed={x.g === gi} onClick={() => { setGi(x.g); setPos(0); }}>
            <b>{x.g}. {x.icon} {x.name} <small>{MINI_ITEMS.filter((i) => i.g === x.g).length} ข้อ</small></b>
            <span className="en">{miniExample(x)}</span>
            <small>{x.th}</small>
          </button>
        ))}
      </div>
      <p className="muted" style={{ fontSize: 13, margin: '8px 0 0' }}>ใช้กับ: {g.use}</p>
      {gi === 4 && (
        <p className="note" style={{ marginTop: 6 }}>
          💡 เรื่องส่วนตัว: เปลี่ยน people&apos;s lives → my life · ไม่ต้องพูด Another benefit… · จบด้วย it means a lot to me (ถ้าเป็นคนใช้ she)
        </p>
      )}

      <div className="fam-label" style={{ marginTop: 12 }}>3) ลองกับคำถามจริง</div>
      <div className="q-pick">
        <button className="icon-btn" onClick={() => go(-1)} aria-label="ข้อก่อนหน้า">◀</button>
        <select className="input" aria-label="เลือกคำถาม" value={pos} onChange={(e) => setPos(Number(e.target.value))}>
          {items.map((i, k) => <option key={i.id} value={k}>{k + 1}. {qs[i.id]?.q ?? i.id}</option>)}
        </select>
        <button className="icon-btn" onClick={() => go(1)} aria-label="ข้อถัดไป">▶</button>
      </div>
      <div className="fam-answer">
        <b className="fam-q">{q?.q}</b>
        {q?.th && <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>{q.th}</div>}
        <Answer it={it} />
        <Link href={`/speaking/${it.id}`} prefetch={false} className="btn small" style={{ marginTop: 8 }}>⏱️ ฝึกข้อนี้ →</Link>
      </div>
    </section>
  );
}
