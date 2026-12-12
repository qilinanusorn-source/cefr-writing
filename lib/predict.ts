// ทำนายคำถัดไปจากคำด้านหน้า โดยเทียบกับตัวอย่างคำตอบ + ประโยคเริ่มต้น (ทำงานในเครื่อง ไม่ต้องเรียก API)

export type Corpus = { keys: string[]; raw: string[]; paraStarts: number[] };

const SEP = '§';
export const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9']/g, '');

export function buildCorpus(paragraphs: string[], extra: string[] = []): Corpus {
  const keys: string[] = [];
  const raw: string[] = [];
  const paraStarts: number[] = [];
  paragraphs.forEach((t, idx) => {
    if (idx < paragraphs.length) paraStarts.push(raw.length);
    push(t);
  });
  extra.forEach(push);
  function push(t: string) {
    for (const tok of t.split(/\s+/).filter(Boolean)) {
      raw.push(tok);
      keys.push(norm(tok));
    }
    raw.push('');
    keys.push(SEP);
  }
  return { keys, raw, paraStarts };
}

function take(c: Corpus, i: number, frag: string, max: number) {
  const out: string[] = [];
  for (let k = i; k < c.raw.length && out.length < max; k++) {
    if (c.keys[k] === SEP) break;
    out.push(k === i && frag ? c.raw[k].slice(frag.length) : c.raw[k]);
    if (/[.!?]$/.test(c.raw[k])) break;
  }
  return out.join(' ');
}

/**
 * before = ข้อความก่อนเคอร์เซอร์, paraIndex = กำลังเขียนย่อหน้าที่เท่าไร (เริ่ม 0)
 * คืนค่า "ข้อความจาง" ที่ควรแสดงต่อจากเคอร์เซอร์ (อาจขึ้นต้นด้วยช่องว่าง)
 */
export function predict(c: Corpus, before: string, paraIndex: number, maxWords = 4): string {
  const m = before.match(/[A-Za-z][A-Za-z'’-]*$/);
  const frag = m ? m[0] : '';
  const head = frag ? before.slice(0, -frag.length) : before;
  if (!frag && head && !/\s$/.test(head) && !/[A-Za-z0-9,.!?;:]$/.test(head)) return '';
  const lead = !frag && head && !/\s$/.test(head) ? ' ' : '';
  const f = norm(frag);

  // ต้นย่อหน้า → เสนอประโยคเปิดของย่อหน้าตัวอย่างที่ควรเขียน
  if (/(^|\n)\s*$/.test(head)) {
    const start = c.paraStarts[Math.min(paraIndex, c.paraStarts.length - 1)];
    if (start !== undefined && (!f || c.keys[start].startsWith(f))) return lead + take(c, start, frag, maxWords);
  }

  const ctx = head.split(/\s+/).map(norm).filter(Boolean).slice(-4);
  for (let n = ctx.length; n >= 1; n--) {
    const want = ctx.slice(-n);
    for (let i = n; i < c.keys.length; i++) {
      if (c.keys[i] === SEP) continue;
      if (f && !c.keys[i].startsWith(f)) continue;
      let ok = true;
      for (let j = 0; j < n; j++) {
        if (c.keys[i - n + j] !== want[j]) {
          ok = false;
          break;
        }
      }
      if (ok) {
        const g = take(c, i, frag, maxWords);
        if (g) return lead + g;
      }
    }
  }
  return '';
}
