'use client';

import { useEffect, useId, useState } from 'react';

// อ่านออกเสียงด้วยเสียงในเครื่อง (Web Speech API) — ฟรี ไม่ต้องเรียก server
const EVT = 'krunu-speak';

function pickVoice() {
  const voices = speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang === 'en-US' && /Google|Samantha|Microsoft (Aria|Jenny|Guy)/i.test(v.name)) ||
    voices.find((v) => v.lang === 'en-US') ||
    voices.find((v) => v.lang.startsWith('en')) ||
    null
  );
}

export function speak(text: string, opts: { rate?: number; id?: string; onEnd?: () => void } = {}) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  speechSynthesis.cancel();
  const clean = text.replace(/\[|\]/g, '').trim();
  if (!clean) return false;
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = 'en-US';
  u.rate = opts.rate ?? 0.95;
  const v = pickVoice();
  if (v) u.voice = v;
  u.onend = u.onerror = () => opts.onEnd?.();
  window.dispatchEvent(new CustomEvent(EVT, { detail: opts.id }));
  speechSynthesis.speak(u);
  return true;
}

/** ต่อคิวพูด (ไม่ตัดประโยคก่อนหน้า) — ใช้ในโหมดคุยกับ AI ที่ข้อความทยอยมา */
export function enqueueSpeak(text: string, opts: { rate?: number; onEnd?: () => void } = {}) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  const clean = text.trim();
  if (!clean) return false;
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = 'en-US';
  u.rate = opts.rate ?? 0.95;
  const v = pickVoice();
  if (v) u.voice = v;
  u.onend = u.onerror = () => opts.onEnd?.();
  speechSynthesis.speak(u);
  return true;
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) speechSynthesis.cancel();
}

type Props = { text: string; label?: string; slow?: boolean; className?: string; title?: string };

export default function SpeakButton({ text, label = 'ฟัง', slow, className = 'speak-btn', title }: Props) {
  const id = useId();
  const [playing, setPlaying] = useState(false);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    setSupported('speechSynthesis' in window);
    const onOther = (e: Event) => {
      if ((e as CustomEvent).detail !== id) setPlaying(false);
    };
    window.addEventListener(EVT, onOther);
    return () => window.removeEventListener(EVT, onOther);
  }, [id]);

  if (!supported) return null;

  return (
    <button
      type="button"
      className={`${className}${playing ? ' playing' : ''}`}
      title={title ?? (slow ? 'อ่านช้า ๆ' : 'อ่านออกเสียง')}
      onPointerDown={(e) => e.preventDefault()}
      onClick={() => {
        if (playing) {
          stopSpeaking();
          setPlaying(false);
          return;
        }
        if (speak(text, { rate: slow ? 0.7 : 0.95, id, onEnd: () => setPlaying(false) })) setPlaying(true);
      }}
    >
      {playing ? '⏹ หยุด' : `${slow ? '🐢' : '🔊'} ${label}`}
    </button>
  );
}
