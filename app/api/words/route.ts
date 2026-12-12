import { NextResponse } from 'next/server';
import { exec, hasDb, query } from '@/lib/db';
import { currentUser } from '@/lib/session';

function noDb() {
  return NextResponse.json({ error: 'ยังไม่ได้เชื่อมต่อฐานข้อมูล TiDB' }, { status: 503 });
}

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!hasDb()) return NextResponse.json({ items: [] });
  const items = await query<{ word: string; th: string | null; created_at: string }>(
    'SELECT word, th, created_at FROM saved_words WHERE user_name = ? ORDER BY created_at DESC LIMIT 500',
    [user],
  );
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!hasDb()) return noDb();
  const { word, th } = (await req.json().catch(() => ({}))) as { word?: string; th?: string };
  const w = (word ?? '').trim().toLowerCase();
  if (!/^[a-z][a-z' -]{0,40}$/.test(w)) return NextResponse.json({ error: 'คำไม่ถูกต้อง' }, { status: 400 });
  await exec(
    'INSERT INTO saved_words (user_name, word, th) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE th = VALUES(th)',
    [user, w, (th ?? '').slice(0, 250) || null],
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!hasDb()) return noDb();
  const w = new URL(req.url).searchParams.get('w')?.toLowerCase() ?? '';
  await exec('DELETE FROM saved_words WHERE user_name = ? AND word = ?', [user, w]);
  return NextResponse.json({ ok: true });
}
