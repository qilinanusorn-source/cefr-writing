// ใช้ Web Crypto เพื่อให้ทำงานได้ทั้งใน middleware (edge) และ route handler (node)
export const COOKIE = 'krunu_session';
export const NAME_COOKIE = 'krunu_name';
/** ผู้ใช้เดียวของระบบ (ล็อกอินด้วยรหัสผ่านอย่างเดียว) — ประวัติ/คลังคำทั้งหมดอยู่ใต้ชื่อนี้ */
export const OWNER = (process.env.OWNER_NAME || 'me').slice(0, 60);
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const enc = new TextEncoder();

export class ConfigError extends Error {}

/**
 * กุญแจเซ็นคุกกี้: บน production ต้องตั้ง SESSION_SECRET (≥ 32 ตัวอักษร) เท่านั้น
 * ไม่มีค่าสำรองในโค้ด → ถึงโค้ดจะหลุดก็ปลอมคุกกี้ไม่ได้
 */
function secret() {
  const s = process.env.SESSION_SECRET ?? '';
  if (s.length >= 32) return s;
  if (process.env.NODE_ENV !== 'production') return s || 'dev-only-local-secret-not-for-production';
  throw new ConfigError('SESSION_SECRET ต้องตั้งค่าและยาวอย่างน้อย 32 ตัวอักษร');
}

/** รหัสผ่านกลาง: อ่านจาก APP_PASSWORD เท่านั้น (ไม่มีค่าเริ่มต้นในโค้ด) */
export function appPassword(): string | null {
  const p = process.env.APP_PASSWORD?.trim();
  return p ? p : null;
}

function toB64url(bytes: Uint8Array) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(s: string) {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

async function hmac(data: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}

/** เทียบแบบใช้เวลาคงที่ กันการเดาจากเวลาตอบกลับ */
function sameBytes(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/** เทียบข้อความลับแบบเวลาคงที่ (ผ่าน HMAC ทั้งสองฝั่ง จึงไม่รั่วความยาว) */
export async function safeEqual(a: string, b: string) {
  return sameBytes(await hmac(`cmp:${a}`), await hmac(`cmp:${b}`));
}

export async function createToken(name: string) {
  const payload = toB64url(enc.encode(JSON.stringify({ n: name, t: Date.now() })));
  return `${payload}.${toB64url(await hmac(payload))}`;
}

export async function verifyToken(token?: string | null): Promise<string | null> {
  if (!token) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  let given: Uint8Array;
  try {
    given = fromB64url(sig);
  } catch {
    return null;
  }
  if (!sameBytes(await hmac(payload), given)) return null;
  try {
    const obj = JSON.parse(new TextDecoder().decode(fromB64url(payload))) as { n: string; t: number };
    if (typeof obj.n !== 'string' || Date.now() - obj.t > MAX_AGE_MS) return null;
    return obj.n;
  } catch {
    return null;
  }
}

/** ชื่อผู้ใช้มาตรฐาน: ตัดช่องว่างซ้ำ/หัวท้าย, NFC */
export function normalizeName(raw: string) {
  return raw.normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 60);
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: MAX_AGE_MS / 1000,
};
