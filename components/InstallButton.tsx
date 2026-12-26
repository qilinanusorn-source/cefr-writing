'use client';

import { useEffect, useState } from 'react';

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

// ปุ่มติดตั้งเป็นแอปบนมือถือ (Android/คอม = กดติดตั้งได้เลย, iPhone = บอกวิธี)
export default function InstallButton() {
  const [evt, setEvt] = useState<BIP | null>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(true);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
    const onBip = (e: Event) => {
      e.preventDefault();
      setEvt(e as BIP);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener('beforeinstallprompt', onBip);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBip);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed || (!evt && !ios)) return null;

  return (
    <div className="card install-card">
      <span style={{ fontSize: 26 }}>📲</span>
      <div style={{ flex: 1 }}>
        <b>ติดตั้งเป็นแอปบนมือถือ</b>
        <div className="muted" style={{ fontSize: 13 }}>เปิดจากหน้าจอโฮมได้เลย เร็วกว่า เต็มจอ</div>
        {help && (
          <ol className="install-help">
            <li>แตะปุ่ม <b>แชร์</b> (สี่เหลี่ยมมีลูกศรขึ้น) ใน Safari</li>
            <li>เลือก <b>เพิ่มไปยังหน้าจอโฮม</b> (Add to Home Screen)</li>
            <li>แตะ <b>เพิ่ม</b> — ไอคอนจะชื่อ “Personal Note”</li>
          </ol>
        )}
      </div>
      <button
        className="btn small"
        onClick={async () => {
          if (evt) {
            await evt.prompt();
            await evt.userChoice.catch(() => null);
            setEvt(null);
          } else setHelp((h) => !h);
        }}
      >
        {evt ? 'ติดตั้ง' : help ? 'ปิด' : 'วิธีติดตั้ง'}
      </button>
    </div>
  );
}
