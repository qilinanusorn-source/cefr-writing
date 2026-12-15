import SpeakingGenerator from '@/components/SpeakingGenerator';
import TopBar from '@/components/TopBar';

export default function GenerateSpeakingPage() {
  return (
    <>
      <TopBar back="/" />
      <main className="wrap">
        <SpeakingGenerator />
      </main>
    </>
  );
}
