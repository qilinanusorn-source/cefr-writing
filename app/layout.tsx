import type { Metadata, Viewport } from 'next';
import './globals.css';

// ข้อความกลาง ๆ ที่คนนอกเห็นได้ (แท็บเบราว์เซอร์, ตัวอย่างลิงก์ตอนแชร์) — ไม่บอกว่าเป็นเว็บอะไร
export const metadata: Metadata = {
  title: 'Personal Note',
  description: 'สมุดบันทึกส่วนตัว',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: 'no-referrer',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#f5f2ea',
  interactiveWidget: 'resizes-content',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600;700&family=Source+Serif+4:opsz,wght@8..60,400;8..60,600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
