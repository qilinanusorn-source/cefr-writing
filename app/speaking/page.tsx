import Link from 'next/link';
import TopBar from '@/components/TopBar';
import FamiliesView from '@/components/FamiliesView';
import MiniCard from '@/components/MiniAnswer';
import { FAMILIES } from '@/lib/families';
import { ALL, ROUND } from '@/lib/speaking';

// หน้าหลักของ Speaking: รวมทุกคำถาม (แนวข้อสอบ + ตัวอย่างของครู) เป็นชุดคำตอบที่ใช้ซ้ำได้
export default function SpeakingHome() {
  const qs = Object.fromEntries(
    ALL.map((s) => [
      s.id,
      {
        id: s.id,
        q: s.q,
        th: s.th,
        src: s.style === 'prep' ? 'ตัวอย่างครู' : `ข้อสอบ ${ROUND}`.trim(),
        vocab: s.vocab ?? [],
        sides: s.sides?.map((d, k) => ({ label: d.label, th: d.th, answer: k === 0 ? s.answer : d.answer ?? '' })),
      },
    ]),
  );
  const total = FAMILIES.reduce((n, f) => n + f.items.length, 0);
  return (
    <>
      <TopBar back="/" />
      <main className="wrap prep">
        <h1>🗣️ การพูด · Speaking</h1>
        <p className="muted" style={{ marginTop: 0 }}>
          {total} คำถาม จัดเป็น {FAMILIES.length} ชุด · คิด 15 วินาที พูด 45 วินาที
        </p>
        <p className="play-cta">
          <Link href="/speaking/play" prefetch={false} className="btn">▶ เล่นคลิปต่อเนื่อง</Link>
          <Link href="/speaking/play?drive=1" prefetch={false} className="btn ghost">🚗 โหมดขับรถ</Link>
        </p>
        <MiniCard qs={Object.fromEntries(ALL.map((s) => [s.id, { q: s.q, th: s.th }]))} />
        <h2 style={{ margin: '22px 0 0' }}>📖 ดูแยกตามชุด</h2>
        <ol className="howto">
          <li><b>คำสีแดง</b> เหมือนกันทุกข้อ · ท่อนหลังมี <b>3 แบบ</b> ใช้ข้อละแบบ</li>
          <li><b>เปลี่ยนแค่ <span className="swap">ส่วนสีเขียว</span></b> ให้ตรงคำถาม · กด 📖 ถ้าอยากดูคำตอบละเอียด</li>
          <li>กด <b>ฝึกข้อนี้</b> เพื่อจับเวลาพูดจริง</li>
        </ol>
        <FamiliesView families={FAMILIES} qs={qs} />
        <p style={{ marginTop: 20, textAlign: 'center' }}>
          <Link href="/speaking/prep" prefetch={false} className="muted" style={{ fontSize: 13 }}>📘 ดูคู่มือเต็ม: 7 Templates · 20 Reasons · 9 กลุ่มหัวข้อ</Link>
        </p>
      </main>
    </>
  );
}
