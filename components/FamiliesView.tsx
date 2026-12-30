'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Family } from '@/lib/families';
import SpeakButton from './Speak';
import Sign from './Sign';
import MemoryClip from './MemoryClip';
import VocabBank, { VocabQuiz } from './VocabBank';

type Q = { id: string; q: string; th?: string; sides?: { label: string; th: string; answer: string }[] };

function split(core: string) {
  return core.split(/(\{[A-Z]+\})/).filter(Boolean);
}

type AltState = Record<string, number>;
const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** ข้อความคงที่ + วลีที่ "สลับได้" (ขีดเส้นจุด แตะเพื่อเปลี่ยนเป็นคำอื่นที่ความหมายใกล้กัน) */
function Fixed({ text, f, alt, onCycle }: { text: string; f: Family; alt: AltState; onCycle: (base: string) => void }) {
  const bases = f.vocab.alts.map((a) => a.base);
  if (!bases.length) return <Sign text={text} />;
  const parts = text.split(new RegExp(`(${bases.map(esc).join('|')})`));
  return (
    <>
      {parts.map((p, i) => {
        const a = f.vocab.alts.find((x) => x.base === p);
        if (!a) return <Sign key={i} text={p} />;
        const k = alt[p] ?? 0;
        const cur = k === 0 ? { en: a.base, th: a.th } : a.opts[k - 1];
        return (
          <button key={i} className={`alt-word${k ? ' changed' : ''}`} onClick={() => onCycle(p)} title={`${cur.th} · แตะเพื่อสลับ (${k + 1}/${a.opts.length + 1})`}>
            {cur.en}
            <sup>🔁</sup>
          </button>
        );
      })}
    </>
  );
}

function applyAlts(text: string, f: Family, alt: AltState) {
  let t = text;
  for (const a of f.vocab.alts) {
    const k = alt[a.base] ?? 0;
    if (k) t = t.split(a.base).join(a.opts[k - 1].en);
  }
  return t;
}

/** แสดงคำตอบ: ส่วนคงที่ (ใช้ซ้ำได้) ปกติ + คำขึ้นต้นสีแดง, ส่วนที่เปลี่ยนตามหัวข้อ = พื้นเขียว */
function Filled({ f, fill, alt, onCycle }: { f: Family; fill: Record<string, string>; alt: AltState; onCycle: (b: string) => void }) {
  return (
    <>
      {split(f.core).map((p, i) => {
        const m = p.match(/^\{([A-Z]+)\}$/);
        if (!m) return <Fixed key={i} text={p} f={f} alt={alt} onCycle={onCycle} />;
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

function FamilyCard({ f, qs, initial, allFams }: { f: Family; qs: Record<string, Q>; initial?: string; allFams: Family[] }) {
  const [sel, setSel] = useState(initial && f.items.some((i) => i.id === initial) ? initial : f.items[0].id);
  useEffect(() => {
    if (initial && f.items.some((i) => i.id === initial)) setSel(initial);
  }, [initial, f.items]);
  const item = f.items.find((i) => i.id === sel)!;
  const [alt, setAlt] = useState<AltState>({});
  const cycle = (b: string) => {
    const a = f.vocab.alts.find((x) => x.base === b)!;
    setAlt((s) => ({ ...s, [b]: ((s[b] ?? 0) + 1) % (a.opts.length + 1) }));
  };
  const answer = split(f.core).map((p) => {
    const m = p.match(/^\{([A-Z]+)\}$/);
    return m ? item.fill[m[1]] ?? '' : applyAlts(p, f, alt);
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
        <p className="helper-en answer-text"><Filled f={f} fill={item.fill} alt={alt} onCycle={cycle} /></p>
        <div className="fam-legend">
          <span><i className="lg sign-lg" /> คำขึ้นต้น/คำเชื่อม</span>
          <span><i className="lg swap-lg" /> เปลี่ยนตามหัวข้อ</span>
          <span><i className="lg alt-lg" /> แตะ 🔁 สลับคำ</span>
          <span className="muted">{answer.split(/\s+/).length} คำ</span>
        </div>
        <div className="speak-row">
          <SpeakButton text={answer} label="ฟัง" />
          <SpeakButton text={answer} label="ช้า ๆ" slow />
          <MemoryClip paras={[{ en: answer }]} title={q?.q} label="🎬 คลิป" className="btn small ghost" />
          <Link href={`/speaking/${sel}`} prefetch={false} className="btn small">ฝึกข้อนี้ →</Link>
        </div>
        {q?.sides && (
          <details className="both-sides" key={sel}>
            <summary>🔀 คำถามนี้เลือกได้ 2 ฝั่ง — ดูคำตอบเต็มทั้ง A และ B</summary>
            {q.sides.map((d, k) => (
              <div key={k} className="side-ans">
                <div className="side-tag">{k === 0 ? 'A' : 'B'} · {d.label} <span className="muted">({d.th})</span></div>
                <p className="helper-en" style={{ margin: '4px 0' }}><Sign text={d.answer} /></p>
                <SpeakButton text={d.answer} label="ฟัง" />
              </div>
            ))}
          </details>
        )}
        {Object.values(alt).some(Boolean) && (
          <button className="link-btn" onClick={() => setAlt({})}>↺ กลับเป็นคำเดิม</button>
        )}
      </div>

      <VocabBank f={f} onPick={(b, k) => setAlt((s) => ({ ...s, [b]: k }))} />
      <div style={{ marginTop: 8 }}>
        <VocabQuiz fams={[f]} all={allFams} label={`🎯 ฝึกศัพท์ชุด ${f.icon}`} />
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
      <div className="card vq-all">
        <div style={{ flex: 1 }}>
          <b>📚 คลังศัพท์สำหรับตอบ Speaking</b>
          <div className="muted" style={{ fontSize: 13 }}>
            {families.reduce((n, f) => n + f.vocab.words.length + f.vocab.upgrade.length + f.vocab.reasons.length + f.vocab.examples.length + f.vocab.alts.reduce((m, a) => m + a.opts.length, 0), 0)} คำ/วลี · สลับคำในคำตอบ · อัปเกรดเป็น B2 · ฝึกเป็นเกม
          </div>
        </div>
        <VocabQuiz fams={families} all={families} label="🎯 ฝึกรวมทุกชุด" />
      </div>
      <nav className="chips">
        {families.map((f) => (
          <a key={f.id} href={`#fam-${f.id}`}>{f.icon} {f.name.split(' / ')[0]}</a>
        ))}
      </nav>
      {families.map((f) => (
        <FamilyCard key={f.id} f={f} qs={qs} allFams={families} initial={target.fam === f.id ? target.q : undefined} />
      ))}
    </>
  );
}
