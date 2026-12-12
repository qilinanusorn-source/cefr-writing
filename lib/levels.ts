export type Level = {
  n: number;
  code: string;
  name: string;
  desc: string;
  targetWords: number;
  minutes: number;
  /** ตัวช่วยโครงเรียงความ: open = เปิดไว้, closed = พับไว้, none = ไม่มี */
  outline: 'open' | 'closed' | 'none';
  lockOnTimeUp: boolean;
  color: string;
};

export const LEVELS: Level[] = [
  {
    n: 1, code: 'A2', name: 'เริ่มต้น', color: '#3f8f6b',
    desc: 'คำถามเรื่องตัวเอง มีโครงเรียงความ + ประโยคเริ่มต้นให้แตะใส่',
    targetWords: 80, minutes: 25, outline: 'open', lockOnTimeUp: false,
  },
  {
    n: 2, code: 'B1', name: 'กลาง', color: '#2f6f9e',
    desc: 'แสดงความเห็น/เลือกข้าง ใช้คำเชื่อมให้หลากหลาย',
    targetWords: 120, minutes: 20, outline: 'open', lockOnTimeUp: false,
  },
  {
    n: 3, code: 'B2', name: 'เสมือนสอบจริง', color: '#b4632b',
    desc: 'จับเวลา 20 นาทีเหมือนสนามสอบ เป้าหมาย 150 คำ 4 ย่อหน้า',
    targetWords: 150, minutes: 20, outline: 'closed', lockOnTimeUp: true,
  },
  {
    n: 4, code: 'C1', name: 'ท้าทาย', color: '#8a3b5c',
    desc: 'หัวข้อนามธรรม ไม่มีโครงให้ เวลา 18 นาที ต้องใช้คำศัพท์ระดับสูง',
    targetWords: 180, minutes: 18, outline: 'none', lockOnTimeUp: true,
  },
];

export function getLevel(n: number) {
  return LEVELS.find((l) => l.n === n) ?? LEVELS[0];
}

export const OUTLINE = [
  {
    title: 'ย่อหน้า 1 · บทนำ + เลือกข้าง',
    tip: 'ปูเรื่อง 1 ประโยค แล้วบอกจุดยืนให้ชัด',
    starters: ['Nowadays, many people ', 'There are different opinions about whether ', 'In my opinion, ', 'I strongly believe that '],
  },
  {
    title: 'ย่อหน้า 2 · เหตุผลที่ 1 + ตัวอย่าง',
    tip: 'เหตุผล → อธิบาย → ยกตัวอย่างจริงหรือสมมติ',
    starters: ['Firstly, ', 'The main reason is that ', 'This is because ', 'For example, '],
  },
  {
    title: 'ย่อหน้า 3 · เหตุผลที่ 2 + ตัวอย่าง',
    tip: 'เพิ่มเหตุผลใหม่ อย่าซ้ำข้อแรก',
    starters: ['Secondly, ', 'Furthermore, ', 'In addition, ', 'For instance, '],
  },
  {
    title: 'ย่อหน้า 4 · สรุป',
    tip: 'ย้ำจุดยืนด้วยคำใหม่ ไม่ต้องเพิ่มเหตุผลใหม่',
    starters: ['In conclusion, ', 'To sum up, ', 'Overall, ', 'Ultimately, '],
  },
];
