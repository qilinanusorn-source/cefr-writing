import models from '@/data/models.json';

export type ModelAnswer = { side_th: string; paras: { en: string; th: string }[] };

/** แม่แบบใช้ได้กับทุกหัวข้อแสดงความคิดเห็น (ใช้เมื่อหัวข้อนั้นยังไม่มีตัวอย่าง) */
export const UNIVERSAL: ModelAnswer = {
  side_th: 'แม่แบบใช้ได้ทุกหัวข้อ — เปลี่ยนข้อความใน [ ] เป็นของตัวเอง',
  paras: [
    { en: 'Nowadays, people have different opinions about [the topic]. In my opinion, [your choice] for two main reasons.', th: 'บทนำ: ปูเรื่อง + เลือกข้าง' },
    { en: 'Firstly, [reason 1]. This is because [explain more]. For example, [a short story from your life or school].', th: 'เหตุผลที่ 1 + อธิบาย + ตัวอย่าง' },
    { en: 'Secondly, [reason 2]. In addition, [more detail]. For instance, [another example].', th: 'เหตุผลที่ 2 + รายละเอียด + ตัวอย่าง' },
    { en: 'In conclusion, I believe [your choice] because [reason 1] and [reason 2]. Overall, this choice is practical and beneficial.', th: 'สรุป: ย้ำข้างที่เลือก + เหตุผล 2 ข้อ' },
  ],
};

export function getModel(id: string): ModelAnswer {
  return (models as Record<string, ModelAnswer>)[id] ?? UNIVERSAL;
}

export function hasModel(id: string) {
  return id in (models as Record<string, ModelAnswer>);
}
