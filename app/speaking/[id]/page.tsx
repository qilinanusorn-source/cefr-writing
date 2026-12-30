import Link from 'next/link';
import { notFound } from 'next/navigation';
import SpeakingPractice from '@/components/SpeakingPractice';
import TopBar from '@/components/TopBar';
import { ALL as speaking } from '@/lib/speaking';
import { familyOf } from '@/lib/families';

export const dynamicParams = false;
export function generateStaticParams() {
  return speaking.map((s) => ({ id: s.id }));
}

export default async function SpeakingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const i = speaking.findIndex((s) => s.id === id);
  if (i < 0) notFound();
  const item = speaking[i];
  const next = speaking[(i + 1) % speaking.length];
  return (
    <>
      <TopBar back={`/speaking${familyOf(item.id) ? `#fam-${familyOf(item.id)!.id}:${item.id}` : ''}`} backLabel="การพูด" />
      <main className="wrap">
        <SpeakingPractice item={item} family={familyOf(item.id)} />
        <p style={{ marginTop: 14 }}>
          <Link href={`/speaking/${next.id}`} prefetch={false} className="btn ghost" style={{ width: '100%', textDecoration: 'none' }}>
            ข้อถัดไป →
          </Link>
        </p>
      </main>
    </>
  );
}
