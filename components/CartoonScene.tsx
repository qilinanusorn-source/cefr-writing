'use client';

// ฉากการ์ตูน 2D (SVG + CSS animation) — วาดเองทั้งหมด ไม่ใช้รูปจากภายนอก
import type { Actor, Bg, Cartoon, Mood, Pose, Prop, Who } from '@/lib/cartoon';

const INK = '#2a2730';
const SKIN = '#f3c391';
const K = 1.45; // ขยายตัวละครให้เด่นแบบภาพระยะใกล้
const FEET = 350;

type Look = { hair: 'bob' | 'knot' | 'short' | 'pigtails' | 'bun' | 'grey' | 'cap'; shirt: string; pants: string; s: number; glasses?: boolean; hairColor?: string; tie?: string };
const LOOK: Record<Who, Look> = {
  me: { hair: 'bob', shirt: '#c7b3ef', pants: '#3d3a5c', s: 1 },
  kid: { hair: 'knot', shirt: '#f7f7f2', pants: '#2f4f8f', s: 0.8 },
  kid2: { hair: 'pigtails', shirt: '#9fd3f0', pants: '#2f4f8f', s: 0.78 },
  teacher: { hair: 'short', shirt: '#4b7fd1', pants: '#2b2f45', s: 1.02, glasses: true, tie: '#d8473c' },
  parent: { hair: 'bun', shirt: '#7cc59a', pants: '#3b3f4f', s: 1 },
  friend: { hair: 'short', shirt: '#f2a65a', pants: '#3b4a6b', s: 0.9 },
  elder: { hair: 'grey', shirt: '#b98b64', pants: '#4b4038', s: 0.95, glasses: true, hairColor: '#d9d9de' },
  worker: { hair: 'cap', shirt: '#e05a4f', pants: '#2d2d3a', s: 1 },
};

/** มุมแขน (องศา: 0 = ห้อยลง, -90 = ยื่นไปข้างหน้า, -170 = ชูขึ้น) */
const ARMS: Record<Pose, [number, number]> = {
  stand: [12, -12],
  walk: [25, -25],
  raise: [14, -165],
  give: [10, -82],
  take: [10, -78],
  cheer: [150, -150],
  sad: [6, -6],
  think: [10, -138],
  study: [-60, -62],
  talk: [12, -60],
};

function Hair({ look }: { look: Look }) {
  const c = look.hairColor ?? '#1f1c24';
  switch (look.hair) {
    case 'bob':
      return <path d="M-33,-118 C-36,-170 36,-170 33,-118 L34,-96 L22,-98 L23,-128 C8,-142 -12,-142 -23,-128 L-22,-98 L-34,-96 Z" fill={c} />;
    case 'knot':
      return (
        <g fill={c}>
          <ellipse cx="0" cy="-163" rx="8" ry="10" />
          <path d="M-31,-128 C-30,-166 30,-166 31,-128 C20,-146 -20,-146 -31,-128 Z" />
        </g>
      );
    case 'pigtails':
      return (
        <g fill={c}>
          <circle cx="-34" cy="-118" r="10" />
          <circle cx="34" cy="-118" r="10" />
          <path d="M-31,-124 C-32,-166 32,-166 31,-124 C18,-146 -18,-146 -31,-124 Z" />
        </g>
      );
    case 'bun':
      return (
        <g fill={c}>
          <circle cx="0" cy="-163" r="12" />
          <path d="M-31,-124 C-31,-164 31,-164 31,-124 C22,-146 -22,-146 -31,-124 Z" />
        </g>
      );
    case 'cap':
      return (
        <g>
          <path d="M-31,-130 C-30,-168 30,-168 31,-130 Z" fill="#d8473c" />
          <rect x="0" y="-134" width="42" height="7" rx="3" fill="#b33a31" />
        </g>
      );
    default:
      return <path d="M-31,-126 C-31,-166 31,-166 31,-126 C24,-146 -8,-152 -31,-126 Z" fill={c} />;
  }
}

function Mouth({ mood }: { mood: Mood }) {
  if (mood === 'excited') return <path d="M-10,-114 Q0,-100 10,-114 Z" fill="#7a2b2b" />;
  if (mood === 'happy') return <path d="M-9,-115 Q0,-106 9,-115" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />;
  if (mood === 'sad') return <path d="M-8,-108 Q0,-115 8,-108" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />;
  if (mood === 'worried') return <path d="M-8,-110 q4,-4 8,0 t8,0" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />;
  return <path d="M-6,-112 Q0,-108 6,-112" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />;
}

export function PropShape({ p }: { p: Prop }) {
  switch (p) {
    case 'tray':
      return (
        <g>
          <rect x="-16" y="-6" width="32" height="10" rx="3" fill="#e9eef2" stroke="#9aa7b0" strokeWidth="1.5" />
          <circle cx="-7" cy="-8" r="6" fill="#f7f1e3" />
          <circle cx="7" cy="-8" r="6" fill="#e8743b" />
          <circle cx="3" cy="-12" r="3" fill="#5fae4e" />
        </g>
      );
    case 'book':
      return (
        <g>
          <rect x="-13" y="-10" width="26" height="18" rx="2" fill="#d8473c" />
          <rect x="-11" y="-8" width="22" height="14" fill="#fff4dc" />
          <line x1="0" y1="-8" x2="0" y2="6" stroke="#d8473c" strokeWidth="2" />
        </g>
      );
    case 'paper':
      return (
        <g>
          <rect x="-10" y="-14" width="20" height="26" rx="2" fill="#fff" stroke="#b9c0c8" />
          <path d="M-6,-6 h12 M-6,0 h12 M-6,6 h8" stroke="#8a94a0" strokeWidth="1.5" />
          <text x="4" y="10" fontSize="10" fill="#d8473c" fontWeight="700">A</text>
        </g>
      );
    case 'phone':
      return (
        <g>
          <rect x="-7" y="-13" width="14" height="24" rx="3" fill="#25232b" />
          <rect x="-5" y="-10" width="10" height="17" rx="1" fill="#7fd0ff" />
        </g>
      );
    case 'laptop':
      return (
        <g>
          <rect x="-15" y="-16" width="30" height="19" rx="2" fill="#3a3f4a" />
          <rect x="-12" y="-13" width="24" height="13" fill="#8fe0c9" />
          <rect x="-18" y="3" width="36" height="4" rx="2" fill="#6b7280" />
        </g>
      );
    case 'money':
      return (
        <g>
          <path d="M-12,4 C-14,-10 -6,-14 -4,-16 L4,-16 C6,-14 14,-10 12,4 Z" fill="#e8b93c" />
          <rect x="-5" y="-20" width="10" height="5" rx="2" fill="#c9992a" />
          <text x="0" y="0" fontSize="12" textAnchor="middle" fill="#7a5a12" fontWeight="800">฿</text>
        </g>
      );
    case 'apple':
      return (
        <g>
          <circle cx="-4" cy="0" r="8" fill="#e2463a" />
          <circle cx="5" cy="0" r="8" fill="#e2463a" />
          <path d="M1,-8 q2,-6 6,-7" stroke="#6b3e1d" strokeWidth="2" fill="none" />
          <ellipse cx="7" cy="-12" rx="4" ry="2" fill="#5fae4e" />
        </g>
      );
    case 'ball':
      return (
        <g>
          <circle r="10" fill="#fff" stroke={INK} strokeWidth="1.5" />
          <path d="M-4,-3 l4,-3 4,3 -2,5 h-4 z" fill={INK} />
        </g>
      );
    case 'heart':
      return <path d="M0,8 C-14,-2 -10,-14 0,-7 C10,-14 14,-2 0,8 Z" fill="#ff6b8b" />;
    default:
      return null;
  }
}

function Person({ a, delay }: { a: Actor; delay: number }) {
  const L = LOOK[a.who];
  const [la, ra] = ARMS[a.pose];
  const holds = a.pose !== 'give' && a.pose !== 'take' ? a.prop : null;
  const arm = (side: 'l' | 'r', ang: number, prop: Prop) => (
    <g transform={`translate(${side === 'l' ? -17 : 17},-90) rotate(${ang})`}>
      <g className={`arm arm-${side}`}>
        <line x1="0" y1="0" x2="0" y2="40" stroke={L.shirt} strokeWidth="11" strokeLinecap="round" />
        <circle cx="0" cy="44" r="6" fill={SKIN} />
        {prop && (
          <g transform={`translate(0,50) rotate(${-ang})`}>
            <PropShape p={prop} />
          </g>
        )}
      </g>
    </g>
  );
  return (
    <g transform={`translate(${a.x},${FEET}) scale(${(a.flip ? -L.s : L.s) * K},${L.s * K})`}>
      <g className={`person pose-${a.pose} mood-${a.mood}`} style={{ animationDelay: `${delay}s` }}>
        <ellipse cx="0" cy="2" rx="26" ry="5" fill="rgba(0,0,0,.18)" />
        <g className="legs">
          <g className="leg leg-l"><line x1="-8" y1="-44" x2="-9" y2="-4" stroke={L.pants} strokeWidth="9" strokeLinecap="round" /><ellipse cx="-11" cy="-2" rx="8" ry="4" fill={INK} /></g>
          <g className="leg leg-r"><line x1="8" y1="-44" x2="9" y2="-4" stroke={L.pants} strokeWidth="9" strokeLinecap="round" /><ellipse cx="11" cy="-2" rx="8" ry="4" fill={INK} /></g>
        </g>
        <g className="torso">
          {arm('l', la, null)}
          <path d="M-21,-96 Q0,-104 21,-96 L23,-46 Q0,-40 -23,-46 Z" fill={L.shirt} />
          {L.tie && <path d="M0,-96 l-4,6 4,24 4,-24 z" fill={L.tie} />}
          {a.who === 'worker' && <rect x="-15" y="-80" width="30" height="36" rx="4" fill="#2f6fb3" />}
          <g className="head">
            <rect x="-5" y="-104" width="10" height="8" fill={SKIN} />
            <circle cx="0" cy="-128" r="30" fill={SKIN} />
            <Hair look={L} />
            <g className="eyes">
              <ellipse cx="-10" cy="-128" rx="3.4" ry="4" fill={INK} />
              <ellipse cx="11" cy="-128" rx="3.4" ry="4" fill={INK} />
            </g>
            {(a.mood === 'sad' || a.mood === 'worried') && <path d="M-15,-139 l9,3 M16,-139 l-9,3" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />}
            {L.glasses && (
              <g fill="none" stroke={INK} strokeWidth="2">
                <circle cx="-10" cy="-128" r="8" />
                <circle cx="11" cy="-128" r="8" />
                <line x1="-2" y1="-128" x2="3" y2="-128" />
              </g>
            )}
            <circle cx="-17" cy="-116" r="4" fill="#f59b8f" opacity=".55" />
            <circle cx="18" cy="-116" r="4" fill="#f59b8f" opacity=".55" />
            <Mouth mood={a.mood} />
            {a.mood === 'sad' && <path className="tear" d="M-10,-121 q-3,6 0,8 q3,-2 0,-8" fill="#7fc8ff" />}
          </g>
          {arm('r', ra, holds)}
        </g>
      </g>
    </g>
  );
}

/* ---------------- ฉากหลัง ---------------- */

function Floor({ c = '#c99b6d', line = '#b6875a' }: { c?: string; line?: string }) {
  return (
    <g>
      <rect x="0" y="250" width="640" height="110" fill={c} />
      {[0, 1, 2, 3].map((k) => <line key={k} x1="0" y1={268 + k * 26} x2="640" y2={268 + k * 26} stroke={line} strokeWidth="2" />)}
      <rect x="0" y="246" width="640" height="6" fill="#00000022" />
    </g>
  );
}
function Window({ x, y, w = 100, h = 90, night }: { x: number; y: number; w?: number; h?: number; night?: boolean }) {
  return (
    <g>
      <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx="4" fill="#8a5a3c" />
      <rect x={x} y={y} width={w} height={h} fill={night ? '#2d3466' : '#a9dcf7'} />
      {!night && <ellipse className="drift" cx={x + 30} cy={y + 30} rx="18" ry="8" fill="#fff" opacity=".9" />}
      <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke="#8a5a3c" strokeWidth="5" />
      <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} stroke="#8a5a3c" strokeWidth="5" />
    </g>
  );
}
function Sky({ top = '#8fd3ff', bottom = '#e9f8ff', sun = true }: { top?: string; bottom?: string; sun?: boolean }) {
  return (
    <g>
      <defs>
        <linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#skyg)" />
      {sun && <circle className="sun" cx="560" cy="62" r="30" fill="#ffd45c" />}
      <g className="drift">
        <ellipse cx="120" cy="60" rx="40" ry="14" fill="#fff" />
        <ellipse cx="150" cy="52" rx="26" ry="14" fill="#fff" />
      </g>
      <g className="drift slow">
        <ellipse cx="380" cy="90" rx="34" ry="11" fill="#fff" opacity=".9" />
      </g>
    </g>
  );
}
function Tree({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <rect x="-6" y="-40" width="12" height="40" fill="#8a5a3c" />
      <g className="sway">
        <circle cx="0" cy="-62" r="30" fill="#5fae4e" />
        <circle cx="-20" cy="-48" r="20" fill="#56a046" />
        <circle cx="20" cy="-48" r="20" fill="#68b858" />
      </g>
    </g>
  );
}

function Background({ bg, board }: { bg: Bg; board: string }) {
  switch (bg) {
    case 'canteen':
      return (
        <g>
          <rect width="640" height="360" fill="#3a2f5c" />
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <g key={k}>
              <rect x={60 + k * 95} y="120" width="60" height="110" fill="#4a3f74" />
              <rect x={70 + k * 95} y="132" width="14" height="20" fill="#ffd66b" />
              <rect x={96 + k * 95} y="132" width="14" height="20" fill={k % 2 ? '#ffd66b' : '#6a5f94'} />
              <rect x={70 + k * 95} y="164" width="14" height="20" fill={k % 3 ? '#6a5f94' : '#ffd66b'} />
              <rect x={96 + k * 95} y="164" width="14" height="20" fill="#ffd66b" />
            </g>
          ))}
          <path d="M0,0 H640 V96 Q320,130 0,96 Z" fill="#d8473c" />
          {Array.from({ length: 13 }).map((_, k) => (
            <line key={k} x1={k * 50} y1="0" x2={k * 50 + (k - 6) * 6} y2="104" stroke="#b9382f" strokeWidth="3" />
          ))}
          <path d="M0,96 Q320,140 640,96" stroke="#3b2a22" strokeWidth="2" fill="none" />
          {Array.from({ length: 11 }).map((_, k) => {
            const x = 30 + k * 58;
            const y = 96 + Math.sin((x / 640) * Math.PI) * 20;
            return <circle key={k} className="twinkle" style={{ animationDelay: `${k * 0.23}s` }} cx={x} cy={y + 6} r="5" fill="#ffe08a" />;
          })}
          <rect x="230" y="18" width="180" height="46" rx="8" fill="#3b2a22" stroke="#d8473c" strokeWidth="4" />
          <text x="320" y="50" textAnchor="middle" fontSize="24" fontWeight="800" fill="#ffe8b0">MENU ฿</text>
          <Floor c="#d9c7a8" line="#c8b391" />
          <rect x="455" y="232" width="185" height="80" fill="#a9673b" />
          <rect x="450" y="226" width="190" height="10" fill="#c27c4a" />
          <rect x="20" y="268" width="120" height="10" fill="#e9eef2" />
          <rect x="30" y="278" width="6" height="40" fill="#9aa7b0" />
          <rect x="124" y="278" width="6" height="40" fill="#9aa7b0" />
          <ellipse cx="80" cy="262" rx="30" ry="9" fill="#e8743b" />
          <g className="steam"><path d="M70,250 q-6,-10 0,-20 q6,-10 0,-20" stroke="#fff" strokeWidth="3" fill="none" opacity=".7" /><path d="M90,250 q-6,-10 0,-20 q6,-10 0,-20" stroke="#fff" strokeWidth="3" fill="none" opacity=".6" /></g>
        </g>
      );
    case 'home':
      return (
        <g>
          <rect width="640" height="360" fill="#f4d9bd" />
          <Window x={70} y={60} w={120} h={100} />
          <path d="M60,52 h20 v120 h-20 z M180,52 h20 v120 h-20 z" fill="#e57a5a" />
          <rect x="300" y="70" width="70" height="54" rx="4" fill="#fff" stroke="#8a5a3c" strokeWidth="5" />
          <path d="M308,116 l16,-20 12,12 10,-8 16,16 z" fill="#5fae4e" />
          <rect x="400" y="170" width="200" height="60" rx="16" fill="#6f8fd6" />
          <rect x="390" y="150" width="220" height="40" rx="14" fill="#7d9de2" />
          <line x1="560" y1="80" x2="560" y2="170" stroke="#555" strokeWidth="4" />
          <path d="M540,80 h40 l-8,-26 h-24 z" fill="#ffd66b" className="glow" />
          <Floor />
        </g>
      );
    case 'rural':
      return (
        <g>
          <Sky />
          <path d="M0,210 Q120,150 260,200 T520,190 T640,200 V360 H0 Z" fill="#8ccf6a" />
          <path d="M0,240 Q200,200 380,240 T640,235 V360 H0 Z" fill="#73bd55" />
          <path d="M300,230 Q330,240 360,300 L470,360 H170 L280,300 Q290,250 300,230 Z" fill="#d9b483" />
          <g transform="translate(90,170)">
            <rect x="0" y="0" width="60" height="36" fill="#b07a4e" />
            <path d="M-8,0 L30,-26 L68,0 Z" fill="#8a4f2e" />
            <rect x="22" y="12" width="16" height="24" fill="#6b3e1d" />
            <line x1="6" y1="36" x2="6" y2="54" stroke="#6b3e1d" strokeWidth="4" />
            <line x1="54" y1="36" x2="54" y2="54" stroke="#6b3e1d" strokeWidth="4" />
          </g>
          <Tree x={540} y={230} s={0.9} />
          <Tree x={40} y={250} s={0.7} />
          <Tree x={470} y={210} s={0.55} />
        </g>
      );
    case 'city':
      return (
        <g>
          <Sky top="#f6a86b" bottom="#ffe2b8" sun={false} />
          {[[20, 90, 70], [100, 60, 80], [190, 110, 60], [260, 40, 90], [360, 80, 70], [440, 50, 80], [530, 100, 90]].map(([x, y, w], k) => (
            <g key={k}>
              <rect x={x} y={y} width={w} height={260 - y} fill={k % 2 ? '#5d6b8c' : '#4c5878'} />
              {Array.from({ length: Math.floor((240 - y) / 26) }).map((_, r) =>
                [0, 1].map((c) => <rect key={`${r}${c}`} className={(r + c + k) % 4 === 0 ? 'twinkle' : ''} x={x + 12 + c * (w / 2 - 4)} y={y + 14 + r * 26} width={w / 2 - 20} height="12" fill={(r + c + k) % 3 ? '#ffd66b' : '#7d89a8'} />),
              )}
            </g>
          ))}
          <rect x="0" y="250" width="640" height="110" fill="#5b5f6b" />
          {[0, 1, 2, 3, 4, 5, 6].map((k) => <rect key={k} x={20 + k * 95} y="296" width="50" height="6" fill="#f2f2f2" />)}
          <g className="bus">
            <rect x="0" y="212" width="130" height="56" rx="10" fill="#f2c14e" />
            {[0, 1, 2, 3].map((k) => <rect key={k} x={10 + k * 28} y="222" width="22" height="18" rx="3" fill="#bfe6ff" />)}
            <circle cx="28" cy="270" r="10" fill={INK} />
            <circle cx="102" cy="270" r="10" fill={INK} />
          </g>
        </g>
      );
    case 'park':
      return (
        <g>
          <Sky />
          <rect x="0" y="230" width="640" height="130" fill="#7cc55e" />
          <path d="M260,360 Q300,290 330,230 H350 Q360,290 420,360 Z" fill="#e2c999" />
          <Tree x={80} y={250} />
          <Tree x={560} y={245} s={1.1} />
          <Tree x={470} y={225} s={0.6} />
          <rect x="140" y="250" width="90" height="8" rx="3" fill="#8a5a3c" />
          <rect x="140" y="236" width="90" height="6" rx="3" fill="#8a5a3c" />
          <rect x="146" y="258" width="5" height="18" fill="#6b3e1d" />
          <rect x="219" y="258" width="5" height="18" fill="#6b3e1d" />
          {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={40 + k * 140} cy={300 + (k % 2) * 20} r="4" fill={k % 2 ? '#ff9fb3' : '#fff36b'} />)}
        </g>
      );
    case 'office':
      return (
        <g>
          <rect width="640" height="360" fill="#e7eef4" />
          <rect x="60" y="50" width="160" height="120" fill="#bfe6ff" />
          {Array.from({ length: 8 }).map((_, k) => <rect key={k} x="60" y={52 + k * 15} width="160" height="7" fill="#dfe8ef" />)}
          <rect x="420" y="190" width="200" height="12" fill="#8a6a4c" />
          <rect x="430" y="202" width="8" height="50" fill="#6b5038" />
          <rect x="600" y="202" width="8" height="50" fill="#6b5038" />
          <rect x="470" y="120" width="96" height="64" rx="6" fill="#2f3440" />
          <rect x="476" y="126" width="84" height="50" fill="#7fd0ff" className="glow" />
          <rect x="510" y="184" width="16" height="8" fill="#2f3440" />
          <rect x="300" y="190" width="40" height="60" rx="6" fill="#d98c5f" />
          <circle cx="320" cy="170" r="24" fill="#5fae4e" className="sway" />
          <Floor c="#b7c1cc" line="#a7b2bd" />
        </g>
      );
    case 'library':
      return (
        <g>
          <rect width="640" height="360" fill="#efe3cf" />
          {[0, 1].map((side) => (
            <g key={side} transform={`translate(${side ? 420 : 20},40)`}>
              <rect width="200" height="210" fill="#8a5a3c" />
              {[0, 1, 2, 3].map((r) => (
                <g key={r}>
                  <rect x="8" y={10 + r * 50} width="184" height="42" fill="#6b3e1d" />
                  {Array.from({ length: 11 }).map((_, b) => (
                    <rect key={b} x={12 + b * 16.5} y={14 + r * 50 + ((b * 7 + r) % 3) * 3} width="13" height={36 - ((b * 7 + r) % 3) * 3} fill={['#d8473c', '#4b7fd1', '#f2c14e', '#5fae4e', '#9b6fd1'][(b + r) % 5]} />
                  ))}
                </g>
              ))}
            </g>
          ))}
          <Floor c="#b48a62" line="#a17a55" />
        </g>
      );
    case 'hospital':
      return (
        <g>
          <rect width="640" height="360" fill="#e4f3f5" />
          <rect x="280" y="40" width="80" height="80" rx="12" fill="#fff" />
          <path d="M310,55 h20 v20 h20 v20 h-20 v20 h-20 v-20 h-20 v-20 h20 z" fill="#e2463a" />
          <rect x="430" y="180" width="180" height="40" rx="8" fill="#fff" stroke="#b9c9d0" strokeWidth="3" />
          <rect x="430" y="170" width="50" height="24" rx="8" fill="#cfe9ff" />
          <rect x="440" y="220" width="8" height="30" fill="#9aa7b0" />
          <rect x="592" y="220" width="8" height="30" fill="#9aa7b0" />
          <path d="M40,30 h120 v220 h-120 z" fill="#9fd3c7" opacity=".7" />
          <Floor c="#cfdde2" line="#bdcdd3" />
        </g>
      );
    case 'shop':
      return (
        <g>
          <rect width="640" height="360" fill="#fbe9d0" />
          {[0, 1, 2].map((r) => (
            <g key={r}>
              <rect x="30" y={60 + r * 60} width="300" height="8" fill="#a9673b" />
              {Array.from({ length: 9 }).map((_, b) => (
                <rect key={b} x={40 + b * 32} y={30 + r * 60} width="22" height="30" rx="4" fill={['#d8473c', '#4b7fd1', '#f2c14e', '#5fae4e', '#e8743b'][(b + r) % 5]} />
              ))}
            </g>
          ))}
          <rect x="430" y="180" width="190" height="80" fill="#a9673b" />
          <rect x="470" y="150" width="60" height="34" rx="4" fill="#3a3f4a" />
          <rect x="478" y="156" width="44" height="14" fill="#8fe0c9" />
          <g className="swing">
            <rect x="380" y="60" width="70" height="40" rx="6" fill="#fff" stroke="#d8473c" strokeWidth="3" />
            <text x="415" y="88" textAnchor="middle" fontSize="20" fontWeight="800" fill="#d8473c">฿99</text>
          </g>
          <Floor c="#d9c7a8" line="#c8b391" />
        </g>
      );
    default:
      return (
        <g>
          <rect width="640" height="360" fill="#f1e6cf" />
          <Window x={40} y={60} w={100} h={110} />
          <rect x="190" y="46" width="270" height="140" rx="6" fill="#8a5a3c" />
          <rect x="198" y="54" width="254" height="124" fill="#2f5e4e" />
          <text x="325" y="125" textAnchor="middle" fontSize="30" fill="#f4f1e6" fontFamily="Comic Sans MS, Chalkboard SE, cursive" className="chalk">
            {board || 'ABC'}
          </text>
          <path d="M215,150 q30,-10 60,0" stroke="#f4f1e6" strokeWidth="2" fill="none" opacity=".6" />
          <circle cx="560" cy="90" r="26" fill="#fff" stroke="#8a5a3c" strokeWidth="5" />
          <line x1="560" y1="90" x2="560" y2="74" stroke={INK} strokeWidth="3" />
          <line className="tick" x1="560" y1="90" x2="572" y2="90" stroke={INK} strokeWidth="3" />
          <Floor />
          <rect x="0" y="292" width="110" height="12" fill="#d39a5e" />
          <rect x="530" y="292" width="110" height="12" fill="#d39a5e" />
        </g>
      );
  }
}

/* ---------------- ฉากรวม ---------------- */

export default function CartoonScene({ c, pics }: { c: Cartoon; pics: { e: string }[] }) {
  const giver = c.actors[0];
  const taker = c.actors[1];
  const flyProp = c.give && giver && taker ? giver.prop ?? taker.prop : null;
  const main = c.actors[0];
  return (
    <svg className="cartoon" viewBox="0 0 640 360" role="img" aria-label="ภาพประกอบประโยค">
      <Background bg={c.bg} board={c.board} />
      {c.actors.map((a, k) => (
        <Person key={k} a={a} delay={k * 0.35} />
      ))}

      {flyProp && (
        <g transform={`translate(${giver.x + 72},${FEET - 130})`}>
          <g className="fly-prop" style={{ ['--dx' as string]: `${taker.x - giver.x - 144}px` }}>
            <g transform="scale(1.4)"><PropShape p={flyProp} /></g>
          </g>
        </g>
      )}
      {c.give && !flyProp && pics[0] && giver && taker && (
        <g transform={`translate(${giver.x + 72},${FEET - 136})`}>
          <g className="fly-prop" style={{ ['--dx' as string]: `${taker.x - giver.x - 144}px` }}>
            <text fontSize="30" textAnchor="middle">{pics[0].e}</text>
          </g>
        </g>
      )}

      {c.bubble.length > 0 && main && (
        <g transform={`translate(${Math.min(Math.max(main.x + 120, 130), 530)},24)`}><g className="thought">
          <circle cx="-60" cy="96" r="6" fill="#fff" />
          <circle cx="-44" cy="80" r="9" fill="#fff" />
          <ellipse cx="0" cy="34" rx={34 + c.bubble.length * 22} ry="38" fill="#fff" stroke="#e3e3e3" strokeWidth="2" />
          {c.bubble.map((e, k) => (
            <text key={k} x={(k - (c.bubble.length - 1) / 2) * 46} y="48" fontSize="36" textAnchor="middle">{e}</text>
          ))}
          {c.bubbleNo && (
            <g className="stamp-x" stroke="#e2463a" strokeWidth="7" strokeLinecap="round">
              <line x1="-26" y1="10" x2="26" y2="60" />
              <line x1="26" y1="10" x2="-26" y2="60" />
            </g>
          )}
        </g></g>
      )}
    </svg>
  );
}
