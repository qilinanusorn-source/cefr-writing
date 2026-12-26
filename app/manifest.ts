import type { MetadataRoute } from 'next';

// ชื่อกลาง ๆ ตอนติดตั้งบนมือถือ (ไอคอนบนหน้าจอโฮม) — ไม่บอกว่าเป็นแอปอะไร
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Personal Note',
    short_name: 'Note',
    description: 'สมุดบันทึกส่วนตัว',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#f5f2ea',
    theme_color: '#f5f2ea',
    lang: 'th',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
