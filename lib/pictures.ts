// แปลงประโยคเป็น "ภาพ" (อีโมจิ) เพื่อช่วยจำ — ทำงานในเครื่อง ฟรี ไม่ต้องใช้ AI
// ลำดับสำคัญ: คำที่เจาะจงกว่าอยู่ก่อน

const PICS: [RegExp, string][] = [
  // อาหาร / สุขภาพ
  [/\bbreakfast/, '🍳'], [/\blunch|meals?\b|\bfood|\beat(s|ing)?\b|\bate\b/, '🍱'], [/\bhungry|empty stomach/, '😫'],
  [/vegetable/, '🥦'], [/\bfruit/, '🍎'], [/obes|overweight|\bweight/, '⚖️'], [/junk food|fast food|snack/, '🍟'],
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

export type Scene = { en: string; para: number; label: string; cue: string; cueTh: string; pics: string[]; keys: string[] };

const STOP = new Set('without through between really other others another always often usually something everyone everything people their the a an and or but of to in on at for with by from is are was were be been being it its this that these those they them their there we our us you your he she his her i my me as can could will would should may might must do does did not no so than then also very more most many much some any all each every such which who whom what when where why how have has had into about after before over under because while if only just'.split(' '));

export function splitSentences(text: string) {
  return text.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [];
}

export function picturesFor(sentence: string, max = 3, avoid: string[] = []) {
  const s = sentence.toLowerCase();
  const hits: { i: number; e: string }[] = [];
  for (const [re, e] of PICS) {
    const m = s.match(re);
    if (m && !hits.some((h) => h.e === e)) hits.push({ i: m.index ?? 0, e });
  }
  // ภาพที่ไม่ซ้ำกับฉากก่อนได้ก่อน (ไม่งั้นทุกฉากหน้าตาเหมือนกัน จำยาก) แล้วเรียงตามลำดับในประโยค = เล่าเรื่องเป็นภาพ
  const fresh = hits.filter((h) => !avoid.includes(h.e));
  const pick = [...fresh, ...hits.filter((h) => avoid.includes(h.e))].slice(0, max);
  return pick.sort((a, b) => a.i - b.i).map((h) => h.e);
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
      const avoid = [...(out[out.length - 1]?.pics ?? []), ...Object.keys(seen).filter((e) => seen[e] >= 2)];
      let pics = picturesFor(sen, 3, avoid);
      pics.forEach((e) => (seen[e] = (seen[e] ?? 0) + 1));
      if (!pics.length) pics = [cue?.[1] ?? PARA_FALLBACK[Math.min(pi, 3)]];
      out.push({
        en: sen,
        para: pi,
        label: (p.th ?? '').replace(/^\d+\.\s*/, ''),
        cue: cue?.[1] ?? (si === 0 ? PARA_FALLBACK[Math.min(pi, 3)] : '•'),
        cueTh: cue?.[2] ?? '',
        pics,
        keys: keywords(sen),
      });
    });
  });
  return out;
}

/** โหมดทบทวน: เหลือแค่ตัวอักษรแรกของแต่ละคำ (เทคนิค first-letter cue ช่วยดึงความจำ) */
export function firstLetters(sentence: string) {
  return sentence.replace(/[A-Za-z][A-Za-z'-]*/g, (w) => w[0] + '_'.repeat(Math.min(w.length - 1, 6)));
}
