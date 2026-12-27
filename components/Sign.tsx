// ไฮไลต์ "คำขึ้นต้น / คำเชื่อม" (The main reason is that…, For example…) เป็นตัวหนาสีแดง ให้เห็นโครงคำตอบชัด ๆ
import { Fragment } from 'react';

export const SIGNPOSTS = [
  "If I had to choose, I'd prefer", "If I had to choose, I'd rather", "If I had to choose,", 'If I could',
  'In my opinion,', 'Personally, I believe that', 'Personally,', 'I strongly believe that', 'I strongly believe', 'I believe that', 'I think that',
  'The main reason is that', 'The main reason is', 'One reason is that', 'Another reason is that', 'Another benefit is that', 'One major advantage is',
  'Firstly,', 'Secondly,', 'Thirdly,', 'First of all,', 'Finally,', 'Lastly,',
  'For example,', 'For instance,', 'such as',
  'Moreover,', 'In addition,', 'Furthermore,', 'Besides,', 'It also', 'She also', 'He also', 'They also', 'also',
  'However,', 'Although', 'On the other hand,', 'Even though',
  'As a result,', 'Therefore,', 'This means that', "That's why", 'because',
  'In conclusion,', 'Overall,', 'To sum up,', 'In short,',
  'One of my favorite', 'My favorite', 'I really like', 'I remember when',
];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RE = new RegExp(`(${[...SIGNPOSTS].sort((a, b) => b.length - a.length).map((p) => (/^\w/.test(p) ? `\\b${esc(p)}` : esc(p))).join('|')})`, 'g');

/** ข้อความที่มีคำขึ้นต้น/คำเชื่อมเป็นสีแดงตัวหนา · extra = คำเพิ่มเติมที่อยากให้เด่น */
export default function Sign({ text, extra }: { text: string; extra?: string[] }) {
  const re = extra?.length ? new RegExp(`(${[...extra, ...SIGNPOSTS].sort((a, b) => b.length - a.length).map(esc).join('|')})`, 'g') : RE;
  const parts = text.split(re);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? (
          // "also"/"because" ตัวเดี่ยวเด่นน้อยกว่าเล็กน้อย
          <strong key={i} className={/^(also|because|such as)$/.test(p) ? 'sign soft' : 'sign'}>{p}</strong>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

/** ช่วงตัวอักษรที่เป็นคำขึ้นต้น/คำเชื่อม (ใช้กับข้อความที่ต้องแยกทีละคำ) */
export function signRanges(text: string): [number, number][] {
  const out: [number, number][] = [];
  for (const m of text.matchAll(RE)) out.push([m.index ?? 0, (m.index ?? 0) + m[0].length]);
  return out;
}
