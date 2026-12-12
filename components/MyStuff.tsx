'use client';

import { useEffect, useState } from 'react';
import WordSheet from './WordSheet';

type Essay = { id: string; prompt_id: string; content: string; word_count: number; duration_sec: number; band: string; created_at: string };
type Saved = { word: string; th: string | null };

export default function MyStuff({ titles }: { titles: Record<string, string> }) {
  const [essays, setEssays] = useState<Essay[] | null>(null);
  const [words, setWords] = useState<Saved[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/essays').then((r) => r.json()).then((j) => setEssays(j.items ?? []));
    fetch('/api/words').then((r) => r.json()).then((j) => setWords(j.items ?? []));
  }, []);

  async function remove(w: string) {
    await fetch(`/api/words?w=${encodeURIComponent(w)}`, { method: 'DELETE' });
    setWords((ws) => ws?.filter((x) => x.word !== w) ?? null);
  }

  return (
    <>
      <h1>คลังคำของฉัน</h1>
      <p className="muted" style={{ marginTop: 0 }}>คำที่กด ⭐ บันทึกไว้ แตะเพื่อทบทวนความหมาย</p>
      {words === null ? (
        <div className="skeleton" />
      ) : words.length === 0 ? (
        <p className="muted">ยังไม่มีคำที่บันทึก</p>
      ) : (
        <div className="words-grid">
          {words.map((w) => (
            <div key={w.word} className="word-card">
              <button style={{ all: 'unset', cursor: 'pointer' }} onClick={() => setOpen(w.word)}>
                <b>{w.word}</b>
                <span style={{ display: 'block' }}>{w.th || '—'}</span>
              </button>
              <button className="muted" style={{ all: 'unset', fontSize: 12, color: 'var(--bad)', cursor: 'pointer', marginTop: 4 }} onClick={() => remove(w.word)}>
                ลบ
              </button>
            </div>
          ))}
        </div>
      )}

      <h1 style={{ marginTop: 28 }}>เรียงความที่เคยส่ง</h1>
      {essays === null ? (
        <div className="skeleton" />
      ) : essays.length === 0 ? (
        <p className="muted">ยังไม่มี — เลือกหัวข้อจากหน้าแรกเพื่อเริ่มฝึก</p>
      ) : (
        <div className="list">
          {essays.map((e) => (
            <details key={e.id} className="card essay">
              <summary>
                <span className="tag">{e.band}</span>
                <span style={{ flex: 1 }}>
                  <b>{titles[e.prompt_id] ?? e.prompt_id}</b>
                  <span className="muted" style={{ display: 'block', fontSize: 13 }}>
                    {new Date(e.created_at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })} · {e.word_count} คำ · {Math.round(e.duration_sec / 60)} นาที
                  </span>
                </span>
              </summary>
              <pre>{e.content}</pre>
            </details>
          ))}
        </div>
      )}

      {open && <WordSheet word={open} canInsert={false} onInsert={() => {}} onClose={() => setOpen(null)} />}
    </>
  );
}
