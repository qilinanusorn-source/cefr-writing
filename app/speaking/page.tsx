import Link from 'next/link';
import TopBar from '@/components/TopBar';
import speaking from '@/data/speaking.json';

export default function SpeakingList() {
  const cats = [...new Set(speaking.map((s) => s.cat))];
  return (
    <>
      <TopBar back="/" />
      <main className="wrap">
        <h1>🗣️ การพูด · จากแนวข้อสอบ</h1>
        <p className="muted" style={{ marginTop: 0 }}>
          คำถามจากรีวิวรอบ {speaking[0]?.round} · คิด 15 วินาที · พูด 45 วินาที · คำตอบตัวอย่าง 65–75 คำ
        </p>
        {cats.map((c) => (
          <section key={c} className="level">
            <h2 style={{ marginBottom: 8 }}>{c}</h2>
            <div className="prompt-list">
              {speaking.filter((s) => s.cat === c).map((s, i) => (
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
