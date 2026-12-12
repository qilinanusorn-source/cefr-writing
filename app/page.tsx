import HomeList from '@/components/HomeList';
import TopBar from '@/components/TopBar';
import { PROMPTS } from '@/lib/prompts';

export default function Home() {
  return (
    <>
      <TopBar />
      <main className="wrap">
        <HomeList prompts={PROMPTS} />
      </main>
    </>
  );
}
