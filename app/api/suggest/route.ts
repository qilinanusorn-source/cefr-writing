import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/session';
import { localSuggest, mergeSuggest, remoteSuggest } from '@/lib/wordsource';

// เส้นทางสำรอง: ปกติเบราว์เซอร์เรียก Datamuse เองโดยตรง
export async function GET(req: Request) {
  // ต้องล็อกอินก่อน — กันคนนอกใช้เป็นตัวกลางฟรีจนโควตา Vercel หมด
  if (!(await currentUser())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const q = new URL(req.url).searchParams.get('q')?.trim() ?? '';
  if (!/^[A-Za-z][A-Za-z'-]{1,30}$/.test(q)) return NextResponse.json({ items: [] });
  const remote = await remoteSuggest(q).catch(() => []);
  return NextResponse.json({ items: mergeSuggest(localSuggest(q), remote) }, { headers: { 'Cache-Control': 'public, s-maxage=86400' } });
}
