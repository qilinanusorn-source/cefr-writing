import { networkInterfaces } from 'node:os';

// อนุญาตให้เปิด dev server ผ่าน IP ในวง Wi-Fi (เช่น 192.168.1.128) จากมือถือ/เครื่องอื่นได้
const lanIps = Object.values(networkInterfaces())
  .flat()
  .filter((n) => n && n.family === 'IPv4' && !n.internal)
  .map((n) => n.address);

/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['mysql2'],
  compress: true,
  poweredByHeader: false,
  async headers() {
    return [
      // พจนานุกรม/ไอคอน: ให้เบราว์เซอร์และ CDN เก็บไว้นาน → โหลดซ้ำแทบไม่เสียเวลา ไม่เปลือง Vercel
      { source: '/dict/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }] },
      { source: '/icons/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, immutable' }] },
      // ชื่อไฟล์เสียงมีเลขเวอร์ชัน (speaking-v1) → เก็บได้ยาว
      { source: '/audio/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }, { key: 'Service-Worker-Allowed', value: '/' }] },
    ];
  },
  allowedDevOrigins: [...lanIps, '192.168.*.*', '10.*.*.*', '172.16.*.*', '*.local'],
};

export default nextConfig;
