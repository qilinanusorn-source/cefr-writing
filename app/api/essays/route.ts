import { NextResponse } from 'next/server';
import { analyze } from '@/lib/analyze';
import { asJson, exec, hasDb, query } from '@/lib/db';
import { getPrompt } from '@/lib/prompts';
import { GEN_WRITING } from '@/lib/generate';
import { currentUser } from '@/lib/session';

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { promptId?: string; content?: string; durationSec?: number };
  const content = (body.content ?? '').slice(0, 20000);
  // หัวข้อจากแนวข้อสอบ หรือโจทย์สุ่ม (gen-xxx) ที่ประเมินแบบระดับ B2
  const gen = body.promptId?.startsWith('gen-') && GEN_WRITING.some((t) => `gen-${t.id}` === body.promptId);
  const prompt = body.promptId ? (getPrompt(body.promptId) ?? (gen ? { id: body.promptId, level: 3 } : null)) : null;
  if (!prompt) return NextResponse.json({ error: 'ไม่พบหัวข้อ' }, { status: 400 });
  if (content.trim().length < 5) return NextResponse.json({ error: 'ยังไม่ได้เขียนอะไรเลย' }, { status: 400 });

  const analysis = analyze(content, prompt.level);
  let saved = false;
  if (hasDb()) {
    try {
      await exec(
        `INSERT INTO essays (user_name, prompt_id, content, word_count, duration_sec, band, analysis)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [user, prompt.id, content, analysis.words, Math.max(0, Math.round(body.durationSec ?? 0)), analysis.band, JSON.stringify(analysis)],
      );
      saved = true;
    } catch (e) {
      console.error('save essay', e);
    }
  }
  return NextResponse.json({ analysis, saved });
}

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!hasDb()) return NextResponse.json({ items: [] });
  const rows = await query<{ id: string; prompt_id: string; content: string; word_count: number; duration_sec: number; band: string; analysis: unknown; created_at: string }>(
    `SELECT CAST(id AS CHAR) AS id, prompt_id, content, word_count, duration_sec, band, analysis, created_at
     FROM essays WHERE user_name = ? ORDER BY created_at DESC LIMIT 100`,
    [user],
  );
  return NextResponse.json({ items: rows.map((r) => ({ ...r, analysis: asJson(r.analysis, null) })) });
}
