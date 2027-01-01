import TopBar from '@/components/TopBar';
import PlaylistPlayer, { type PlaySet } from '@/components/PlaylistPlayer';
import { FAMILIES, question } from '@/lib/families';

export const metadata = { title: 'เล่นคลิป Speaking ต่อเนื่อง' };

// เพลย์ลิสต์คลิปฝึกพูด: เรียงตามสถานการณ์ 8 ชุด เล่นต่อกันเองเหมือน YouTube + โหมดขับรถ (เน้นเสียง)
export default function PlayPage() {
  const sets: PlaySet[] = FAMILIES.map((f) => ({
    id: f.id,
    icon: f.icon,
    name: f.name.split(/ \/ | \(/)[0],
    items: f.items.map((i) => ({ id: i.id, q: question(i.id)?.q ?? i.id, th: question(i.id)?.th ?? '' })),
  }));
  return (
    <>
      <TopBar back="/speaking" backLabel="การพูด" />
      <main className="wrap play-wrap">
        <PlaylistPlayer sets={sets} />
      </main>
    </>
  );
}
