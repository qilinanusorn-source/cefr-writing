'use client';

import { useEffect, useRef, useState } from 'react';
import Sign from './Sign';
import MemoryClip from './MemoryClip';
import { MiniOne } from './MiniAnswer';
import SpeakButton, { stopSpeaking } from './Speak';

export type SpeakItem = {
  id: string;
  q: string;
  th?: string;
  answer: string;
  cat?: string;
  /** 'prep' = ตัวอย่างจากชีทเตรียมสอบ (โครง 5 ขั้น) · ไม่ใส่ = สูตรครู 4 ขั้น */
  style?: 'prep';
  opener?: string;
  answerTh?: string;
  keys?: string[];
  vocab?: { en: string; th: string }[];
  /** คำถามแบบเลือก A หรือ B: ฝั่งแรก = คำตอบเดิม (answer), ฝั่งที่สอง = อีกฝั่ง */
  sides?: { label: string; th: string; answer?: string }[];
};

const THINK = 15;
const ANSWER = 45;
// โครงเดียวใช้ทุกข้อ (ตรงกับการ์ด "จำน้อยสุด")
const STEPS = [
  { k: 'ประโยคเปิด', th: 'In my opinion, … ตอบโจทย์ตรง ๆ โดยยืมคำจากคำถาม' },
  { k: 'The main reason is that… because…', th: 'เหตุผลหลัก + เหตุผลของชุด' },
  { k: 'For example,…', th: 'ตัวอย่างของชุด' },
  { k: 'It also…', th: 'ข้อดีเพิ่มอีก 1 อย่าง' },
  { k: 'However,…', th: 'ข้อควรระวังสั้น ๆ' },
  { k: 'Overall, I believe…', th: 'สรุปย้ำคำตอบ' },
];

type Phase = 'idle' | 'think' | 'answer' | 'done';

const countWords = (t: string) => (t.match(/[A-Za-z0-9]+(?:['-][A-Za-z0-9]+)*/g) ?? []).length;


type Rec = { stop: () => void };

export type FamilyLink = { id: string; icon: string; name: string; siblings: { id: string; q: string }[] } | null;

export default function SpeakingPractice({ item, family = null }: { item: SpeakItem; family?: FamilyLink }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [left, setLeft] = useState(THINK);
  const [showAnswer, setShowAnswer] = useState(false);
  const [side, setSide] = useState(0);
  const [record, setRecord] = useState(true);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');
  const [canTranscribe, setCanTranscribe] = useState(false);
  const [micError, setMicError] = useState('');
  const streamRef = useRef<MediaStream | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const sttRef = useRef<Rec | null>(null);
  const chunks = useRef<Blob[]>([]);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    setCanTranscribe(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
    return () => cleanup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // เปลี่ยนข้อ → รีเซ็ต
  useEffect(() => {
    cleanup();
    setPhase('idle');
    setLeft(THINK);
    setShowAnswer(false);
    setAudioUrl(null);
    setTranscript('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);

  // นาฬิกา
  useEffect(() => {
    if (phase !== 'think' && phase !== 'answer') return;
    const t = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (left > 0) return;
    if (phase === 'think') beginAnswer();
    else if (phase === 'answer') finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, phase]);

  function cleanup() {
    try {
      recRef.current?.state === 'recording' && recRef.current.stop();
    } catch {}
    sttRef.current?.stop();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  async function start() {
    stopSpeaking();
    setAudioUrl(null);
    setTranscript('');
    setMicError('');
    setShowAnswer(false);
    if (record && navigator.mediaDevices?.getUserMedia) {
      try {
        streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch {
        setMicError('ไม่ได้รับอนุญาตให้ใช้ไมโครโฟน — ฝึกได้แต่จะไม่อัดเสียง');
      }
    }
    setPhase('think');
    setLeft(THINK);
  }

  function beginAnswer() {
    setPhase('answer');
    setLeft(ANSWER);
    const stream = streamRef.current;
    if (stream && typeof MediaRecorder !== 'undefined') {
      chunks.current = [];
      const r = new MediaRecorder(stream);
      r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      r.onstop = () => {
        setAudioUrl(URL.createObjectURL(new Blob(chunks.current, { type: r.mimeType || 'audio/webm' })));
        stream.getTracks().forEach((t) => t.stop());
      };
      r.start();
      recRef.current = r;
    }
    if (canTranscribe) {
      // ถอดคำพูดด้วยระบบของเบราว์เซอร์ (Chrome/Edge) — ฟรี ไม่ผ่าน server ของเรา
      const W = window as unknown as Record<string, new () => {
        lang: string; continuous: boolean; interimResults: boolean;
        onresult: (e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void;
        onerror: () => void; start: () => void; stop: () => void;
      }>;
      const SR = W.SpeechRecognition || W.webkitSpeechRecognition;
      try {
        const s = new SR();
        s.lang = 'en-US';
        s.continuous = true;
        s.interimResults = true;
        let finalText = '';
        s.onresult = (e) => {
          let interim = '';
          for (let i = e.resultIndex; i < e.results.length; i++) {
            const r = e.results[i];
            if (r.isFinal) finalText += r[0].transcript + ' ';
            else interim += r[0].transcript;
          }
          setTranscript((finalText + interim).trim());
        };
        s.onerror = () => {};
        s.start();
        sttRef.current = s;
      } catch {}
    }
  }

  function finish() {
    setPhase('done');
    try {
      recRef.current?.state === 'recording' && recRef.current.stop();
    } catch {}
    sttRef.current?.stop();
    setShowAnswer(true);
  }

  const total = phase === 'think' ? THINK : ANSWER;
  const pct = phase === 'think' || phase === 'answer' ? Math.max(0, left / total) : 0;
  const myWords = countWords(transcript);
  const prep = item.style === 'prep';
  const answer = (side > 0 && item.sides?.[side]?.answer) || item.answer;
  const checks = [
    { ok: /\bthe main reason\b/i.test(transcript), label: 'The main reason is that…' },
    { ok: /\bbecause\b/i.test(transcript), label: 'because…' },
    { ok: /\bfor example\b/i.test(transcript), label: 'For example,…' },
    { ok: /\b(it|she|he) also\b/i.test(transcript), label: 'It also…' },
    { ok: /\bhowever\b/i.test(transcript), label: 'However,…' },
    { ok: /\boverall\b/i.test(transcript), label: 'Overall, I believe…' },
  ];

  return (
    <>
      {/* บล็อกคำถาม */}
      <div className="card prompt-box">
        <span className="tag">{item.cat ? `การพูด · ${item.cat}` : 'การพูด'}</span>
        <p className="prompt-en">{item.q}</p>
        {item.th && <p className="prompt-th">{item.th}</p>}
        <div className="speak-row" style={{ marginTop: 8 }}>
          <SpeakButton text={item.q} label="ฟังคำถาม" />
        </div>
      </div>

      {/* นาฬิกา */}
      <div className={`card timer-card phase-${phase}`}>
        {phase === 'idle' && (
          <>
            <p style={{ margin: '0 0 8px' }}>สนามจริง: คิด <b>{THINK} วินาที</b> → พูด <b>{ANSWER} วินาที</b></p>
            <label className="toggle" style={{ marginBottom: 10 }}>
              <input type="checkbox" checked={record} onChange={() => setRecord((r) => !r)} /> อัดเสียงตัวเองไว้ฟังทีหลัง
            </label>
            <button className="btn" style={{ width: '100%' }} onClick={start}>▶ เริ่มจับเวลา</button>
          </>
        )}
        {(phase === 'think' || phase === 'answer') && (
          <>
            <div className="timer-label">{phase === 'think' ? '🧠 เวลาคิด' : '🎙️ พูดได้เลย'}</div>
            <div className="timer-num">{left}</div>
            <div className="progress" style={{ height: 10 }}>
              <i style={{ width: `${pct * 100}%`, background: phase === 'think' ? 'var(--warn)' : 'var(--accent)', transition: 'width 1s linear' }} />
            </div>
            {phase === 'answer' && transcript && <p className="transcript">“{transcript}”</p>}
            <div className="actions">
              {phase === 'think' && <button className="btn ghost" onClick={beginAnswer}>พร้อมแล้ว เริ่มพูด</button>}
              <button className="btn ghost" onClick={finish}>{phase === 'think' ? 'หยุด' : 'พูดจบแล้ว'}</button>
            </div>
          </>
        )}
        {phase === 'done' && (
          <>
            <b>✅ ครบเวลา</b>
            {audioUrl && (
              <div style={{ marginTop: 8 }}>
                <div className="muted" style={{ fontSize: 13 }}>ฟังเสียงตัวเอง:</div>
                <audio controls src={audioUrl} style={{ width: '100%' }} />
              </div>
            )}
            {transcript ? (
              <div style={{ marginTop: 8 }}>
                <div className="muted" style={{ fontSize: 13 }}>สิ่งที่คุณพูด (ถอดอัตโนมัติ · {myWords} คำ · เป้าหมาย 65–75):</div>
                <p className="transcript">“{transcript}”</p>
                <ul className="checks">
                  {checks.map((c) => (
                    <li key={c.label}>
                      <span className="ic" style={{ background: c.ok ? 'var(--accent)' : 'var(--warn)' }}>{c.ok ? '✓' : '!'}</span>
                      <span>{c.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              canTranscribe && <p className="muted" style={{ fontSize: 13 }}>ถอดคำพูดไม่ได้ (ต้องใช้ Chrome/Edge และอนุญาตไมโครโฟน)</p>
            )}
            <button className="btn" style={{ width: '100%', marginTop: 10 }} onClick={start}>↻ ฝึกข้อนี้อีกครั้ง</button>
          </>
        )}
        {micError && <p className="error">{micError}</p>}
      </div>

      {/* สูตรครู */}
      <details className="card outline" open={phase === 'think' || phase === 'idle'}>
        <summary>🧩 โครงตอบ — เหมือนกันทุกข้อ</summary>
        {STEPS.map((s, i) => (
          <div key={s.k} className="outline-step">
            <b>{i + 1}. {s.k}</b>
            <p>{s.th}</p>
          </div>
        ))}
      </details>

      {/* บล็อกคำตอบ */}
      <div className="card helper">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 0' }}>
          <b style={{ flex: 1 }}>💬 คำตอบตัวอย่าง ({prep ? '≈ 45 วินาที' : 'American English'} · {countWords(answer)} คำ)</b>
          <button className="btn ghost small" onClick={() => setShowAnswer((s) => !s)}>{showAnswer ? 'ซ่อน' : 'ดูคำตอบ'}</button>
        </div>
        {showAnswer && <MiniOne id={item.id} />}
        {showAnswer && item.sides && (
          <div className="side-pick">
            <span className="muted">เลือกตอบฝั่ง:</span>
            {item.sides.map((sd, k) => (
              <button key={k} className={side === k ? 'on' : ''} onClick={() => setSide(k)}>
                {k === 0 ? 'A' : 'B'} · {sd.label}
                <small>{sd.th}</small>
              </button>
            ))}
          </div>
        )}
        {showAnswer ? (
          <>
            <p className="helper-en answer-text" key={side}><Sign text={answer} /></p>
            <div className="speak-row" style={{ marginBottom: 12 }}>
              <SpeakButton text={answer} label="ฟัง" />
              <SpeakButton text={answer} label="ช้า ๆ" slow />
              <MemoryClip key={side} paras={[{ en: answer }]} title={item.q} label="🎬 คลิปช่วยจำ" className="btn small" />
            </div>
            {family && (
              <div className="fam-link">
                <div>
                  ♻️ <b>คำตอบนี้ใช้โครงเดียวกับอีก {family.siblings.length} ข้อ</b>
                  <span className="muted"> · ชุด {family.icon} {family.name}</span>
                </div>
                <ul>
                  {family.siblings.slice(0, 4).map((s) => (
                    <li key={s.id}><a href={`/speaking/${s.id}`}>{s.q}</a></li>
                  ))}
                </ul>
                <a className="btn small" href={`/speaking#fam-${family.id}:${item.id}`}>ดูว่าเปลี่ยนคำตรงไหน →</a>
              </div>
            )}
            {item.answerTh && side === 0 && (
              <details className="answer-th">
                <summary>คำแปลภาษาไทย</summary>
                <p>{item.answerTh}</p>
              </details>
            )}
            {!!item.keys?.length && (
              <div className="key-chain">
                <span className="muted">คำหลักจำง่าย:</span>
                {item.keys.map((k, i) => (
                  <span key={k}>{i > 0 && <i>→</i>}<b>{k}</b></span>
                ))}
              </div>
            )}
            {!!item.vocab?.length && (
              <table className="vocab-table">
                <tbody>
                  {item.vocab.map((v) => (
                    <tr key={v.en}><td><SpeakButton text={v.en} label="" title="ฟัง" /> {v.en}</td><td>{v.th}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        ) : (
          <p className="muted" style={{ fontSize: 13, marginTop: 0 }}>ลองพูดเองก่อน แล้วค่อยดูคำตอบ (คำตอบจะเปิดให้อัตโนมัติเมื่อครบเวลา)</p>
        )}
      </div>
    </>
  );
}
