// Service Worker — ทำให้ติดตั้งเป็นแอปได้ + เปิดเร็วขึ้นมาก (เก็บไฟล์ไว้ในเครื่อง)
const V = 'v3';
const STATIC = `static-${V}`; // ไฟล์ JS/CSS ของ Next (ชื่อไฟล์มี hash ไม่เปลี่ยน) + ไอคอน
const DICT = `dict-${V}`; // พจนานุกรม LEXiTRON
const PAGES = `pages-${V}`; // หน้าเว็บที่เคยเปิด (ใช้ตอนเน็ตช้า/ออฟไลน์)
const FONTS = 'fonts-v1';
const AUDIO = 'audio-v1'; // เสียงโหมดขับรถ (โหลดครั้งเดียว ใช้ออฟไลน์ได้)
const KEEP = [STATIC, DICT, PAGES, FONTS, AUDIO];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (!KEEP.includes(k)) await caches.delete(k);
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'logout') e.waitUntil(caches.delete(PAGES));
});

async function cacheFirst(req, name) {
  const c = await caches.open(name);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') c.put(req, res.clone());
  return res;
}

async function staleWhileRevalidate(req, name, event) {
  const c = await caches.open(name);
  const hit = await c.match(req);
  const net = fetch(req)
    .then((res) => {
      if (res.ok) c.put(req, res.clone());
      return res;
    })
    .catch(() => hit);
  if (hit) {
    event.waitUntil(net);
    return hit;
  }
  return net;
}

// หน้าเว็บ: ขอจากเน็ตก่อน (ให้ระบบล็อกอินทำงานเสมอ) ถ้าช้าเกิน 3 วิ/ออฟไลน์ ใช้ของที่เก็บไว้
async function page(event) {
  const req = event.request;
  const c = await caches.open(PAGES);
  const network = (async () => {
    const res = (await event.preloadResponse) || (await fetch(req));
    // ไม่เก็บหน้าที่ถูกเด้งไปหน้า login
    if (res.ok && !res.redirected && !new URL(res.url).pathname.startsWith('/login')) c.put(req, res.clone());
    return res;
  })();
  const cached = await c.match(req);
  if (!cached) return network.catch(() => offline());
  const timeout = new Promise((r) => setTimeout(() => r(cached), 3000));
  return Promise.race([network.catch(() => cached), timeout]);
}

function offline() {
  return new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Personal Note</title>' +
      '<body style="font-family:system-ui;background:#f5f2ea;display:grid;place-items:center;height:100vh;margin:0">' +
      '<div style="text-align:center;color:#555"><p style="font-size:40px;margin:0">📒</p><p>ออฟไลน์อยู่ — เชื่อมต่ออินเทอร์เน็ตแล้วลองใหม่</p>' +
      '<button onclick="location.reload()" style="padding:10px 18px;border-radius:10px;border:0;background:#2f6f5e;color:#fff">ลองใหม่</button></div>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  );
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  if (req.method !== 'GET') {
    if (url.pathname === '/api/logout') event.waitUntil(caches.delete(PAGES));
    return;
  }

  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith('/api/')) return; // API ไม่ยุ่ง
    if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/'))
      return event.respondWith(cacheFirst(req, STATIC));
    if (url.pathname.startsWith('/audio/') && !req.headers.has('range')) return event.respondWith(cacheFirst(req, AUDIO));
    if (url.pathname.startsWith('/dict/')) return event.respondWith(staleWhileRevalidate(req, DICT, event));
    if (req.mode === 'navigate' && !url.pathname.startsWith('/login')) return event.respondWith(page(event));
    return;
  }

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com')
    return event.respondWith(cacheFirst(req, FONTS));
});
