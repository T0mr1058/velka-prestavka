import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Eye, EyeOff, X } from 'lucide-react'
import { classStats, getCharacter } from '../engine/gameEngine.js'
import { Avatar } from './Avatar.jsx'

export function StatBars({ stats, styles, details, large }) {
  return (
    <ul className={`flex flex-col ${large ? 'gap-5' : 'gap-3'}`}>
      {stats.options.map(({ option, percent, count, top, followUps }) => {
        const color = styles.find((x) => x.id === option.style).color
        return (
          <li key={option.id}>
            <div className={`flex items-start justify-between gap-3 ${large ? 'text-xl' : 'text-sm'}`}><span className={top ? 'font-bold' : ''}>{option.label}</span><span className="shrink-0 font-bold tabular-nums">{percent} %</span></div>
            <div className={`mt-1 overflow-hidden rounded-full bg-raise ${large ? 'h-5' : 'h-2.5'}`}><div className="h-full rounded-full transition-all duration-500" style={{ width: `${percent}%`, background: color, opacity: top ? 1 : 0.55 }} /></div>
            {top && <p className={`mt-1 ${large ? 'text-base' : 'text-xs'} font-semibold text-sun`}>Nejčastější volba ({count}×)</p>}
            {details && count > 0 && <ul className="mt-1.5 flex flex-col gap-1 border-l-2 border-line pl-3 text-xs text-dim">{followUps.map((f) => <li key={f.option.id} className={`flex justify-between gap-3 ${f.top ? 'font-semibold text-chalk' : ''}`}><span>{f.option.label}</span><span className="shrink-0 tabular-nums">{f.percent} %</span></li>)}</ul>}
          </li>
        )
      })}
    </ul>
  )
}

export function Projector({ s, states, cid, setCid, onClose }) {
  const ref = useRef(null)
  const [showStats, setShowStats] = useState(true)
  const c = getCharacter(s, cid), stats = classStats(s, states, cid), i = s.characters.indexOf(c)
  const step = (d) => setCid(s.characters[(i + d + s.characters.length) % s.characters.length].id)
  const cb = useRef({})
  cb.current = { step, onClose }
  useEffect(() => {
    const key = (e) => { if (e.key === 'Escape') cb.current.onClose(); if (e.key === 'ArrowRight') cb.current.step(1); if (e.key === 'ArrowLeft') cb.current.step(-1) }
    const fs = () => { if (!document.fullscreenElement) cb.current.onClose() }
    addEventListener('keydown', key); document.addEventListener('fullscreenchange', fs)
    ref.current.requestFullscreen?.().catch(() => {})
    return () => { removeEventListener('keydown', key); document.removeEventListener('fullscreenchange', fs); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}) }
  }, [])
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={`Otázka do kruhu: ${c.name}`} className="fixed inset-0 z-30 flex flex-col overflow-auto bg-board p-6 lg:p-10">
      <header className="flex items-center gap-4">
        <Avatar character={c} className="w-20" /><div><h2 className="text-4xl font-extrabold">{c.name}</h2><p className="text-xl text-dim">{c.topic}</p></div>
        <div className="ml-auto flex gap-2">
          <button className="btn-line" onClick={() => setShowStats(!showStats)}>{showStats ? <EyeOff size={20} /> : <Eye size={20} />} {showStats ? 'Skrýt graf' : 'Ukázat graf'}</button>
          <button className="btn-line" aria-label="Předchozí postava" onClick={() => step(-1)}><ChevronLeft /></button>
          <button className="btn-line" aria-label="Další postava" onClick={() => step(1)}><ChevronRight /></button>
          <button className="btn-line" aria-label="Zavřít promítání" onClick={onClose}><X /></button>
        </div>
      </header>
      <div className={`my-auto grid items-center gap-12 py-8 ${showStats ? 'lg:grid-cols-[1.35fr_1fr]' : ''}`}>
        <section>
          <h3 className="text-2xl font-semibold text-sun">Otázka do kruhu</h3>
          <p className={`mt-4 font-display leading-tight font-bold text-balance ${showStats ? 'text-4xl xl:text-6xl' : 'text-5xl xl:text-7xl'}`}>{c.facilitator.question}</p>
          {c.facilitator.followUps?.length > 0 && <ul className="mt-8 flex flex-col gap-3 text-xl text-dim xl:text-2xl">{c.facilitator.followUps.map((q) => <li key={q}>{q}</li>)}</ul>}
        </section>
        {showStats && <section className="card p-8"><p className="mb-6 text-2xl"><b>{stats.percent} %</b> třídy postavu oslovilo ({stats.visited} z {stats.total})</p>{stats.answered ? <StatBars stats={stats} styles={s.styles} large /> : <p className="text-xl text-dim">Zatím nikdo neodpověděl.</p>}</section>}
      </div>
      {c.facilitator.note && <p className="max-w-5xl text-lg text-dim"><b className="text-chalk">Dobré vědět:</b> {c.facilitator.note}</p>}
    </div>
  )
}
