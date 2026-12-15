import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/session';
import { translateText } from '@/lib/wordsource';

// เส้นทางสำรอง: ปกติเบราว์เซอร์เรียก MyMemory เองโดยตรง
export async function GET(req: Request) {
  if (!(await currentUser())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const q = (new URL(req.url).searchParams.get('q') ?? '').trim().slice(0, 500);
  if (!/[A-Za-z]/.test(q)) return NextResponse.json({ error: 'empty' }, { status: 400 });
  const th = await translateText(q, { mymemoryEmail: process.env.MYMEMORY_EMAIL }).catch(() => null);
  if (!th) return NextResponse.json({ error: 'แปลไม่ได้' }, { status: 502 });
  return NextResponse.json({ th }, { headers: { 'Cache-Control': 'public, s-maxage=2592000' } });
}
