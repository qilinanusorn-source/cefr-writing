import Link from 'next/link';
import TopBar from '@/components/TopBar';
import InstallButton from '@/components/InstallButton';
import { PROMPTS } from '@/lib/prompts';
import speaking from '@/data/speaking.json';

const ROUND = '12-13 ธ.ค. 69';

export default function Menu() {
  const wRound = PROMPTS.filter((p) => p.round).length;
  return (
    <>
      <TopBar />
      <main className="wrap">
        <div className="card intro">
          <h2>เลือกพาร์ทที่จะฝึก 👋</h2>
          <p className="muted">แนวข้อสอบอัปเดตตามรีวิวรอบ {ROUND}</p>
        </div>

        <section className="menu-card card">
          <div className="menu-head">
            <span className="menu-icon">✍️</span>
            <div>
              <h2>การเขียน · Writing</h2>
              <p className="muted">20 นาที · ~160 คำ · 4 ย่อหน้า · คำตอบสำเร็จรูประดับ B2 + ฝึกพิมพ์</p>
            </div>
          </div>
          <div className="menu-actions">
            <Link className="btn" href="/writing">📋 จากแนวข้อสอบ <small>({PROMPTS.length} ข้อ · ใหม่ {wRound})</small></Link>
            <Link className="btn ghost" href="/writing/generate">🎲 สร้างข้อสอบเองจากแนว</Link>
          </div>
        </section>

        <section className="menu-card card">
          <div className="menu-head">
            <span className="menu-icon">🗣️</span>
            <div>
              <h2>การพูด · Speaking</h2>
              <p className="muted">คิด 15 วินาที · พูด 45 วินาที · คำตอบตัวอย่าง 65–75 คำ ตามสูตรครู</p>
            </div>
          </div>
          <div className="menu-actions">
            <Link className="btn" href="/speaking">📋 จากแนวข้อสอบ <small>({speaking.length} + ตัวอย่าง 29 ข้อ)</small></Link>
            <Link className="btn ghost" href="/speaking/generate">🎲 สร้างข้อสอบเองจากแนว</Link>
            <Link className="btn ghost" href="/speaking/families">♻️ คำตอบชุดเดียวใช้ได้หลายข้อ</Link>
            <Link className="btn ghost" href="/speaking/prep">📘 คู่มือ 7 Templates + 29 ตัวอย่าง</Link>
            <Link className="btn ghost" href="/speaking/chat">🤖 ฝึกคุยกับ AI แบบสด</Link>
          </div>
        </section>

        <InstallButton />

        <p style={{ marginTop: 18 }}>
          <Link href="/tips" className="btn ghost small" style={{ textDecoration: 'none' }}>📘 เทคนิค + แม่แบบการเขียน</Link>
        </p>
      </main>
    </>
  );
}
