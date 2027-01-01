'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import type { Alt, Family } from '@/lib/families';
import SpeakButton from './Speak';
import Sign from './Sign';
import MemoryClip from './MemoryClip';
import VocabBank, { VocabQuiz } from './VocabBank';
import { Answer, MiniFrame, VersionTabs } from './MiniAnswer';
import { miniOf } from '@/lib/mini';
import { translate } from '@/lib/lookup';

type Q = { id: string; q: string; th?: string; src?: string; vocab?: { en: string; th: string }[]; sides?: { label: string; th: string; answer: string }[] };

function split(core: string) {
  return core.split(/(\{[A-Z]+\})/).filter(Boolean);
}

type AltState = Record<string, number>;
const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** ข้อความคงที่ + วลีที่ "สลับได้" (ขีดเส้นจุด แตะเพื่อเปลี่ยนเป็นคำอื่นที่ความหมายใกล้กัน) */
function Fixed({ text, alts, alt, onCycle }: { text: string; alts: Alt[]; alt: AltState; onCycle: (base: string) => void }) {
  const bases = alts.map((a) => a.base);
  if (!bases.length) return <Sign text={text} />;
  const parts = text.split(new RegExp(`(${bases.map(esc).join('|')})`));
  return (
    <>
      {parts.map((p, i) => {
        const a = alts.find((x) => x.base === p);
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

// ชุดคำตอบเลือกฝั่งไหนไว้ (เดาจากชื่อฝั่งในประโยคเปิด, ข้อที่เดาไม่ได้กำหนดเอง)
const FAM_SIDE: Record<string, number> = { 'sp-weekend-home-out': 1 };
function familySide(id: string, open: string, sides: { label: string }[]) {
  if (id in FAM_SIDE) return FAM_SIDE[id];
  const o = open.toLowerCase();
  const k = sides.findIndex((d) => o.includes(d.label.toLowerCase()));
  return k < 0 ? 0 : k;
}

function applyAlts(text: string, alts: Alt[], alt: AltState) {
  let t = text;
  for (const a of alts) {
    const k = alt[a.base] ?? 0;
    if (k) t = t.split(a.base).join(a.opts[k - 1].en);
  }
  return t;
}

/** แสดงคำตอบ: ส่วนคงที่ (ใช้ซ้ำได้) ปกติ + คำขึ้นต้นสีแดง, ส่วนที่เปลี่ยนตามหัวข้อ = พื้นเขียว */
type Variant = { core: string; alts: Alt[]; fill: Record<string, string> };

function Filled({ f, v, alt, onCycle, toggle }: { f: Family; v: Variant; alt: AltState; onCycle: (b: string) => void; toggle?: ReactNode }) {
  const fill = v.fill;
  return (
    <>
      {split(v.core).map((p, i) => {
        const m = p.match(/^\{([A-Z]+)\}$/);
        if (!m) return <Fixed key={i} text={p} alts={v.alts} alt={alt} onCycle={onCycle} />;
        return (
          <span key={i}>
            <span className="swap" title={f.slots[m[1]]}>
              <Sign text={fill[m[1]] ?? ''} />
            </span>
            {m[1] === 'OPEN' && toggle}
          </span>
        );
      })}
    </>
  );
}

function Skeleton({ f, core }: { f: Family; core: string }) {
  return (
    <>
      {split(core).map((p, i) => {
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
  // ปกติแสดงโครงเดียวที่ใช้ทุกชุด · full = คำตอบละเอียดเฉพาะชุด (แบบเดิม)
  const [full, setFull] = useState(false);
  const mini = miniOf(sel);
  const short = !full && !!mini;
  const [ver, setVer] = useState(0);
  const [view, setView] = useState<number | null>(null);
  useEffect(() => setView(null), [sel]);
  const q = qs[sel];
  const sides = q?.sides;
  const famSide = sides ? familySide(sel, item.fill.OPEN ?? '', sides) : 0;
  const cur = view ?? famSide;
  const showFam = !sides || cur === famSide;
  const other = sides ? sides[1 - cur] : null;
  // ฝั่งของชุด = โครงหลัก · อีกฝั่ง = โครงฝั่งตรงข้าม (สลับคำได้เหมือนกัน)
  const variant: Variant | null = showFam
    ? { core: f.core, alts: f.vocab.alts, fill: item.fill }
    : item.fillB
      ? { core: f.coreB ?? f.core, alts: f.vocab.altsB ?? f.vocab.alts, fill: item.fillB }
      : null;
  const cycle = (b: string) => {
    const a = variant?.alts.find((x) => x.base === b);
    if (!a) return;
    setAlt((s) => ({ ...s, [b]: ((s[b] ?? 0) + 1) % (a.opts.length + 1) }));
  };
  const built = variant
    ? split(variant.core).map((p) => {
        const m = p.match(/^\{([A-Z]+)\}$/);
        return m ? variant.fill[m[1]] ?? '' : applyAlts(p, variant.alts, alt);
      }).join('')
    : '';
  const spoken = variant ? built : sides![cur].answer;
  // ปุ่มสลับฝั่ง วางต่อท้ายประโยคเปิดเลย
  const toggle = other ? (
    <button className="side-toggle" onClick={() => setView(1 - cur)} title="สลับไปตอบอีกฝั่ง">
      ⇄ ตอบอีกฝั่ง: <b>{other.label}</b>
    </button>
  ) : null;
  const idx = f.items.findIndex((i) => i.id === sel);
  const go = (d: number) => {
    const n = f.items[(idx + d + f.items.length) % f.items.length];
    setSel(n.id);
    setView(null);
  };
  const [thai, setThai] = useState<Record<string, string>>({});
  const [showThai, setShowThai] = useState(false);
  useEffect(() => {
    if (!showThai || thai[spoken] !== undefined) return;
    const ac = new AbortController();
    translate(spoken, ac.signal)
      .then((t) => setThai((m) => ({ ...m, [spoken]: t || 'แปลไม่ได้' })))
      .catch(() => {});
    return () => ac.abort();
  }, [showThai, spoken, thai]);
  const firstEnd = (t: string) => {
    const m = t.match(/^.*?[.!?](\s|$)/);
    return m ? m[0].length : t.length;
  };
  return (
    <section id={`fam-${f.id}`} className="card fam">
      <h2><span>{f.icon}</span> {f.name} <small className="muted">· {f.items.length} ข้อ</small></h2>
      <p className="muted" style={{ marginTop: 2 }}>{f.th}</p>

      <div className="fam-core">
        <div className="fam-label">♻️ {short ? 'โครงคำตอบ — เหมือนกันทุกชุด' : `โครงละเอียดเฉพาะชุดนี้${!showFam && variant ? ' ฝั่งตรงข้าม' : ''}`}</div>
        {short ? <><VersionTabs v={ver} onPick={setVer} /><MiniFrame g={mini.g} v={ver} /></> : (
          <>
            <p className="helper-en" style={{ margin: 0 }}><Skeleton f={f} core={!showFam && variant ? variant.core : f.core} /></p>
            <p className="note" style={{ marginTop: 8 }}>💡 {f.tip}</p>
          </>
        )}
      </div>

      <div className="fam-label" style={{ marginTop: 12 }}>เลือกคำถาม แล้วดูว่าเปลี่ยนคำตรงไหนบ้าง</div>
      <div className="q-pick">
        <button className="icon-btn" onClick={() => go(-1)} aria-label="ข้อก่อนหน้า">◀</button>
        <select className="input" value={sel} onChange={(e) => { setSel(e.target.value); setView(null); }}>
          {f.items.map((i, k) => (
            <option key={i.id} value={i.id}>{k + 1}. {qs[i.id]?.q ?? i.id}</option>
          ))}
        </select>
        <button className="icon-btn" onClick={() => go(1)} aria-label="ข้อถัดไป">▶</button>
      </div>

      <div className="fam-answer">
        <div className="q-meta"><span>ข้อ {idx + 1}/{f.items.length}</span>{q?.src && <span className="src-tag">{q.src}</span>}</div>
        <b className="fam-q">{q?.q}</b>
        {q?.th && <div className="muted" style={{ fontSize: 13 }}>{q.th}</div>}
        {short && (
          <>
            <VersionTabs v={ver} onPick={setVer} />
            <Answer it={mini} v={ver} />
            <div className="speak-row">
              <Link href={`/speaking/${sel}`} prefetch={false} className="btn small">⏱️ ฝึกข้อนี้ →</Link>
              <a href={`/speaking/play?set=${f.id}`} className="btn small ghost">▶ เล่นทั้งชุด</a>
              <button className="btn small ghost" onClick={() => setFull(true)}>📖 คำตอบละเอียด{sides ? ' / อีกฝั่ง' : ''}</button>
            </div>
          </>
        )}
        {!short && mini && <button className="link-btn" onClick={() => setFull(false)}>↺ กลับไปโครงเดียว</button>}
        {!short && (<>
        {sides && (
          <div className="side-now">
            เลือกตอบฝั่ง <b>{cur === 0 ? 'A' : 'B'} · {sides[cur].label}</b> <span className="muted">({sides[cur].th})</span>
          </div>
        )}
        {variant ? (
          <p className="helper-en answer-text" key={`v${cur}`}><Filled f={f} v={variant} alt={alt} onCycle={cycle} toggle={toggle} /></p>
        ) : (
          <>
            <p className="helper-en answer-text" key={`side${cur}`}>
              <span className="swap"><Sign text={spoken.slice(0, firstEnd(spoken)).trim()} /></span> {toggle}{' '}
              <Sign text={spoken.slice(firstEnd(spoken))} />
            </p>
            <p className="muted" style={{ fontSize: 12, marginTop: -6 }}>ฝั่งนี้ใช้เหตุผลคนละชุดกับโครงด้านบน — คำตอบเต็มสำหรับฝึกพูด</p>
          </>
        )}
        <div className="fam-legend">
          <span><i className="lg sign-lg" /> คำขึ้นต้น/คำเชื่อม</span>
          <span><i className="lg swap-lg" /> เปลี่ยนตามหัวข้อ</span>
          <span><i className="lg alt-lg" /> แตะ 🔁 สลับคำ</span>
          <span className="muted">{spoken.split(/\s+/).length} คำ</span>
        </div>
        <div className="speak-row">
          <SpeakButton text={spoken} label="ฟัง" />
          <SpeakButton text={spoken} label="ช้า ๆ" slow />
          <MemoryClip key={`${sel}${cur}`} paras={[{ en: spoken }]} title={q?.q} label="🎬 คลิป" className="btn small ghost" />
          <button className={`btn small ghost${showThai ? ' on' : ''}`} onClick={() => setShowThai((v) => !v)}>🇹🇭 แปลไทย</button>
          <Link href={`/speaking/${sel}`} prefetch={false} className="btn small">⏱️ ฝึกข้อนี้ →</Link>
        </div>
        {showThai && <p className="ans-th">{thai[spoken] ?? 'กำลังแปล…'}</p>}
        {!!q?.vocab?.length && (
          <details className="sheet-vocab">
            <summary>📝 ศัพท์ B2–C1 ของข้อนี้ (จากชีทครู · {q.vocab.length} คำ)</summary>
            <ul>{q.vocab.map((v) => <li key={v.en}><SpeakButton text={v.en} label="" /> <b>{v.en}</b> — {v.th}</li>)}</ul>
          </details>
        )}
        {Object.values(alt).some(Boolean) && (
          <button className="link-btn" onClick={() => setAlt({})}>↺ กลับเป็นคำเดิม</button>
        )}
        </>)}
      </div>

      <VocabBank f={f} alts={variant?.alts} onPick={(b, k) => { setFull(true); setAlt((s) => ({ ...s, [b]: k })); }} />
      <div style={{ marginTop: 8 }}>
        <VocabQuiz fams={[f]} all={allFams} label={`🎯 ฝึกศัพท์ชุด ${f.icon}`} />
      </div>
    </section>
  );
}

export default function FamiliesView({ families, qs }: { families: Family[]; qs: Record<string, Q> }) {
  const [target, setTarget] = useState<{ fam?: string; q?: string }>({});
  const [find, setFind] = useState('');
  const hits = find.trim().length < 2 ? [] : families.flatMap((f) =>
    f.items.filter((i) => {
      const x = qs[i.id];
      const t = find.toLowerCase();
      return x && (x.q.toLowerCase().includes(t) || (x.th ?? '').includes(find.trim()));
    }).map((i) => ({ f, id: i.id })),
  ).slice(0, 8);
  const jump = (fam: string, q: string) => {
    setFind('');
    history.replaceState(null, '', `#fam-${fam}:${q}`);
    setTarget({ fam, q });
    setTimeout(() => document.getElementById(`fam-${fam}`)?.scrollIntoView({ behavior: 'smooth' }), 50);
  };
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
      <div className="q-search">
        <input className="input" placeholder="🔍 ค้นหาคำถาม เช่น phone, holiday, ครอบครัว…" value={find} onChange={(e) => setFind(e.target.value)} />
        {hits.length > 0 && (
          <ul className="q-hits">
            {hits.map((h) => (
              <li key={h.id}>
                <button onClick={() => jump(h.f.id, h.id)}>
                  <span>{h.f.icon}</span>
                  <span><b>{qs[h.id].q}</b><small>{qs[h.id].th}</small></span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {find.trim().length >= 2 && !hits.length && <p className="muted" style={{ fontSize: 13 }}>ไม่พบคำถามนี้</p>}
      </div>
      <nav className="chips fam-nav">
        {families.map((f) => (
          <a key={f.id} href={`#fam-${f.id}`}>{f.icon} {f.name.split(/ \/ | \(/)[0]} <small>{f.items.length}</small></a>
        ))}
      </nav>
      {families.map((f) => (
        <FamilyCard key={f.id} f={f} qs={qs} allFams={families} initial={target.fam === f.id ? target.q : undefined} />
      ))}
    </>
  );
}
