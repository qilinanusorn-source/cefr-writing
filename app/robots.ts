import type { MetadataRoute } from 'next';

// ไม่ให้ search engine เก็บหน้าใด ๆ ของเว็บนี้
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: '/' } };
}
