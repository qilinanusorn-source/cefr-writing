'use client';

import Link from 'next/link';
import HoverTranslate, { HoverToggle } from './HoverTranslate';
import VoiceSettings from './VoiceSettings';

export default function TopBar({ back, backLabel = 'เมนู' }: { back?: string; backLabel?: string }) {
  async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    navigator.serviceWorker?.controller?.postMessage('logout');
    window.location.href = '/login';
  }
  return (
    <header className="topbar">
      <div className="topbar-inner">
        {back ? (
          <Link href={back} className="chip-link" prefetch={false} aria-label="ย้อนกลับ">← {backLabel}</Link>
        ) : (
          <Link href="/" className="brand" prefetch={false}>ฝึก CEFR<small>ครูนุ</small></Link>
        )}
        <span className="spacer" />
        <HoverToggle />
        <VoiceSettings />
        <Link href="/me" className="chip-link" prefetch={false}>👤<span className="lbl"> ของฉัน</span></Link>
        <button className="chip-link" onClick={logout}>ออก</button>
      </div>
      <HoverTranslate />
    </header>
  );
}
