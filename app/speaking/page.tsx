import Link from 'next/link';
import TopBar from '@/components/TopBar';
import { EXAM, PREP, ROUND, TYPE_LABEL } from '@/lib/speaking';

export default function SpeakingList() {
  const cats = [...new Set(EXAM.map((s) => s.cat))];
  return (
    <>
      <TopBar back="/" />
      <main className="wrap">
        <h1>🗣️ การพูด · Speaking</h1>
        <div className="menu-actions" style={{ marginBottom: 14 }}>
          <Link className="btn" href="/speaking/prep" prefetch={false}>📘 คู่มือเตรียมสอบ <small>7 Templates · 20 Reasons · 9 กลุ่มหัวข้อ</small></Link>
          <Link className="btn" href="/speaking/families" prefetch={false}>♻️ คำตอบชุดเดียวใช้ได้หลายข้อ <small>64 ข้อ → 8 ชุด</small></Link>
          <Link className="btn ghost" href="/speaking/chat" prefetch={false}>🤖 ฝึกคุยกับ AI แบบสด</Link>
        </div>

        <details className="card" style={{ marginBottom: 14 }} open>
          <summary><b>⭐ ตัวอย่างคำตอบพร้อมคำแปล ({PREP.samples.length} ข้อ)</b></summary>
          <p className="muted" style={{ fontSize: 13 }}>โครง Choice → Reason → Example → Extra → Conclusion · มีคำแปล + คำศัพท์ B2–C1</p>
          <div className="prompt-list">
            {PREP.samples.map((s) => (
              <Link key={s.id} href={`/speaking/${s.id}`} prefetch={false} className="card prompt-item">
                <span className="num">{s.no}</span>
                <span className="t">
                  <b>{s.title}</b>
                  <span>{TYPE_LABEL[s.type]} · {s.th}</span>
                </span>
                <span className="muted">›</span>
              </Link>
            ))}
          </div>
        </details>

        <h2 style={{ marginBottom: 4 }}>📋 จากแนวข้อสอบ</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          คำถามจากรีวิวรอบ {ROUND} · คิด 15 วินาที · พูด 45 วินาที · คำตอบตัวอย่าง 65–75 คำ
        </p>
        {cats.map((c) => (
          <section key={c} className="level">
            <h2 style={{ marginBottom: 8 }}>{c}</h2>
            <div className="prompt-list">
              {EXAM.filter((s) => s.cat === c).map((s, i) => (
                <Link key={s.id} href={`/speaking/${s.id}`} prefetch={false} className="card prompt-item">
                  <span className="num">{i + 1}</span>
                  <span className="t">
                    <b>{s.q}</b>
                    <span>{s.th}</span>
                  </span>
                  <span className="muted">›</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </main>
    </>
  );
}
