import { NextResponse } from 'next/server';
import { hasDb, query } from '@/lib/db';
import { currentUser } from '@/lib/session';

// ความคืบหน้าของผู้ใช้ (เรียก 1 ครั้งต่อการเปิดหน้าแรก)
export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!hasDb()) return NextResponse.json({ db: false, items: [] });
  const items = await query<{ prompt_id: string; band: string }>(
    `SELECT prompt_id, SUBSTRING_INDEX(GROUP_CONCAT(band ORDER BY created_at DESC), ',', 1) AS band
     FROM essays WHERE user_name = ? GROUP BY prompt_id`,
    [user],
  ).catch(() => []);
  return NextResponse.json({ db: true, items }, { headers: { 'Cache-Control': 'private, no-store' } });
}
