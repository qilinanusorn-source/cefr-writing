import TopBar from '@/components/TopBar';
import WritingGenerator from '@/components/WritingGenerator';

export default function GenerateWritingPage() {
  return (
    <>
      <TopBar back="/" />
      <main className="wrap write-main">
        <WritingGenerator />
      </main>
    </>
  );
}
