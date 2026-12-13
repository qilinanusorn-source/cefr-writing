import { NextResponse } from 'next/server';
import { appPassword, ConfigError, COOKIE, cookieOptions, createToken, NAME_COOKIE, normalizeName, safeEqual } from '@/lib/auth';
import { hasDb } from '@/lib/db';
import { checkPin, clearFails, clientIp, createUser, getPinHash, LOCK_MINUTES, lockedMinutes, PIN_RE, recordFail } from '@/lib/security';

// ขั้นตอน: (1) ไม่ถูกล็อก (2) รหัสผ่านกลางถูก (3) PIN ส่วนตัวถูก — ครั้งแรกของชื่อนั้น = ตั้ง PIN
// รับได้ทั้ง JSON (หน้า login ปกติ) และฟอร์มธรรมดา (กรณี JavaScript ไม่โหลด)
export async function POST(req: Request) {
  const isForm = !(req.headers.get('content-type') ?? '').includes('application/json');
  let raw: { name?: string; password?: string; pin?: string } = {};
  if (isForm) {
    const f = await req.formData().catch(() => null);
    raw = { name: String(f?.get('name') ?? ''), password: String(f?.get('password') ?? ''), pin: String(f?.get('pin') ?? '') };
  } else {
    raw = ((await req.json().catch(() => ({}))) ?? {}) as typeof raw;
  }
  const name = normalizeName(String(raw.name ?? ''));
  const password = String(raw.password ?? '').trim();
  const pin = String(raw.pin ?? '').trim();

  const fail = (msg: string, status: number) =>
    isForm
      ? NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(msg)}`, req.url), 303)
      : NextResponse.json({ error: msg }, { status });

  const expected = appPassword();
  if (!expected) {
    console.error('APP_PASSWORD is not set');
    return fail('ระบบยังไม่พร้อมใช้งาน กรุณาลองใหม่ภายหลัง', 503);
  }
  if (!name) return fail('กรุณาใส่ชื่อผู้ใช้', 400);

  const ipKey = `ip:${clientIp(req)}`;
  const userKey = `user:${name}`;

  try {
    const mins = await lockedMinutes([ipKey, userKey]);
    if (mins > 0) return fail(`ลองผิดหลายครั้งเกินไป กรุณารออีก ${mins} นาที`, 429);

    if (!(await safeEqual(password.toLowerCase(), expected.toLowerCase()))) {
      const left = await recordFail([ipKey]);
      return fail(left > 0 ? `รหัสผ่านไม่ถูกต้อง (ลองได้อีก ${left} ครั้ง)` : `รหัสผ่านผิดเกินกำหนด ล็อก ${LOCK_MINUTES} นาที`, 401);
    }

    let newUser = false;
    if (hasDb()) {
      if (!PIN_RE.test(pin)) return fail('PIN ต้องเป็นตัวเลข 6 หลัก', 400);
      let stored = await getPinHash(name);
      if (!stored) {
        newUser = await createUser(name, pin);
        if (!newUser) stored = await getPinHash(name); // มีคนตั้งชื่อนี้พร้อมกันพอดี
      }
      if (stored && !checkPin(pin, stored)) {
        const left = await recordFail([ipKey, userKey]);
        return fail(left > 0 ? `PIN ไม่ถูกต้อง (ลองได้อีก ${left} ครั้ง)` : `PIN ผิดเกินกำหนด ล็อก ${LOCK_MINUTES} นาที`, 401);
      }
    }

    await clearFails([ipKey, userKey]);
    const res = isForm ? NextResponse.redirect(new URL('/', req.url), 303) : NextResponse.json({ ok: true, name, newUser });
    // ใช้ Secure เมื่อเปิดผ่าน https (เปิดผ่าน http://IP ในวง Wi-Fi ก็ล็อกอินได้)
    const https = new URL(req.url).protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https';
    res.cookies.set(COOKIE, await createToken(name), { ...cookieOptions, secure: https });
    res.cookies.set(NAME_COOKIE, encodeURIComponent(name), { ...cookieOptions, httpOnly: false, secure: https });
    return res;
  } catch (e) {
    // รายละเอียดจริงดูได้ที่ Vercel → Logs (เช่น ยังไม่ตั้ง SESSION_SECRET หรือยังไม่รัน npm run db:init)
    console.error('login error', e instanceof ConfigError ? e.message : e);
    return fail('ระบบยังไม่พร้อมใช้งาน กรุณาลองใหม่ภายหลัง', 500);
  }
}
