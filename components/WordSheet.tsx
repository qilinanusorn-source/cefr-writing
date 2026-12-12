'use client';

import { useEffect, useState } from 'react';
import { define, type WordDetail } from '@/lib/lookup';
import { speak as say } from './Speak';
import { POS_TH, thai, type ThaiResult } from '@/lib/thai';

type Props = {
  word: string;
  canInsert: boolean;
  onInsert: (word: string) => void;
  onClose: () => void;
};

export default function WordSheet({ word: initial, canInsert, onInsert, onClose }: Props) {
  const [stack, setStack] = useState<string[]>([initial]);
  const word = stack[stack.length - 1];
  const [data, setData] = useState<WordDetail | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState<'idle' | 'saving' | 'done' | 'fail'>('idle');
  const [lex, setLex] = useState<ThaiResult>(null);

  useEffect(() => {
    let alive = true;
    setSaved('idle');
    setError('');
    setData(null);
    setLex(null);
    thai(word).then((r) => alive && setLex(r));
    define(word)
      .then((j: WordDetail & { error?: string }) => {
        if (!alive) return;
        if (j.error) return setError(j.error);
        setData(j);
      })
      .catch(() => alive && setError('โหลดความหมายไม่ได้ ลองอีกครั้ง'));
    return () => {
      alive = false;
    };
  }, [word]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  function speak() {
    if (data?.audio) {
      new Audio(data.audio).play().catch(() => tts());
    } else tts();
  }
  function tts() {
    say(word, { rate: 0.85 });
  }

  async function save() {
    setSaved('saving');
    const th = data?.exam?.th || lex?.senses.slice(0, 2).map((x) => x[1]).join(', ') || data?.th || '';
    const r = await fetch('/api/words', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ word, th }),
    });
    setSaved(r.ok ? 'done' : 'fail');
  }

  const go = (w: string) => setStack((s) => [...s, w]);

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-label={`ความหมายของ ${word}`}>
        <div className="sheet-grip" />
        <div className="sheet-head">
          <div className="row">
            {stack.length > 1 && (
              <button className="icon-btn" onClick={() => setStack((s) => s.slice(0, -1))} aria-label="ย้อนกลับ">←</button>
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="sheet-word">{word}</div>
              {data?.phonetic && <div className="muted" style={{ fontSize: 14 }}>{data.phonetic}</div>}
            </div>
            <button className="icon-btn" onClick={speak} aria-label="ฟังเสียง">🔊</button>
            <button className="icon-btn" onClick={onClose} aria-label="ปิด">✕</button>
          </div>
        </div>

        <div className="sheet-body">
          {error && <p className="error">{error}</p>}
          {!data && !error && (
            <>
              <div className="skeleton" style={{ width: '50%' }} />
              <div className="skeleton" />
              <div className="skeleton" style={{ width: '80%' }} />
            </>
          )}
          {data && (
            <>
              {(lex || data.exam?.th || data.th) && (
                <div className="th-box">
                  <b>ภาษาไทย</b>
                  {lex && lex.head !== word.toLowerCase() && <span className="muted" style={{ fontSize: 13 }}> (รูปพื้นฐาน: {lex.head})</span>}
                  {data.exam?.th && <div>⭐ {data.exam.th}</div>}
                  {lex ? (
                    <ul className="th-senses">
                      {lex.senses.map(([pos, t], i) => (
                        <li key={i}>
                          {POS_TH[pos] && <span className="pos-th">{POS_TH[pos]}</span>} {t}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    !data.exam?.th && <div>{data.th}</div>
                  )}
                  {lex && data.th && <div className="muted" style={{ fontSize: 13 }}>แปลเครื่อง: {data.th}</div>}
                </div>
              )}
              {data.exam && (data.exam.syn || data.exam.note) && (
                <div className="exam-box">
                  ⭐ <b>คำที่ควรรู้สำหรับสอบ</b>
                  {data.exam.syn && <div>คำเหมือน (synonym): <b>{data.exam.syn}</b></div>}
                  {data.exam.note && <div className="muted">{data.exam.note}</div>}
                </div>
              )}

              {data.meanings.map((m) => (
                <div key={m.pos} className="meaning">
                  <h3>{m.pos}</h3>
                  <ol>
                    {m.defs.map((d, i) => (
                      <li key={i}>
                        {d.d}
                        {d.ex && <span className="ex">“{d.ex}”</span>}
                      </li>
                    ))}
                  </ol>
                  {m.synonyms.length > 0 && (
                    <div className="syns">
                      <span className="lbl">คำเหมือน:</span>
                      {m.synonyms.map((s) => <button key={s} onClick={() => go(s)}>{s}</button>)}
                    </div>
                  )}
                  {m.antonyms.length > 0 && (
                    <div className="syns">
                      <span className="lbl">คำตรงข้าม:</span>
                      {m.antonyms.map((s) => <button key={s} onClick={() => go(s)}>{s}</button>)}
                    </div>
                  )}
                </div>
              ))}

              {data.related.length > 0 && (
                <div className="meaning">
                  <h3>คำที่ความหมายใกล้เคียง</h3>
                  <div className="syns">
                    {data.related.map((s) => <button key={s} onClick={() => go(s)}>{s}</button>)}
                  </div>
                </div>
              )}

              {!data.found && <p className="muted">ไม่พบความหมายของคำนี้ในพจนานุกรม ตรวจการสะกดอีกครั้ง</p>}

              <p className="src">
                ข้อมูล: LEXiTRON (NECTEC) · Free Dictionary API · Datamuse · MyMemory
                {data.sources[0] && (
                  <> · <a href={data.sources[0]} target="_blank" rel="noreferrer">Wiktionary</a></>
                )}
              </p>
            </>
          )}
        </div>

        <div className="sheet-foot">
          <button className="btn ghost" onClick={save} disabled={saved === 'saving' || saved === 'done'}>
            {saved === 'done' ? '✓ บันทึกแล้ว' : saved === 'fail' ? 'บันทึกไม่ได้' : '⭐ บันทึกคำ'}
          </button>
          {canInsert && (
            <button className="btn" onClick={() => onInsert(word)}>ใส่คำนี้</button>
          )}
        </div>
      </div>
    </>
  );
}
