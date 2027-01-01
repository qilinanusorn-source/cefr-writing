import { signRanges } from './Sign';
import type { KeyPic } from '@/lib/keys';

/** การ์ดคำหลัก: ภาพใหญ่ + คำอังกฤษ + ไทย · hot = ใบที่กำลังพูดถึง (-1 = เด่นเท่ากันหมด) */
export function KeyCards({ keys, hot = -1 }: { keys: KeyPic[]; hot?: number }) {
  if (!keys.length) return null;
  return (
    <div className={`kc n${keys.length}`}>
      {keys.map((k, i) => (
        <figure key={`${k.a}${k.w}`} className={hot < 0 ? '' : hot === i ? 'hot' : 'dim'} style={{ animationDelay: `${i * 0.18}s` }}>
          <span aria-hidden>{k.e}</span>
          <figcaption><b>{k.w}</b><small>{k.th}</small></figcaption>
        </figure>
      ))}
    </div>
  );
}

/** ประโยคเต็ม: คำเชื่อมสีแดง · คำหลักสีเหลือง */
export function KeyText({ text, keys }: { text: string; keys: KeyPic[] }) {
  const marks = [
    ...keys.map((k) => ({ a: k.a, b: k.b, c: 'key' })),
    ...signRanges(text).filter(([a, b]) => !keys.some((k) => a < k.b && b > k.a)).map(([a, b]) => ({ a, b, c: 'sign' })),
  ].sort((x, y) => x.a - y.a);
  const out: React.ReactNode[] = [];
  let p = 0;
  marks.forEach((m, i) => {
    out.push(text.slice(p, m.a), m.c === 'key' ? <mark key={i} className="key-w">{text.slice(m.a, m.b)}</mark> : <strong key={i} className="sign">{text.slice(m.a, m.b)}</strong>);
    p = m.b;
  });
  out.push(text.slice(p));
  return <>{out}</>;
}
