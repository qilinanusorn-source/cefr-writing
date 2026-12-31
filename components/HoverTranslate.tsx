'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { translate } from '@/lib/lookup';
import { POS_TH, thai } from '@/lib/thai';
import { speak } from './Speak';

/**
 * ชี้เมาส์ค้าง (คอม) หรือแตะ (มือถือ) ที่คำภาษาอังกฤษ → แสดงคำแปลไทยทันที
 * คำเดี่ยว: LEXiTRON ในแอป (เร็ว ไม่ใช้เน็ต) → ไม่เจอค่อยใช้ MyMemory
 * แปลทั้งประโยค / ลากคลุมหลายคำ: MyMemory (API ภายนอก)
 */

export const HOVER_KEY = 'hover-tr';
export const HOVER_EVT = 'hover-tr-change';
const AUTO_KEY = 'hover-tr-sentence';
/** คอม: ต้องชี้ค้างนานเท่านี้ก่อนแปลทั้งประโยค (กันเปลืองโควตา MyMemory ตอนแค่เลื่อนเมาส์ผ่าน) */
const SENTENCE_DWELL_MS = 600;

// ไม่แปลในช่องพิมพ์/ปุ่ม/เมนู (ช่องเขียนเรียงความมีระบบคลิกแปลของตัวเองอยู่แล้ว)
const EXCLUDE = 'textarea, input, select, button, [contenteditable="true"], .no-tr, .tr-tip, .tr-modal, .topbar, .suggest, .sheet-foot';
const BLOCK = 'p, li, td, th, h1, h2, h3, summary, blockquote, label, .drill-target, .sug-main, div';
const isW = (c?: string) => !!c && /[A-Za-z'’-]/.test(c);

type Tip = {
  x: number;
  y: number;
  bottom: number;
  word: string;
  sentence: string;
  phrase?: boolean;
  head?: string;
  senses?: [string, string][];
  th?: string;
  loading: boolean;
  sTh?: string;
  sLoading?: boolean;
  touch: boolean;
};

function caretAt(x: number, y: number): { node: Node; offset: number } | null {
  const d = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  if (d.caretPositionFromPoint) {
    const p = d.caretPositionFromPoint(x, y);
    return p ? { node: p.offsetNode, offset: p.offset } : null;
  }
  const r = d.caretRangeFromPoint?.(x, y);
  return r ? { node: r.startContainer, offset: r.startOffset } : null;
}

/** หาคำ (และประโยค) ใต้ตำแหน่ง x,y — คืน null ถ้าไม่ได้อยู่บนตัวอักษรภาษาอังกฤษจริง ๆ */
function wordAt(x: number, y: number, touch: boolean) {
  const el = document.elementFromPoint(x, y) as HTMLElement | null;
  if (!el || el.closest(EXCLUDE) || (touch && el.closest('a'))) return null;
  const c = caretAt(x, y);
  if (!c || c.node.nodeType !== Node.TEXT_NODE) return null;
  const node = c.node as Text;
  const data = node.data;
  // ยืนยันว่าเมาส์อยู่บนตัวอักษรจริง (caretFromPoint คืนตำแหน่งใกล้สุดเสมอ แม้ชี้ที่ว่าง)
  const i = c.offset < data.length && isW(data[c.offset]) ? c.offset : c.offset > 0 && isW(data[c.offset - 1]) ? c.offset - 1 : -1;
  if (i < 0) return null;
  const range = document.createRange();
  range.setStart(node, i);
  range.setEnd(node, i + 1);
  const rect = range.getBoundingClientRect();
  if (x < rect.left - 4 || x > rect.right + 4 || y < rect.top - 3 || y > rect.bottom + 3) return null;

  // คำอาจถูกแบ่งเป็นหลาย <span> (เช่นในโหมดฝึกพิมพ์) → รวมข้อความทั้งบล็อกแล้วหาจากตำแหน่งรวม
  const block = (node.parentElement?.closest(BLOCK) as HTMLElement | null) ?? node.parentElement;
  if (!block) return null;
  let off = 0;
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n === node) {
      off += i;
      break;
    }
    off += (n as Text).data.length;
  }
  const text = block.textContent ?? '';
  let s = off;
  let e = off;
  while (s > 0 && isW(text[s - 1])) s--;
  while (e < text.length && isW(text[e])) e++;
  const word = text.slice(s, e).replace(/^[-'’]+|[-'’]+$/g, '').replace(/’/g, "'");
  if (!/^[A-Za-z][A-Za-z'-]{0,30}$/.test(word) || word.length < 2) return null;
  // ประโยครอบ ๆ คำนี้ (ใช้ปุ่ม "แปลทั้งประโยค")
  let ss = s;
  let se = e;
  while (ss > 0 && !/[.!?\n]/.test(text[ss - 1])) ss--;
  while (se < text.length && !/[.!?\n]/.test(text[se])) se++;
  const sentence = text.slice(ss, Math.min(text.length, se + 1)).replace(/\s+/g, ' ').trim();
  return { word, sentence, rect };
}

export default function HoverTranslate() {
  const [on, setOn] = useState(true);
  const [tip, setTip] = useState<Tip | null>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const keyRef = useRef('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTouch = useRef(0);
  const sentenceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [auto, setAuto] = useState(true);
  const autoRef = useRef(true);
  autoRef.current = auto;

  useEffect(() => {
    try {
      setOn(localStorage.getItem(HOVER_KEY) !== 'off');
      setAuto(localStorage.getItem(AUTO_KEY) !== 'off');
    } catch {}
    const onChange = (e: Event) => {
      setOn((e as CustomEvent<boolean>).detail);
      if (!(e as CustomEvent<boolean>).detail) setTip(null);
    };
    window.addEventListener(HOVER_EVT, onChange);
    return () => window.removeEventListener(HOVER_EVT, onChange);
  }, []);

  const show = useCallback((w: { word: string; sentence: string; rect: DOMRect }, touch: boolean, phrase = false) => {
    const key = `${w.word}|${w.sentence}`;
    if (key === keyRef.current) return;
    keyRef.current = key;
    const base: Tip = { x: w.rect.left + w.rect.width / 2, y: w.rect.top, bottom: w.rect.bottom, word: w.word, sentence: w.sentence, loading: true, touch, phrase };
    setTip(base);
    const done = (patch: Partial<Tip>) => {
      if (keyRef.current === key) setTip((t) => (t ? { ...t, ...patch, loading: false } : t));
    };
    if (sentenceTimer.current) clearTimeout(sentenceTimer.current);
    if (!phrase && autoRef.current && w.sentence.split(' ').length > 2) {
      sentenceTimer.current = setTimeout(() => {
        if (keyRef.current !== key) return;
        setTip((t) => (t ? { ...t, sLoading: true } : t));
        translate(w.sentence)
          .then((sTh) => keyRef.current === key && setTip((t) => (t ? { ...t, sTh, sLoading: false } : t)))
          .catch(() => keyRef.current === key && setTip((t) => (t ? { ...t, sTh: 'แปลประโยคไม่ได้ (ลองใหม่อีกครั้ง)', sLoading: false } : t)));
      }, touch ? 0 : SENTENCE_DWELL_MS);
    }
    if (phrase) {
      translate(w.word).then((th) => done({ th })).catch(() => done({ th: 'แปลไม่ได้ (ลองใหม่อีกครั้ง)' }));
      return;
    }
    thai(w.word).then((r) => {
      if (r) return done({ head: r.head, senses: r.senses.slice(0, 3) });
      translate(w.word)
        .then((th) => done({ th }))
        .catch(() => done({ th: 'ไม่พบคำแปล' }));
    });
  }, []);

  const hide = useCallback(() => {
    if (sentenceTimer.current) clearTimeout(sentenceTimer.current);
    keyRef.current = '';
    // ปิดหน้าต่างแปล → ล้างข้อความที่เลือกค้างไว้ด้วย ไม่งั้นคลิกครั้งถัดไปจะนับเป็น "ลากคลุม" ซ้ำแล้วเด้งขึ้นมาอีก
    if (tipRef.current?.classList.contains('tr-modal')) window.getSelection()?.removeAllRanges();
    setTip(null);
  }, []);

  useEffect(() => {
    if (!on) return;
    const overTip = (t: EventTarget | null) => !!(t instanceof Node && tipRef.current?.contains(t));

    // คอม: ชี้ค้าง ~0.3 วินาที
    const isModal = () => !!tipRef.current?.classList.contains('tr-modal');
    const onMove = (e: PointerEvent) => {
      // เปิดหน้าต่างคำแปลเต็มอยู่ → เมาส์/นิ้วขยับไม่ทำให้ปิดเอง (ปิดด้วยปุ่ม "ปิด" หรือแตะพื้นหลัง)
      if (isModal()) return;
      if (e.pointerType !== 'mouse' || Date.now() - lastTouch.current < 800) return;
      if (overTip(e.target)) {
        // เมาส์เข้ามาในกล่องคำแปลแล้ว → ยกเลิกการเปลี่ยนคำที่ค้างอยู่ (กันกล่องเปลี่ยนระหว่างเลื่อนเมาส์มากด)
        if (hideTimer.current) clearTimeout(hideTimer.current);
        if (timer.current) clearTimeout(timer.current);
        return;
      }
      if (timer.current) clearTimeout(timer.current);
      if (e.buttons) return; // กำลังลากคลุมข้อความ → ยังไม่ต้องแปลคำใต้เมาส์
      const { clientX: x, clientY: y } = e;
      timer.current = setTimeout(() => {
        if (isModal() || window.getSelection()?.toString().trim()) return;
        const w = wordAt(x, y, false);
        if (w) {
          if (hideTimer.current) clearTimeout(hideTimer.current);
          show(w, false);
        } else if (keyRef.current) {
          if (hideTimer.current) clearTimeout(hideTimer.current);
          hideTimer.current = setTimeout(hide, 250);
        }
      }, 300);
    };

    // มือถือ: แตะที่คำ
    const onClick = (e: MouseEvent) => {
      const touch = (e as PointerEvent).pointerType === 'touch' || Date.now() - lastTouch.current < 800;
      if (overTip(e.target)) return;
      if (!touch) return;
      const w = wordAt(e.clientX, e.clientY, true);
      if (w) show(w, true);
      else hide();
    };
    const onTouch = () => (lastTouch.current = Date.now());

    // เริ่มกดเมาส์ (อาจกำลังจะลากคลุม) → ยกเลิกคำแปลรายคำที่รออยู่/เปิดอยู่ จะได้ไม่เด้งซ้อนกับคำแปลวลี
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || isModal() || overTip(e.target)) return;
      if (timer.current) clearTimeout(timer.current);
      if (keyRef.current) hide();
    };

    // ลากคลุมหลายคำ → แปลทั้งวลี
    let selTimer: ReturnType<typeof setTimeout> | null = null;
    const onSelectEnd = (e: MouseEvent | TouchEvent) => {
      // คลิกในหน้าต่างคำแปลเอง (เช่นปุ่ม "ปิด") หรือคลิกขวา ไม่ใช่การลากคลุม
      if (isModal() || overTip(e.target) || ('button' in e && e.button !== 0)) return;
      if (selTimer) clearTimeout(selTimer); // มือถือยิงทั้ง touchend และ mouseup → นับครั้งเดียว
      selTimer = setTimeout(() => {
        const sel = window.getSelection();
        const text = sel?.toString().replace(/\s+/g, ' ').trim() ?? '';
        if (!sel || !sel.rangeCount || text.split(' ').length < 2 || text.length > 500 || !/[A-Za-z]/.test(text)) return;
        const anchor = sel.anchorNode?.parentElement;
        if (!anchor || anchor.closest(EXCLUDE)) return;
        const rect = sel.getRangeAt(0).getBoundingClientRect();
        show({ word: text, sentence: text, rect }, Date.now() - lastTouch.current < 800, true);
      }, 10);
    };
    const onScroll = () => keyRef.current && !tipRef.current?.classList.contains('tr-modal') && !tipRef.current?.matches(':hover') && hide();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && hide();

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('click', onClick, true);
    document.addEventListener('touchstart', onTouch, { passive: true });
    document.addEventListener('mouseup', onSelectEnd);
    document.addEventListener('touchend', onSelectEnd);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('touchstart', onTouch);
      document.removeEventListener('mouseup', onSelectEnd);
      document.removeEventListener('touchend', onSelectEnd);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
      if (timer.current) clearTimeout(timer.current);
      if (selTimer) clearTimeout(selTimer);
    };
  }, [on, show, hide]);

  function translateSentence() {
    if (!tip) return;
    const key = keyRef.current;
    setTip({ ...tip, sLoading: true });
    translate(tip.sentence)
      .then((sTh) => keyRef.current === key && setTip((t) => (t ? { ...t, sTh, sLoading: false } : t)))
      .catch(() => keyRef.current === key && setTip((t) => (t ? { ...t, sTh: 'แปลไม่ได้ (ลองใหม่อีกครั้ง)', sLoading: false } : t)));
  }

  if (!on || !tip) return null;

  // วางกล่องเหนือคำ ถ้าไม่พอวางใต้คำ และไม่ให้ล้นขอบจอ
  const W = Math.min(300, window.innerWidth - 16);
  const left = Math.max(8, Math.min(window.innerWidth - W - 8, tip.x - W / 2));
  const above = tip.y > 190;
  const style: React.CSSProperties = above ? { left, bottom: window.innerHeight - tip.y + 8, width: W } : { left, top: tip.bottom + 8, width: W };

  // วาดที่ <body> โดยตรง: ถ้าอยู่ใน .topbar (มี backdrop-filter) position: fixed จะอิงแถบด้านบนแทนหน้าจอ
  // มือถือ (แตะ) และการลากเลือกข้อความ → เปิดเป็นหน้าต่างเต็ม ๆ อยู่บนสุดเสมอ (ไม่โดนหน้าต่างอื่นบัง)
  const modal = tip.touch || !!tip.phrase;
  const body = (
    <>
      <div className="tr-head">
        <b>{tip.phrase ? 'แปลข้อความที่เลือก' : tip.word}</b>
        {tip.head && tip.head !== tip.word.toLowerCase() && <span className="muted"> ({tip.head})</span>}
        <span style={{ flex: 1 }} />
        {!tip.phrase && (
          <button className="tr-btn" onClick={() => speak(tip.word, { rate: 0.85 })} aria-label="ฟังเสียง">🔊</button>
        )}
        <button className="tr-btn" onClick={hide} aria-label="ปิด">✕</button>
      </div>
      {tip.loading ? (
        <div className="muted">กำลังแปล…</div>
      ) : tip.senses ? (
        <ul className="tr-senses">
          {tip.senses.map(([pos, t], i) => (
            <li key={i}>
              {POS_TH[pos] && <span className="pos-th">{POS_TH[pos]}</span>} {t}
            </li>
          ))}
        </ul>
      ) : (
        <div className="tr-th">{tip.th}</div>
      )}
      {!tip.phrase && tip.sentence.split(' ').length > 2 && (
        <div className="tr-sentence">
          {tip.sTh ? (
            <>
              <div className="muted" style={{ fontSize: 12 }}>ทั้งประโยค:</div>
              <div>{tip.sTh}</div>
            </>
          ) : tip.sLoading ? (
            <div className="muted" style={{ fontSize: 13 }}>กำลังแปลทั้งประโยค…</div>
          ) : (
            <button className="tr-link" onClick={translateSentence}>แปลทั้งประโยค →</button>
          )}
          <label className="tr-auto">
            <input
              type="checkbox"
              checked={auto}
              onChange={() => {
                const v = !auto;
                setAuto(v);
                try {
                  localStorage.setItem(AUTO_KEY, v ? 'on' : 'off');
                } catch {}
                if (v && !tip.sTh) translateSentence();
              }}
            />{' '}
            แปลประโยคอัตโนมัติ
          </label>
        </div>
      )}
      <div className="tr-src">{tip.senses ? 'LEXiTRON (NECTEC)' : 'MyMemory (แปลอัตโนมัติ)'}</div>
      {modal && (
        <button className="btn tr-close" onClick={hide}>ปิด</button>
      )}
    </>
  );
  return createPortal(
    modal ? (
      <div ref={tipRef} className="tr-modal no-tr" onClick={(e) => e.target === e.currentTarget && hide()}>
        <div className="tr-tip tr-window" role="dialog" aria-label="คำแปล">{body}</div>
      </div>
    ) : (
      <div ref={tipRef} className="tr-tip no-tr" style={style} role="tooltip" onMouseLeave={() => hide()}>
        {body}
      </div>
    ),
    document.body,
  );
}

/** ปุ่มเปิด/ปิดการแปลเมื่อชี้/แตะ */
export function HoverToggle() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    try {
      setOn(localStorage.getItem(HOVER_KEY) !== 'off');
    } catch {}
  }, []);
  return (
    <button
      className="chip-link"
      title="ชี้/แตะคำภาษาอังกฤษเพื่อดูคำแปล"
      onClick={() => {
        const v = !on;
        setOn(v);
        try {
          localStorage.setItem(HOVER_KEY, v ? 'on' : 'off');
        } catch {}
        window.dispatchEvent(new CustomEvent(HOVER_EVT, { detail: v }));
      }}
    >
      {on ? '🔤 แปล: เปิด' : '🔤 แปล: ปิด'}
    </button>
  );
}
