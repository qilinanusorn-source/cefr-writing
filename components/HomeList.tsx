'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LEVELS } from '@/lib/levels';
import type { Prompt } from '@/lib/prompts';
import { useUserName } from './TopBar';

type Progress = Record<string, string>;
const KEY = 'progress';

export default function HomeList({ prompts }: { prompts: Prompt[] }) {
  const user = useUserName();
  const [done, setDone] = useState<Progress>({});
  const [noDb, setNoDb] = useState(false);

  useEffect(() => {
    // แสดงจากที่จำไว้ในเครื่องทันที แล้วค่อยอัปเดตจากฐานข้อมูล (1 request)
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

  return (
    <>
      <div className="card intro">
        <h2>สวัสดี {user} 👋</h2>
        <p className="muted">
          พาร์ทเขียนในสนามจริง: <b>20 นาที</b> ควรได้ <b>~150 คำ</b> แบ่ง 3–4 ย่อหน้า ต้องเลือกข้าง ให้เหตุผล และยกตัวอย่าง
          ระหว่างพิมพ์จะมีป๊อปอัปแนะนำคำศัพท์ แตะคำเพื่อดูความหมายละเอียด
        </p>
        <p><Link href="/tips" prefetch={false} className="btn small" style={{ textDecoration: 'none' }}>📘 อ่านเทคนิค + แม่แบบใช้ได้ทุกหัวข้อ</Link></p>
        {noDb && <p style={{ color: 'var(--warn)' }}>⚠️ ยังไม่ได้ตั้งค่า DATABASE_URL — เขียนและตรวจได้ แต่จะไม่บันทึกประวัติ</p>}
      </div>

      {LEVELS.map((lv) => {
        const items = prompts.filter((p) => p.level === lv.n);
        const finished = items.filter((p) => done[p.id]).length;
        return (
          <section key={lv.n} className="level">
            <div className="level-head">
              <div className="level-badge" style={{ background: lv.color }}>{lv.code}</div>
              <div style={{ flex: 1 }}>
                <h2>ระดับ {lv.n} · {lv.name}</h2>
                <p className="muted">{lv.desc}</p>
                <div className="progress"><i style={{ width: `${items.length ? (finished / items.length) * 100 : 0}%`, background: lv.color }} /></div>
              </div>
            </div>
            <div className="prompt-list">
              {items.map((p, i) => (
                <Link key={p.id} href={`/write/${p.id}`} className="card prompt-item" prefetch={false}>
                  <span className="num">{i + 1}</span>
                  <span className="t">
                    <b>{p.title_th}</b>
                    <span>{p.prompt_en}</span>
                  </span>
                  {done[p.id] ? <span className="done">✓ {done[p.id]}</span> : <span className="muted">›</span>}
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}
