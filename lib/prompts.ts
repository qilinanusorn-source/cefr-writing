import localPrompts from '@/data/prompts.json';

export type Prompt = {
  id: string;
  level: number;
  title_th: string;
  prompt_en: string;
  prompt_th: string;
  keywords: string[];
  /** รอบสอบที่หัวข้อนี้ออก (จากรีวิว) */
  round?: string;
};

// หัวข้ออ่านจากไฟล์ (ไม่ต้องถามฐานข้อมูล → หน้าเว็บเป็น static โหลดเร็ว ไม่เปลือง TiDB)
export const PROMPTS = localPrompts as Prompt[];

export function getPrompt(id: string) {
  return PROMPTS.find((p) => p.id === id) ?? null;
}
