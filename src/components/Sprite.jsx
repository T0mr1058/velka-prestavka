// Celotělová figurka do 2D mapy: hráč i postavy. Vzhled a činnost přichází ze scénáře.
// Animace (chůze, činnosti) jsou v index.css pod třídami .walking a .fx-*.
const INK = '#2a211d'
const SHOULDER_L = [10.25, 25], SHOULDER_R = [29.75, 25]

const HAIR = {
  short: { front: 'M8.5 13q0-11 11.5-11t11.5 11q-3-4-7-5-5 3-12 3-3 0-4 2z' },
  long: { back: 'M7.5 14q0-13 12.5-13t12.5 13v15h-5l-1-8H13l-1 8H7.5z', front: 'M8.5 13q0-11 11.5-11t11.5 11q-6-5-11.5-5T8.5 13z' },
  curly: { circles: [[11, 9, 4.5], [15, 5, 5], [21, 3.5, 5.2], [27, 5.5, 5], [30, 10, 4.2]] },
  bun: { front: 'M8.5 12q0-10 11.5-10t11.5 10q-5-4-11.5-4T8.5 12z', circles: [[20, 1.5, 4.5]] },
  ponytail: { back: 'M28 6q10 4 6 20-3 0-4-6z', front: 'M8.5 12q0-10 11.5-10t11.5 10q-5-4-11.5-4T8.5 12z' },
  bowl: { front: 'M8 12.5q0-11 12-11t12 11z' },
  fringe: { front: 'M8.5 14q0-12 11.5-12t11.5 12q-2-5-5-6-6 5-17 6z' },
}

const FACES = {
  player: { eyes: 'dots', mouth: 'M17 20q3 2.5 6 0' },
  neutral: { brows: ['M13 10.5q2.5-1.2 5 0', 'M22 10.5q2.5-1.2 5 0'], eyes: 'dots', mouth: 'M17.5 20.8h5' },
  stressed: { brows: ['M13 11L18 9', 'M22 9l5 2'], eyes: 'wide', mouth: 'M16.5 21.5q1.2-1.6 2.4 0t2.4 0 2.4 0', sweat: true },
  relieved: { brows: ['M13 9.5q2.5-1.6 5 0', 'M22 9.5q2.5-1.6 5 0'], eyes: 'arcs', mouth: 'M16.5 19.5q3.5 3.5 7 0', blush: true },
  angry: { brows: ['M13 9l5 2', 'M22 11l5-2'], eyes: 'dots', mouth: 'M17 22q3-2.5 6 0', angry: true },
}

// Natočení paží (stupně, kladné = ruka doleva) podle rekvizity.
const ARMS = { none: [0, 0], phone: [-40, 40], tin: [-40, 40], bottle: [-8, 6], vape: [-6, 55], bag: [-28, 28] }

function Face({ mood }) {
  const f = FACES[mood] || FACES.neutral
  return (
    <g className="face" stroke={INK} strokeWidth="1.4" strokeLinecap="round" fill="none">
      {f.brows?.map((d) => <path key={d} d={d} />)}
      <g className="eyes">
        {f.eyes === 'arcs'
          ? <><path d="M14 15.5q1.5-2 3 0" /><path d="M23 15.5q1.5-2 3 0" /></>
          : <g fill={INK} stroke="none"><ellipse cx="15.5" cy="15" rx="1.6" ry={f.eyes === 'wide' ? 2.4 : 2} /><ellipse cx="24.5" cy="15" rx="1.6" ry={f.eyes === 'wide' ? 2.4 : 2} /></g>}
      </g>
      <path d={f.mouth} />
      <g stroke="none">
        {(f.blush || mood === 'player') && <><circle cx="12.5" cy="18.5" r="1.8" fill="#f08a7a" opacity=".45" /><circle cx="27.5" cy="18.5" r="1.8" fill="#f08a7a" opacity=".45" /></>}
        {f.angry && <><circle cx="12.5" cy="18.5" r="2.2" fill="#e0503c" opacity=".4" /><circle cx="27.5" cy="18.5" r="2.2" fill="#e0503c" opacity=".4" /></>}
        {f.sweat && <path d="M31 6q2.2 3 0 4.2-2.2-1.2 0-4.2z" fill="#8cc8ff" />}
      </g>
    </g>
  )
}

function Prop({ prop, shirt }) {
  if (prop === 'phone') return <g className="phone"><rect x="16" y="28.5" width="8" height="11" rx="1.6" fill="#1d2326" /><rect className="screen" x="17" y="29.5" width="6" height="8.5" rx="1" fill="#8fd3ff" /></g>
  if (prop === 'tin') return <g><circle cx="20" cy="34" r="4.4" fill="#e9eef2" stroke="#7d8a94" strokeWidth="1" /><circle cx="20" cy="34" r="2.6" fill="none" stroke="#3b82c4" strokeWidth="1.2" /></g>
  if (prop === 'bag') return <g><rect x="12.5" y="44" width="15" height="11" rx="4" fill="#3d4f7a" /><rect x="15" y="47" width="10" height="5" rx="2" fill="#2e3c60" /><ellipse cx="20" cy="49" rx="5" ry="3" fill="#f5c84c" opacity=".35" /></g>
  return null
}

function HandProp({ prop }) {
  if (prop === 'bottle') return <g><rect x="27.3" y="33" width="5" height="10" rx="1.6" fill="#f0a030" /><rect x="28.3" y="31" width="3" height="2.4" fill="#4fae7b" /><rect x="27.8" y="37" width="4" height="3" fill="#7fd6b0" opacity=".9" /></g>
  if (prop === 'vape') return <g><rect x="28" y="33" width="3.5" height="8" rx="1.5" fill="#e07fae" /><rect x="28.8" y="31.3" width="2" height="2.2" rx=".6" fill="#2a2a2a" /></g>
  if (prop === 'bag') return <rect className="napkin" x="26.5" y="36.5" width="6" height="5" rx="1" fill="#f4efe2" transform="rotate(12 29.5 39)" />
  return null
}

function Effect({ effect }) {
  if (effect === 'smoke') return null
  if (effect === 'tears') return <g fill="#8cc8ff">{[[14.5, 0], [25.5, 0.7]].map(([x, d]) => <path key={x} className="tear" style={{ animationDelay: `${d}s` }} d={`M${x} 17q1.3 2 0 3-1.3-1 0-3z`} />)}</g>
  if (effect === 'laugh') return <text className="pop" x="33" y="5" fontSize="6.5" fontWeight="800" fill="#f4efe2">haha</text>
  if (effect === 'hearts') return <g>{[0, 1.2].map((d) => <g key={d} className="bubble" style={{ animationDelay: `${d}s` }}><rect x="22" y="22" width="9" height="6.5" rx="2.5" fill="#f4efe2" /><text x="26.5" y="27.2" fontSize="5" textAnchor="middle" fill="#e0607e">♥</text></g>)}</g>
  if (effect === 'drip') return <g fill="#f5c84c">{[0, 0.5, 1].map((d, i) => <circle key={d} className="drip" style={{ animationDelay: `${d}s` }} cx={15 + i * 5} cy="55" r="1" />)}</g>
  return null
}

export function Sprite({ look, mood = 'neutral', activity = {}, emoji, size = 1, stool = true }) {
  const { skin = '#eec5a0', hair = '#4a2f1d', hairStyle = 'short', shirt = '#4d7d8f', accessory } = look
  const pose = activity.pose || 'stand', prop = activity.prop || 'none', effect = activity.effect || 'none'
  const H = HAIR[hairStyle] || HAIR.short
  const [al, ar] = ARMS[prop] || ARMS.none
  const sit = pose === 'sit'
  const arm = (side, angle, children) => {
    const [sx, sy] = side === 'l' ? SHOULDER_L : SHOULDER_R
    return (
      <g className={`arm arm-${side}`}>
        <g transform={`rotate(${angle} ${sx} ${sy})`} style={{ transformBox: 'view-box' }}>
          <rect x={sx - 2.75} y={sy} width="5.5" height="14" rx="2.75" fill={shirt} />
          {children}
          <circle cx={sx} cy={sy + 13.5} r="2.6" fill={skin} />
        </g>
      </g>
    )
  }
  return (
    <svg className={`sprite fx-${effect}`} viewBox="-6 -6 52 64" width={52 * size} height={64 * size} aria-hidden style={{ margin: `${-6 * size}px` }}>
      {sit && stool && <rect x="7" y="43" width="26" height="7" rx="2" fill="#5d4a3a" />}
      <g className="sprite-body">
        <g transform={sit ? 'translate(0 5)' : undefined}>
          {sit
            ? <><rect x="12.5" y="38" width="7" height="9" rx="3" fill="#2d3a4f" /><rect x="20.5" y="38" width="7" height="9" rx="3" fill="#2d3a4f" /></>
            : <><rect className="leg leg-l" x="13" y="39" width="6" height="14" rx="3" fill="#2d3a4f" /><rect className="leg leg-r" x="21" y="39" width="6" height="14" rx="3" fill="#2d3a4f" /></>}
          {accessory === 'hood' && <path d="M5 21q-1-20 15-20t15 20q0 5-4 7H9q-4-2-4-7z" fill={shirt} />}
          {H.back && <path d={H.back} fill={hair} />}
          {prop === 'none' && arm('r', ar)}
          <rect x="10" y="23" width="20" height="19" rx="7" fill={shirt} />
          <rect x="10" y="23" width="20" height="19" rx="7" fill="#000" opacity=".08" />
          {emoji && <text className="front" x="20" y="37" textAnchor="middle" fontSize="9">{emoji}</text>}
          <Prop prop={prop} shirt={shirt} />
          {arm('l', al)}
          {prop !== 'none' && arm('r', ar, <HandProp prop={prop} />)}
          <g className="head">
            <circle cx="20" cy="14" r="11.5" fill={skin} />
            {H.front && <path className="front" d={H.front} fill={accessory === 'cap' ? 'none' : hair} />}
            {H.circles?.map(([x, y, r]) => <circle className="front" key={x + ',' + y} cx={x} cy={y} r={r} fill={hair} />)}
            {emoji && <path className="back" d="M8.5 14q0-12 11.5-12t11.5 12v3q-11 4-23 0z" fill={hair} />}
            <Face mood={mood} />
            {accessory === 'cap' && <g fill={shirt}><path d="M8.5 11q0-9.5 11.5-9.5t11.5 9.5z" /><path d="M7 10.5h26q-1 3-4 3H11q-3 0-4-3z" opacity=".85" /></g>}
            {accessory === 'glasses' && <g fill="none" stroke={INK} strokeWidth="1.1"><circle cx="15.5" cy="15" r="3.4" /><circle cx="24.5" cy="15" r="3.4" /><path d="M18.9 15h2.2" /></g>}
            {accessory === 'headphones' && <g><path d="M7.5 14q0-13 12.5-13t12.5 13" fill="none" stroke="#23282b" strokeWidth="2.2" /><rect x="5.5" y="11" width="4" height="8" rx="1.8" fill="#23282b" /><rect x="30.5" y="11" width="4" height="8" rx="1.8" fill="#23282b" /></g>}
            {prop === 'vape' && <g fill="#f3d9e6">{[0, 0.9, 1.8].map((d) => <circle key={d} className="puff" style={{ animationDelay: `${d}s` }} cx="24" cy="20" r="2.4" />)}</g>}
          </g>
          <Effect effect={effect} />
        </g>
      </g>
    </svg>
  )
}

// Hráč: vzhled z přezdívky, pleť a vlasy podle id (stále stejné).
const SKINS = ['#f3cfb0', '#e8b48c', '#c98e62', '#a9714b', '#7a4e33']
const HAIRS = ['#2b1d17', '#4a2f1d', '#7a4a21', '#c9a04a', '#1c1412', '#b5532a']
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
export function PlayerSprite({ student, size = 1 }) {
  const h = hash(student.id || student.nickname)
  return <Sprite look={{ skin: SKINS[h % SKINS.length], hair: HAIRS[(h >> 3) % HAIRS.length], shirt: student.color }} mood="player" emoji={student.emoji} size={size} />
}
