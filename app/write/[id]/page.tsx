import { notFound } from 'next/navigation';
import Editor from '@/components/Editor';
import TopBar from '@/components/TopBar';
import { getLevel } from '@/lib/levels';
import { getModel, hasModel } from '@/lib/models';
import { getPrompt, PROMPTS } from '@/lib/prompts';

// สร้างทุกหน้าหัวข้อไว้ล่วงหน้าตอน build → เปิดเร็ว ไม่ต้องรันฟังก์ชันบน Vercel
export const dynamicParams = false;
export function generateStaticParams() {
  return PROMPTS.map((p) => ({ id: p.id }));
}

export default async function WritePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const prompt = getPrompt(id);
  if (!prompt) notFound();
  return (
    <>
      <TopBar back="/writing" backLabel="หัวข้อ" />
      <main className="wrap write-main">
        <Editor prompt={prompt} level={getLevel(prompt.level)} model={getModel(prompt.id)} isUniversal={!hasModel(prompt.id)} />
      </main>
    </>
  );
}
