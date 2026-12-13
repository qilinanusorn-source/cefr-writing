import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/session';
import { asJson, exec, hasDb, query } from '@/lib/db';
import { buildDetail, type WordDetail } from '@/lib/wordsource';

// เส้นทางสำรอง: ปกติเบราว์เซอร์ดึงความหมายเองและจำไว้ในเครื่อง
export async function GET(req: Request) {
  // ต้องล็อกอินก่อน — กันคนนอกใช้เป็นตัวกลางฟรีจนโควตา Vercel หมด
  if (!(await currentUser())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const raw = new URL(req.url).searchParams.get('w')?.trim() ?? '';
  if (!/^[A-Za-z][A-Za-z' -]{0,40}$/.test(raw)) return NextResponse.json({ error: 'คำไม่ถูกต้อง' }, { status: 400 });
  const word = raw.toLowerCase();
  const headers = { 'Cache-Control': 'public, s-maxage=2592000' };

  if (hasDb()) {
    const rows = await query<{ data: unknown }>(
      'SELECT data FROM vocab_cache WHERE word = ? AND updated_at > NOW() - INTERVAL 30 DAY',
      [word],
    ).catch(() => []);
    if (rows[0]) return NextResponse.json(asJson<WordDetail | null>(rows[0].data, null), { headers });
  }

  const detail = await buildDetail(word, { mymemoryEmail: process.env.MYMEMORY_EMAIL }).catch(() => null);
  if (!detail) return NextResponse.json({ error: 'โหลดความหมายไม่ได้' }, { status: 502 });
  if (hasDb() && detail.meanings.length) {
    await exec('REPLACE INTO vocab_cache (word, data) VALUES (?, ?)', [word, JSON.stringify(detail)]).catch(() => {});
  }
  return NextResponse.json(detail, { headers });
}
