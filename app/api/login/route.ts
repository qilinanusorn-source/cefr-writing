import { NextResponse } from 'next/server';
import { appPassword, ConfigError, COOKIE, cookieOptions, createToken, OWNER, safeEqual } from '@/lib/auth';
import { clearFails, clientIp, LOCK_MINUTES, lockedMinutes, recordFail } from '@/lib/security';

// เข้าสู่ระบบด้วยรหัสผ่านอย่างเดียว · ผิด 5 ครั้งใน 15 นาที → ล็อก IP นั้น 15 นาที
// รับได้ทั้ง JSON (หน้า login ปกติ) และฟอร์มธรรมดา (กรณี JavaScript ไม่โหลด)
export async function POST(req: Request) {
  const isForm = !(req.headers.get('content-type') ?? '').includes('application/json');
  let password = '';
  if (isForm) {
    const f = await req.formData().catch(() => null);
    password = String(f?.get('password') ?? '');
  } else {
    const body = ((await req.json().catch(() => ({}))) ?? {}) as { password?: string };
    password = String(body.password ?? '');
  }
  password = password.trim();

  const fail = (msg: string, status: number) =>
    isForm
      ? NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(msg)}`, req.url), 303)
      : NextResponse.json({ error: msg }, { status });

  const expected = appPassword();
  if (!expected) {
    console.error('APP_PASSWORD is not set');
    return fail('ระบบยังไม่พร้อมใช้งาน กรุณาลองใหม่ภายหลัง', 503);
  }
  const ipKey = `ip:${clientIp(req)}`;

  try {
    const mins = await lockedMinutes([ipKey]);
    if (mins > 0) return fail(`ลองผิดหลายครั้งเกินไป กรุณารออีก ${mins} นาที`, 429);

    if (!password || !(await safeEqual(password.toLowerCase(), expected.toLowerCase()))) {
      const left = await recordFail([ipKey]);
      return fail(left > 0 ? `รหัสผ่านไม่ถูกต้อง (ลองได้อีก ${left} ครั้ง)` : `รหัสผ่านผิดเกินกำหนด ล็อก ${LOCK_MINUTES} นาที`, 401);
    }

    await clearFails([ipKey]);
    const res = isForm ? NextResponse.redirect(new URL('/', req.url), 303) : NextResponse.json({ ok: true });
    // ใช้ Secure เมื่อเปิดผ่าน https (เปิดผ่าน http://IP ในวง Wi-Fi ก็ล็อกอินได้)
    const https = new URL(req.url).protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https';
    res.cookies.set(COOKIE, await createToken(OWNER), { ...cookieOptions, secure: https });
    return res;
  } catch (e) {
    // รายละเอียดจริงดูได้ที่ Vercel → Logs (เช่น ยังไม่ตั้ง SESSION_SECRET หรือยังไม่รัน npm run db:init)
    console.error('login error', e instanceof ConfigError ? e.message : e);
    return fail('ระบบยังไม่พร้อมใช้งาน กรุณาลองใหม่ภายหลัง', 500);
  }
}
