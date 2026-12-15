'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LEVELS } from '@/lib/levels';
import type { Prompt } from '@/lib/prompts';

type Progress = Record<string, string>;
const KEY = 'progress';

function Row({ p, n, done }: { p: Prompt; n: number; done?: string }) {
  return (
    <div className="card prompt-item">
      <span className="num">{n}</span>
      <Link href={`/write/${p.id}`} prefetch={false} className="t" style={{ textDecoration: 'none' }}>
        <b>{p.title_th}</b>
        <span>{p.prompt_en}</span>
      </Link>
      {done && <span className="done">✓ {done}</span>}
      <div className="row-actions">
        <Link href={`/write/${p.id}`} prefetch={false} className="mini-btn">✍️ เขียน</Link>
        <Link href={`/type/${p.id}`} prefetch={false} className="mini-btn">⌨️ พิมพ์ตาม</Link>
      </div>
    </div>
  );
}

export default function WritingList({ prompts }: { prompts: Prompt[] }) {
  const [done, setDone] = useState<Progress>({});
  const [noDb, setNoDb] = useState(false);

  useEffect(() => {
    try {
      setDone(JSON.parse(sessionStorage.getItem(KEY) || '{}'));
    } catch {}
    fetch('/api/progress')
      .then((r) => r.json())
      .then((j: { db?: boolean; items?: { prompt_id: string; band: string }[] }) => {
        if (j.db === false) setNoDb(true);
        const map: Progress = Object.fromEntries((j.items ?? []).map((i) => [i.prompt_id, i.band]));
        setDone(map);
        try {
          sessionStorage.setItem(KEY, JSON.stringify(map));
        } catch {}
      })
      .catch(() => {});
  }, []);

  const round = prompts.filter((p) => p.round);
  const roundName = round[0]?.round;

  return (
    <>
      <h1>✍️ การเขียน · จากแนวข้อสอบ</h1>
      <p className="muted" style={{ marginTop: 0 }}>
        ✍️ เขียน = เขียนเองแบบจับเวลา (มีตัวช่วย) · ⌨️ พิมพ์ตาม = ฝึกพิมพ์คำตอบสำเร็จรูป
      </p>
      {noDb && <p style={{ color: 'var(--warn)' }}>⚠️ ยังไม่ได้ตั้งค่า DATABASE_URL — เขียนและตรวจได้ แต่จะไม่บันทึกประวัติ</p>}

      {round.length > 0 && (
        <section className="level">
          <div className="level-head">
            <div className="level-badge" style={{ background: '#b4632b' }}>ใหม่</div>
            <div style={{ flex: 1 }}>
              <h2>แนวข้อสอบรอบ {roundName}</h2>
              <p className="muted">คำตอบสำเร็จรูประดับ B2 ประมาณ 160 คำทุกข้อ</p>
            </div>
          </div>
          <div className="prompt-list">
            {round.map((p, i) => <Row key={p.id} p={p} n={i + 1} done={done[p.id]} />)}
          </div>
        </section>
      )}

      {LEVELS.map((lv) => {
        const items = prompts.filter((p) => p.level === lv.n && !p.round);
        if (!items.length) return null;
        const finished = items.filter((p) => done[p.id]).length;
        return (
          <section key={lv.n} className="level">
            <div className="level-head">
              <div className="level-badge" style={{ background: lv.color }}>{lv.code}</div>
              <div style={{ flex: 1 }}>
                <h2>ระดับ {lv.n} · {lv.name}</h2>
                <p className="muted">{lv.desc}</p>
                <div className="progress"><i style={{ width: `${(finished / items.length) * 100}%`, background: lv.color }} /></div>
              </div>
            </div>
            <div className="prompt-list">
              {items.map((p, i) => <Row key={p.id} p={p} n={i + 1} done={done[p.id]} />)}
            </div>
          </section>
        );
      })}
    </>
  );
}
