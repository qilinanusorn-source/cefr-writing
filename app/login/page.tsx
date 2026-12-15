'use client';

import { useEffect, useState } from 'react';

export default function LoginPage() {
  const [password, setPassword] = useState('');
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
      body: JSON.stringify({ password }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(j.error || 'เปิดสมุดบันทึกไม่สำเร็จ');
    window.location.href = '/';
  }

  return (
    <main className="login">
      <form className="card" onSubmit={submit} method="post" action="/api/login">
        <span className="tag">Personal Note</span>
        <h1>สมุดบันทึกส่วนตัว</h1>
        <p className="muted" style={{ marginTop: 0, fontSize: 14 }}>
          พื้นที่ส่วนตัวสำหรับจดบันทึก ใส่รหัสผ่านเพื่อเปิดสมุดของคุณ
        </p>
        <div className="field">
          <label htmlFor="pw">รหัสผ่าน</label>
          <input
            id="pw"
            name="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect="off"
            autoFocus
            required
          />
        </div>
        <div className="error">{error}</div>
        <button className="btn" style={{ width: '100%' }} disabled={busy}>
          {busy ? 'กำลังเปิด…' : 'เปิดสมุดบันทึก'}
        </button>
      </form>
    </main>
  );
}
