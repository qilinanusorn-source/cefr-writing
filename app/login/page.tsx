'use client';

import { useEffect, useState } from 'react';

export default function LoginPage() {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const e = new URLSearchParams(window.location.search).get('error');
    if (e) setError(e);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, password, pin }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(j.error || 'เปิดสมุดบันทึกไม่สำเร็จ');
    if (j.newUser) alert(`สร้างสมุดบันทึกของ "${j.name}" เรียบร้อยแล้ว\nครั้งต่อไปใช้ชื่อนี้และ PIN นี้ทุกครั้ง`);
    window.location.href = '/';
  }

  return (
    <main className="login">
      <form className="card" onSubmit={submit} method="post" action="/api/login">
        <span className="tag">Personal Note</span>
        <h1>สมุดบันทึกส่วนตัว</h1>
        <p className="muted" style={{ marginTop: 0, fontSize: 14 }}>
          พื้นที่ส่วนตัวสำหรับจดบันทึก เข้าสู่ระบบเพื่อเปิดสมุดของคุณ
        </p>
        <div className="field">
          <label htmlFor="name">ชื่อผู้ใช้</label>
          <input id="name" name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="ชื่อของคุณ" autoComplete="username" maxLength={60} required />
        </div>
        <div className="field">
          <label htmlFor="pw">รหัสผ่าน</label>
          <input id="pw" name="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" autoCapitalize="none" autoCorrect="off" required />
        </div>
        <div className="field">
          <label htmlFor="pin">รหัส PIN 6 หลัก</label>
          <input
            id="pin"
            name="pin"
            type="password"
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
            autoComplete="off"
            placeholder="••••••"
            required
          />
        </div>
        <p className="muted" style={{ fontSize: 13, margin: '0 0 6px' }}>
          เข้าใช้ครั้งแรกด้วยชื่อนี้ = ตั้ง PIN ใหม่ · ครั้งต่อไปใช้ PIN เดิม
        </p>
        <div className="error">{error}</div>
        <button className="btn" style={{ width: '100%' }} disabled={busy}>
          {busy ? 'กำลังเปิด…' : 'เปิดสมุดบันทึก'}
        </button>
      </form>
    </main>
  );
}
