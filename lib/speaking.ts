import base from '@/data/speaking.json';
import prep from '@/data/speaking-prep.json';
import type { SpeakItem } from '@/components/SpeakingPractice';

export const PREP = prep;
export const TYPE_LABEL: Record<string, string> = Object.fromEntries(prep.templates.map((t) => [t.id, t.name]));
const OPENER: Record<string, string> = Object.fromEntries(prep.templates.map((t) => [t.id, t.open]));

export const EXAM: SpeakItem[] = base;
export const SAMPLES: SpeakItem[] = prep.samples.map((s) => ({
  id: s.id,
  q: s.q,
  th: s.th,
  answer: s.answer,
  answerTh: s.answerTh,
  cat: `${String(s.no).padStart(2, '0')} · ${TYPE_LABEL[s.type] ?? s.type}`,
  style: 'prep' as const,
  opener: OPENER[s.type],
  keys: s.keys,
  vocab: s.vocab,
  sides: (s as { sides?: SpeakItem['sides'] }).sides,
}));
export const ALL: SpeakItem[] = [...EXAM, ...SAMPLES];
export const ROUND = (base[0] as { round?: string } | undefined)?.round ?? '';
