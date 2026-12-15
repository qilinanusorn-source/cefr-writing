import { NextResponse, type NextRequest } from 'next/server';
import { ConfigError, COOKIE, verifyToken } from '@/lib/auth';

// ตรวจล็อกอินเฉพาะตอนเปิดหน้าเว็บ (API ตรวจเองในตัว) → ใช้โควตา Vercel น้อยที่สุด
export async function middleware(req: NextRequest) {
  try {
    if (await verifyToken(req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  } catch (e) {
    if (e instanceof ConfigError) {
      console.error(e.message);
      return new NextResponse('ระบบยังไม่พร้อมใช้งาน กรุณาลองใหม่ภายหลัง', {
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
  matcher: ['/', '/write/:path*', '/writing/:path*', '/type/:path*', '/speaking/:path*', '/me', '/tips'],
};
