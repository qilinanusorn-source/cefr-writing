import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/session';
import { nextCandidates } from '@/lib/wordsource';

// เส้นทางสำรอง: ปกติเบราว์เซอร์เรียก Datamuse เองโดยตรง
export async function GET(req: Request) {
  // ต้องล็อกอินก่อน — กันคนนอกใช้เป็นตัวกลางฟรีจนโควตา Vercel หมด
  if (!(await currentUser())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const sp = new URL(req.url).searchParams;
  const lc = (sp.get('lc') ?? '').toLowerCase().replace(/[^a-z']/g, '');
  const frag = (sp.get('sp') ?? '').toLowerCase().replace(/[^a-z'-]/g, '');
  if (!lc && frag.length < 1) return NextResponse.json({ items: [] });
  const items = await nextCandidates(lc, frag).catch(() => []);
  return NextResponse.json({ items }, { headers: { 'Cache-Control': 'public, s-maxage=86400' } });
}
