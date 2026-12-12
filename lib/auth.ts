// ใช้ Web Crypto เพื่อให้ทำงานได้ทั้งใน middleware (edge) และ route handler (node)
export const COOKIE = 'krunu_session';
export const NAME_COOKIE = 'krunu_name';
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const enc = new TextEncoder();

function secret() {
  return process.env.SESSION_SECRET || 'dev-only-secret-change-me';
}

export function appPassword() {
  return process.env.APP_PASSWORD || 'krunu';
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

async function sign(data: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return toB64url(new Uint8Array(sig));
}

export async function createToken(name: string) {
  const payload = toB64url(enc.encode(JSON.stringify({ n: name, t: Date.now() })));
  return `${payload}.${await sign(payload)}`;
}

export async function verifyToken(token?: string | null): Promise<string | null> {
  if (!token) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  if ((await sign(payload)) !== sig) return null;
  try {
    const obj = JSON.parse(new TextDecoder().decode(fromB64url(payload))) as { n: string; t: number };
    if (Date.now() - obj.t > MAX_AGE_MS) return null;
    return obj.n;
  } catch {
    return null;
  }
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: MAX_AGE_MS / 1000,
};
