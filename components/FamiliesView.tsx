'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Family } from '@/lib/families';
import SpeakButton from './Speak';
import Sign from './Sign';
import MemoryClip from './MemoryClip';

type Q = { id: string; q: string; th?: string };

function split(core: string) {
  return core.split(/(\{[A-Z]+\})/).filter(Boolean);
}

/** แสดงคำตอบ: ส่วนคงที่ (ใช้ซ้ำได้) ปกติ + คำขึ้นต้นสีแดง, ส่วนที่เปลี่ยนตามหัวข้อ = พื้นเขียว */
function Filled({ f, fill }: { f: Family; fill: Record<string, string> }) {
  return (
    <>
      {split(f.core).map((p, i) => {
        const m = p.match(/^\{([A-Z]+)\}$/);
        if (!m) return <Sign key={i} text={p} />;
        return (
          <span key={i} className="swap" title={f.slots[m[1]]}>
            <Sign text={fill[m[1]] ?? ''} />
          </span>
        );
      })}
    </>
  );
}

function Skeleton({ f }: { f: Family }) {
  return (
    <>
      {split(f.core).map((p, i) => {
        const m = p.match(/^\{([A-Z]+)\}$/);
        return m ? <span key={i} className="slot">[{f.slots[m[1]]}]</span> : <Sign key={i} text={p} />;
      })}
    </>
  );
}

function FamilyCard({ f, qs, initial }: { f: Family; qs: Record<string, Q>; initial?: string }) {
  const [sel, setSel] = useState(initial && f.items.some((i) => i.id === initial) ? initial : f.items[0].id);
  useEffect(() => {
    if (initial && f.items.some((i) => i.id === initial)) setSel(initial);
  }, [initial, f.items]);
  const item = f.items.find((i) => i.id === sel)!;
  const answer = split(f.core).map((p) => {
    const m = p.match(/^\{([A-Z]+)\}$/);
    return m ? item.fill[m[1]] ?? '' : p;
  }).join('');
  const q = qs[sel];
  return (
    <section id={`fam-${f.id}`} className="card fam">
      <h2><span>{f.icon}</span> {f.name} <small className="muted">· {f.items.length} ข้อ</small></h2>
      <p className="muted" style={{ marginTop: 2 }}>{f.th}</p>

      <div className="fam-core">
        <div className="fam-label">♻️ โครงคำตอบ — จำอันนี้อันเดียว</div>
        <p className="helper-en" style={{ margin: 0 }}><Skeleton f={f} /></p>
        <p className="note" style={{ marginTop: 8 }}>💡 {f.tip}</p>
      </div>

      <div className="fam-label" style={{ marginTop: 12 }}>เลือกหัวข้อ แล้วดูว่าเปลี่ยนคำตรงไหนบ้าง</div>
      <div className="fam-chips">
        {f.items.map((i) => (
          <button key={i.id} className={i.id === sel ? 'on' : ''} onClick={() => setSel(i.id)}>
            {qs[i.id]?.q ?? i.id}
          </button>
        ))}
      </div>

      <div className="fam-answer">
        <b className="fam-q">{q?.q}</b>
        {q?.th && <div className="muted" style={{ fontSize: 13 }}>{q.th}</div>}
        <p className="helper-en answer-text"><Filled f={f} fill={item.fill} /></p>
        <div className="fam-legend">
          <span><i className="lg sign-lg" /> คำขึ้นต้น/คำเชื่อม</span>
          <span><i className="lg swap-lg" /> เปลี่ยนตามหัวข้อ</span>
          <span className="muted">{answer.split(/\s+/).length} คำ</span>
        </div>
        <div className="speak-row">
          <SpeakButton text={answer} label="ฟัง" />
          <SpeakButton text={answer} label="ช้า ๆ" slow />
          <MemoryClip paras={[{ en: answer }]} title={q?.q} label="🎬 คลิป" className="btn small ghost" />
          <Link href={`/speaking/${sel}`} prefetch={false} className="btn small">ฝึกข้อนี้ →</Link>
        </div>
      </div>
    </section>
  );
}

export default function FamiliesView({ families, qs }: { families: Family[]; qs: Record<string, Q> }) {
  const [target, setTarget] = useState<{ fam?: string; q?: string }>({});
  useEffect(() => {
    // ลิงก์แบบ #fam-tech:sp-notes → เปิดชุดนั้นและเลือกข้อนั้นให้เลย
    const read = () => {
      const h = decodeURIComponent(location.hash.slice(1));
      const [fam, q] = h.split(':');
      if (!fam) return;
      setTarget({ fam: fam.replace(/^fam-/, ''), q });
      setTimeout(() => document.getElementById(fam.startsWith('fam-') ? fam : `fam-${fam}`)?.scrollIntoView({ behavior: 'smooth' }), 50);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  return (
    <>
      <nav className="chips">
        {families.map((f) => (
          <a key={f.id} href={`#fam-${f.id}`}>{f.icon} {f.name.split(' / ')[0]}</a>
        ))}
      </nav>
      {families.map((f) => (
        <FamilyCard key={f.id} f={f} qs={qs} initial={target.fam === f.id ? target.q : undefined} />
      ))}
    </>
  );
}
