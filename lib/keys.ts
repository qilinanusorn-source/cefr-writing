// "คำหลัก" ของประโยค + ภาพ + ความหมายไทย (เลือกมือให้ตรงคำตอบในแอป) · ไม่พบ → เดาจากคลังภาพเดิม
// เพิ่ม/แก้ได้: [คำหรือวลี (regex), ภาพ, ไทย] · คำที่เจาะจงกว่าอยู่ก่อน
import { PIC_TH, picturesFor } from './pictures';

const K: [string, string, string][] = [
  // ประโยคเปิด
  ['digital learning', '💻', 'การเรียนแบบดิจิทัล'], ['online learning|studying online', '💻', 'เรียนออนไลน์'], ['taking notes', '📝', 'จดโน้ต'], ['reading on a screen', '📱', 'อ่านบนจอ'],
  ['technology-based class', '🖥️', 'ห้องเรียนเทคโนโลยี'], ['digital skills', '💻', 'ทักษะดิจิทัล'], ['technology', '💻', 'เทคโนโลยี'],
  ['smartphones', '📱', 'สมาร์ตโฟน'], ['own devices', '📲', 'อุปกรณ์ของตัวเอง'], ['studying in a group', '📚', 'เรียนเป็นกลุ่ม'],
  ['group projects', '🧩', 'โครงงานกลุ่ม'], ['group work', '🤝', 'งานกลุ่ม'], ['in a group', '👥', 'เป็นกลุ่ม'], ['activities', '🎯', 'กิจกรรม'],
  ['asking someone', '🙋', 'ขอให้คนช่วย'], ['play(?:ing)? badminton', '🏸', 'เล่นแบดมินตัน'], ['playing sports', '⚽', 'เล่นกีฬา'], ['sports club', '🏅', 'ชมรมกีฬา'], ['on sports', '⚽', 'ด้านกีฬา'],
  ['extra money', '💰', 'เงินพิเศษ'], ['physical education', '🏃', 'วิชาพละ'], ['school curriculum', '🏫', 'หลักสูตร'], ['compulsory', '❗', 'บังคับเรียน'],
  ['musical instrument', '🎸', 'เครื่องดนตรี'], ['trees', '🌳', 'ต้นไม้'], ['weekends', '🏖️', 'วันหยุดสุดสัปดาห์'], ['free time', '🕒', 'เวลาว่าง'],
  ['short breaks?', '☕', 'พักสั้น ๆ'], ['finishing school early', '🏫', 'เลิกเรียนเร็ว'], ['long holidays', '🏝️', 'วันหยุดยาว'], ['shopping', '🛒', 'ซื้อของ'], ['one trip', '1️⃣', 'ไปครั้งเดียว'],
  ['time management', '⏰', 'การจัดการเวลา'], ['homework', '📒', 'การบ้าน'], ['only on some days', '📅', 'แค่บางวัน'], ['this afternoon|in the afternoon', '🌤️', 'ตอนบ่าย'],
  ['small class', '🏫', 'ห้องเรียนเล็ก'], ['small university', '🎓', 'มหาวิทยาลัยเล็ก'], ['outdoor learning', '🌳', 'เรียนนอกห้อง'], ['invest more', '📈', 'ลงทุนเพิ่ม'], ['hands-on project', '🛠️', 'ลงมือทำจริง'],
  ['history class(?:es)?', '🏛️', 'วิชาประวัติศาสตร์'], ['museums', '🖼️', 'พิพิธภัณฑ์'], ['old temples', '🛕', 'วัดเก่า'], ['manage money', '💰', 'จัดการเงิน'], ['cooking classes', '👩‍🍳', 'วิชาทำอาหาร'],
  ['elective', '🗂️', 'วิชาเลือก'], ['languages', '🗣️', 'ภาษา'], ['early age', '🧒', 'ตั้งแต่เด็ก'], ['children of all ages', '🧒', 'เด็กทุกวัย'], ['older adults', '👵', 'ผู้สูงอายุ'], ['continue learning', '📖', 'เรียนรู้ต่อไป'],
  ['education', '🎓', 'การศึกษา'], ['success', '🏆', 'ความสำเร็จ'], ['own courses', '🗂️', 'วิชาของตัวเอง'], ['wide variety', '🌈', 'หลากหลาย'], ['subjects', '📚', 'วิชาเรียน'],
  ['parents', '👨‍👩‍👧', 'พ่อแม่'], ['guide', '🧭', 'ชี้แนะ'], ['chess', '♟️', 'หมากรุก'], ['role model', '🌟', 'คนต้นแบบ'], ['inspires', '✨', 'สร้างแรงบันดาลใจ'], ['song', '🎵', 'เพลง'], ['movie', '🎬', 'หนัง'],
  ['family photo', '🖼️', 'รูปครอบครัว'], ['hang one picture', '📌', 'แขวนรูป'], ['new bag', '🎒', 'กระเป๋าใหม่'], ['pockets?', '👝', 'ช่องกระเป๋า'], ['meaningful gift', '🎁', 'ของขวัญที่มีความหมาย'],
  ['chiang mai', '⛰️', 'เชียงใหม่'], ['recommend', '👍', 'แนะนำ'], ['café', '☕', 'คาเฟ่'], ['fixing', '🔧', 'ซ่อม'], ['broken item', '💔', 'ของที่พัง'], ['closed', '🚪', 'ปิด'], ['another place', '📍', 'ที่อื่น'], ['flexible rules', '🤸', 'กฎยืดหยุ่น'],
  ['never tried', '🆕', 'ไม่เคยลอง'], ['dish', '🍲', 'อาหาร'],
  // ท่อนหลังคำสีแดง
  ['easier', '🪶', 'ง่ายขึ้น'], ['enjoyable', '😊', 'สนุก'], ['simple way', '👣', 'วิธีง่าย ๆ'], ['improve our lives', '📈', 'ทำให้ชีวิตดีขึ้น'], ['many benefits', '🎁', 'ประโยชน์มากมาย'], ['long run', '🔮', 'ระยะยาว'],
  ['practical solution', '🛠️', 'ทางออกที่ใช้ได้จริง'], ['positive effect', '✨', 'ผลดี'], ['daily life', '🏠', 'ชีวิตประจำวัน'], ['more positive', '🌞', 'คิดบวกขึ้น'], ['stays positive', '🌞', 'คิดบวกเสมอ'],
  ['works well', '👍', 'ได้ผลดี'], ['all ages', '👨‍👩‍👧‍👦', 'ทุกวัย'], ['not suit everyone', '🙅', 'ไม่เหมาะกับทุกคน'], ['not always perfect', '🧩', 'ไม่สมบูรณ์แบบเสมอไป'], ['different opinion', '💬', 'ความเห็นต่าง'],
  ['great choice', '✅', 'ตัวเลือกที่ดี'], ['benefits', '➕', 'ข้อดี'], ['drawbacks', '➖', 'ข้อเสีย'], ['best option', '🏆', 'ตัวเลือกที่ดีที่สุด'], ['best activity', '🏆', 'กิจกรรมที่ดีที่สุด'], ['very important', '⭐', 'สำคัญมาก'], ['necessary', '❗', 'จำเป็น'],
  ['learn(?:ing)? new things', '📖', 'เรียนรู้สิ่งใหม่'], ['more easily', '🪶', 'ง่ายขึ้น'], ['remember more', '🧠', 'จำได้มากขึ้น'], ['new knowledge', '💡', 'ความรู้ใหม่'], ['real life', '🌏', 'ชีวิตจริง'],
  ['interested', '🤩', 'สนใจ'], ['focused', '🎯', 'มีสมาธิ'], ['share ideas', '💡', 'แลกเปลี่ยนความคิด'], ['learn from other people', '👥', 'เรียนรู้จากคนอื่น'], ['difficult words', '🔎', 'คำยาก'], ['good stories', '📖', 'เรื่องดี ๆ'],
  ['useful skills', '🛠️', 'ทักษะที่มีประโยชน์'], ['develop', '🌱', 'พัฒนา'], ['confident', '🦁', 'มั่นใจ'], ['solve (?:the )?problems?', '🧩', 'แก้ปัญหา'], ['feel more relaxed|relax at home|relax', '😌', 'ผ่อนคลาย'], ['more energy', '🔋', 'มีแรงมากขึ้น'],
  ['less stressed', '😮‍💨', 'เครียดน้อยลง'], ['focus better', '🎯', 'มีสมาธิดีขึ้น'], ['mind and body', '🧘', 'ใจและกาย'], ['look after', '🫶', 'ดูแล'], ['fresh', '🌿', 'สดชื่น'], ['good mood', '😄', 'อารมณ์ดี'],
  ['have fun', '🎉', 'สนุกสนาน'], ['laugh', '😂', 'หัวเราะ'], ['worries', '🎈', 'เรื่องกังวล'], ['do not have to worry', '😌', 'ไม่ต้องกังวล'], ['save time', '⏱️', 'ประหยัดเวลา'], ['money', '💰', 'เงิน'], ['faster', '⚡', 'เร็วขึ้น'], ['more time', '⏳', 'มีเวลามากขึ้น'],
  ['finish everything', '✅', 'ทำทุกอย่างเสร็จ'], ['one day', '📅', 'วันเดียว'], ['use (?:my|their) time wisely', '⏰', 'ใช้เวลาอย่างคุ้มค่า'], ['my energy', '🔋', 'แรงของฉัน'], ['important things', '⭐', 'เรื่องสำคัญ'],
  ['happy times', '📸', 'ช่วงเวลาแห่งความสุข'], ['reminds', '💭', 'ทำให้นึกถึง'], ['smiles?', '😊', 'ยิ้ม'], ['bad day', '🌧️', 'วันแย่ ๆ'], ['busy day', '🗓️', 'วันที่ยุ่ง'], ['calm', '🍃', 'สงบ / ใจเย็น'], ['sleep better', '😴', 'หลับสบายขึ้น'], ['means a lot', '❤️', 'มีความหมายมาก'], ['together', '👫', 'ด้วยกัน'],
  // คนต้นแบบ
  ['kind', '💗', 'ใจดี'], ['hard-working', '💪', 'ขยัน'], ['never gives up', '🧗', 'ไม่ยอมแพ้'], ['helps me', '🙌', 'ช่วยฉัน'], ['takes care', '🫶', 'ดูแล'], ['good advice', '🗨️', 'คำแนะนำที่ดี'], ['cooks', '👩‍🍳', 'ทำอาหาร'], ['tired', '😪', 'เหนื่อย'],
  ['gets along well', '🤗', 'เข้ากับคนได้ดี'], ['busy', '🗓️', 'ยุ่ง'], ['strict', '📏', 'เข้มงวด'], ['great person', '🌟', 'คนที่ยอดเยี่ยม'], ['good example', '👍', 'แบบอย่างที่ดี'], ['admire', '😍', 'ชื่นชม'], ['mother', '👩', 'แม่'],
  // ท่อนเฉพาะข้อ
  ['find things', '🔍', 'หาของ / หาข้อมูล'], ['maps', '🗺️', 'แผนที่'], ['messages', '💬', 'ข้อความ'], ['photos', '📷', 'รูปถ่าย'], ['contact people', '📞', 'ติดต่อผู้คน'], ['emergency', '🚨', 'เหตุฉุกเฉิน'], ['anywhere', '🌏', 'ทุกที่'], ['english lessons', '🎧', 'บทเรียนอังกฤษ'], ['on the bus', '🚌', 'บนรถเมล์'],
  ['keep my things safe', '🛡️', 'เก็บของให้ปลอดภัย'], ['organized', '🗂️', 'เป็นระเบียบ'], ['keys', '🔑', 'กุญแจ'], ['wallet', '👛', 'กระเป๋าเงิน'], ['books', '📚', 'หนังสือ'], ['lunch box', '🍱', 'กล่องข้าว'], ['phone', '📱', 'โทรศัพท์'],
  ['really care', '💗', 'ใส่ใจจริง ๆ'], ['long time', '⏳', 'นาน'], ['photo album', '📔', 'อัลบั้มรูป'], ['really needs', '🎯', 'จำเป็นต้องใช้'], ['card', '💌', 'การ์ด'], ['enjoy my day', '😊', 'มีความสุขกับวันนั้น'], ['own decisions', '🕊️', 'ตัดสินใจเอง'],
  ['change their plans', '🔄', 'เปลี่ยนแผน'], ['unexpected', '😮', 'ไม่คาดคิด'], ['best time', '⏰', 'เวลาที่ดีที่สุด'], ['new solution', '💡', 'ทางออกใหม่'], ['new food', '🍲', 'อาหารใหม่'], ['good memories', '📸', 'ความทรงจำดี ๆ'], ['hometown', '🏡', 'บ้านเกิด'], ['discover', '🔍', 'ค้นพบ'], ['remember', '🧠', 'จดจำ'],
  ['family', '👨‍👩‍👧', 'ครอบครัว'], ['friends?', '👫', 'เพื่อน'], ['talk', '💬', 'พูดคุย'],
];
const RE = K.map(([p, e, th]) => ({ re: new RegExp(`(?<![A-Za-z])(?:${p})(?![A-Za-z])`, 'i'), e, th }));

/** w = คำในประโยค · a, b = ตำแหน่งตัวอักษร */
export type KeyPic = { w: string; e: string; th: string; a: number; b: number };

export function keyPics(text: string, max = 3, fallback = true): KeyPic[] {
  const out: KeyPic[] = [];
  const clash = (a: number, b: number) => out.some((k) => a < k.b && b > k.a);
  for (const { re, e, th } of RE) {
    const m = re.exec(text);
    if (!m || clash(m.index, m.index + m[0].length)) continue;
    out.push({ w: m[0], e, th, a: m.index, b: m.index + m[0].length });
  }
  if (fallback && out.length < 2) {
    for (const p of picturesFor(text, max)) {
      if (out.length >= max || clash(p.i, p.i + p.word.length) || out.some((k) => k.e === p.e || k.w.toLowerCase().includes(p.word.toLowerCase()))) continue;
      out.push({ w: p.word, e: p.e, th: PIC_TH[p.e] ?? '', a: p.i, b: p.i + p.word.length });
    }
  }
  // เก็บคำที่เจาะจงกว่าไว้ก่อน แล้วเรียงตามลำดับที่พูด
  return out.slice(0, max).sort((x, y) => x.a - y.a);
}
