// สร้างพจนานุกรมอังกฤษ→ไทยแบบแบ่งไฟล์ (public/dict/xx.json) จาก LEXiTRON (NECTEC) ผ่านแพ็กเกจ thaidict
// ใช้: npm i -D thaidict && node scripts/build-dict.mjs [path/to/eng2thai.json]
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const src = process.argv[2] ?? 'node_modules/thaidict/data/eng2thai.json';
const out = 'public/dict';
const data = JSON.parse(await readFile(src, 'utf8'));

const POS = { N: 'n', VT: 'v', VI: 'v', V: 'v', 'VI, VT': 'v', AUX: 'v', ADJ: 'adj', ADV: 'adv', PREP: 'prep', CONJ: 'conj', PRON: 'pron', DET: 'det', ART: 'det', INT: 'int', PHRV: 'v', IDM: 'idm', SL: 'sl', ABBR: 'abbr' };

// ยิ่งคะแนนน้อยยิ่งเป็นความหมายหลัก: คำแปลสั้นมักเป็นความหมายพื้นฐาน (ไป, ทำ, เวลา)
function score(e) {
  const t = e.result;
  let s = [...t].length;
  if (/[()]/.test(t)) s += 12;
  if (/คำย่อ|ตัวย่อ|กริยาช่อง|คำพหูพจน์|ชื่อเฉพาะ/.test(t)) s += 25;
  if (e.type === 'SL' || e.type === 'IDM') s += 60;
  if (e.type === 'SUF' || e.type === 'PRF' || e.type === 'ABBR') s += 40;
  return s;
}

const byWord = new Map();
for (const e of data) {
  const w = String(e.search ?? '').trim().toLowerCase();
  const th = String(e.result ?? '').trim();
  if (!w || !th || !/^[a-z][a-z' -]*$/.test(w) || w.split(' ').length > 4 || th.length > 60) continue;
  if (!byWord.has(w)) byWord.set(w, []);
  byWord.get(w).push(e);
}

const shards = new Map();
for (const [w, list] of byWord) {
  const seen = new Set();
  const senses = list
    .sort((a, b) => score(a) - score(b))
    .filter((e) => (seen.has(e.result) ? false : (seen.add(e.result), true)))
    .slice(0, 5)
    .map((e) => [POS[e.type] ?? 'x', e.result]);
  const a = w[0];
  const b = /[a-z]/.test(w[1] ?? '') ? w[1] : '_';
  const key = a + b;
  if (!shards.has(key)) shards.set(key, {});
  shards.get(key)[w] = senses;
}

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
let total = 0;
for (const [k, v] of shards) {
  const json = JSON.stringify(v);
  total += json.length;
  await writeFile(join(out, `${k}.json`), json);
}
await writeFile(
  join(out, 'README.txt'),
  'English-Thai data: LEXiTRON 2.0 (c) NECTEC, via the thaidict package (Pakkapon Phongthawee). Regenerate with scripts/build-dict.mjs\n',
);
console.log(`✅ ${byWord.size} คำ → ${shards.size} ไฟล์ (${(total / 1024 / 1024).toFixed(1)} MB รวม)`);
