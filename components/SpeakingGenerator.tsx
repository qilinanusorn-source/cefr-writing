'use client';

import { useEffect, useMemo, useState } from 'react';
import SpeakingPractice from './SpeakingPractice';
import { makeSpeaking } from '@/lib/generate';

export default function SpeakingGenerator() {
  const [seed, setSeed] = useState(1);
  useEffect(() => setSeed(Math.floor(Math.random() * 1e9) + 1), []);
  const item = useMemo(() => makeSpeaking(seed), [seed]);

  function next() {
    let s = seed;
    for (let i = 0; i < 20 && makeSpeaking(s).id === item.id; i++) s = Math.floor(Math.random() * 1e9) + 1;
    setSeed(s);
  }

  return (
    <>
      <h1>🗣️ การพูด · สร้างข้อสอบเองจากแนว</h1>
      <p className="muted" style={{ marginTop: 0 }}>สุ่มคำถามแนวเดียวกับข้อสอบจริง พร้อมคำตอบตามสูตรครู</p>
      <SpeakingPractice item={item} />
      <button className="btn" style={{ width: '100%', marginTop: 14 }} onClick={next}>🎲 สุ่มคำถามใหม่</button>
    </>
  );
}
