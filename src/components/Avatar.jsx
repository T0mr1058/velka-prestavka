// Stylizovaný SVG avatar; vzhled i nálada přicházejí ze scénáře.
const INK = '#2a211d'
const FACE = {
  neutral: { brows: ['M34 43q6-3 11 0', 'M55 43q5-3 11 0'], mouth: <path d="M42 66h16" /> },
  stressed: { brows: ['M34 44l11-5', 'M55 39l11 5'], mouth: <path d="M40 68q3-5 6 0t6 0 6 0" /> },
  relieved: { brows: ['M34 41q6-4 11-1', 'M55 40q5-3 11 1'], mouth: <path d="M40 63q10 11 20 0" /> },
  angry: { brows: ['M33 39l13 6', 'M54 45l13-6'], mouth: <path d="M41 70q9-8 18 0" /> },
}
const HAIR = {
  short: <path d="M26 48q-3-30 24-31 28 0 24 31l-5-13q-19 2-28-6-9 5-10 10z" />,
  long: <><path d="M25 46q-2-31 25-31t25 31v34h-9V42q-18-3-25-13-6 10-7 14v37h-9z" /></>,
  curly: <g><circle cx="30" cy="35" r="9" /><circle cx="39" cy="26" r="10" /><circle cx="51" cy="23" r="11" /><circle cx="63" cy="27" r="10" /><circle cx="71" cy="36" r="8" /></g>,
  bun: <g><circle cx="50" cy="12" r="9" /><path d="M26 47q0-29 24-29t24 29q-9-12-24-14-15 2-24 14z" /></g>,
  ponytail: <g><path d="M70 26q22 8 12 42-8-2-8-12z" /><path d="M26 47q0-30 24-30t24 30q-5-13-20-16-17 1-28 16z" /></g>,
  bowl: <path d="M25 47q-1-31 25-31t25 31q-5-6-10-5H35q-6-1-10 5z" />,
  fringe: <path d="M25 52q-3-36 25-36t25 34l-6-11q-12 0-18-7-5 14-20 17z" />,
}
const MOOD_LABEL = { neutral: 'klidný výraz', stressed: 've stresu', relieved: 's úlevou', angry: 'naštvaný výraz' }
export function Avatar({ character, mood = character.mood, className = '' }) {
  const { skin = '#eec5a0', hair = '#4a2f1d', hairStyle = 'short', shirt = '#4d7d8f', accessory } = character.avatar || {}
  const f = FACE[mood] || FACE.neutral
  const relieved = mood === 'relieved'
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label={`${character.name}, ${MOOD_LABEL[mood] || ''}`}>
      {accessory === 'hood' && <path d="M18 92q-6-76 32-80 38 4 32 80z" fill={shirt} opacity=".75" />}
      <path d="M10 102q2-22 26-24h28q24 2 26 24z" fill={shirt} />
      <path d="M42 70h16v12q-8 7-16 0z" fill={skin} /><path d="M42 74q8 6 16 0v5q-8 6-16 0z" fill="#000" opacity=".12" />
      <circle cx="27" cy="53" r="5" fill={skin} /><circle cx="73" cy="53" r="5" fill={skin} />
      <path d="M28 45q0-23 22-23t22 23v10q0 23-22 23T28 55z" fill={skin} />
      <g fill={hair}>{HAIR[hairStyle] || HAIR.short}</g>
      {accessory === 'cap' && <g fill={shirt}><path d="M26 38q0-24 24-24t24 24z" /><path d="M24 36h34q18 0 25 5H24z" /></g>}
      <g fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        {f.brows.map((d) => <path key={d} d={d} style={{ transition: 'd .3s' }} />)}
        {relieved ? <><path d="M35 52q5-5 9 0" /><path d="M56 52q5-5 9 0" /></> : <g fill={INK} stroke="none"><ellipse cx="40" cy="51" rx="2.8" ry={mood === 'stressed' ? 4 : 3.2} /><ellipse cx="60" cy="51" rx="2.8" ry={mood === 'stressed' ? 4 : 3.2} /></g>}
        <path d="M50 53l-2 6h3" strokeWidth="1.8" opacity=".5" />
        {f.mouth}
        {accessory === 'glasses' && <><circle cx="40" cy="51" r="8" /><circle cx="60" cy="51" r="8" /><path d="M48 51h4" /></>}
      </g>
      {mood === 'stressed' && <path d="M71 36q6 8 0 10-6-2 0-10z" fill="#8cc8ff" />}
      {mood === 'angry' && <g fill="#e0503c" opacity=".35"><circle cx="35" cy="60" r="5" /><circle cx="65" cy="60" r="5" /></g>}
      {relieved && <g fill="#f08a7a" opacity=".4"><circle cx="35" cy="60" r="4.5" /><circle cx="65" cy="60" r="4.5" /></g>}
      {accessory === 'headphones' && <g><path d="M24 52Q22 12 50 12t26 40" fill="none" stroke="#23282b" strokeWidth="4" /><rect x="19" y="46" width="9" height="16" rx="4" fill="#23282b" /><rect x="72" y="46" width="9" height="16" rx="4" fill="#23282b" /></g>}
    </svg>
  )
}
export const Badge = ({ student, className = 'size-10 text-xl' }) => (
  <span aria-hidden className={`grid shrink-0 place-items-center rounded-full ${className}`} style={{ background: student.color }}>{student.emoji}</span>
)
