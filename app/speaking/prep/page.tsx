import Link from 'next/link';
import TopBar from '@/components/TopBar';
import SpeakButton from '@/components/Speak';
import { PREP } from '@/lib/speaking';

const stars = (n: number) => (n ? '★'.repeat(n) : '');

export default function PrepGuide() {
  const byType = (t: string) => PREP.samples.filter((s) => s.type === t);
  return (
    <>
      <TopBar back="/speaking" backLabel="การพูด" />
      <main className="wrap prep">
        <h1>📘 คู่มือเตรียมสอบ Speaking</h1>
        <p className="muted" style={{ marginTop: 0 }}>{PREP.credit}</p>

        <nav className="chips">
          <a href="#templates">7 Templates</a>
          <a href="#reasons">20 Reasons</a>
          <a href="#openers">ประโยคเปิดเหตุผล</a>
          <a href="#pairs">จับคู่หัวข้อ</a>
          <a href="#groups">9 กลุ่มหัวข้อ</a>
        </nav>

        <section id="templates" className="card">
          <h2>1 · เตรียมแค่ 7 Template</h2>
          <p className="muted">จำแนวการถาม แล้วใช้ประโยคเปิดที่ตรงแบบ — ไม่ต้องท่องทุกคำ</p>
          <ol className="tpl-list">
            {PREP.templates.map((t) => (
              <li key={t.id}>
                <div><b>{t.name}</b> <span className="muted">· {t.th}</span></div>
                <div className="tpl-open">
                  <SpeakButton text={t.open.replace(/\.\.\./g, '')} label="" /> {t.open}
                </div>
                {byType(t.id).length > 0 && (
                  <div className="tpl-samples">
                    ตัวอย่าง:{' '}
                    {byType(t.id).map((s) => (
                      <Link key={s.id} href={`/speaking/${s.id}`} prefetch={false}>#{s.no}</Link>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ol>
          <h3>โครงสร้างพื้นฐาน ใช้ได้กับคำถามส่วนใหญ่</h3>
          <div className="flow">
            {PREP.structure.map((s, i) => (
              <div key={s.en} className="flow-step"><span>{i + 1}</span><b>{s.en}</b><small>{s.th}</small></div>
            ))}
          </div>
          <p className="note">⏱️ ฝึกโครงสร้าง ไม่ใช่ท่องจำ — ในสนามจริงคุมให้จบภายใน ≈ 45 วินาที</p>
        </section>

        <section id="reasons" className="card">
          <h2>2 · 20 Universal Reasons</h2>
          <p className="muted">วลีอเนกประสงค์ระดับ B2–C1 ใช้เป็นเหตุผลได้หลายหัวข้อ · แตะ 🔊 เพื่อฟัง</p>
          <ol className="reason-list">
            {PREP.reasons.map((r) => (
              <li key={r.en}>
                <div><b>{r.en}</b> <span className="muted">— {r.th}</span></div>
                <div className="ex"><SpeakButton text={r.ex} label="" /> {r.ex}</div>
              </li>
            ))}
          </ol>
        </section>

        <section id="openers" className="card">
          <h2>3 · โครงประโยคเปิดเหตุผล ใช้ได้ทันที</h2>
          <div className="opener-grid">
            {PREP.openers.map((o) => (
              <div key={o.en} className="opener">
                <b>{o.en}</b>
                <small>{o.th}</small>
              </div>
            ))}
          </div>
          <p className="note">✦ จำโครงประโยคเปิด 2–3 แบบ แล้วเลือกวลีจาก 20 Reasons มาต่อท้าย เช่น <i>It helps students <b>build self-confidence</b>.</i></p>
        </section>

        <section id="pairs" className="card">
          <h2>4 · จับคู่วลีกับหัวข้อสอบ</h2>
          <table className="vocab-table">
            <tbody>
              {PREP.pairs.map((p) => (
                <tr key={p.topic}><td><b>{p.topic}</b></td><td>{p.phrases.join(' · ')}</td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <section id="groups">
          <h2>5 · 9 กลุ่มหัวข้อที่ออกบ่อย</h2>
          <p className="muted">หัวข้อในกลุ่มเดียวกันใช้แกนคำตอบร่วมกันได้ · ★★★ = ออกบ่อยมาก ควรฝึกก่อน</p>
          {PREP.groups.map((g, i) => (
            <details key={g.name} className="card group" open={i < 2}>
              <summary>
                <span className="num">{i + 1}</span> <b>{g.name}</b>
                <small className="muted"> · {g.th}</small>
              </summary>
              <ul className="topic-list">
                {g.topics.map((t) => (
                  <li key={t.t}><span>{t.t}</span>{t.star > 0 && <span className={`star s${t.star}`}>{stars(t.star)}</span>}</li>
                ))}
              </ul>
              <div className="key-chain">
                <span className="muted">แกนคำตอบ:</span>
                {g.core.map((k, j) => (
                  <span key={k}>{j > 0 && <i>→</i>}<b>{k}</b></span>
                ))}
              </div>
              {g.golden.map((s) => (
                <blockquote key={s} className="golden">
                  ★ {s} <SpeakButton text={s.replace(/→/g, ',')} label="" />
                </blockquote>
              ))}
              {g.tip && <p className="note">✔ {g.tip}</p>}
            </details>
          ))}
        </section>

        <p style={{ marginTop: 16 }}>
          <Link href="/speaking/chat" prefetch={false} className="btn" style={{ width: '100%', textDecoration: 'none' }}>🤖 ลองใช้จริงกับ AI คุมสอบ →</Link>
        </p>
      </main>
    </>
  );
}
