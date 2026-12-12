'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

export function useUserName() {
  const [name, setName] = useState('');
  useEffect(() => {
    const m = document.cookie.match(/(?:^|;\s*)krunu_name=([^;]*)/);
    if (m) {
      try {
        setName(decodeURIComponent(decodeURIComponent(m[1])));
      } catch {
        setName(m[1]);
      }
    }
  }, []);
  return name;
}

export default function TopBar({ back }: { back?: boolean }) {
  const user = useUserName();
  async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    window.location.href = '/login';
  }
  return (
    <header className="topbar">
      <div className="topbar-inner">
        {back ? (
          <Link href="/" className="chip-link" prefetch={false} aria-label="กลับหน้าหลัก">← หัวข้อ</Link>
        ) : (
          <Link href="/" className="brand" prefetch={false}>ฝึกเขียน CEFR<small>ครูนุ</small></Link>
        )}
        <span className="spacer" />
        <Link href="/me" className="chip-link" prefetch={false}>👤 {user || 'ของฉัน'}</Link>
        <button className="chip-link" onClick={logout}>ออก</button>
      </div>
    </header>
  );
}
