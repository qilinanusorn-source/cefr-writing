import TopBar from '@/components/TopBar';
import WritingList from '@/components/WritingList';
import { PROMPTS } from '@/lib/prompts';

export default function WritingPage() {
  return (
    <>
      <TopBar back="/" />
      <main className="wrap">
        <WritingList prompts={PROMPTS} />
      </main>
    </>
  );
}
