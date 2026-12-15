import Link from 'next/link';
import { notFound } from 'next/navigation';
import TopBar from '@/components/TopBar';
import TypingDrill from '@/components/TypingDrill';
import { getModel, hasModel } from '@/lib/models';
import { getPrompt, PROMPTS } from '@/lib/prompts';

export const dynamicParams = false;
export function generateStaticParams() {
  return PROMPTS.filter((p) => hasModel(p.id)).map((p) => ({ id: p.id }));
}

export default async function TypePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const prompt = getPrompt(id);
  if (!prompt || !hasModel(id)) notFound();
  const model = getModel(id);
  return (
    <>
      <TopBar back="/writing" backLabel="หัวข้อ" />
      <main className="wrap">
        <div className="card prompt-box">
          <span className="tag">⌨️ ฝึกพิมพ์คำตอบสำเร็จรูป{prompt.round ? ` · รอบ ${prompt.round}` : ''}</span>
          <p className="prompt-en">{prompt.prompt_en}</p>
          <p className="prompt-th">{prompt.prompt_th}</p>
          <p className="helper-side" style={{ margin: '8px 0 0' }}>{model.side_th}</p>
        </div>
        <TypingDrill paras={model.paras} />
        <p style={{ marginTop: 14 }}>
          <Link href={`/write/${id}`} prefetch={false} className="btn ghost" style={{ width: '100%', textDecoration: 'none' }}>
            ✍️ พร้อมแล้ว ลองเขียนเองแบบจับเวลา
          </Link>
        </p>
      </main>
    </>
  );
}
