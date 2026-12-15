import MyStuff from '@/components/MyStuff';
import TopBar from '@/components/TopBar';
import { PROMPTS } from '@/lib/prompts';
import { GEN_WRITING } from '@/lib/generate';

export default function MePage() {
  const titles = Object.fromEntries([
    ...PROMPTS.map((p) => [p.id, p.title_th]),
    ...GEN_WRITING.map((t) => [`gen-${t.id}`, `🎲 ${t.th}`]),
  ]);
  return (
    <>
      <TopBar back="/" />
      <main className="wrap">
        <MyStuff titles={titles} />
      </main>
    </>
  );
}
