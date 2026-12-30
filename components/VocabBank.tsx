'use client';

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Alt, EnTh, Family } from '@/lib/families';
import SpeakButton, { speak } from './Speak';

const SAVE_OK = /^[a-z][a-z' -]{0,40}$/i;

/** ⭐ เก็บคำไว้ที่ "ของฉัน" (ตาราง saved_words เดิม) */
function SaveStar({ en, th }: EnTh) {
  const [state, setState] = useState<'idle' | 'ok' | 'err'>('idle');
  const w = en.replace(/[…,.]/g, '').trim();
  if (!SAVE_OK.test(w)) return null;
  return (
    <button
      className={`star-btn ${state}`}
      title={state === 'err' ? 'บันทึกไม่ได้ (ต้องเชื่อมฐานข้อมูล TiDB)' : 'เก็บไว้ที่ ของฉัน'}
      onClick={async () => {
        const r = await fetch('/api/words', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ word: w, th }) }).catch(() => null);
        setState(r?.ok ? 'ok' : 'err');
      }}
    >
      {state === 'ok' ? '★' : state === 'err' ? '!' : '☆'}
    </button>
  );
}

function Row({ en, th, sub }: EnTh & { sub?: string }) {
  return (
    <li className="vb-row">
      <button className="vb-en" onClick={() => speak(en.replace(/…/g, ''))} title="ฟัง">
        {sub && <s>{sub}</s>}
        {sub && <i> → </i>}
        <b>{en}</b>
      </button>
      <span className="vb-th">{th}</span>
      <SaveStar en={en} th={th} />
    </li>
  );
}

type Tab = 'alts' | 'upgrade' | 'reasons' | 'examples' | 'words';
const TABS: [Tab, string][] = [
  ['alts', '🔁 สลับคำ'],
  ['upgrade', '⬆️ อัปเกรด B2'],
  ['reasons', '💡 เหตุผลเพิ่ม'],
  ['examples', '🔍 ขึ้นต้นตัวอย่าง'],
  ['words', '🏷️ ศัพท์หัวข้อ'],
];

/** คลังคำศัพท์ของชุดคำตอบ + ตัวเลือกให้กดใส่ลงคำตอบได้ทันที */
export default function VocabBank({ f, onPick, alts }: { f: Family; onPick: (base: string, idx: number) => void; alts?: Alt[] }) {
  const [tab, setTab] = useState<Tab>('alts');
  const v = { ...f.vocab, alts: alts ?? f.vocab.alts };
  return (
    <details className="vbank">
      <summary>📚 คลังคำศัพท์ชุดนี้ <small className="muted">· {v.alts.reduce((n, a) => n + a.opts.length, 0) + v.upgrade.length + v.reasons.length + v.examples.length + v.words.length} คำ/วลี</small></summary>
      <div className="vb-tabs">
        {TABS.map(([t, l]) => (
          <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{l}</button>
        ))}
      </div>
      {tab === 'alts' && (
        <div>
          <p className="muted vb-hint">แตะวลีทางขวา → ใส่แทนลงในคำตอบด้านบนทันที (ความหมายใกล้เคียง ใช้แทนกันได้)</p>
          {v.alts.map((a) => (
            <div key={a.base} className="vb-alt">
              <div className="vb-base"><b>{a.base}</b> <span className="muted">· {a.th}</span></div>
              <div className="vb-opts">
                {a.opts.map((o, k) => (
                  <button key={o.en} onClick={() => onPick(a.base, k + 1)}>
                    {o.en}<small>{o.th}</small>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {tab === 'upgrade' && (
        <>
          <p className="muted vb-hint">คำพื้นฐาน → คำระดับ B2 ที่ทำให้คะแนนดูดีขึ้น</p>
          <ul className="vb-list">{v.upgrade.map((u) => <Row key={u.b2} en={u.b2} th={u.th} sub={u.basic} />)}</ul>
        </>
      )}
      {tab === 'reasons' && (
        <>
          <p className="muted vb-hint">ใช้เป็นประโยคเสริมหลัง For example… หรือแทน Moreover… ได้ ถ้ายังมีเวลา</p>
          <ul className="vb-list">{v.reasons.map((r) => <Row key={r.en} {...r} />)}</ul>
        </>
      )}
      {tab === 'examples' && (
        <>
          <p className="muted vb-hint">ประโยคเปิดตัวอย่าง — เติมเรื่องของตัวเองต่อท้าย</p>
          <ul className="vb-list">{v.examples.map((r) => <Row key={r.en} {...r} />)}</ul>
        </>
      )}
      {tab === 'words' && (
        <ul className="vb-list">{v.words.map((r) => <Row key={r.en} {...r} />)}</ul>
      )}
    </details>
  );
}

/* ---------------- แบบฝึกคำศัพท์ ---------------- */

type Qz = { kind: string; prompt: string; sub?: string; answer: string; options: string[]; th?: string };

function shuffle<T>(a: T[]) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
const pick = <T,>(a: T[], n: number) => shuffle(a).slice(0, n);

function fillOf(core: string, fill: Record<string, string>) {
  return core.replace(/\{([A-Z]+)\}/g, (_, k) => fill[k] ?? '');
}

export function buildQuiz(fams: Family[], all: Family[], n = 10): Qz[] {
  const altsAll = (f: Family) => [...f.vocab.alts, ...(f.vocab.altsB ?? [])];
  const words = fams.flatMap((f) => [...f.vocab.words, ...altsAll(f).flatMap((a) => a.opts)]);
  const poolWords = all.flatMap((f) => [...f.vocab.words, ...altsAll(f).flatMap((a) => a.opts)]);
  const ups = fams.flatMap((f) => f.vocab.upgrade);
  const poolUps = all.flatMap((f) => f.vocab.upgrade);
  // วลีสลับได้ทั้งโครงหลัก และโครงฝั่งตรงข้าม (เฉพาะข้อที่มีคำตอบฝั่งตรงข้าม)
  const alts = fams.flatMap((f) => [
    ...f.vocab.alts.map((a) => ({ a, texts: f.items.map((it) => fillOf(f.core, it.fill)) })),
    ...(f.vocab.altsB ?? []).map((a) => ({ a, texts: f.items.filter((it) => it.fillB).map((it) => fillOf(f.coreB ?? f.core, it.fillB!)) })),
  ]).filter((x) => x.texts.length);
  const poolAltPhrases = all.flatMap((f) => altsAll(f).flatMap((a) => [a.base, ...a.opts.map((o) => o.en)]));
  const out: Qz[] = [];
  const mk = {
    th: () => {
      const w = pick(words, 1)[0];
      const wrong = pick(poolWords.filter((x) => x.en !== w.en), 3).map((x) => x.en);
      return { kind: '🇹🇭 → 🇬🇧', prompt: w.th, sub: 'คำ/วลีภาษาอังกฤษข้อไหนตรงกับความหมายนี้?', answer: w.en, options: shuffle([w.en, ...wrong]), th: w.th };
    },
    up: () => {
      const u = pick(ups, 1)[0];
      const wrong = pick(poolUps.filter((x) => x.b2 !== u.b2), 3).map((x) => x.b2);
      return { kind: '⬆️ อัปเกรด B2', prompt: `“${u.basic}”`, sub: `เปลี่ยนเป็นคำระดับ B2 ที่ความหมายเดียวกัน (${u.th})`, answer: u.b2, options: shuffle([u.b2, ...wrong]), th: u.th };
    },
    fill: () => {
      const { a, texts } = pick(alts, 1)[0];
      const text = pick(texts, 1)[0];
      const blank = text.replace(a.base, '_____');
      const wrong = pick(poolAltPhrases.filter((x) => x !== a.base && !a.opts.some((o) => o.en === x)), 3);
      return { kind: '✍️ เติมคำในคำตอบ', prompt: blank, sub: 'เลือกวลีที่เติมแล้วได้ความหมายถูกต้อง', answer: a.base, options: shuffle([a.base, ...wrong]), th: a.th };
    },
  };
  const order = ['th', 'fill', 'up', 'th', 'fill', 'up', 'th', 'fill', 'th', 'up', 'fill', 'th'] as const;
  const seen = new Set<string>();
  for (let k = 0; out.length < n && k < 60; k++) {
    const q = mk[order[k % order.length]]();
    if (seen.has(q.answer)) continue;
    seen.add(q.answer);
    out.push(q);
  }
  return out;
}

export function VocabQuiz({ fams, all, label, best = true }: { fams: Family[]; all: Family[]; label: string; best?: boolean }) {
  const [open, setOpen] = useState(false);
  const key = `krunu-vq-${fams.map((f) => f.id).join('-')}`;
  const [score, setScore] = useState<number | null>(null);
  useEffect(() => {
    try {
      const v = localStorage.getItem(key);
      if (v) setScore(Number(v));
    } catch {}
  }, [key, open]);
  return (
    <>
      <button className="btn small" onClick={() => setOpen(true)}>
        {label}
        {best && score != null && <small> · ดีสุด {score}/10</small>}
      </button>
      {open && createPortal(<QuizSheet fams={fams} all={all} storeKey={key} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function QuizSheet({ fams, all, storeKey, onClose }: { fams: Family[]; all: Family[]; storeKey: string; onClose: () => void }) {
  const [seed, setSeed] = useState(0);
  const qs = useMemo(() => buildQuiz(fams, all), [fams, all, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const [wrong, setWrong] = useState<Qz[]>([]);
  const q = qs[i];
  const done = i >= qs.length;

  useEffect(() => {
    if (!done) return;
    try {
      const prev = Number(localStorage.getItem(storeKey) ?? -1);
      if (right > prev) localStorage.setItem(storeKey, String(right));
    } catch {}
  }, [done, right, storeKey]);

  const choose = (o: string) => {
    if (chosen) return;
    setChosen(o);
    if (o === q.answer) setRight((r) => r + 1);
    else setWrong((w) => [...w, q]);
    speak(q.kind.startsWith('✍️') ? q.prompt.replace('_____', q.answer) : q.answer);
  };
  const next = () => {
    setChosen(null);
    setI((k) => k + 1);
  };
  const again = () => {
    setSeed((s) => s + 1);
    setI(0);
    setRight(0);
    setWrong([]);
    setChosen(null);
  };

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="card voice-sheet quiz-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="ฝึกคำศัพท์">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <h3 style={{ margin: 0, flex: 1 }}>🎯 ฝึกคำศัพท์</h3>
          {!done && <span className="muted">{i + 1}/{qs.length} · ถูก {right}</span>}
          <button className="icon-btn" onClick={onClose} aria-label="ปิด">✕</button>
        </div>
        {!done && <div className="qz-bar"><i style={{ width: `${(i / qs.length) * 100}%` }} /></div>}

        {!done && q && (
          <div className="qz">
            <div className="qz-kind">{q.kind}</div>
            <p className={`qz-prompt${q.kind.startsWith('✍️') ? ' long' : ''}`}>{q.prompt}</p>
            <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>{q.sub}</p>
            <div className="qz-opts">
              {q.options.map((o) => (
                <button
                  key={o}
                  className={chosen ? (o === q.answer ? 'right' : o === chosen ? 'wrong' : 'dim') : ''}
                  onClick={() => choose(o)}
                >
                  {o}
                </button>
              ))}
            </div>
            {chosen && (
              <div className={`qz-feedback ${chosen === q.answer ? 'ok' : 'no'}`}>
                <b>{chosen === q.answer ? '✓ ถูกต้อง!' : '✗ ยังไม่ใช่'}</b> {q.answer} {q.th && <span className="muted">— {q.th}</span>}
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  <SpeakButton text={q.answer} label="ฟังอีกครั้ง" />
                  <button className="btn small" onClick={next} autoFocus>{i + 1 < qs.length ? 'ข้อต่อไป →' : 'ดูผล'}</button>
                </div>
              </div>
            )}
          </div>
        )}

        {done && (
          <div className="qz-done">
            <div className="qz-score">{right}<small>/{qs.length}</small></div>
            <p>{right >= 9 ? '🏆 เยี่ยมมาก! ศัพท์ชุดนี้พร้อมใช้ตอบแล้ว' : right >= 6 ? '👍 ดีแล้ว ทบทวนคำที่ผิดอีกนิด' : '💪 ลองอ่านคลังคำอีกรอบ แล้วฝึกใหม่นะ'}</p>
            {wrong.length > 0 && (
              <>
                <div className="fam-label">ทบทวนคำที่ตอบผิด</div>
                <ul className="vb-list">
                  {wrong.map((w) => <Row key={w.answer} en={w.answer} th={w.th ?? ''} />)}
                </ul>
              </>
            )}
            <div className="speak-row" style={{ marginTop: 10 }}>
              <button className="btn" onClick={again}>↺ ฝึกชุดใหม่</button>
              <button className="btn ghost" onClick={onClose}>ปิด</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
