'use client';

import { useEffect, useRef, useState } from 'react';
import { enqueueSpeak, stopSpeaking } from './Speak';

type Msg = { role: 'user' | 'assistant'; content: string };
type Mode = 'examiner' | 'chat' | 'topic';

type SR = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: (e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void;
  onerror: (e: { error: string }) => void; onend: () => void; start: () => void; stop: () => void; abort: () => void;
};

const MODES: { id: Mode; label: string; th: string }[] = [
  { id: 'examiner', label: '🎓 จำลองสอบ', th: 'AI เป็นกรรมการ ถามแนว Edusynch ทีละข้อ + ติชมเป็นภาษาไทย' },
  { id: 'chat', label: '☕ คุยเล่น', th: 'คุยเรื่องทั่วไปแบบเพื่อน + แก้คำผิดให้ทีละจุด' },
  { id: 'topic', label: '🎯 เจาะหัวข้อ', th: 'เลือกหัวข้อ แล้ว AI ถามต่อยอดให้ยากขึ้นเรื่อย ๆ' },
];

/** แยก "ส่วนภาษาอังกฤษ" (อ่านออกเสียง) กับ "TIP ภาษาไทย" (แสดงอย่างเดียว) */
function split(text: string) {
  const i = text.search(/\n?\s*TIP\s*:/i);
  if (i < 0) return { en: text.trim(), tip: '' };
  return { en: text.slice(0, i).trim(), tip: text.slice(i).replace(/^\s*TIP\s*:\s*/i, '').trim() };
}

export default function AiChat({ topics }: { topics: string[] }) {
  const [mode, setMode] = useState<Mode>('examiner');
  const [level, setLevel] = useState('B1');
  const [topic, setTopic] = useState('');
  const [handsFree, setHandsFree] = useState(true);
  const [rate, setRate] = useState(0.95);
  const [started, setStarted] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [streaming, setStreaming] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');
  const [typed, setTyped] = useState('');
  const [err, setErr] = useState('');
  const [canListen, setCanListen] = useState(false);
  const [secs, setSecs] = useState(0);

  const srRef = useRef<SR | null>(null);
  const finalRef = useRef('');
  const silenceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const msgsRef = useRef<Msg[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const handsFreeRef = useRef(handsFree);
  handsFreeRef.current = handsFree;

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    setCanListen(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
    try {
      const saved = JSON.parse(localStorage.getItem('krunu-chat-opts') || '{}');
      if (saved.mode) setMode(saved.mode);
      if (saved.level) setLevel(saved.level);
      if (typeof saved.handsFree === 'boolean') setHandsFree(saved.handsFree);
      if (saved.rate) setRate(saved.rate);
    } catch {}
    return () => {
      abortRef.current?.abort();
      srRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('krunu-chat-opts', JSON.stringify({ mode, level, handsFree, rate }));
    } catch {}
  }, [mode, level, handsFree, rate]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [msgs, streaming, heard]);

  // นับเวลาพูด (เป้าหมาย ≈ 45 วินาที)
  useEffect(() => {
    if (!listening) return;
    setSecs(0);
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [listening]);

  async function ask(history: Msg[]) {
    setBusy(true);
    setErr('');
    setStreaming('');
    stopSpeaking();
    const ac = new AbortController();
    abortRef.current = ac;
    let full = '';
    let spokenUpTo = 0;
    let pending = 0;
    let streamDone = false;
    const maybeListen = () => {
      if (streamDone && pending === 0 && handsFreeRef.current) listen();
    };
    // อ่านออกเสียงทีละประโยคทันทีที่มาถึง (ไม่ต้องรอทั้งก้อน) → รู้สึกเรียลไทม์
    const speakReady = (final: boolean) => {
      const { en } = split(full);
      const tipStarted = /TIP\s*:/i.test(full);
      const limit = final || tipStarted ? en.length : en.length;
      const rest = en.slice(spokenUpTo, limit);
      const m = final || tipStarted ? rest : rest.match(/^[\s\S]*[.!?](?=\s|$)/)?.[0];
      if (m && m.trim()) {
        spokenUpTo += m.length;
        pending++;
        enqueueSpeak(m, {
          rate,
          onEnd: () => {
            pending--;
            maybeListen();
          },
        });
      }
    };
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, level, topic, messages: history }),
        signal: ac.signal,
      });
      if (!res.ok || !res.body) throw new Error((await res.text().catch(() => '')) || `HTTP ${res.status}`);
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        full += dec.decode(value, { stream: true });
        setStreaming(full);
        speakReady(false);
      }
      speakReady(true);
      streamDone = true;
      const next = [...history, { role: 'assistant' as const, content: full.trim() }];
      msgsRef.current = next;
      setMsgs(next);
      setStreaming('');
      maybeListen();
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setErr((e as Error).message.slice(0, 200));
      setStreaming('');
    } finally {
      setBusy(false);
    }
  }

  function start() {
    setStarted(true);
    msgsRef.current = [];
    setMsgs([]);
    ask([]);
  }

  function send(textIn: string) {
    const t = textIn.trim();
    if (!t || busy) return;
    const next = [...msgsRef.current, { role: 'user' as const, content: t }];
    msgsRef.current = next;
    setMsgs(next);
    setHeard('');
    setTyped('');
    ask(next);
  }

  function listen() {
    if (!canListen || srRef.current) return;
    stopSpeaking();
    const W = window as unknown as Record<string, new () => SR>;
    const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition;
    const s = new Ctor();
    s.lang = 'en-US';
    s.continuous = true;
    s.interimResults = true;
    finalRef.current = '';
    s.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalRef.current += r[0].transcript + ' ';
        else interim += r[0].transcript;
      }
      setHeard((finalRef.current + interim).trim());
      // โหมดแฮนด์ฟรี: เงียบไป 2.2 วิ = พูดจบ ส่งอัตโนมัติ
      if (silenceRef.current) clearTimeout(silenceRef.current);
      if (handsFreeRef.current) silenceRef.current = setTimeout(() => stopAndSend(), 2200);
    };
    s.onerror = (e) => {
      if (e.error === 'not-allowed') setErr('ไม่ได้รับอนุญาตให้ใช้ไมโครโฟน');
    };
    s.onend = () => {
      srRef.current = null;
      setListening(false);
    };
    try {
      s.start();
      srRef.current = s;
      setListening(true);
    } catch {}
  }

  function stopAndSend() {
    if (silenceRef.current) clearTimeout(silenceRef.current);
    const s = srRef.current;
    srRef.current = null;
    s?.stop();
    setListening(false);
    // รอผลสุดท้ายจากตัวถอดเสียงนิดหนึ่ง
    setTimeout(() => {
      const t = (finalRef.current || '').trim() || heardRef.current;
      if (t) send(t);
    }, 250);
  }
  const heardRef = useRef('');
  heardRef.current = heard;

  function cancelListen() {
    if (silenceRef.current) clearTimeout(silenceRef.current);
    srRef.current?.abort();
    srRef.current = null;
    setListening(false);
    setHeard('');
  }

  function replay(text: string) {
    stopSpeaking();
    enqueueSpeak(split(text).en, { rate });
  }

  function reset() {
    abortRef.current?.abort();
    cancelListen();
    stopSpeaking();
    msgsRef.current = [];
    setMsgs([]);
    setStarted(false);
    setStreaming('');
  }

  const turns = msgs.filter((m) => m.role === 'user').length;

  if (!started) {
    return (
      <div className="card chat-setup">
        <h3 style={{ marginTop: 0 }}>เลือกรูปแบบการฝึก</h3>
        <div className="mode-list">
          {MODES.map((m) => (
            <label key={m.id} className={`mode-opt${mode === m.id ? ' on' : ''}`}>
              <input type="radio" name="mode" checked={mode === m.id} onChange={() => setMode(m.id)} />
              <b>{m.label}</b>
              <small>{m.th}</small>
            </label>
          ))}
        </div>
        {mode === 'topic' && (
          <div style={{ marginTop: 10 }}>
            <input className="input" list="chat-topics" placeholder="พิมพ์หรือเลือกหัวข้อ เช่น Online learning" value={topic} onChange={(e) => setTopic(e.target.value)} />
            <datalist id="chat-topics">{topics.map((t) => <option key={t} value={t} />)}</datalist>
          </div>
        )}
        <div className="chat-opts">
          <label>ระดับ{' '}
            <select value={level} onChange={(e) => setLevel(e.target.value)}>
              {['A2', 'B1', 'B2', 'C1'].map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
          <label>ความเร็วเสียง{' '}
            <select value={rate} onChange={(e) => setRate(Number(e.target.value))}>
              <option value={0.8}>ช้า</option>
              <option value={0.95}>ปกติ</option>
              <option value={1.1}>เร็ว</option>
            </select>
          </label>
          <label className="toggle">
            <input type="checkbox" checked={handsFree} onChange={() => setHandsFree((v) => !v)} /> แฮนด์ฟรี (AI พูดจบ → เปิดไมค์ให้เอง, เงียบ 2 วิ → ส่ง)
          </label>
        </div>
        {!canListen && <p className="note">⚠️ เบราว์เซอร์นี้ถอดเสียงพูดไม่ได้ — ใช้ Chrome/Edge (Android/คอม) หรือพิมพ์ตอบแทนได้</p>}
        <button className="btn" style={{ width: '100%', marginTop: 12 }} onClick={start} disabled={mode === 'topic' && !topic.trim()}>
          ▶ เริ่มคุย
        </button>
        <p className="muted" style={{ fontSize: 12, marginBottom: 0 }}>
          เสียงถูกถอดเป็นตัวอักษรในเครื่องคุณ ส่งไปเฉพาะข้อความ · แตะคำภาษาอังกฤษเพื่อดูคำแปลได้
        </p>
      </div>
    );
  }

  const live = streaming ? split(streaming) : null;

  return (
    <div className="chat">
      <div className="chat-head">
        <span>{MODES.find((m) => m.id === mode)?.label} · {level}{topic && mode === 'topic' ? ` · ${topic}` : ''}</span>
        <span className="muted">{turns} รอบ</span>
        <button className="btn ghost small" onClick={reset}>จบ</button>
      </div>

      <div className="chat-log">
        {msgs.map((m, i) => {
          if (m.role === 'user') return <div key={i} className="bubble me">{m.content}</div>;
          const { en, tip } = split(m.content);
          return (
            <div key={i} className="bubble ai">
              <p>{en}</p>
              <button className="speak-btn" onClick={() => replay(m.content)}>🔊 ฟังอีกครั้ง</button>
              {tip && <div className="tip">💡 {tip}</div>}
            </div>
          );
        })}
        {live && (
          <div className="bubble ai">
            <p>{live.en}<span className="cursor">▍</span></p>
            {live.tip && <div className="tip">💡 {live.tip}</div>}
          </div>
        )}
        {busy && !streaming && <div className="bubble ai typing"><i /><i /><i /></div>}
        {(listening || heard) && <div className="bubble me interim">{heard || '…กำลังฟัง'}</div>}
        <div ref={endRef} />
      </div>

      {err && <p className="error">{err}</p>}

      <div className="chat-bar">
        {canListen && (
          listening ? (
            <>
              <button className="mic on" onClick={stopAndSend} aria-label="ส่ง">
                <span className="pulse" />⏺ <b>{secs}s</b>
              </button>
              <button className="btn ghost small" onClick={cancelListen}>ยกเลิก</button>
              <span className={`secs${secs >= 45 ? ' over' : secs >= 30 ? ' near' : ''}`}>{secs < 45 ? `เป้า 45 วิ` : 'ครบ 45 วิแล้ว!'}</span>
            </>
          ) : (
            <button className="mic" onClick={listen} disabled={busy}>🎙️ แตะเพื่อพูด</button>
          )
        )}
        {!listening && (
          <form
            className="chat-type"
            onSubmit={(e) => {
              e.preventDefault();
              send(typed);
            }}
          >
            <input className="input" placeholder="หรือพิมพ์ภาษาอังกฤษ…" value={typed} onChange={(e) => setTyped(e.target.value)} enterKeyHint="send" />
            <button className="btn small" disabled={busy || !typed.trim()}>ส่ง</button>
          </form>
        )}
      </div>
    </div>
  );
}
