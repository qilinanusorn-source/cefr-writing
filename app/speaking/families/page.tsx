'use client';

import { useEffect } from 'react';

// หน้าเดิม → ย้ายไปเป็นหน้าหลัก /speaking แล้ว (ส่ง #ชุด:ข้อ ต่อไปด้วย)
export default function MovedToSpeaking() {
  useEffect(() => {
    location.replace('/speaking' + location.hash);
  }, []);
  return null;
}
