import SpeakButton from '@/components/Speak';
import Sign from '@/components/Sign';
import TemplateExample from '@/components/TemplateExample';
import TopBar from '@/components/TopBar';
import { getModel, hasModel, UNIVERSAL } from '@/lib/models';
import { PROMPTS } from '@/lib/prompts';

type Line = { en: string; th: string };

const INTROS: Line[] = [
  { en: 'Nowadays, many people use their smartphones to study, and some teachers believe this is a good idea. In my opinion, smartphones can be useful in class if teachers set clear rules.', th: 'ปัจจุบันหลายคนใช้มือถือเรียน ครูบางคนเห็นว่าดี ในความคิดฉัน มือถือมีประโยชน์ในห้องเรียนถ้าครูตั้งกฎชัดเจน' },
  { en: 'There are different opinions about whether students should wear school uniforms. Personally, I strongly believe that uniforms are beneficial for two main reasons.', th: 'มีความเห็นต่างกันว่านักเรียนควรใส่ชุดนักเรียนไหม ส่วนตัวฉันเชื่อว่าชุดนักเรียนมีประโยชน์ด้วยเหตุผล 2 ข้อ' },
  { en: 'Some people prefer to work alone, while others enjoy working in a team. I prefer teamwork because it helps me learn from others and finish tasks faster.', th: 'บางคนชอบทำงานคนเดียว บางคนชอบทำเป็นทีม ฉันชอบทำเป็นทีม เพราะได้เรียนรู้จากคนอื่นและงานเสร็จเร็วขึ้น' },
];

const REASONS: Line[] = [
  { en: 'Firstly, it saves time and is more convenient, so people can use their time for more important things.', th: 'ประหยัดเวลาและสะดวกกว่า ทำให้มีเวลาไปทำสิ่งที่สำคัญกว่า' },
  { en: 'Firstly, it is good for our physical and mental health because it helps us stay active and feel less stressed.', th: 'ดีต่อสุขภาพกายและใจ เพราะได้ขยับร่างกายและเครียดน้อยลง' },
  { en: 'Secondly, it helps people save money, which is important for students and young workers.', th: 'ช่วยประหยัดเงิน ซึ่งสำคัญสำหรับนักเรียนและคนเริ่มทำงาน' },
  { en: 'Firstly, it helps people learn new skills and gain real experience that they cannot get from textbooks.', th: 'ได้เรียนรู้ทักษะใหม่และประสบการณ์จริงที่หาไม่ได้จากหนังสือ' },
  { en: 'Secondly, it brings family and friends closer together because they can spend more time with each other.', th: 'ทำให้ครอบครัวและเพื่อนใกล้ชิดกันมากขึ้น เพราะได้ใช้เวลาด้วยกัน' },
  { en: 'Secondly, it reduces stress and helps people relax after a long day at school or work.', th: 'ลดความเครียด ช่วยให้ผ่อนคลายหลังเรียนหรือทำงานมาทั้งวัน' },
  { en: 'Furthermore, it prepares students for their future careers, where these skills are essential.', th: 'เตรียมนักเรียนให้พร้อมสำหรับอาชีพในอนาคต ซึ่งทักษะเหล่านี้จำเป็นมาก' },
  { en: 'In addition, it teaches responsibility and discipline, which are valuable throughout life.', th: 'สอนความรับผิดชอบและวินัย ซึ่งมีคุณค่าตลอดชีวิต' },
  { en: 'Moreover, it is better for the environment because it reduces waste and pollution.', th: 'ดีต่อสิ่งแวดล้อม เพราะลดขยะและมลพิษ' },
];

const EXAMPLES: Line[] = [
  { en: 'For example, as a teacher, I have seen that my students learn faster when they work in small groups and help each other.', th: 'ตัวอย่างเช่น ในฐานะครู ฉันเห็นว่านักเรียนเรียนรู้เร็วขึ้นเมื่อทำงานกลุ่มเล็กและช่วยเหลือกัน' },
  { en: 'For example, when I was a student, I had a part-time job at a coffee shop, and it taught me how to manage my time.', th: 'ตัวอย่างเช่น ตอนเป็นนักเรียน ฉันทำงานพิเศษที่ร้านกาแฟ ซึ่งสอนให้ฉันรู้จักจัดการเวลา' },
  { en: 'For instance, my friend saves a little money every month, so she does not worry when something unexpected happens.', th: 'ยกตัวอย่างเช่น เพื่อนของฉันเก็บเงินทุกเดือน จึงไม่กังวลเมื่อเกิดเรื่องไม่คาดคิด' },
  { en: 'For example, in my school, we have a reading corner, and many students use it happily during their lunch break.', th: 'ตัวอย่างเช่น ที่โรงเรียนของฉันมีมุมอ่านหนังสือ และนักเรียนหลายคนใช้อย่างมีความสุขช่วงพักกลางวัน' },
  { en: 'For instance, during the COVID-19 pandemic, many schools used online classes, so students could continue learning at home.', th: 'ยกตัวอย่างเช่น ช่วงโควิด-19 หลายโรงเรียนใช้การเรียนออนไลน์ นักเรียนจึงเรียนต่อที่บ้านได้' },
  { en: 'For example, my family often goes to the park on Sunday evenings, and it is the happiest time of our week.', th: 'ตัวอย่างเช่น ครอบครัวฉันมักไปสวนสาธารณะเย็นวันอาทิตย์ ซึ่งเป็นช่วงที่มีความสุขที่สุดของสัปดาห์' },
];

const CONCLUSIONS: Line[] = [
  { en: 'In conclusion, I believe that students should learn practical skills because these skills help them become independent and confident.', th: 'โดยสรุป ฉันเชื่อว่านักเรียนควรเรียนทักษะที่ใช้ได้จริง เพราะช่วยให้พึ่งพาตนเองได้และมั่นใจ' },
  { en: 'To sum up, although online learning has some drawbacks, its advantages are greater, especially for students who live far from school.', th: 'สรุปได้ว่า แม้การเรียนออนไลน์มีข้อเสีย แต่ข้อดีมากกว่า โดยเฉพาะนักเรียนที่บ้านไกล' },
  { en: 'Overall, I prefer to spend my free time outdoors because it keeps me healthy and helps me relax.', th: 'โดยรวม ฉันชอบใช้เวลาว่างข้างนอก เพราะทำให้สุขภาพดีและผ่อนคลาย' },
];

const TIPS = [
  { h: 'เลือกข้างทันที ไม่ต้องกลาง ๆ', p: 'ตอบให้ชัดตั้งแต่ประโยคที่ 2 เช่น "In my opinion, …" แล้วยึดข้างนั้นจนจบ ข้อสอบดูว่าตอบตรงคำถามและมีเหตุผลรองรับ' },
  { h: 'ตอบตรงหัวข้อสำคัญกว่าจำนวนคำ', p: 'จากรีวิว คนที่ใส่บทที่ท่องมาแต่ไม่ตรงโจทย์ได้แค่ A2–A2+ ส่วนคนที่เขียนแค่ 100–130 คำแต่ตรงประเด็นยังได้ B1' },
  { h: 'เตรียมแม่แบบให้ยืดหยุ่น ไม่ใช่เฉพาะเรื่องการศึกษา', p: 'รอบหลัง ๆ โจทย์เป็นเรื่องทั่วไปมาก เช่น ออกไปข้างนอกช่วงสายหรือเย็น ซื้อของขวัญ หอพักเลี้ยงสัตว์ ให้จำโครง 4 ย่อหน้าและเหตุผลสำเร็จรูปด้านล่าง แล้วเปลี่ยนแค่หัวข้อ' },
  { h: 'แบ่งเวลา 20 นาที: คิด 2 · เขียน 15 · ตรวจ 3', p: 'มีคนเขียนเกิน 1,200 วินาทีแล้วระบบตัดทันที ทั้งที่ยังไม่จบ พาร์ทเขียนไม่ให้ใช้กระดาษ ให้พิมพ์โน้ตสั้น ๆ ไว้บนสุดแล้วค่อยลบออกตอนท้าย' },
  { h: 'เป้าหมาย 150–190 คำ 4 ย่อหน้า', p: 'บทนำ 2 ประโยค · เหตุผล 1 + ตัวอย่าง · เหตุผล 2 + ตัวอย่าง · สรุป 2 ประโยค ผู้ที่ได้ B2 ส่วนใหญ่ใช้โครงนี้' },
  { h: 'ทุกเหตุผลต้องมีตัวอย่าง', p: 'โจทย์มักจบด้วย "Use specific reasons and examples" ยกตัวอย่างจากชีวิตครู/นักเรียนของตัวเองได้เลย ไม่ต้องเป็นเรื่องจริงก็ได้' },
  { h: 'ใช้คำเชื่อมให้หลากหลาย', p: 'Firstly / Secondly / Furthermore / In addition / However / For example / For instance / As a result / In conclusion / To sum up' },
  { h: 'ศัพท์ง่ายแต่ถูก ดีกว่าศัพท์ยากแต่ผิด', p: 'ใส่คำระดับสูงสัก 2–4 คำก็พอ เช่น beneficial, essential, crucial, enhance, perspective — ใช้ป๊อปอัปแนะนำคำในแอปช่วยสะกด' },
  { h: 'ตรวจ 3 อย่างก่อนส่ง', p: 'ตัว I ใหญ่ · ขึ้นประโยคด้วยตัวใหญ่และจบด้วยจุด · คำกริยาเติม s เมื่อประธานเป็นเอกพจน์ (He/She/It/A student …)' },
  { h: 'ฟังตัวอย่างแล้วพูดตาม', p: 'กดปุ่ม 🔊 ฟัง / 🐢 ช้า ๆ ในหน้านี้ แล้วพูดตาม ช่วยจำโครงประโยคได้ไวขึ้น และได้ฝึกพาร์ทพูดไปพร้อมกัน' },
];

function Lines({ items }: { items: Line[] }) {
  return (
    <div className="list">
      {items.map((r) => (
        <div key={r.en} className="card" style={{ padding: '12px 14px' }}>
          <div className="helper-en" style={{ margin: 0 }}><Sign text={r.en} /></div>
          <div className="helper-th" style={{ margin: '4px 0 6px' }}>🇹🇭 {r.th}</div>
          <div className="speak-row">
            <SpeakButton text={r.en} />
            <SpeakButton text={r.en} label="ช้า ๆ" slow />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function TipsPage() {
  const items = PROMPTS.filter((p) => hasModel(p.id)).map((p) => ({ prompt: p, model: getModel(p.id) }));
  return (
    <>
      <TopBar back="/" />
      <main className="wrap">
        <h1>เทคนิคพาร์ทเขียน</h1>
        <p className="muted" style={{ marginTop: 0 }}>สรุปจากรีวิวผู้สอบ Edusynch CEFR รอบ 28 พ.ย. 2569</p>
        <div className="list">
          {TIPS.map((t, i) => (
            <div key={t.h} className="card" style={{ padding: 14 }}>
              <b>{i + 1}. {t.h}</b>
              <p className="muted" style={{ margin: '4px 0 0', fontSize: 14 }}>{t.p}</p>
            </div>
          ))}
        </div>

        <h1 style={{ marginTop: 28 }}>แม่แบบ 4 ย่อหน้า ใช้ได้ทุกหัวข้อ</h1>
        <p className="muted" style={{ marginTop: 0 }}>กล่องสีเทา = แม่แบบที่ต้องจำ · ตัวหนังสือด้านล่าง = ตัวอย่างที่เติมแล้ว (กด 🎲 เพื่อสุ่มโจทย์อื่น)</p>
        <TemplateExample items={items} template={UNIVERSAL.paras} />

        <h1 style={{ marginTop: 28 }}>ประโยคบทนำ (ย่อหน้า 1)</h1>
        <p className="muted" style={{ marginTop: 0 }}>ปูเรื่อง 1 ประโยค + บอกข้างที่เลือก 1 ประโยค</p>
        <Lines items={INTROS} />

        <h1 style={{ marginTop: 28 }}>เหตุผลสำเร็จรูป (ย่อหน้า 2–3)</h1>
        <p className="muted" style={{ marginTop: 0 }}>เลือก 2 ข้อที่เข้ากับโจทย์ ใช้ได้เกือบทุกหัวข้อ</p>
        <Lines items={REASONS} />

        <h1 style={{ marginTop: 28 }}>ประโยคยกตัวอย่าง (ต่อท้ายเหตุผล)</h1>
        <p className="muted" style={{ marginTop: 0 }}>เปลี่ยนรายละเอียดให้เข้ากับโจทย์ แต่คงโครง For example, … ไว้</p>
        <Lines items={EXAMPLES} />

        <h1 style={{ marginTop: 28 }}>ประโยคสรุป (ย่อหน้า 4)</h1>
        <Lines items={CONCLUSIONS} />
      </main>
    </>
  );
}
