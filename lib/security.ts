// ฝั่ง server (Node): จำกัดการเดารหัสผ่าน
import { exec, hasDb, query } from './db';

// ---------- จำกัดการลองผิด ----------
export const MAX_FAILS = 5;
export const LOCK_MINUTES = 15;

type Bucket = { fails: number; first: number; lockedUntil: number };
const memory = new Map<string, Bucket>(); // ใช้เมื่อไม่มีฐานข้อมูล (เฉพาะเครื่อง dev)

export function clientIp(req: Request) {
  const fwd = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return (fwd || req.headers.get('x-real-ip') || 'unknown').slice(0, 60);
}

/** คืนจำนวนนาทีที่ยังถูกล็อก (0 = ไม่ล็อก) */
export async function lockedMinutes(keys: string[]): Promise<number> {
  const now = Date.now();
  if (!hasDb()) {
    const max = Math.max(0, ...keys.map((k) => (memory.get(k)?.lockedUntil ?? 0) - now));
    return Math.ceil(max / 60000);
  }
  const rows = await query<{ mins: number | null }>(
    `SELECT MAX(CEIL(TIMESTAMPDIFF(SECOND, NOW(), locked_until) / 60)) AS mins
     FROM login_guard WHERE k IN (?) AND locked_until > NOW()`,
    [keys],
  );
  return Number(rows[0]?.mins ?? 0);
}

/** บันทึกการลองผิด คืนจำนวนครั้งที่เหลือก่อนถูกล็อก */
export async function recordFail(keys: string[]): Promise<number> {
  let worst = 0;
  if (!hasDb()) {
    const now = Date.now();
    for (const k of keys) {
      const b = memory.get(k);
      const fresh = !b || now - b.first > LOCK_MINUTES * 60000;
      const nb: Bucket = fresh ? { fails: 1, first: now, lockedUntil: 0 } : { ...b, fails: b.fails + 1 };
      if (nb.fails >= MAX_FAILS) nb.lockedUntil = now + LOCK_MINUTES * 60000;
      memory.set(k, nb);
      worst = Math.max(worst, nb.fails);
    }
    return Math.max(0, MAX_FAILS - worst);
  }
  for (const k of keys) {
    // นับใหม่ถ้าครั้งแรกเกิน 15 นาทีแล้ว
    await exec(
      `INSERT INTO login_guard (k, fails, first_at) VALUES (?, 1, NOW())
       ON DUPLICATE KEY UPDATE
         fails = IF(first_at < NOW() - INTERVAL ${LOCK_MINUTES} MINUTE, 1, fails + 1),
         first_at = IF(first_at < NOW() - INTERVAL ${LOCK_MINUTES} MINUTE, NOW(), first_at)`,
      [k],
    );
    await exec(
      `UPDATE login_guard SET locked_until = NOW() + INTERVAL ${LOCK_MINUTES} MINUTE, fails = 0
       WHERE k = ? AND fails >= ?`,
      [k, MAX_FAILS],
    );
    const rows = await query<{ fails: number; locked: number }>(
      'SELECT fails, (locked_until > NOW()) AS locked FROM login_guard WHERE k = ?',
      [k],
    );
    worst = Math.max(worst, rows[0]?.locked ? MAX_FAILS : Number(rows[0]?.fails ?? 0));
  }
  return Math.max(0, MAX_FAILS - worst);
}

export async function clearFails(keys: string[]) {
  if (!hasDb()) {
    keys.forEach((k) => memory.delete(k));
    return;
  }
  await exec('DELETE FROM login_guard WHERE k IN (?) AND (locked_until IS NULL OR locked_until < NOW())', [keys]);
}
