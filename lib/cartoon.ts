// แปลงประโยค → "ฉากการ์ตูน" (ฉากหลัง + ตัวละคร + ท่าทาง + ของในมือ) ทำงานในเครื่อง ไม่ใช้ AI
import type { Scene } from './pictures';

export type Bg = 'classroom' | 'canteen' | 'home' | 'rural' | 'city' | 'park' | 'office' | 'library' | 'hospital' | 'shop';
export type Who = 'me' | 'kid' | 'kid2' | 'teacher' | 'parent' | 'friend' | 'elder' | 'worker';
export type Pose = 'stand' | 'walk' | 'raise' | 'give' | 'take' | 'cheer' | 'sad' | 'think' | 'study' | 'talk';
export type Mood = 'happy' | 'sad' | 'worried' | 'neutral' | 'excited';
export type Prop = 'tray' | 'book' | 'phone' | 'laptop' | 'money' | 'apple' | 'ball' | 'paper' | 'heart' | null;

export type Actor = { who: Who; pose: Pose; mood: Mood; prop: Prop; x: number; flip?: boolean };
export type Cartoon = { bg: Bg; actors: Actor[]; bubble: string[]; bubbleNo: boolean; give: boolean; board: string };

const BG: [Bg, RegExp][] = [
  ['rural', /\b(rural|village|countryside|farm\w*|a long way|travel\w*|journey|walk\w*)\b/i],
  ['city', /\b(city|cities|traffic|cars?|bus(es)?|pollution|urban|transport\w*)\b/i],
  ['hospital', /\b(hospital|doctor|ill|illness|disease|sick|medicine|obes\w*)\b/i],
  ['canteen', /\b(food|meals?|lunch|breakfast|dinner|eat\w*|ate|cook\w*|restaurant|canteen|hungry|snack\w*|junk food|vegetables?|fruits?)\b/i],
  ['park', /\b(outdoors?|park|nature|trees?|environment\w*|exercis\w*|sports?|physical|play\w*|break)\b/i],
  ['library', /\b(books?|read\w*|library|textbooks?|novel)\b/i],
  ['office', /\b(jobs?|careers?|work\w*|compan\w*|business|computers?|technolog\w*|online|internet|digital|devices?|phones?|smartphones?|laptops?)\b/i],
  ['shop', /\b(money|cost\w*|buy\w*|shop\w*|price\w*|expensive|cheap|afford|spend\w*)\b/i],
  ['home', /\b(home|house|famil\w*|parents?|mother|father|brother|sister)\b/i],
  ['classroom', /\b(class\w*|school\w*|teachers?|lessons?|homework|exams?|students?|learn\w*|stud(y|ies|ying)|subjects?|universit\w*)\b/i],
];

const PROP: [Prop, RegExp][] = [
  ['tray', /🍱|🍳|🍟|👩‍🍳|🍔/],
  ['apple', /🍎|🥦/],
  ['book', /📚|📖|📒|🗂️|🎓/],
  ['paper', /📝/],
  ['phone', /📱|📲/],
  ['laptop', /💻|🤖|🎮|🎬/],
  ['money', /💰|🐷|💎|📈/],
  ['ball', /🏃|💪/],
  ['heart', /🫶|🙌|😊/],
];

const SAD = /\b(hungry|stress\w*|sad|embarrass\w*|difficult|problems?|tired|lonely|bored|afraid|worr\w*|bad|hard|empty|lack\w*|poor|low-income|sick|ill)\b/i;
const HAPPY = /\b(happy|enjoy\w*|fun|better|improve\w*|healthy|valuable|great|benefit\w*|confiden\w*|love|relax\w*|energy|success\w*)\b/i;

function propsOf(s: Scene) {
  const out: { prop: Prop; e: string; i: number; no: boolean }[] = [];
  s.pics.forEach((p, k) => {
    const hit = PROP.find(([, re]) => re.test(p.e));
    if (hit) out.push({ prop: hit[0], e: p.e, i: k, no: s.no.includes(k) });
  });
  return out;
}

function whoOf(s: Scene): Who[] {
  const t = s.en.toLowerCase();
  const out: Who[] = [];
  const add = (w: Who) => !out.includes(w) && out.push(w);
  if (/\b(i|my|me|personally)\b/.test(t)) add('me');
  if (/\bteachers?\b|\binstructor|\btutor/.test(t)) add('teacher');
  if (/\b(parents?|mother|father|famil\w*)\b/.test(t)) add('parent');
  if (/\b(students?|children|child|kids?|pupils?|learners?|classmates?)\b/.test(t)) add('kid');
  if (/\b(friends?|classmates?|together|team\w*|groups?|each other|everyone|people|others)\b/.test(t)) {
    add(out.includes('kid') ? 'kid2' : 'friend');
  }
  if (/\b(elderly|old people|grandparent\w*)\b/.test(t)) add('elder');
  if (/\b(workers?|employ\w*|staff|chef|doctor)\b/.test(t)) add('worker');
  if (!out.length) add('me');
  return out.slice(0, 3);
}

export function cartoonOf(s: Scene, prevBg?: Bg): Cartoon {
  const t = s.en;
  const bg = BG.find(([, re]) => re.test(t))?.[0] ?? prevBg ?? 'classroom';
  let who = whoOf(s);
  const props = propsOf(s);
  const mood: Mood = SAD.test(t) && !/\b(reduce|prevent|avoid|solve|help)\w*/i.test(t) ? 'sad' : HAPPY.test(t) ? 'happy' : 'neutral';

  // ของที่ถูกปฏิเสธ (without / not / no …) ไม่ถือในมือ → ไปอยู่ในฟองความคิด พร้อม ✕
  const neg = props.filter((p) => p.no);
  const held = props.filter((p) => !p.no);
  const give = s.act === 'give' && who.length >= 1;
  if (give && who.length === 1) who = [who[0] === 'me' ? 'me' : 'teacher', 'kid'];
  if ((s.act === 'together' || s.act === 'versus') && who.length === 1) who = [who[0], 'friend'];

  const n = who.length;
  const xs = n === 1 ? [320] : n === 2 ? [215, 425] : [140, 320, 500];

  const actors: Actor[] = who.map((w, k) => {
    let pose: Pose = 'stand';
    let m: Mood = mood;
    const first = k === 0;
    switch (s.act) {
      case 'move': pose = first ? 'walk' : 'stand'; break;
      case 'give': pose = first ? 'give' : 'take'; m = k > 0 ? 'happy' : 'neutral'; break;
      case 'grow': pose = 'cheer'; m = 'excited'; break;
      case 'shrink': pose = first ? 'talk' : 'stand'; break;
      case 'versus': pose = 'think'; m = 'neutral'; break;
      case 'together': pose = 'cheer'; m = 'happy'; break;
      case 'think': pose = first ? 'think' : 'stand'; break;
      default: pose = first ? (w === 'teacher' ? 'talk' : 'raise') : 'stand';
    }
    if (mood === 'sad' && s.act !== 'give' && s.act !== 'grow') { pose = pose === 'walk' ? 'walk' : 'sad'; m = 'sad'; }
    if (bg === 'library' && pose === 'stand') pose = 'study';
    // ของในมือ: คนแรกถือชิ้นแรก (ถ้าให้ของ ชิ้นนั้นจะลอยไปหาคนที่สอง)
    const prop = held[k]?.prop ?? (k === 0 ? held[0]?.prop ?? null : null);
    return { who: w, pose, mood: m, prop, x: xs[k], flip: n > 1 && k === n - 1 };
  });

  const bubble = neg.length ? neg.map((p) => p.e) : s.act === 'think' || s.act === 'versus' ? s.pics.slice(0, 2).map((p) => p.e) : [];
  const board = (s.pics[0]?.word || s.keys[0] || '').slice(0, 14);
  return { bg, actors, bubble, bubbleNo: neg.length > 0, give, board };
}
