import TopBar from '@/components/TopBar';
import AiChat from '@/components/AiChat';
import { PREP } from '@/lib/speaking';

export default function ChatPage() {
  const topics = [...new Set(PREP.groups.flatMap((g) => g.topics.map((t) => t.t)))];
  return (
    <>
      <TopBar back="/speaking" backLabel="การพูด" />
      <main className="wrap">
        <h1>🤖 ฝึกคุยกับ AI แบบสด</h1>
        <p className="muted" style={{ marginTop: 0 }}>พูดใส่ไมค์ → AI ตอบด้วยเสียงทันที พร้อมคำแนะนำภาษาไทย</p>
        <AiChat topics={topics} />
      </main>
    </>
  );
}
