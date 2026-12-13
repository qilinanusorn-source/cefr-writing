// สร้างตารางใน TiDB Cloud (หัวข้อการเขียนอ่านจาก data/prompts.json ไม่ต้องเก็บในฐานข้อมูล)
// ใช้: npm run db:init   (อ่านค่าจาก .env.local)
import mysql from 'mysql2/promise';

const uri = process.env.DATABASE_URL;
if (!uri) {
  console.error('❌ ยังไม่ได้ตั้งค่า DATABASE_URL ใน .env.local');
  process.exit(1);
}

const useSsl = process.env.DB_SSL !== 'false';
const conn = await mysql.createConnection({
  uri,
  ssl: useSsl ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
  multipleStatements: false,
});

const statements = [
  `CREATE TABLE IF NOT EXISTS users (
    name VARCHAR(100) PRIMARY KEY,
    pin_hash VARCHAR(200) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS login_guard (
    k VARCHAR(200) PRIMARY KEY,
    fails INT NOT NULL DEFAULT 0,
    first_at TIMESTAMP NULL,
    locked_until TIMESTAMP NULL
  )`,
  `CREATE TABLE IF NOT EXISTS essays (
    id BIGINT AUTO_RANDOM PRIMARY KEY,
    user_name VARCHAR(100) NOT NULL,
    prompt_id VARCHAR(64) NOT NULL,
    content TEXT NOT NULL,
    word_count INT NOT NULL DEFAULT 0,
    duration_sec INT NOT NULL DEFAULT 0,
    band VARCHAR(8),
    analysis JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_user_time (user_name, created_at)
  )`,
  `CREATE TABLE IF NOT EXISTS vocab_cache (
    word VARCHAR(100) PRIMARY KEY,
    data JSON NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS saved_words (
    id BIGINT AUTO_RANDOM PRIMARY KEY,
    user_name VARCHAR(100) NOT NULL,
    word VARCHAR(100) NOT NULL,
    th VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_user_word (user_name, word)
  )`,
];

for (const sql of statements) {
  await conn.query(sql);
}
console.log('✅ สร้างตารางเรียบร้อย');

await conn.end();
