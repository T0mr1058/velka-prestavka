// Kresba vybavení místností pohledem shora. Rozměry přichází v pixelech.
const WOOD = '#9a7350', WOOD_D = '#6f5139', METAL = '#7d97ab', LINE = 'rgb(0 0 0 / .35)'

function Art({ d, w, h }) {
  switch (d.kind) {
    case 'lockers': {
      const n = Math.round(d.w), u = w / n
      return Array.from({ length: n }, (_, i) => (
        <g key={i} transform={`translate(${i * u} 0)`}>
          <rect x="1" y="0" width={u - 2} height={h} rx="3" fill={i % 3 === 1 ? '#6c94b4' : METAL} stroke={LINE} />
          {[0.25, 0.37, 0.49].map((v) => <line key={v} x1={u * 0.25} x2={u * 0.75} y1={h * v} y2={h * v} stroke={LINE} strokeWidth="2" />)}
          <rect x={u * 0.7} y={h * 0.62} width="4" height="10" rx="1" fill="#2a3540" />
        </g>
      ))
    }
    case 'bench': {
      const v = d.vertical, n = 3
      return <>
        <rect width={w} height={h} rx="5" fill={WOOD} stroke={WOOD_D} strokeWidth="2" />
        {Array.from({ length: n - 1 }, (_, i) => v
          ? <line key={i} x1={(w / n) * (i + 1)} x2={(w / n) * (i + 1)} y1="3" y2={h - 3} stroke={WOOD_D} strokeWidth="2" />
          : <line key={i} y1={(h / n) * (i + 1)} y2={(h / n) * (i + 1)} x1="3" x2={w - 3} stroke={WOOD_D} strokeWidth="2" />)}
      </>
    }
    case 'bag': return <><rect x="2" y="4" width={w - 4} height={h - 6} rx="8" fill="#3d4f7a" /><path d={`M${w * 0.3} 6q${w * 0.2}-8 ${w * 0.4} 0`} stroke="#2a3656" strokeWidth="3" fill="none" /></>
    case 'ball': return <><circle cx={w / 2} cy={h / 2} r={w / 2 - 1} fill="#e07a33" /><path d={`M${w / 2} 1v${h - 2}M1 ${h / 2}h${w - 2}`} stroke="#5a2b10" strokeWidth="1.5" /></>
    case 'vending': return <>
      <rect width={w} height={h} rx="4" fill={d.tone} stroke={LINE} strokeWidth="2" />
      <rect x={w * 0.1} y={h * 0.12} width={w * 0.58} height={h * 0.62} rx="3" fill="#cfe6f2" opacity=".85" />
      {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <circle key={`${r}${c}`} cx={w * (0.2 + c * 0.19)} cy={h * (0.24 + r * 0.19)} r={w * 0.05} fill={['#f5c84c', '#ff7d66', '#7fd6b0'][(r + c) % 3]} />))}
      <rect x={w * 0.76} y={h * 0.2} width={w * 0.12} height={h * 0.3} rx="2" fill="#222" />
      <rect x={w * 0.1} y={h * 0.8} width={w * 0.58} height={h * 0.1} rx="2" fill="#111" />
    </>
    case 'bin': return <><circle cx={w / 2} cy={h / 2} r={w / 2 - 2} fill="#56616a" stroke="#2c3338" strokeWidth="3" /><circle cx={w / 2} cy={h / 2} r={w / 4} fill="#2c3338" /></>
    case 'table': return <>
      {[0, 90, 180, 270].map((a) => <circle key={a} cx={w / 2 + Math.cos((a * Math.PI) / 180) * w * 0.4} cy={h / 2 + Math.sin((a * Math.PI) / 180) * h * 0.4} r={w * 0.11} fill="#3a4a46" />)}
      <circle cx={w / 2} cy={h / 2} r={w * 0.3} fill="#d9d2c0" stroke={LINE} strokeWidth="2" /><circle cx={w * 0.44} cy={h * 0.46} r="4" fill="#ff7d66" />
    </>
    case 'plant': return <>
      <circle cx={w / 2} cy={h / 2} r={w * 0.36} fill="#8a5a3c" />
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={w / 2 + Math.cos((a * Math.PI) / 180) * w * 0.2} cy={h / 2 + Math.sin((a * Math.PI) / 180) * h * 0.2} rx={w * 0.2} ry={w * 0.13} transform={`rotate(${a} ${w / 2 + Math.cos((a * Math.PI) / 180) * w * 0.2} ${h / 2 + Math.sin((a * Math.PI) / 180) * h * 0.2})`} fill="#4fae7b" />)}
      <circle cx={w / 2} cy={h / 2} r={w * 0.1} fill="#3b8f5a" />
    </>
    case 'stalls': {
      const n = d.count, u = w / n
      return Array.from({ length: n }, (_, i) => {
        const busy = i === 1
        return (
          <g key={i} transform={`translate(${i * u} 0)`}>
            <rect width={u} height={h} fill="#c9cfd6" stroke="#8b949c" strokeWidth="3" />
            <ellipse cx={u / 2} cy={h * 0.3} rx={u * 0.16} ry={h * 0.17} fill="#fff" stroke="#9aa3ab" strokeWidth="2" />
            <rect x={u * 0.33} y="2" width={u * 0.34} height={h * 0.1} rx="2" fill="#e8ecef" />
            <rect x="5" y={h - 9} width={u - 10} height="7" rx="2" fill={busy ? '#a85a50' : '#6b8aa0'} />
            <circle cx={u / 2} cy={h - 14} r="3" fill={busy ? '#e0503c' : '#4fae7b'} />
          </g>
        )
      })
    }
    case 'sinks': return <>
      <rect width={w} height={h} rx="3" fill="#dfe4e8" stroke="#9aa3ab" strokeWidth="2" />
      {[0.2, 0.5, 0.8].map((v) => <g key={v}><ellipse cx={w * 0.55} cy={h * v} rx={w * 0.3} ry={h * 0.1} fill="#fff" stroke="#9aa3ab" strokeWidth="2" /><rect x="2" y={h * v - 2} width={w * 0.25} height="4" fill="#7d8a94" /></g>)}
    </>
    case 'mirror': return <rect width={w} height={h} rx="3" fill="#bfe1ef" opacity=".55" stroke="#e8f4f8" />
    case 'puddle': return <ellipse cx={w / 2} cy={h / 2} rx={w / 2 - 2} ry={h / 2 - 2} fill="#8fc3e6" opacity=".35" />
    case 'windows': return Array.from({ length: 4 }, (_, i) => <rect key={i} x={(w / 4) * i + 6} width={w / 4 - 12} height={h} rx="2" fill="#a9d4ec" opacity=".75" />)
    case 'board': return <>
      <rect width={w} height={h} rx="3" fill="#b8875a" stroke={WOOD_D} strokeWidth="2" />
      {['#f5c84c', '#fff', '#7fd6b0', '#ff9b87', '#8cb8ff'].map((c, i) => <rect key={c} x={8 + i * (w - 16) / 5} y={h * (i % 2 ? 0.3 : 0.18)} width={(w - 16) / 6} height={h * 0.55} fill={c} transform={`rotate(${i % 2 ? 4 : -3} ${10 + i * (w - 16) / 5} ${h / 2})`} />)}
    </>
    case 'rug': return <rect width={w} height={h} rx="10" fill="#e6d3a6" opacity=".18" stroke="#e6d3a6" strokeOpacity=".35" strokeDasharray="6 5" strokeWidth="2" />
    case 'stairs': {
      const n = 7
      return <>
        <rect width={w} height={h} fill="#8d9a96" />
        {Array.from({ length: n }, (_, i) => <rect key={i} y={(h / n) * i} width={w} height={h / n} fill={`hsl(160 6% ${68 - i * 4}%)`} stroke="rgb(0 0 0 / .25)" />)}
        <rect x={w - 7} width="5" height={h} fill="#5d4a3a" />
      </>
    }
    case 'beanbag': return <><ellipse cx={w / 2} cy={h / 2} rx={w / 2 - 1} ry={h / 2 - 1} fill={d.tone} /><ellipse cx={w * 0.45} cy={h * 0.42} rx={w * 0.25} ry={h * 0.2} fill="#fff" opacity=".18" /></>
    case 'counter': return <>
      <rect width={w} height={h} rx="3" fill="#a9b3b8" stroke="#6c777d" strokeWidth="2" />
      {[0.15, 0.4, 0.65].map((v) => <rect key={v} x={w * v} y={h * 0.2} width={w * 0.18} height={h * 0.6} rx="3" fill="#d9e0e3" stroke="#6c777d" />)}
    </>
    case 'canteen': return <>
      {[0.12, 0.42, 0.72].flatMap((v) => [-0.42, 1.02].map((t) => <rect key={v + ',' + t} x={w * v} y={h * t} width={w * 0.16} height={h * 0.4} rx="3" fill="#5d7f9a" stroke="#3d5568" />))}
      <rect width={w} height={h} rx="4" fill="#d9c7a3" stroke={WOOD_D} strokeWidth="2" />
      {[0.12, 0.55].map((v) => <g key={v}><rect x={w * v} y={h * 0.18} width={w * 0.3} height={h * 0.62} rx="3" fill="#ff9b87" opacity=".8" /><circle cx={w * (v + 0.1)} cy={h * 0.5} r={h * 0.14} fill="#fff" /></g>)}
      <circle cx={w * 0.9} cy={h * 0.35} r={h * 0.1} fill="#f5c84c" />
    </>
    case 'blackboard': return <><rect width={w} height={h} rx="2" fill="#24473b" stroke={WOOD_D} strokeWidth="3" /><path d={`M${w * 0.1} ${h * 0.5}q${w * 0.1}-6 ${w * 0.2} 0t${w * 0.2} 0M${w * 0.6} ${h * 0.45}h${w * 0.25}`} stroke="#f4efe2" strokeWidth="2" fill="none" opacity=".7" /></>
    case 'desk': return <>
      {d.chairs && [0.2, 0.62].map((v) => <rect key={v} x={w * v} y={h * 1.1} width={w * 0.2} height={h * 0.55} rx="3" fill="#5d7f9a" stroke="#3d5568" />)}<rect width={w} height={h} rx="3" fill={d.tone || '#b59671'} stroke={WOOD_D} strokeWidth="2" /><rect x={w * 0.15} y={h * 0.25} width={w * 0.2} height={h * 0.45} fill="#f4efe2" opacity=".8" /></>
    case 'bars': return Array.from({ length: 12 }, (_, i) => <rect key={i} x={(w / 12) * i + 4} width="6" height={h} fill={WOOD} />)
    case 'mat': return <rect width={w} height={h} rx="6" fill="#3e64a8" stroke="#2a4677" strokeWidth="3" />
    case 'lockedDoor': return <>
      <rect x="2" y={h * 0.15} width={w - 4} height={h * 0.7} rx="3" fill="#7a5a3e" stroke="#4a3626" strokeWidth="2" />
      <line x1={w / 2} x2={w / 2} y1={h * 0.15} y2={h * 0.85} stroke="#4a3626" strokeWidth="2" />
      <rect x={w / 2 - 7} y={h * 0.38} width="14" height="11" rx="2" fill="#d9b44a" /><path d={`M${w / 2 - 4} ${h * 0.4}v-4a4 4 0 0 1 8 0v4`} stroke="#d9b44a" strokeWidth="2.5" fill="none" />
    </>
    case 'hooks': return <>
      <rect width={w * 0.35} height={h} rx="2" fill="#7d6450" />
      {['#d0634f', '#4f8fd0', '#f5c84c', '#7fd6b0', '#9a72d8'].map((c, i) => <path key={c} d={`M${w * 0.2} ${h * (0.05 + i * 0.19)}h${w * 0.75}l-${w * 0.1} ${h * 0.15}h-${w * 0.6}z`} fill={c} stroke="rgb(0 0 0 / .3)" />)}
    </>
    case 'towel': return <rect width={w} height={h} rx="3" fill="#f4efe2" stroke="#c9c2b0" strokeDasharray="3 2" />
    case 'shoes': return <>
      <rect width={w} height={h} rx="3" fill="#6f5139" />
      {[0.08, 0.38, 0.68].map((v, i) => <g key={v}>{[0, 0.13].map((o) => <ellipse key={o} cx={w * (v + 0.06 + o)} cy={h / 2} rx={w * 0.05} ry={h * 0.32} fill={['#f4efe2', '#d0634f', '#23282b'][i]} />)}</g>)}
    </>
    case 'coffee': return <>
      <rect width={w} height={h} rx="4" fill="#3a3330" stroke={LINE} strokeWidth="2" />
      <rect x={w * 0.15} y={h * 0.15} width={w * 0.7} height={h * 0.25} rx="2" fill="#8fd3ff" opacity=".7" />
      <rect x={w * 0.3} y={h * 0.55} width={w * 0.4} height={h * 0.32} rx="2" fill="#1b1716" /><circle cx={w / 2} cy={h * 0.72} r={w * 0.1} fill="#f4efe2" />
    </>
    case 'marks': return Array.from({ length: 4 }, (_, i) => <rect key={i} x={(w / 4) * i + 6} y={h * 0.3} width={w / 4 - 12} height={h * 0.4} rx="2" fill="#f5c84c" opacity=".35" />)
    case 'dryer': return <><rect width={w} height={h} rx="4" fill="#dfe4e8" stroke="#9aa3ab" strokeWidth="2" /><rect x={w * 0.25} y={h * 0.65} width={w * 0.5} height={h * 0.18} rx="2" fill="#555" /></>
    case 'towels': return <><rect width={w} height={h} rx="3" fill="#cfd6dc" stroke="#9aa3ab" strokeWidth="2" /><rect x={w * 0.2} y={h * 0.7} width={w * 0.6} height={h * 0.25} fill="#fff" /></>
    case 'sign': return <><rect width={w} height={h} rx="4" fill="#f5c84c" opacity=".9" /><path d={`M${w * 0.2} ${h * 0.75}l${w * 0.1}-${h * 0.5}l${w * 0.1} ${h * 0.5}z`} fill="#2a211d" /><rect x={w * 0.5} y={h * 0.35} width={w * 0.35} height={h * 0.12} fill="#2a211d" /><rect x={w * 0.5} y={h * 0.58} width={w * 0.25} height={h * 0.12} fill="#2a211d" /></>
    case 'shelf': return <>
      <rect width={w} height={h} rx="2" fill="#7a5a3e" stroke="#4a3626" strokeWidth="2" />
      {Array.from({ length: 14 }, (_, i) => <rect key={i} x={4 + i * ((w - 8) / 14)} y={h * 0.15} width={(w - 8) / 14 - 1.5} height={h * (0.55 + (i % 3) * 0.1)} fill={['#d0634f', '#4f8fd0', '#f5c84c', '#7fd6b0', '#9a72d8', '#e07fae'][i % 6]} />)}
    </>
    case 'lamp': return <><circle cx={w / 2} cy={h / 2} r={w * 0.45} fill="#f5c84c" opacity=".25" /><circle cx={w / 2} cy={h / 2} r={w * 0.28} fill="#f7e3a1" stroke="#c9a04a" strokeWidth="2" /></>
    case 'cupboard': return <><rect width={w} height={h} rx="3" fill="#8a6a48" stroke={WOOD_D} strokeWidth="2" /><line x1={w / 2} x2={w / 2} y1="3" y2={h - 3} stroke={WOOD_D} strokeWidth="2" /><circle cx={w / 2 - 5} cy={h / 2} r="2" fill="#d9b44a" /><circle cx={w / 2 + 5} cy={h / 2} r="2" fill="#d9b44a" /></>
    case 'court': return <g fill="none" stroke="#f4efe2" strokeOpacity=".55" strokeWidth="3">
      <rect width={w} height={h} rx="2" /><path d={`M0 ${h / 2}H${w}`} /><circle cx={w / 2} cy={h / 2} r={h * 0.14} />
      <path d={`M${w * 0.3} 0v${h * 0.22}a${w * 0.2} ${h * 0.1} 0 0 0 ${w * 0.4} 0V0`} />
    </g>
    case 'hoop': return <><rect x={w * 0.15} width={w * 0.7} height={h * 0.35} rx="2" fill="#fff" stroke="#c74a3f" strokeWidth="2" /><ellipse cx={w / 2} cy={h * 0.6} rx={w * 0.2} ry={h * 0.18} fill="none" stroke="#e07a33" strokeWidth="3" /></>
    case 'poster': return <><rect width={w} height={h} rx="2" fill={['#ff9b87', '#8cb8ff', '#7fd6b0', '#f5c84c'][d.tone % 4]} /><rect x={w * 0.12} y={h * 0.25} width={w * 0.5} height={h * 0.18} fill="#2a211d" opacity=".6" /><rect x={w * 0.12} y={h * 0.55} width={w * 0.7} height={h * 0.12} fill="#2a211d" opacity=".35" /></>
    case 'clock': return <><circle cx={w / 2} cy={h / 2} r={h * 0.46} fill="#f4efe2" stroke="#2a211d" strokeWidth="2" /><path d={`M${w / 2} ${h / 2}v-${h * 0.3}M${w / 2} ${h / 2}h${h * 0.22}`} stroke="#2a211d" strokeWidth="2" strokeLinecap="round" /></>
    case 'extinguisher': return <><rect x={w * 0.15} y={h * 0.2} width={w * 0.7} height={h * 0.78} rx={w * 0.3} fill="#d33b2c" /><rect x={w * 0.3} y="0" width={w * 0.4} height={h * 0.25} fill="#2a2a2a" /></>
    default: return null
  }
}

export function Decor({ d, T }) {
  const w = d.w * T, h = d.h * T
  return (
    <svg className="absolute overflow-visible" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden
      style={{ left: d.x * T, top: d.y * T, transform: d.flip ? 'scaleY(-1)' : undefined, filter: d.solid ? 'drop-shadow(0 3px 2px rgb(0 0 0 / .35))' : undefined }}>
      <Art d={d} w={w} h={h} />
    </svg>
  )
}
