'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { localSuggest, nextCandidates, suggest, type Suggestion } from '@/lib/lookup';
import { preload, shortThai, thai, thaiSync } from '@/lib/thai';
import { define } from '@/lib/lookup';
import { analyzeContext, fallbackWord, fit, fixFirstWord, type Hint } from '@/lib/grammar';
import { analyze, countParagraphs, countWords, type Analysis } from '@/lib/analyze';
import { OUTLINE, type Level } from '@/lib/levels';
import type { Prompt } from '@/lib/prompts';
import WordSheet from './WordSheet';
import ModelHelper from './ModelHelper';
import SpeakButton from './Speak';
import type { ModelAnswer } from '@/lib/models';
import { buildCorpus, predict } from '@/lib/predict';

type Frag = { word: string; start: number; end: number };
type SheetState = { word: string; canInsert: boolean } | null;


function storageGet(k: string) {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function storageSet(k: string, v: string) {
  try {
    if (v) localStorage.setItem(k, v);
    else localStorage.removeItem(k);
  } catch {}
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function Editor({ prompt, level, model, isUniversal }: { prompt: Prompt; level: Level; model: ModelAnswer; isUniversal: boolean }) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const mirror = useRef<HTMLDivElement>(null);
  const lastSel = useRef({ start: 0, end: 0 });
  const draftKey = `draft:${prompt.id}`;

  const [text, setText] = useState('');
  const [frag, setFrag] = useState<Frag | null>(null);
  const [selWord, setSelWord] = useState<string | null>(null);
  const [sugs, setSugs] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [assist, setAssist] = useState(true);
  const [sheet, setSheet] = useState<SheetState>(null);
  const [kb, setKb] = useState(0);
  const [focused, setFocused] = useState(false);
  const [caret, setCaret] = useState(0);
  const [ghostOn, setGhostOn] = useState(level.n <= 2);
  const [ghost, setGhost] = useState('');
  const [wide, setWide] = useState(false);
  const [selInfo, setSelInfo] = useState<{ word: string; head: string; th: string } | null>(null);

  const total = level.minutes * 60;
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [result, setResult] = useState<(Analysis & { saved: boolean }) | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const elapsed = startedAt ? Math.floor((now - startedAt) / 1000) : 0;
  const left = Math.max(0, total - elapsed);
  const timeUp = Boolean(startedAt) && left === 0;
  const locked = (timeUp && level.lockOnTimeUp) || Boolean(result);

  const words = useMemo(() => countWords(text), [text]);
  const paras = useMemo(() => countParagraphs(text), [text]);
  const corpus = useMemo(
    () => buildCorpus(isUniversal ? [] : model.paras.map((p) => p.en), OUTLINE.flatMap((o) => o.starters)),
    [model, isUniversal],
  );

  // จอกว้าง → ป๊อปอัปแนะนำคำไปอยู่ด้านขวา
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1100px)');
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // โหลดร่างที่เคยพิมพ์ไว้
  useEffect(() => {
    const d = storageGet(draftKey);
    if (d) setText(d);
    const a = storageGet('assist');
    if (a === 'off') setAssist(false);
  }, [draftKey]);

  useEffect(() => {
    const t = setTimeout(() => storageSet(draftKey, result ? '' : text), 400);
    return () => clearTimeout(t);
  }, [text, draftKey, result]);

  // ตัวจับเวลา
  useEffect(() => {
    if (!startedAt || result) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [startedAt, result]);

  // ยกป๊อปอัปให้อยู่เหนือคีย์บอร์ดมือถือ
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const on = () => setKb(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
    vv.addEventListener('resize', on);
    vv.addEventListener('scroll', on);
    on();
    return () => {
      vv.removeEventListener('resize', on);
      vv.removeEventListener('scroll', on);
    };
  }, []);

  // หา "คำที่กำลังพิมพ์" ตรงตำแหน่งเคอร์เซอร์
  const detect = useCallback((fromClick = false) => {
    const el = ta.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    lastSel.current = { start: s, end: e };
    setCaret(e);
    if (e !== s) {
      const sel = value.slice(s, e).trim();
      setSelWord(/^[A-Za-z][A-Za-z'-]{1,30}$/.test(sel) ? sel : null);
      setFrag(null);
      return;
    }
    const m = value.slice(0, s).match(/[A-Za-z][A-Za-z'-]*$/);
    const after = value.slice(s).match(/^[A-Za-z'-]*/)?.[0] ?? '';
    // คลิก/แตะบนคำที่พิมพ์ไว้แล้ว → แปลคำนั้น (ไม่ใช่โหมดพิมพ์)
    if (fromClick) {
      const full = ((m?.[0] ?? '') + after).replace(/^[-']+|[-']+$/g, '');
      if (/^[A-Za-z][A-Za-z'-]{1,30}$/.test(full)) {
        setSelWord(full);
        setFrag(null);
        return;
      }
    }
    setSelWord(null);
    if (m && m[0].length >= 2) setFrag({ word: m[0], start: s - m[0].length, end: s + after.length });
    else setFrag(null);
  }, []);

  // คำที่คลิก/เลือก → หาคำแปลไทย (พจนานุกรมในแอปก่อน ไม่เจอค่อยใช้แปลเครื่อง)
  useEffect(() => {
    if (!selWord) {
      setSelInfo(null);
      return;
    }
    let alive = true;
    setSelInfo({ word: selWord, head: selWord, th: '' });
    thai(selWord).then(async (r) => {
      if (!alive) return;
      if (r) return setSelInfo({ word: selWord, head: r.head, th: shortThai(r, 3) });
      const d = await define(selWord).catch(() => null);
      if (alive) setSelInfo({ word: selWord, head: selWord, th: d?.exam?.th || d?.th || 'ไม่พบคำแปล' });
    });
    return () => {
      alive = false;
    };
  }, [selWord]);

  // วิเคราะห์ไวยากรณ์จากคำด้านหน้า: คำถัดไปควรเป็นชนิดไหน รูปไหน (S+V+O, เติม s, tense, V-ing/V3)
  const hint = useMemo<Hint>(() => analyzeContext(text.slice(0, caret)), [text, caret]);
  const hintRef = useRef(hint);
  hintRef.current = hint;

  // ตัวจาง: เดาคำถัดไป (ตัวอย่างคำตอบ → รายการแนะนำ → Datamuse) แล้วดัดรูปให้ถูกไวยากรณ์
  useEffect(() => {
    if (!ghostOn || locked) {
      setGhost('');
      return;
    }
    const before = text.slice(0, caret);
    const after = text.slice(caret);
    if (after && !after.startsWith('\n')) {
      setGhost('');
      return;
    }
    const cur = before.match(/[A-Za-z][A-Za-z']*$/)?.[0] ?? '';
    const head = before.slice(0, before.length - cur.length);
    const sentenceStart = /(^|[.!?]\s+|\n\s*)$/.test(head);
    const lead = !cur && head && !/\s$/.test(head) ? ' ' : '';
    const shape = (w: string) => {
      if (cur) return w.slice(cur.length);
      return lead + (sentenceStart ? w.charAt(0).toUpperCase() + w.slice(1) : w);
    };

    const currentPara = Math.max(0, before.split(/\n\s*\n/).filter((p) => p.trim()).length - (/(^|\n)\s*$/.test(before) ? 0 : 1));
    const local = predict(corpus, before, currentPara);
    if (local) {
      setGhost(fixFirstWord(local, hint, cur.length));
      return;
    }
    // ยังพิมพ์คำไม่จบ → คำแรกจากรายการแนะนำ (จัดรูปตามไวยากรณ์แล้ว)
    const lowCur = cur.toLowerCase();
    const top = sugs.find((x) => !x.word.includes(' ') && x.word.toLowerCase().startsWith(lowCur) && x.word.length > cur.length);
    if (cur.length >= 2 && top) {
      setGhost(top.word.slice(cur.length));
      return;
    }
    // สำรองในเครื่องทันที (คลังกริยา/คำพื้นฐาน) แล้วค่อยแทนด้วยคำจาก Datamuse ถ้าเหมาะกว่า
    const fb = fallbackWord(hint, cur);
    setGhost(fb ? shape(fb) : '');
    const lc = head.toLowerCase().match(/([a-z']+)[^a-z']*$/)?.[1] ?? '';
    if (!lc && !cur) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      nextCandidates(lc, lowCur, ctl.signal)
        .then((list) => {
          for (const c of list) {
            const w = fit(c.word, hint, c.tags);
            if (w && w.startsWith(lowCur) && w !== lowCur) {
              setGhost(shape(w));
              return;
            }
          }
        })
        .catch(() => {});
    }, 180);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [text, caret, ghostOn, locked, corpus, sugs, hint]);

  // Tab = รับตัวจางทีละคำ
  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== 'Tab' || !ghost || locked) return;
    e.preventDefault();
    const el = e.currentTarget;
    const piece = ghost.match(/^\s*\S+/)?.[0] ?? '';
    const pos = el.selectionStart;
    const out = text.slice(0, pos) + piece + text.slice(pos);
    if (!startedAt) {
      setStartedAt(Date.now());
      setNow(Date.now());
    }
    setText(out);
    const c = pos + piece.length;
    requestAnimationFrame(() => {
      el.setSelectionRange(c, c);
      detect();
    });
  }

  // ดึงคำแนะนำ (debounce)
  useEffect(() => {
    if (!assist || !frag || locked) {
      setSugs([]);
      return;
    }
    const q = frag.word.toLowerCase();
    // คำจากคลังออกสอบขึ้นทันที (ไม่ต้องรอเน็ต) แล้วค่อยเติมคำจาก Datamuse
    const local = localSuggest(q);
    preload(q);
    setSugs(addThaiSync(rankByGrammar(local, q, hintRef.current)));
    const ctl = new AbortController();
    const t = setTimeout(() => {
      setLoading(true);
      suggest(q, ctl.signal)
        .then((items) => addThai(rankByGrammar(items.length ? items : local, q, hintRef.current)))
        .then((items) => {
          if (!ctl.signal.aborted) setSugs(items);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 120);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [frag?.word, assist, locked]); // eslint-disable-line react-hooks/exhaustive-deps

  function onChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    if (locked) return;
    if (!startedAt) {
      setStartedAt(Date.now());
      setNow(Date.now());
    }
    setText(e.target.value);
    requestAnimationFrame(() => detect());
  }

  /** แทรกคำแทนที่คำที่กำลังพิมพ์ (หรือที่ตำแหน่งเคอร์เซอร์ล่าสุด) */
  function insert(raw: string, opts: { replaceFrag?: boolean; trailingSpace?: boolean } = {}) {
    const el = ta.current;
    if (!el || locked) return;
    const { replaceFrag = true, trailingSpace = true } = opts;
    const v = el.value;
    const target = replaceFrag && frag ? frag : { word: '', ...lastSel.current };
    let word = raw;
    if (target.word && /^[A-Z]/.test(target.word) && /^[a-z]/.test(word)) word = word[0].toUpperCase() + word.slice(1);
    // ขึ้นต้นประโยคใหม่ → ตัวพิมพ์ใหญ่
    const before = v.slice(0, target.start);
    if (!target.word && /^[a-z]/.test(word) && (/^\s*$/.test(before) || /[.!?]\s*$/.test(before))) {
      word = word[0].toUpperCase() + word.slice(1);
    }
    const needLead = !target.word && before.length > 0 && !/\s$/.test(before) ? ' ' : '';
    const next = v.slice(target.end, target.end + 1);
    const trail = trailingSpace && !/^[\s.,!?;:]/.test(next) ? ' ' : '';
    const out = before + needLead + word + trail + v.slice(target.end);
    const caret = before.length + needLead.length + word.length + trail.length;
    if (!startedAt) {
      setStartedAt(Date.now());
      setNow(Date.now());
    }
    setText(out);
    setFrag(null);
    setSugs([]);
    setSheet(null);
    lastSel.current = { start: caret, end: caret };
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(caret, caret);
    });
  }

  const PARA_START = /^(Firstly|Secondly|The main reason|In conclusion|To sum up|Overall|Ultimately)/;

  /** แตะประโยคเริ่มต้นจากโครงเรียงความ → แทรกที่เคอร์เซอร์ (ขึ้นย่อหน้าใหม่ให้อัตโนมัติถ้าเหมาะ) */
  function insertStarter(s: string) {
    const el = ta.current;
    if (!el || locked) return;
    const v = el.value;
    const before = v.slice(0, lastSel.current.start).replace(/[ \t]+$/, '');
    const after = v.slice(lastSel.current.end);
    let sep = '';
    if (before.length && !/\n$/.test(before)) {
      sep = /[.!?]$/.test(before) && PARA_START.test(s) ? '\n\n' : ' ';
    }
    const out = before + sep + s + after;
    const caret = before.length + sep.length + s.length;
    if (!startedAt) {
      setStartedAt(Date.now());
      setNow(Date.now());
    }
    setText(out);
    setFrag(null);
    lastSel.current = { start: caret, end: caret };
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(caret, caret);
    });
  }

  /** ใส่ย่อหน้าตัวอย่างต่อท้ายเรียงความ (ขึ้นย่อหน้าใหม่ให้) */
  function appendParagraph(p: string) {
    const el = ta.current;
    if (!el || locked) return;
    const before = el.value.replace(/\s+$/, '');
    const out = before + (before ? '\n\n' : '') + p;
    if (!startedAt) {
      setStartedAt(Date.now());
      setNow(Date.now());
    }
    setText(out);
    setFrag(null);
    lastSel.current = { start: out.length, end: out.length };
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(out.length, out.length);
      el.scrollTop = el.scrollHeight;
    });
  }

  function submit() {
    if (!text.trim()) return;
    // ตรวจในเครื่องทันที ไม่ต้องรอ server แล้วค่อยบันทึกเบื้องหลัง
    const a = analyze(text, level.n);
    setResult({ ...a, saved: false });
    setSugs([]);
    storageSet(draftKey, '');
    setTimeout(() => document.getElementById('result')?.scrollIntoView({ behavior: 'smooth' }), 50);
    setSubmitting(true);
    fetch('/api/essays', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ promptId: prompt.id, content: text, durationSec: elapsed }),
    })
      .then((r) => r.json())
      .then((j) => {
        if (j.saved) {
          setResult((cur) => (cur ? { ...cur, saved: true } : cur));
          try {
            const pr = JSON.parse(sessionStorage.getItem('progress') || '{}');
            pr[prompt.id] = a.band;
            sessionStorage.setItem('progress', JSON.stringify(pr));
          } catch {}
        }
      })
      .catch(() => {})
      .finally(() => setSubmitting(false));
  }

  function restart() {
    if (text && !result && !confirm('ล้างข้อความและเริ่มใหม่?')) return;
    setText('');
    setResult(null);
    setStartedAt(null);
    setFrag(null);
    storageSet(draftKey, '');
  }

  const toggleAssist = () => {
    setAssist((a) => {
      storageSet('assist', a ? 'off' : 'on');
      return !a;
    });
  };

  const timeClass = !startedAt ? '' : left <= 60 ? 'bad' : left <= 300 ? 'warn' : '';
  const wordClass = words >= level.targetWords ? 'good' : '';
  const showSug = focused && !locked && !sheet && ((assist && sugs.length > 0) || Boolean(selWord));
  const padBottom = showSug && !wide ? 84 : undefined;

  return (
    <>
      <div className="card prompt-box">
        <span className="tag" style={{ background: level.color, color: '#fff' }}>
          ระดับ {level.n} · {level.code} {level.name}
        </span>
        <p className="prompt-en">{prompt.prompt_en}</p>
        <p className="prompt-th">{prompt.prompt_th}</p>
        <div className="speak-row" style={{ marginTop: 8 }}>
          <SpeakButton text={prompt.prompt_en} label="ฟังโจทย์" />
        </div>
        {prompt.keywords.length > 0 && level.outline !== 'none' && (
          <div className="kw">
            {prompt.keywords.map((k) => (
              <button key={k} onClick={() => setSheet({ word: k, canInsert: !locked })}>{k}</button>
            ))}
          </div>
        )}
      </div>

      <div className="statbar">
        <span className={`stat ${timeClass}`}>⏱ {startedAt ? fmt(left) : `${level.minutes}:00`}</span>
        <span className={`stat ${wordClass}`}>{words}/{level.targetWords} คำ</span>
        <span className="stat">{paras} ย่อหน้า</span>
        <span className="toggles">
          <label className="toggle">
            <input type="checkbox" checked={ghostOn} onChange={() => setGhostOn((g) => !g)} /> ตัวจาง
          </label>
          <label className="toggle">
            <input type="checkbox" checked={assist} onChange={toggleAssist} /> แนะนำคำ
          </label>
        </span>
      </div>

      <ModelHelper model={model} isUniversal={isUniversal} paragraphs={paras} examMode={level.n >= 3} locked={locked} onInsert={appendParagraph} />

      {level.outline !== 'none' && (
        <details className="card outline" open={level.outline === 'open'}>
          <summary>🧩 โครงเรียงความ 4 ย่อหน้า (แตะเพื่อใส่ประโยค)</summary>
          {OUTLINE.map((o) => (
            <div key={o.title} className="outline-step">
              <b>{o.title}</b>
              <p>{o.tip}</p>
              <div className="starters">
                {o.starters.map((s) => (
                  <button key={s} disabled={locked} onPointerDown={(e) => e.preventDefault()} onClick={() => insertStarter(s)}>
                    {s.trim()}…
                  </button>
                ))}
              </div>
            </div>
          ))}
        </details>
      )}

      <div className="editor-wrap">
        <div ref={mirror} className="editor mirror" aria-hidden style={{ paddingBottom: padBottom }}>
          {text.slice(0, caret)}
          {ghost && <span className="ghost">{ghost}</span>}
          {'\u200b'}
        </div>
        <textarea
          ref={ta}
          className="editor"
          value={text}
          onChange={onChange}
          onSelect={() => detect()}
          onKeyUp={() => detect()}
          onKeyDown={onKeyDown}
          onClick={() => detect(true)}
          onScroll={(e) => {
            if (mirror.current) mirror.current.scrollTop = e.currentTarget.scrollTop;
          }}
          onFocus={() => {
            setFocused(true);
          }}
          onBlur={() => setTimeout(() => setFocused(document.activeElement === ta.current), 150)}
          readOnly={locked}
          placeholder={ghost ? '' : 'เริ่มพิมพ์เรียงความภาษาอังกฤษที่นี่… (นาฬิกาจะเริ่มเดินเมื่อพิมพ์ตัวแรก)'}
          autoCapitalize="sentences"
          autoCorrect="off"
          spellCheck
          lang="en"
          style={{ paddingBottom: padBottom }}
        />
      </div>
      {(ghostOn || assist) && !locked && text.trim() && !selWord && (
        <div className="grammar-hint">
          🧩 คำถัดไป: <b>{hint.label}</b>
          {hint.tense === 'past' && <span className="tag" style={{ marginLeft: 6 }}>อดีต</span>}
          <div>{hint.th}</div>
        </div>
      )}
      {ghostOn && !locked && (
        <p className="muted" style={{ fontSize: 12, margin: '6px 2px 0' }}>
          ตัวจาง = คำที่น่าจะเขียนต่อ ลองพิมพ์ตามเอง · บนคอมกด <kbd>Tab</kbd> เพื่อรับทีละคำ
        </p>
      )}

      {timeUp && !result && (
        <p style={{ color: 'var(--bad)', fontWeight: 600 }}>
          ⏰ หมดเวลา! {level.lockOnTimeUp ? 'ระบบล็อกการพิมพ์แล้ว (เหมือนสนามสอบ) กดส่งเพื่อตรวจ' : 'ยังพิมพ์ต่อได้ แต่สนามจริงจะตัดทันที'}
        </p>
      )}

      <div className="actions">
        <button className="btn ghost" onClick={restart}>เริ่มใหม่</button>
        {words >= 3 && <SpeakButton text={text} label="ฟังที่ฉันเขียน" className="btn ghost speak-big" />}
        {!result && (
          <button className="btn" onClick={submit} disabled={words < 5}>
            ส่งและตรวจ
          </button>
        )}
      </div>

      {result && <ResultCard r={result} saving={submitting} />}

      {showSug && (
        <div className={`suggest ${wide ? 'side' : 'strip'}`} style={wide ? undefined : { bottom: kb }} onPointerDown={(e) => e.preventDefault()}>
          <div className="suggest-head">
            {selWord ? (
              <span>คำที่คลิก — แตะเพื่อดูรายละเอียด</span>
            ) : (
              <>
                <span>คำแนะนำสำหรับ “{frag?.word}” (แปลไทย: LEXiTRON)</span>
                {loading && <span>· กำลังค้น…</span>}
                <span style={{ marginLeft: 'auto' }}>แตะคำ = ดูความหมาย · ใส่ = แทรกทันที</span>
              </>
            )}
          </div>
          {selWord ? (
            <div className="sug-row sel-row">
              <button className="sug-main" onClick={() => setSheet({ word: selInfo?.head ?? selWord, canInsert: false })}>
                <b>{selWord}</b>
                {selInfo && selInfo.head !== selWord.toLowerCase() && <span className="pos">({selInfo.head})</span>}
                <span className="th">{selInfo?.th || 'กำลังแปล…'}</span>
              </button>
              <SpeakButton text={selWord} label="" className="sug-ins speak-ins" title="ฟังเสียง" />
              <button className="sug-ins" onClick={() => setSheet({ word: selInfo?.head ?? selWord, canInsert: false })}>รายละเอียด</button>
            </div>
          ) : (
            sugs.map((s) => (
              <div key={s.word} className="sug-row">
                <button className="sug-main" onClick={() => setSheet({ word: s.word, canInsert: true })}>
                  <b>{s.word}</b>
                  {s.pos && <span className="pos">{s.pos}</span>}
                  {s.tag === 'exam' && <span className="tag exam">ออกสอบ</span>}
                  {s.tag === 'linking' && <span className="tag exam">คำเชื่อม</span>}
                  {(s.th || s.note) && <span className="th">{s.note}{s.th}</span>}
                  {s.short && !s.th && <span className="def">{s.short}</span>}
                </button>
                <button className="sug-ins" onClick={() => insert(s.word)}>ใส่</button>
              </div>
            ))
          )}
        </div>
      )}

      {sheet && (
        <WordSheet
          word={sheet.word}
          canInsert={sheet.canInsert && !locked}
          onInsert={(w) => insert(w, { replaceFrag: Boolean(frag) && sheet.canInsert })}
          onClose={() => setSheet(null)}
        />
      )}
    </>
  );
}

function ResultCard({ r, saving }: { r: Analysis & { saved: boolean }; saving: boolean }) {
  return (
    <div id="result" className="card result">
      <div className="band">
        <div className="band-big">{r.band}</div>
        <div>
          <b>ประเมินคร่าว ๆ จากโครงสร้าง</b>
          <div className="muted" style={{ fontSize: 13 }}>
            {r.points}/{r.maxPoints} จุดตรวจ · ไม่ใช่คะแนนจริงของ Edusynch (ไม่ได้ตรวจไวยากรณ์ละเอียด)
          </div>
          <div className="muted" style={{ fontSize: 13 }}>{r.saved ? '✓ บันทึกแล้ว' : saving ? 'กำลังบันทึก…' : 'ยังไม่ได้บันทึก (ไม่มีฐานข้อมูล/ออฟไลน์)'}</div>
        </div>
      </div>
      <ul className="checks">
        {r.checks.map((c) => (
          <li key={c.label}>
            <span className="ic" style={{ background: c.ok ? 'var(--accent)' : 'var(--warn)' }}>{c.ok ? '✓' : '!'}</span>
            <span>
              {c.label}
              {!c.ok && <span className="tip">{c.tip}</span>}
            </span>
          </li>
        ))}
      </ul>
      {r.linking.length > 0 && (
        <p className="muted" style={{ fontSize: 13 }}>คำเชื่อมที่ใช้: {r.linking.join(', ')}</p>
      )}
      {r.advanced.length > 0 && (
        <p className="muted" style={{ fontSize: 13 }}>คำศัพท์ระดับสูง: {r.advanced.join(', ')}</p>
      )}
    </div>
  );
}

const POS_TAG: Record<string, string> = { noun: 'n', verb: 'v', adj: 'adj', adjective: 'adj', adv: 'adv', adverb: 'adv' };

/** เรียงคำแนะนำ: คำที่เข้ากับไวยากรณ์ตำแหน่งนี้ขึ้นก่อน และดัดรูปกริยาให้ถูก (go → goes/went/going) */
function rankByGrammar(items: Suggestion[], q: string, hint: Hint): Suggestion[] {
  const seen = new Set<string>();
  const scored = items.map((s, i) => {
    if (s.word.includes(' ') || s.tag === 'linking' || s.tag === 'opinion') return { s, score: 1, i };
    const tag = s.pos ? POS_TAG[s.pos] : undefined;
    const fitted = fit(s.word, hint, tag ? [tag] : undefined);
    if (fitted && fitted.toLowerCase().startsWith(q.toLowerCase())) {
      const word = /^[A-Z]/.test(s.word) ? fitted.charAt(0).toUpperCase() + fitted.slice(1) : fitted;
      const note = word.toLowerCase() !== s.word.toLowerCase() ? `${s.word} → ${word} · ` : undefined;
      const rank = hint.want.indexOf((tag ?? 'n') as Hint['want'][number]);
      return { s: { ...s, word, note, th: word.toLowerCase() !== s.word.toLowerCase() ? undefined : s.th }, score: rank < 0 ? 0.9 : rank * 0.1, i };
    }
    return { s, score: 2, i };
  });
  return scored
    .sort((a, b) => a.score - b.score || a.i - b.i)
    .map((x) => x.s)
    .filter((x) => (seen.has(x.word.toLowerCase()) ? false : (seen.add(x.word.toLowerCase()), true)));
}

const POS_SHORT: Record<string, string> = { noun: 'n', verb: 'v', adj: 'adj', adjective: 'adj', adv: 'adv', adverb: 'adv' };

/** เติมคำแปลไทยให้รายการแนะนำ (คำในคลังออกสอบมีไทยอยู่แล้ว) */
function addThaiSync(items: Suggestion[]): Suggestion[] {
  return items.map((s) => {
    if (s.tag) return { ...s, th: s.th ?? s.short };
    const r = thaiSync(s.word, s.pos ? POS_SHORT[s.pos] : undefined);
    return r ? { ...s, th: shortThai(r) } : s;
  });
}
async function addThai(items: Suggestion[]): Promise<Suggestion[]> {
  await Promise.all(items.map((s) => (s.tag ? null : thai(s.word))));
  return addThaiSync(items);
}
