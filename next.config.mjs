import { networkInterfaces } from 'node:os';

// อนุญาตให้เปิด dev server ผ่าน IP ในวง Wi-Fi (เช่น 192.168.1.128) จากมือถือ/เครื่องอื่นได้
const lanIps = Object.values(networkInterfaces())
  .flat()
  .filter((n) => n && n.family === 'IPv4' && !n.internal)
  .map((n) => n.address);

/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['mysql2'],
  allowedDevOrigins: [...lanIps, '192.168.*.*', '10.*.*.*', '172.16.*.*', '*.local'],
};

export default nextConfig;
