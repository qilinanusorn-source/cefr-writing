import { NextResponse, type NextRequest } from 'next/server';
import { ConfigError, COOKIE, verifyToken } from '@/lib/auth';

// ตรวจล็อกอินเฉพาะตอนเปิดหน้าเว็บ (API ตรวจเองในตัว) → ใช้โควตา Vercel น้อยที่สุด
export async function middleware(req: NextRequest) {
  try {
    if (await verifyToken(req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  } catch (e) {
    if (e instanceof ConfigError) {
      return new NextResponse('ระบบยังไม่ได้ตั้งค่า SESSION_SECRET (อย่างน้อย 32 ตัวอักษร) ใน Environment Variables', {
        status: 500,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }
    throw e;
  }
  const url = req.nextUrl.clone();
  url.pathname = '/login';
  url.search = '';
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/', '/write/:path*', '/me', '/tips'],
};
