// แปลงประโยคเป็น "ภาพ" (อีโมจิ) เพื่อช่วยจำ — ทำงานในเครื่อง ฟรี ไม่ต้องใช้ AI
// ลำดับสำคัญ: คำที่เจาะจงกว่าอยู่ก่อน

const PICS: [RegExp, string][] = [
  // อาหาร / สุขภาพ
  [/\bbreakfast/, '🍳'], [/\blunch|meals?\b|\bfood|\beat(s|ing)?\b|\bate\b/, '🍱'], [/\bhungry|empty stomach/, '😫'],
  [/vegetable/, '🥦'], [/\bfruit/, '🍎'], [/obes|overweight|\bweight/, '🍔'], [/junk food|fast food|snack/, '🍟'],
  [/\bcook/, '👩‍🍳'], [/\bdrink|water\b/, '💧'], [/\bsugar|sweet/, '🍬'],
  [/\bhealth|healthy|fit\b|fitness/, '💪'], [/exercis|\bsport|\bphysical|\bpe\b|\brun(ning)?\b/, '🏃'],
  [/hospital|doctor|\bill\b|illness|disease|sick/, '🏥'], [/\bbox|capsule|package/, '📦'], [/news|newspaper/, '📰'], [/photo|camera|picture/, '📷'], [/\bsleep|\btired/, '😴'], [/stress|anxi|pressure|worr/, '😰'],
  [/relax|rest\b|recharge|calm/, '😌'], [/happ|enjoy|fun\b/, '😊'], [/embarrass|ashamed/, '😳'], [/\bsad|lonely|alone/, '😔'],
  // เรียน
  [/homework|assignment/, '📒'], [/\bexams?\b|examination|\btests?\b|grades?\b|score/, '📝'], [/university|college|graduat|degree/, '🎓'],
  [/teacher|tutor|instructor/, '👩‍🏫'], [/student|pupil|learner/, '🧑‍🎓'], [/\bchild|\bkids?\b|children|young people/, '🧒'],
  [/school|class(room)?\b|lesson/, '🏫'], [/\bbook|textbook|read(ing)?\b|library/, '📚'],
  [/concentrat|attention|focus/, '🎯'], [/\blearn|\bstud(y|ies|ying)|knowledge|educat/, '📖'],
  [/memor|remember|brain|\bthink|critical/, '🧠'], [/idea|creativ|imagin|innovat/, '💡'], [/\bart\b|draw|paint/, '🎨'],
  [/music|song|instrument|sing/, '🎵'], [/language|english|vocabular|speak/, '🗣️'], [/skill|practical|hands-on/, '🛠️'],
  [/experience|real[- ]life|real world/, '🌟'], [/subject|course|curriculum/, '🗂️'], [/research|science|experiment/, '🔬'],
  // คน / สังคม
  [/famil|parent|mother|father/, '👨‍👩‍👧'], [/friend|classmate|peer/, '👫'], [/team|group|together|cooperat|collaborat/, '🤝'],
  [/communicat|talk|discuss|conversation|social/, '💬'], [/elderly|old people|grandparent/, '👵'],
  [/equal|fair|same\b/, '⚖️'], [/low-income|poor|poverty/, '🏚️'], [/rich|wealth/, '💎'],
  [/communit|neighbo|society|people\b|public/, '🏘️'], [/volunteer|help(s|ing)?\b|support|kind/, '🙌'],
  [/countr|nation|world|global|international/, '🌏'], [/culture|tradition/, '🎎'], [/belong|connect/, '🫶'],
  [/confiden|brave|courage/, '🦁'], [/responsib|disciplin|rule|strict/, '📏'], [/independen|freedom|choose|choice/, '🕊️'],
  [/safe|secur|protect/, '🛡️'], [/danger|risk|harm|violen/, '⚠️'], [/crime|police|law\b/, '🚓'],
  // เงิน / งาน
  [/money|cost|expens|cheap|price|afford|\bpa(y|id)\b(?! attention)/, '💰'], [/save|saving/, '🐷'], [/invest|econom|benefit|profit|valuable/, '📈'],
  [/\bjob|career|work(s|ing|place)?\b|employ|compan|business/, '💼'], [/shop|buy|market|store/, '🛒'],
  // เทคโนโลยี
  [/smartphone|phone|mobile/, '📱'], [/computer|laptop|technolog|digital|device|online|internet|website/, '💻'],
  [/social media|post\b|followers?/, '📲'], [/video|movie|film|tv\b|television/, '🎬'], [/game/, '🎮'], [/\bai\b|robot|artificial/, '🤖'],
  // สิ่งแวดล้อม / สถานที่
  [/environment|nature|green|tree|forest|plant/, '🌳'], [/climate|pollut|air\b|global warming/, '🌫️'], [/plastic|recycl|waste|rubbish|trash/, '♻️'],
  [/energy|electric|power\b/, '⚡'], [/rural|village|countryside|farm/, '🏡'], [/city|urban|town/, '🏙️'],
  [/travel|trip|journey|abroad|touris/, '✈️'], [/a long way|walk|distance/, '🚶'], [/car\b|traffic|bus\b|transport|road/, '🚌'],
  [/home\b|house/, '🏠'], [/outdoor|outside|park/, '🌤️'], [/vacation|holiday|summer|weekend/, '🏖️'], [/animal|pet|dog|cat\b/, '🐶'],
  // เวลา / อื่น ๆ
  [/time|schedule|daily|every day|hour|minute|break\b/, '⏰'], [/future|long run|later|tomorrow/, '🔮'], [/past|history|ago/, '🏛️'],
  [/problem|issue|difficult|challenge/, '❗'], [/solution|solve|fix|improve|better/, '✅'], [/change|replace|new\b/, '🔄'],
  [/grow|develop|progress/, '🌱'],
];

/** ความหมายของภาพ (ภาษาไทย) — ใช้กำกับใต้ภาพ แม่นกว่าเปิดพจนานุกรม */
export const PIC_TH: Record<string, string> = {
  '🍳': 'อาหารเช้า / ทำอาหาร', '🍱': 'อาหาร / มื้ออาหาร', '😫': 'หิว', '🥦': 'ผัก', '🍎': 'ผลไม้', '🍔': 'โรคอ้วน / น้ำหนัก', '🍟': 'อาหารขยะ',
  '👩‍🍳': 'ทำอาหาร', '💧': 'น้ำ / เครื่องดื่ม', '🍬': 'ของหวาน', '💪': 'สุขภาพ', '🏃': 'ออกกำลังกาย', '🏥': 'โรงพยาบาล / ป่วย', '📦': 'กล่อง',
  '📰': 'ข่าว', '📷': 'รูปภาพ', '😴': 'นอน / เหนื่อย', '😰': 'ความเครียด', '😌': 'ผ่อนคลาย', '😊': 'มีความสุข', '😳': 'อับอาย', '😔': 'เศร้า / โดดเดี่ยว',
  '📒': 'การบ้าน', '📝': 'สอบ / คะแนน', '🎓': 'มหาวิทยาลัย', '👩‍🏫': 'ครู', '🧑‍🎓': 'นักเรียน', '🧒': 'เด็ก', '🏫': 'โรงเรียน / ห้องเรียน', '📚': 'หนังสือ / อ่าน',
  '🎯': 'สมาธิ / จดจ่อ', '📖': 'เรียนรู้', '🧠': 'ความคิด / ความจำ', '💡': 'ไอเดีย / ความคิดสร้างสรรค์', '🎨': 'ศิลปะ', '🎵': 'ดนตรี', '🗣️': 'ภาษา / การพูด',
  '🛠️': 'ทักษะ', '🌟': 'ประสบการณ์', '🗂️': 'วิชาเรียน', '🔬': 'วิทยาศาสตร์', '👨‍👩‍👧': 'ครอบครัว / พ่อแม่', '👫': 'เพื่อน', '🤝': 'ทำงานร่วมกัน', '💬': 'การสื่อสาร',
  '👵': 'ผู้สูงอายุ', '⚖️': 'ความเท่าเทียม', '🏚️': 'ยากจน / รายได้น้อย', '💎': 'ร่ำรวย', '🏘️': 'ชุมชน / สังคม', '🙌': 'ช่วยเหลือ', '🌏': 'โลก / ประเทศ', '🎎': 'วัฒนธรรม',
  '🫶': 'ความผูกพัน', '🦁': 'ความมั่นใจ', '📏': 'กฎ / ความรับผิดชอบ', '🕊️': 'อิสระ / การเลือก', '🛡️': 'ปลอดภัย', '⚠️': 'อันตราย', '🚓': 'อาชญากรรม / กฎหมาย',
  '💰': 'เงิน / ค่าใช้จ่าย', '🐷': 'ประหยัด / ออม', '📈': 'ประโยชน์ / คุ้มค่า', '💼': 'งาน / อาชีพ', '🛒': 'ซื้อของ', '📱': 'โทรศัพท์', '💻': 'เทคโนโลยี / ออนไลน์',
  '📲': 'โซเชียลมีเดีย', '🎬': 'วิดีโอ / ภาพยนตร์', '🎮': 'เกม', '🤖': 'AI / หุ่นยนต์', '🌳': 'ธรรมชาติ / สิ่งแวดล้อม', '🌫️': 'มลพิษ / ภูมิอากาศ', '♻️': 'ขยะ / รีไซเคิล',
  '⚡': 'พลังงาน', '🏡': 'ชนบท', '🏙️': 'เมือง', '✈️': 'เดินทาง', '🚶': 'เดิน / ระยะทาง', '🚌': 'การเดินทาง / รถ', '🏠': 'บ้าน', '🌤️': 'กลางแจ้ง', '🏖️': 'วันหยุด',
  '🐶': 'สัตว์เลี้ยง', '⏰': 'เวลา', '🔮': 'อนาคต', '🏛️': 'อดีต / ประวัติศาสตร์', '❗': 'ปัญหา', '✅': 'แก้ไข / ดีขึ้น', '🔄': 'เปลี่ยนแปลง', '🌱': 'พัฒนา / เติบโต',
};

/** ตัวเชื่อม = "ป้ายบอกทาง" ของเรียงความ จำลำดับได้ด้วยภาพ */
const CUES: [RegExp, string, string][] = [
  [/^(in my opinion|personally|i (strongly )?(believe|think)|if i had to choose|if i could|i would prefer|i prefer)/i, '💭', 'จุดยืน'],
  [/^(firstly|first(ly)?,|to begin with|the main reason|one (major )?(reason|advantage))/i, '1️⃣', 'เหตุผลที่ 1'],
  [/^(secondly|second,|another|the second)/i, '2️⃣', 'เหตุผลที่ 2'],
  [/^(thirdly|finally,|lastly)/i, '3️⃣', 'เหตุผลที่ 3'],
  [/^(for example|for instance|such as|i remember)/i, '🔍', 'ตัวอย่าง'],
  [/^(moreover|in addition|furthermore|also|it also|besides)/i, '➕', 'เพิ่มเติม'],
  [/^(however|although|on the other hand|but|even though|while)/i, '🔄', 'มุมกลับ'],
  [/^(this is because|because|this means|as a result|therefore|so)/i, '➡️', 'อธิบาย'],
  [/^(in conclusion|overall|to sum up|in short|to conclude)/i, '🏁', 'สรุป'],
];

export type Pic = { e: string; i: number; word: string };
/** ท่าทางของฉาก (เลือกจากกริยา/คำเชื่อมในประโยค) → ใช้เลือกแอนิเมชัน 2D */
export type Act = 'move' | 'give' | 'grow' | 'shrink' | 'versus' | 'together' | 'think' | 'link';
export type Scene = { en: string; para: number; label: string; cue: string; cueTh: string; pics: Pic[]; keys: string[]; act: Act; verb: string; no: number[] };

const ACTS: [Act, RegExp, string][] = [
  ['versus', /\b(however|although|but|while|whereas|instead|rather than|compared|than|on the other hand|even though)\b/i, 'เทียบ / มุมกลับ'],
  ['together', /\b(together|teamwork|team|in groups?|with each other|cooperat\w*|collaborat\w*|share|join)\b/i, 'ร่วมกัน'],
  ['move', /\b(travel\w*|go(es)?|went|walk\w*|move\w*|come|came|arrive\w*|a long way|journey|visit\w*)\b/i, 'เดินทาง / ไป'],
  ['give', /\b(provide\w*|give\w*|gave|offer\w*|bring\w*|brought|send\w*|teach\w*|taught|feed\w*|support\w*|pa(?:y|ys|id)\b(?! attention))/i, 'ให้ / มอบ'],
  ['shrink', /\b(reduce\w*|decrease\w*|less|lower\w*|prevent\w*|avoid\w*|stop\w*|lose|lost|waste\w*|cut)\b/i, 'ลดลง'],
  ['grow', /\b(improve\w*|increase\w*|develop\w*|grow\w*|build\w*|boost\w*|better|gain\w*|achieve\w*|learn\w*|more|create\w*|valuable|benefit\w*)\b/i, 'เพิ่มขึ้น / ดีขึ้น'],
  ['think', /\b(in my opinion|i (strongly )?(believe|think|feel)|personally|i prefer|i would|if i)\b/i, 'ความคิด'],
];
const NEG = /\b(not|no|never|without|empty|lack\w*|cannot|can't|don't|doesn't|isn't|aren't|hungry)\b/gi;

function actOf(sentence: string): { act: Act; verb: string } {
  for (const [act, re, th] of ACTS) if (re.test(sentence)) return { act, verb: th };
  return { act: 'link', verb: 'นำไปสู่' };
}

const STOP = new Set('without through between really other others another always often usually something everyone everything people their the a an and or but of to in on at for with by from is are was were be been being it its this that these those they them their there we our us you your he she his her i my me as can could will would should may might must do does did not no so than then also very more most many much some any all each every such which who whom what when where why how have has had into about after before over under because while if only just'.split(' '));

export function splitSentences(text: string) {
  return text.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [];
}

/** หาภาพจากคำในประโยค พร้อม "คำที่ภาพนี้หมายถึง" และตำแหน่ง (ไว้ให้ภาพโผล่ตอนเสียงอ่านถึงคำนั้น) */
export function picturesFor(sentence: string, max = 3, avoid: string[] = []): Pic[] {
  const s = sentence.toLowerCase();
  const hits: Pic[] = [];
  for (const [re, e] of PICS) {
    const m = s.match(re);
    if (!m || hits.some((h) => h.e === e)) continue;
    const at = m.index ?? 0;
    // ขยายให้เป็นคำเต็ม (หรือวลีที่จับได้)
    let st = at;
    while (st > 0 && /[a-z'-]/.test(s[st - 1])) st--;
    let en = at + m[0].length;
    while (en < s.length && /[a-z'-]/.test(s[en])) en++;
    hits.push({ e, i: st, word: sentence.slice(st, en).replace(/'s?$/, '') });
  }
  // ภาพที่ไม่ซ้ำกับฉากก่อนได้ก่อน (ไม่งั้นทุกฉากหน้าตาเหมือนกัน จำยาก) แล้วเรียงตามลำดับในประโยค = เล่าเรื่องเป็นภาพ
  const fresh = hits.filter((h) => !avoid.includes(h.e));
  const pick = [...fresh, ...hits.filter((h) => avoid.includes(h.e))].slice(0, max);
  return pick.sort((a, b) => a.i - b.i);
}

/** คำหลัก (นาม/กริยาเด่น) ไว้โชว์คู่กับคำแปล */
export function keywords(sentence: string, max = 3) {
  const words = (sentence.toLowerCase().match(/[a-z][a-z'-]+/g) ?? []).map((w) => w.replace(/'s?$/, ''));
  const out: string[] = [];
  for (const w of words) {
    if (w.length < 5 || STOP.has(w) || out.includes(w)) continue;
    if (/^(firstly|secondly|moreover|however|although|conclusion|example|opinion|believe|strongly|reasons?|instance|overall|addition|because|students?)$/.test(w)) continue;
    out.push(w);
  }
  return out.sort((a, b) => b.length - a.length).slice(0, max);
}

const PARA_FALLBACK = ['🎯', '1️⃣', '2️⃣', '🏁'];

export function buildScenes(paras: { en: string; th?: string }[]): Scene[] {
  const out: Scene[] = [];
  const seen: Record<string, number> = {};
  paras.forEach((p, pi) => {
    splitSentences(p.en).forEach((sen, si) => {
      const cue = CUES.find(([re]) => re.test(sen));
      // เลี่ยงภาพของฉากก่อนหน้า และภาพที่ใช้ไปแล้ว 2 ครั้งขึ้นไป
      const avoid = [...(out[out.length - 1]?.pics.map((p) => p.e) ?? []), ...Object.keys(seen).filter((e) => seen[e] >= 2)];
      const pics = picturesFor(sen, 3, avoid);
      pics.forEach((p) => (seen[p.e] = (seen[p.e] ?? 0) + 1));
      out.push({
        en: sen,
        para: pi,
        label: (p.th ?? '').replace(/^\d+\.\s*/, ''),
        cue: cue?.[1] ?? (si === 0 ? PARA_FALLBACK[Math.min(pi, 3)] : '•'),
        cueTh: cue?.[2] ?? '',
        pics,
        ...actOf(sen),
        // ภาพที่ตามหลังคำปฏิเสธ (not / without / empty …) → ขึ้นเครื่องหมาย ✕
        no: (() => {
          const out: number[] = [];
          for (const m of sen.matchAll(NEG)) {
            const at = m.index ?? 0;
            const k = pics.findIndex((p) => p.i > at && p.i - at < 30);
            if (k >= 0 && !out.includes(k)) out.push(k);
          }
          return out;
        })(),
        keys: keywords(sen).filter((k) => !pics.some((p) => p.word.toLowerCase() === k)).slice(0, 2),
      });
    });
  });
  return out;
}

/** โหมดทบทวน: เหลือแค่ตัวอักษรแรกของแต่ละคำ (เทคนิค first-letter cue ช่วยดึงความจำ) */
export function firstLetters(sentence: string) {
  return sentence.replace(/[A-Za-z][A-Za-z'-]*/g, (w) => w[0] + '_'.repeat(Math.min(w.length - 1, 6)));
}
