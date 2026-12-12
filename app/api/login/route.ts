import { NextResponse } from 'next/server';
import { appPassword, COOKIE, cookieOptions, createToken, NAME_COOKIE } from '@/lib/auth';

// รับได้ทั้ง JSON (จากหน้า login ปกติ) และฟอร์มธรรมดา (กรณี JavaScript ไม่โหลด)
export async function POST(req: Request) {
  const isForm = !(req.headers.get('content-type') ?? '').includes('application/json');
  let name = '';
  let password = '';
  if (isForm) {
    const f = await req.formData().catch(() => null);
    name = String(f?.get('name') ?? '');
    password = String(f?.get('password') ?? '');
  } else {
    const body = (await req.json().catch(() => ({}))) as { name?: string; password?: string };
    name = body.name ?? '';
    password = body.password ?? '';
  }
  name = name.trim().slice(0, 60);

  const fail = (msg: string, status: number) =>
    isForm
      ? NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(msg)}`, req.url), 303)
      : NextResponse.json({ error: msg }, { status });

  if (!name) return fail('กรุณาใส่ชื่อ', 400);
  if (password.trim().toLowerCase() !== appPassword().trim().toLowerCase()) return fail('รหัสผ่านไม่ถูกต้อง', 401);

  const res = isForm ? NextResponse.redirect(new URL('/', req.url), 303) : NextResponse.json({ ok: true, name });
  // ใช้ Secure เฉพาะเมื่อเปิดผ่าน https (เปิดผ่าน http://IP ในวง Wi-Fi ก็ล็อกอินได้)
  const https = new URL(req.url).protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https';
  res.cookies.set(COOKIE, await createToken(name), { ...cookieOptions, secure: https });
  // ชื่อสำหรับแสดงบนหน้าเว็บ (หน้าเป็น static จึงอ่านชื่อจากคุกกี้ฝั่งเบราว์เซอร์)
  res.cookies.set(NAME_COOKIE, encodeURIComponent(name), { ...cookieOptions, httpOnly: false, secure: https });
  return res;
}
