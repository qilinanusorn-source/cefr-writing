import { currentUser } from '@/lib/session';
import { exec, hasDb, query } from '@/lib/db';

// โหมดคุยกับ AI: เบราว์เซอร์ฟังเสียง (STT) + อ่านออกเสียง (TTS) เองฟรี
// server ส่งแค่ "ข้อความ" ไปให้ Claude แล้วสตรีมคำตอบกลับทีละคำ → เร็วและถูก
export const runtime = 'nodejs';
export const maxDuration = 30;

const MODEL = process.env.CHAT_MODEL || 'claude-haiku-5-5';
const DAILY = Number(process.env.CHAT_DAILY_LIMIT || 150); // จำกัดจำนวนรอบ/วัน กันค่าใช้จ่ายบานปลาย
const MAX_MSGS = 14; // ส่งประวัติแค่ช่วงท้าย → ประหยัด token
const MAX_CHARS = 1200;

type Msg = { role: 'user' | 'assistant'; content: string };

const BASE = `You are a friendly American English speaking partner helping a Thai learner prepare for the Edusynch CEFR speaking test (target B1–B2).
Rules for every reply:
- Speak natural, simple American English. Keep the English part SHORT: 1–3 sentences (max ~45 words), because it will be read aloud.
- Always end the English part with ONE question so the conversation keeps going.
- The user's text comes from speech recognition, so ignore small transcription errors and missing punctuation.
- Never use markdown, lists, emojis or headings in the English part.`;

const MODES: Record<string, string> = {
  examiner: `Act as an Edusynch CEFR speaking examiner. Ask one exam-style question at a time (A vs. B, Should/Shouldn't, Opinion, Benefits, Advantages/Disadvantages, Problem/Solution, Personal), mostly about school, learning, technology, daily life and society.
After the learner answers, briefly react in English (one sentence), then ask the next question.
Then on a NEW line write "TIP:" followed by short feedback IN THAI (max 2 sentences): did they use Choice → Reason → Example → Conclusion (≈45 seconds), and one concrete correction or better B2 phrase (quote the English phrase).`,
  chat: `Have a relaxed everyday conversation (hobbies, food, travel, school, weekend plans). Show interest, share a short opinion, ask a follow-up question.
Then on a NEW line write "TIP:" followed by ONE short tip IN THAI: correct one grammar mistake from the learner's last message (quote wrong → right) or suggest a more natural phrase. If there was no mistake, praise briefly in Thai.`,
  topic: `The learner wants to practice one topic in depth. Ask follow-up questions on that same topic, getting slightly harder each time (from personal experience to opinion to society-level).
Then on a NEW line write "TIP:" followed by short feedback IN THAI (max 2 sentences) with one better B2–C1 phrase they could use.`,
};

async function overLimit() {
  if (!hasDb()) return false;
  try {
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // วันตามเวลาไทย
    await exec('INSERT INTO chat_usage (day, turns) VALUES (?, 1) ON DUPLICATE KEY UPDATE turns = turns + 1', [day]);
    const [row] = await query<{ turns: number }>('SELECT turns FROM chat_usage WHERE day = ?', [day]);
    return (row?.turns ?? 0) > DAILY;
  } catch {
    return false; // ถ้ายังไม่ได้สร้างตาราง ก็ให้ใช้ต่อได้
  }
}

const text = (msg: string, status: number) =>
  new Response(msg, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });

export async function POST(req: Request) {
  if (!(await currentUser())) return text('unauthorized', 401);
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return text('ยังไม่ได้ตั้งค่า ANTHROPIC_API_KEY — โหมดนี้จึงยังใช้ไม่ได้', 503);

  let body: { mode?: string; topic?: string; level?: string; messages?: Msg[] };
  try {
    body = await req.json();
  } catch {
    return text('bad request', 400);
  }
  const mode = MODES[body.mode ?? ''] ? body.mode! : 'examiner';
  const level = ['A2', 'B1', 'B2', 'C1'].includes(body.level ?? '') ? body.level : 'B1–B2';
  const topic = (body.topic ?? '').replace(/[\r\n]+/g, ' ').slice(0, 120);

  const msgs = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-MAX_MSGS)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
  // Messages API ต้องเริ่มด้วย user → ใส่ตัวเปิดไว้ เพื่อให้ AI ยังจำคำถามแรกของตัวเองได้
  if (msgs[0]?.role === 'assistant') msgs.unshift({ role: 'user', content: '(Start the practice.)' });
  if (!msgs.length) msgs.push({ role: 'user', content: '(The learner is ready. Greet them in one short sentence and ask the first question.)' });

  if (await overLimit()) return text(`วันนี้ใช้ครบ ${DAILY} รอบแล้ว (ตั้งค่า CHAT_DAILY_LIMIT ได้)`, 429);

  const system = `${BASE}\nLearner level: ${level}.${topic ? `\nTopic: ${topic}.` : ''}\n${MODES[mode]}`;

  const upstream = await fetch(`${process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com'}/v1/messages`, {
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, max_tokens: 260, temperature: 0.8, stream: true, system, messages: msgs }),
    signal: req.signal,
  }).catch(() => null);

  if (!upstream || !upstream.ok || !upstream.body) {
    const detail = upstream ? await upstream.text().catch(() => '') : '';
    console.error('chat upstream error', upstream?.status, detail.slice(0, 300));
    return text('AI ไม่ตอบสนอง ลองใหม่อีกครั้ง', 502);
  }

  // แปลง SSE ของ Anthropic → ข้อความล้วน ส่งต่อทีละชิ้น
  const reader = upstream.body.getReader();
  const dec = new TextDecoder();
  const enc = new TextEncoder();
  let buf = '';
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) return controller.close();
        buf += dec.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() ?? '';
        let out = '';
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          try {
            const ev = JSON.parse(line.slice(5));
            if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') out += ev.delta.text;
          } catch {}
        }
        if (out) return controller.enqueue(enc.encode(out));
      }
    },
    cancel() {
      reader.cancel().catch(() => {});
    },
  });
  return new Response(stream, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
}
