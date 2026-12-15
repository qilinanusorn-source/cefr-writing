// ดึงข้อมูลคำศัพท์จาก API ภายนอก — ใช้ได้ทั้งในเบราว์เซอร์ (เรียกตรง ประหยัด Vercel) และฝั่ง server (สำรอง)
import { findExamWord, matchExamPrefix, type ExamWord } from './vocab';

export type Suggestion = { word: string; pos?: string; short?: string; tag?: string; th?: string; note?: string };

export type WordDetail = {
  word: string;
  phonetic?: string;
  audio?: string;
  th?: string;
  exam?: ExamWord | null;
  meanings: { pos: string; defs: { d: string; ex?: string }[]; synonyms: string[]; antonyms: string[] }[];
  related: string[];
  sources: string[];
  found: boolean;
};

const DM = 'https://api.datamuse.com/words';
const POS: Record<string, string> = { n: 'noun', v: 'verb', adj: 'adj', adv: 'adv' };
const POS_LONG: Record<string, string> = { n: 'noun', v: 'verb', adj: 'adjective', adv: 'adverb' };
const uniq = (a: string[]) => [...new Set(a.filter(Boolean))];

type DmWord = { word: string; tags?: string[]; defs?: string[] };

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const r = await fetch(url, { signal });
  if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { status: r.status });
  return (await r.json()) as T;
}

export function localSuggest(q: string): Suggestion[] {
  return matchExamPrefix(q, 4).map((v) => ({ word: v.w, pos: v.pos, short: v.syn ? `${v.th} · = ${v.syn}` : v.th, tag: v.tag }));
}

export async function remoteSuggest(q: string, signal?: AbortSignal): Promise<Suggestion[]> {
  const data = await getJson<DmWord[]>(`${DM}?sp=${encodeURIComponent(q.toLowerCase())}*&md=dpf&max=14`, signal);
  return data
    .filter((d) => /^[a-z][a-z'-]*$/.test(d.word))
    .map((d) => {
      const tag = d.tags?.find((t) => t in POS);
      const def = d.defs?.[0]?.split('\t');
      return { word: d.word, pos: tag ? POS[tag] : def?.[0] ? POS[def[0]] : undefined, short: def?.[1] };
    });
}

export function mergeSuggest(local: Suggestion[], remote: Suggestion[]) {
  const seen = new Set(local.map((l) => l.word.toLowerCase()));
  return [...local, ...remote.filter((r) => !seen.has(r.word))].slice(0, 8);
}

export type Candidate = { word: string; tags?: string[] };

/** คำที่มักตามหลังคำก่อนหน้า พร้อมชนิดคำ (md=p) เพื่อนำไปกรองตามไวยากรณ์ */
export async function nextCandidates(lc: string, frag: string, signal?: AbortSignal): Promise<Candidate[]> {
  const p = new URLSearchParams({ max: '40', md: 'p', sp: frag ? `${frag}*` : '*' });
  if (lc) p.set('lc', lc);
  const data = await getJson<Candidate[]>(`${DM}?${p}`, signal);
  return data.filter((d) => /^[a-z][a-z'-]*$/.test(d.word) && d.word !== frag).map((d) => ({ word: d.word, tags: d.tags }));
}

type DictEntry = {
  phonetic?: string;
  phonetics?: { text?: string; audio?: string }[];
  meanings?: {
    partOfSpeech: string;
    definitions: { definition: string; example?: string; synonyms?: string[]; antonyms?: string[] }[];
    synonyms?: string[];
    antonyms?: string[];
  }[];
  sourceUrls?: string[];
};

export async function buildDetail(raw: string, opts: { mymemoryEmail?: string; signal?: AbortSignal } = {}): Promise<WordDetail> {
  const word = raw.toLowerCase();
  const { signal } = opts;
  const email = opts.mymemoryEmail ? `&de=${encodeURIComponent(opts.mymemoryEmail)}` : '';
  const [dict, th, rel] = await Promise.allSettled([
    word.includes(' ')
      ? Promise.resolve([] as DictEntry[])
      : getJson<DictEntry[]>(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, signal).catch((e) => {
          if (e?.status === 404) return [] as DictEntry[];
          throw e;
        }),
    getJson<{ responseData?: { translatedText?: string } }>(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=en|th${email || (process.env.NEXT_PUBLIC_MYMEMORY_EMAIL ? `&de=${encodeURIComponent(process.env.NEXT_PUBLIC_MYMEMORY_EMAIL)}` : '')}`,
      signal,
    ),
    getJson<DmWord[]>(`${DM}?ml=${encodeURIComponent(word)}&max=10`, signal),
  ]);

  // เน็ตใช้ไม่ได้ทั้งหมด (เช่นถูกบล็อก CORS) → ให้ผู้เรียกไปใช้เส้นทางสำรอง
  if (dict.status === 'rejected' && th.status === 'rejected' && rel.status === 'rejected') throw dict.reason;

  const thText = th.status === 'fulfilled' ? th.value.responseData?.translatedText?.trim() : undefined;
  const d: WordDetail = {
    word,
    th: thText && !/MYMEMORY WARNING|INVALID/i.test(thText) ? thText : undefined,
    exam: findExamWord(word),
    meanings: [],
    related: rel.status === 'fulfilled' ? rel.value.map((x) => x.word).filter((w) => w !== word).slice(0, 10) : [],
    sources: [],
    found: false,
  };

  for (const e of dict.status === 'fulfilled' ? dict.value : []) {
    d.phonetic ||= e.phonetic || e.phonetics?.find((p) => p.text)?.text;
    const audio = e.phonetics?.find((p) => p.audio)?.audio;
    if (audio && !d.audio) d.audio = audio.startsWith('//') ? `https:${audio}` : audio;
    d.sources.push(...(e.sourceUrls ?? []));
    for (const m of e.meanings ?? []) {
      let slot = d.meanings.find((x) => x.pos === m.partOfSpeech);
      if (!slot) d.meanings.push((slot = { pos: m.partOfSpeech, defs: [], synonyms: [], antonyms: [] }));
      for (const x of m.definitions) {
        if (slot.defs.length < 4) slot.defs.push({ d: x.definition, ex: x.example });
        slot.synonyms.push(...(x.synonyms ?? []));
        slot.antonyms.push(...(x.antonyms ?? []));
      }
      slot.synonyms = uniq([...slot.synonyms, ...(m.synonyms ?? [])]).slice(0, 10);
      slot.antonyms = uniq([...slot.antonyms, ...(m.antonyms ?? [])]).slice(0, 8);
    }
  }

  if (!d.meanings.length) {
    const w = await getJson<DmWord[]>(`${DM}?sp=${encodeURIComponent(word)}&md=d&max=1`, signal).catch(() => []);
    for (const rawDef of (w[0]?.defs ?? []).slice(0, 5)) {
      const [p, text] = rawDef.split('\t');
      const pos = POS_LONG[p] ?? 'other';
      let slot = d.meanings.find((x) => x.pos === pos);
      if (!slot) d.meanings.push((slot = { pos, defs: [], synonyms: [], antonyms: [] }));
      slot.defs.push({ d: text });
    }
  }

  d.sources = uniq(d.sources).slice(0, 2);
  d.found = d.meanings.length > 0 || Boolean(d.exam) || Boolean(d.th);
  return d;
}

/** แปลข้อความ (คำ/วลี/ประโยค) อังกฤษ → ไทย ด้วย MyMemory (API ภายนอกฟรี) */
export async function translateText(text: string, opts: { mymemoryEmail?: string; signal?: AbortSignal } = {}): Promise<string> {
  const q = text.replace(/\s+/g, ' ').trim().slice(0, 500);
  const email = opts.mymemoryEmail ? `&de=${encodeURIComponent(opts.mymemoryEmail)}` : '';
  const j = await getJson<{ responseData?: { translatedText?: string }; responseStatus?: number }>(
    `https://api.mymemory.translated.net/get?q=${encodeURIComponent(q)}&langpair=en|th${email}`,
    opts.signal,
  );
  const t = j.responseData?.translatedText?.trim();
  if (!t || /MYMEMORY WARNING|INVALID|QUERY LENGTH/i.test(t)) throw new Error('translate failed');
  return t;
}
