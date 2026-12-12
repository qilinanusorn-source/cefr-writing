import data from '@/data/exam-vocab.json';

export type ExamWord = { w: string; th: string; pos: string; tag: string; syn?: string; note?: string };

export const EXAM_VOCAB = data as ExamWord[];

export function findExamWord(word: string) {
  const w = word.toLowerCase();
  return EXAM_VOCAB.find((v) => v.w.toLowerCase() === w) ?? null;
}

export function matchExamPrefix(prefix: string, limit = 4) {
  const p = prefix.toLowerCase();
  return EXAM_VOCAB.filter((v) => v.w.toLowerCase().startsWith(p)).slice(0, limit);
}
