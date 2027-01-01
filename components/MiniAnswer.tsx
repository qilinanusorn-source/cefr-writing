'use client';

import Link from 'next/link';
import { useState } from 'react';
import { MINI_VERSIONS, MINI_GROUPS, MINI_ITEMS, miniEx, miniGroup, miniOf, miniParts, miniText, miniWhy, type MiniItem } from '@/lib/mini';
import SpeakButton from './Speak';
import Sign from './Sign';

/** เลือกแบบคำตอบ 1–3 (ข้อสอบ 3 ข้อ ใช้ข้อละแบบ) */
export function VersionTabs({ v, onPick }: { v: number; onPick: (v: number) => void }) {
  return (
    <div className="mini-vers" role="group" aria-label="เลือกแบบคำตอบ">
      {MINI_VERSIONS.map((x, k) => (
        <button key={k} className={k === v ? 'on' : ''} aria-pressed={k === v} onClick={() => onPick(k)} title={x.th}>แบบ {k + 1}</button>
      ))}
    </div>
  );
}

/** โครงเดียวของทุกข้อ: คำเชื่อมสีแดงคงที่ · g = เติมท่อนของชุดนั้นให้เลย */
export function MiniFrame({ g, v }: { g?: number; v: number }) {
  const t = MINI_VERSIONS[v];
  const x = g ? miniGroup(g) : null;
  return (
    <p className="helper-en" style={{ margin: 0 }}>
      <span className="slot">[ประโยคเปิด]</span> <Sign text={`The main reason is that it ${t.reason}, because `} />
      {x ? <span className="swap"><Sign text={miniWhy(x, v)} /></span> : <span className="slot">[เหตุผล 1–4]</span>}
      <Sign text=". For example, " />
      {x ? <span className="swap"><Sign text={miniEx(x, v)} /></span> : <span className="slot">[ตัวอย่าง 1–4]</span>}
      <Sign text={`. It also ${t.also}. However, ${t.but}. Overall, I believe ${t.end}.`} />
    </p>
  );
}

export function Answer({ it, v }: { it: MiniItem; v: number }) {
  const text = miniText(it, v);
  return (
    <>
      <p className="helper-en answer-text">
        {miniParts(it, v).map((p, i) => (p.hl ? <span key={i} className="swap"><Sign text={p.text} /></span> : <Sign key={i} text={p.text} />))}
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
  const [v, setV] = useState(0);
  const it = miniOf(id);
  if (!it) return null;
  const g = miniGroup(it.g);
  return (
    <div className="fam-core" style={{ marginBottom: 12 }}>
      <div className="fam-label">⚡ คำตอบแบบจำน้อย · ใช้ชุดที่ {g.g} {g.icon} {g.name}</div>
      <VersionTabs v={v} onPick={setV} />
      <Answer it={it} v={v} />
    </div>
  );
}

/** การ์ดบนสุดของหน้า Speaking */
export default function MiniCard({ qs }: { qs: Record<string, { q: string; th?: string }> }) {
  const [gi, setGi] = useState(1);
  const [pos, setPos] = useState(0);
  const [v, setV] = useState(0);
  const g = miniGroup(gi);
  const items = MINI_ITEMS.filter((i) => i.g === gi);
  const it = items[pos];
  const q = qs[it.id];
  const go = (d: number) => setPos((p) => (p + d + items.length) % items.length);
  return (
    <section id="mini" className="card fam">
      <h2><span>⚡</span> จำน้อยสุด <small className="muted">· 1 โครง · 3 แบบ ตอบได้ {MINI_ITEMS.length} ข้อ</small></h2>

      <div className="fam-core">
        <div className="fam-label">1) คำสีแดงเหมือนกันทุกข้อ — ท่อนหลังมี 3 แบบ</div>
        <VersionTabs v={v} onPick={setV} />
        <MiniFrame v={v} />
        <p className="note" style={{ marginTop: 8 }}>
          💡 ข้อสอบมี 3 ข้อ → ข้อ 1 ใช้แบบ 1 · ข้อ 2 ใช้แบบ 2 · ข้อ 3 ใช้แบบ 3<br />
          💡 [ประโยคเปิด] ยืมคำจากโจทย์: ถาม A หรือ B → “In my opinion, … is better.” · ถามว่าควรไหม → “In my opinion, students should …”
        </p>
      </div>

      <div className="fam-label" style={{ marginTop: 12 }}>2) ท่อนหลัง because และ For example ของแบบ {v + 1} (แตะเพื่อดูว่าใช้กับข้อไหน)</div>
      <div className="mini-groups">
        {MINI_GROUPS.map((x) => (
          <button key={x.g} className={x.g === gi ? 'on' : ''} aria-pressed={x.g === gi} onClick={() => { setGi(x.g); setPos(0); }}>
            <b>{x.g}. {x.icon} {x.name} <small>{MINI_ITEMS.filter((i) => i.g === x.g).length} ข้อ</small></b>
            <span className="en"><i>because</i> {miniWhy(x, v)}</span>
            <small>{x.whyTh[v]}</small>
            <span className="en"><i>For example,</i> {miniEx(x, v)}</span>
            <small>{x.exTh[v]}</small>
          </button>
        ))}
      </div>
      <p className="muted" style={{ fontSize: 13, margin: '8px 0 0' }}>ใช้กับ: {g.use}</p>
      {gi === 4 && (
        <p className="note" style={{ marginTop: 6 }}>💡 คน มือถือ กระเป๋า และของขวัญ มีท่อนเฉพาะของตัวเอง ดูได้ในข้อนั้น</p>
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
        <VersionTabs v={v} onPick={setV} />
        <Answer it={it} v={v} />
        <Link href={`/speaking/${it.id}`} prefetch={false} className="btn small" style={{ marginTop: 8 }}>⏱️ ฝึกข้อนี้ →</Link>
      </div>
    </section>
  );
}
