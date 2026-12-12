import mysql from 'mysql2/promise';

declare global {
  // eslint-disable-next-line no-var
  var __krunuPool: mysql.Pool | undefined;
}

export function hasDb() {
  return Boolean(process.env.DATABASE_URL);
}

function getPool() {
  const uri = process.env.DATABASE_URL;
  if (!uri) throw new Error('DATABASE_URL is not set');
  if (!global.__krunuPool) {
    const useSsl = process.env.DB_SSL !== 'false';
    global.__krunuPool = mysql.createPool({
      uri,
      // TiDB Cloud Serverless ต้องใช้ TLS
      ssl: useSsl ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
      connectionLimit: 3,
      waitForConnections: true,
      enableKeepAlive: true,
    });
  }
  return global.__krunuPool;
}

export async function query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const [rows] = await getPool().query(sql, params);
  return rows as T[];
}

export async function exec(sql: string, params: unknown[] = []) {
  const [res] = await getPool().query(sql, params);
  return res as mysql.ResultSetHeader;
}

/** TiDB/mysql2 อาจคืน JSON เป็น object หรือ string */
export function asJson<T>(v: unknown, fallback: T): T {
  if (v == null) return fallback;
  if (typeof v === 'string') {
    try {
      return JSON.parse(v) as T;
    } catch {
      return fallback;
    }
  }
  return v as T;
}
