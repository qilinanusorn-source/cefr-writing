import TopBar from '@/components/TopBar';
import FamiliesView from '@/components/FamiliesView';
import { FAMILIES } from '@/lib/families';
import { ALL } from '@/lib/speaking';

export default function FamiliesPage() {
  const qs = Object.fromEntries(
    ALL.map((s) => [s.id, { id: s.id, q: s.q, th: s.th, sides: s.sides?.map((d, k) => ({ label: d.label, th: d.th, answer: k === 0 ? s.answer : d.answer ?? '' })) }]),
  );
  const total = FAMILIES.reduce((n, f) => n + f.items.length, 0);
  return (
    <>
      <TopBar back="/speaking" backLabel="การพูด" />
      <main className="wrap prep">
        <h1>♻️ คำตอบชุดเดียว ใช้ได้หลายข้อ</h1>
        <p className="muted" style={{ marginTop: 0 }}>
          รวม {total} คำถามเป็น {FAMILIES.length} ชุด — แต่ละชุดจำ <b>เหตุผลหลักชุดเดียว</b> แล้วเปลี่ยนแค่ <span className="swap">ส่วนสีเขียว</span> ให้ตรงคำถาม
        </p>
        <FamiliesView families={FAMILIES} qs={qs} />
      </main>
    </>
  );
}
