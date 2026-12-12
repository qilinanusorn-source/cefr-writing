import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE, verifyToken } from '@/lib/auth';

// ตรวจล็อกอินเฉพาะตอนเปิดหน้าเว็บ (API ที่บันทึกข้อมูลตรวจเองในตัว) → ใช้โควตา Vercel น้อยที่สุด
export async function middleware(req: NextRequest) {
  if (await verifyToken(req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = '/login';
  url.search = '';
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/', '/write/:path*', '/me', '/tips'],
};
