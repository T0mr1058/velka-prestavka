import { useEffect, useMemo, useRef, useState } from 'react'
import { List, MessageCircle } from 'lucide-react'
import { buildLayout, move, nearestNpc, walkable } from '../engine/worldLayout.js'
import { getCharacter } from '../engine/gameEngine.js'
import { PlayerSprite, Sprite } from './Sprite.jsx'
import { Decor } from './Decor.jsx'

const T = 48 // pixely na dlaždici
const SPEED = 4.6 // dlaždic za sekundu
const KEYS = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }
const coarse = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches

// Pozice přežije odchod do rozhovoru i obnovení stránky.
const POS_KEY = 'vp:pozice'
const loadPos = (token, L) => { try { const p = JSON.parse(sessionStorage.getItem(POS_KEY)); if (p?.token === token && walkable(L, p.x, p.y)) return p } catch { /* */ } return { ...L.spawn } }
const savePos = (token, p) => { try { sessionStorage.setItem(POS_KEY, JSON.stringify({ token, x: p.x, y: p.y })) } catch { /* */ } }

export function World({ s, state, act, session, moodOf, onList }) {
  const L = useMemo(() => buildLayout(s), [s])
  const view = useRef(null), world = useRef(null), me = useRef(null)
  const pos = useRef(null)
  pos.current ??= loadPos(session.token, L)
  const keys = useRef(new Set()), joy = useRef({ x: 0, y: 0 })
  const [near, setNear] = useState(() => nearestNpc(L, pos.current)?.id || null)
  const nearRef = useRef(near)
  const touch = useMemo(coarse, [])

  const talk = (cid) => { if (cid && !state.talks[cid]) { savePos(session.token, pos.current); act('talk', { c: cid }) } }
  const talkRef = useRef(talk)
  talkRef.current = talk

  useEffect(() => {
    const down = (e) => {
      if (e.target.closest?.('input,textarea,select')) return
      if (KEYS[e.code]) { keys.current.add(e.code); e.preventDefault() }
      if (['KeyE', 'Space', 'Enter'].includes(e.code) && !e.repeat && nearRef.current && e.target.tagName !== 'BUTTON') { e.preventDefault(); talkRef.current(nearRef.current) }
    }
    const up = (e) => keys.current.delete(e.code)
    const blur = () => keys.current.clear()
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', blur)
    if (import.meta.env.DEV) window.__vpTeleport = (x, y) => { pos.current = { x, y } }

    let last = performance.now(), raf, saved = 0
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      let dx = joy.current.x, dy = joy.current.y
      for (const k of keys.current) { dx += KEYS[k][0]; dy += KEYS[k][1] }
      const len = Math.hypot(dx, dy)
      if (len > 0.05) {
        const f = (SPEED * dt * Math.min(1, len)) / len
        pos.current = move(L, pos.current, dx * f, dy * f)
        const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'
        if (me.current.dataset.dir !== dir) me.current.dataset.dir = dir
        if (now - saved > 500) { savePos(session.token, pos.current); saved = now }
      }
      me.current?.classList.toggle('walking', len > 0.05)
      const { x, y } = pos.current, vw = view.current.clientWidth, vh = view.current.clientHeight
      // Na úzkém displeji se mapa oddálí, aby bylo vidět víc okolí.
      const z = Math.max(0.7, Math.min(1, vw / (13 * T)))
      // Kamera může přejet okraj mapy o 2 dlaždice, aby postavy u zdi nebyly na hraně obrazovky.
      const pad = 2 * T * z
      const cam = (v, p, size) => (size + 2 * pad <= v ? (v - size) / 2 : Math.min(pad, Math.max(v - size - pad, v / 2 - p)))
      world.current.style.transform = `translate3d(${cam(vw, x * T * z, L.W * T * z)}px, ${cam(vh, y * T * z, L.H * T * z)}px, 0) scale(${z})`
      me.current.style.transform = `translate3d(${x * T - 20}px, ${y * T - 54}px, 0)`
      me.current.style.zIndex = Math.round(y * 10)
      const n = nearestNpc(L, pos.current)?.id || null
      if (n !== nearRef.current) { nearRef.current = n; setNear(n) }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', blur); savePos(session.token, pos.current) }
  }, [L, session.token])

  // Bublina u postav na kraji mapy se zarovná dovnitř, aby nepřetekla.
  const edge = (n) => (n.x > L.W - 4 ? 'right' : n.x < 4 ? 'left' : 'center')
  const nc = near && getCharacter(s, near), done = nc && !!state.talks[near]
  return (
    <main className="relative flex-1 overflow-hidden bg-[#0c1714]" ref={view} style={{ touchAction: 'none' }} aria-label="Mapa školy. Pohyb: W A S D nebo šipky. Rozhovor: E.">
      <div ref={world} className="absolute top-0 left-0 origin-top-left will-change-transform" style={{
        width: L.W * T, height: L.H * T, borderRadius: 6,
        // Zdi: tmavé cihly.
        background: `repeating-linear-gradient(0deg, transparent 0 ${T / 4 - 2}px, rgb(0 0 0 / .35) ${T / 4 - 2}px ${T / 4}px), repeating-linear-gradient(90deg, transparent 0 ${T / 2 - 2}px, rgb(0 0 0 / .25) ${T / 2 - 2}px ${T / 2}px), #3a3f3c`,
      }}>
        <Floor r={L.corridor} color="#3a4d48" label={null} />
        {L.locked.map((r) => <Floor key={r.id} r={r} color="#5a4a3a" label />)}
        {L.doors.map((d, i) => <Floor key={i} r={d} color="#3a4d48" />)}
        <Floor r={L.classroom} color="#3b4a5c" label />
        {L.rooms.map((r) => <Floor key={r.id} r={r} color={r.location.color} label={r.location.name} />)}
        {L.decor.map((d, i) => <Decor key={i} d={d} T={T} />)}
        {L.rooms.map((r) => <Label key={r.id} r={r} text={r.location.name} />)}
        <Label r={L.classroom} text={s.texts.startRoom || 'Třída'} />
        {L.locked.map((r) => <Label key={r.id} r={r} text={s.texts.lockedRoom || 'Zamčeno'} />)}
        {L.corridor.location && <span className="absolute -translate-x-1/2 rounded-lg bg-black/60 px-2 py-1 font-display text-sm font-bold" style={{ left: (L.corridor.x + L.corridor.w / 2) * T, top: (L.corridor.y + L.corridor.h / 2) * T - 14, zIndex: 1 }}>{L.corridor.location.name}</span>}
        {L.npcs.map((n) => {
          const c = getCharacter(s, n.id), talked = !!state.talks[n.id], hot = near === n.id
          return (
            <button key={n.id} onClick={() => hot && talk(n.id)} tabIndex={-1} aria-hidden
              className="absolute flex flex-col items-center"
              style={{ left: n.x * T - 40, top: n.y * T - 54, width: 80, zIndex: Math.round(n.y * 10) + (hot ? 500 : 0) }}>
              {hot && <span className={`absolute bottom-full mb-1 w-52 animate-rise rounded-xl bg-chalk px-3 py-2 text-left text-sm leading-snug text-board shadow-xl ${edge(n) === 'right' ? 'right-2' : edge(n) === 'left' ? 'left-2' : ''}`}>
                {talked ? 'Už jste spolu mluvili.' : c.teaser}
                {!talked && <b className="mt-1 block text-xs">{touch ? 'Klepni a mluv' : 'E: Mluvit'}</b>}
                <span className={`absolute -bottom-1.5 size-3 rotate-45 bg-chalk ${edge(n) === 'right' ? 'right-7' : edge(n) === 'left' ? 'left-7' : 'left-1/2 -translate-x-1/2'}`} />
              </span>}
              <span className="absolute top-[49px] h-2.5 w-9 rounded-full bg-black/35 blur-[1px]" />
              <span className={talked ? 'opacity-60 saturate-50' : ''}><Sprite look={c.avatar || {}} mood={moodOf(c)} activity={talked ? { ...c.activity, effect: 'none' } : c.activity} stool={!n.seated} /></span>
              <span className={`mt-0.5 rounded-md px-1.5 text-xs font-bold ${hot ? 'bg-sun text-board' : 'bg-black/55'}`}>{c.name}{talked ? ' ✓' : ''}</span>
            </button>
          )
        })}
        <div ref={me} className="player absolute top-0 left-0" data-dir="down" aria-hidden>
          <span className="absolute top-[51px] left-2 h-2 w-6 rounded-full bg-black/35 blur-[1px]" />
          <span className="tag absolute -top-6 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-full px-1.5 text-[11px] font-bold whitespace-nowrap text-board shadow" style={{ background: session.color }}>{session.emoji} Ty</span>
          <PlayerSprite student={session} />
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {touch ? <Joystick joy={joy} /> : <p className="rounded-xl bg-black/55 px-3 py-2 text-sm text-dim"><Kbd>W</Kbd><Kbd>A</Kbd><Kbd>S</Kbd><Kbd>D</Kbd> pohyb · <Kbd>E</Kbd> mluvit</p>}
        {nc && !done && <button onClick={() => talk(near)} className="btn-sun pointer-events-auto animate-rise shadow-xl"><MessageCircle size={20} /> Mluvit: {nc.name} ({s.settings.talkCostMinutes} min)</button>}
      </div>
      <button onClick={onList} className="btn-line absolute top-3 right-3 min-h-10 bg-board/80 px-3 py-2 text-sm"><List size={16} /> Seznam postav</button>
    </main>
  )
}

const Kbd = ({ children }) => <kbd className="mx-0.5 rounded border border-line bg-raise px-1.5 font-sans text-xs font-bold text-chalk">{children}</kbd>

// Vzory podlah (barva místnosti zůstává základem, aby šly lokace rozlišit).
const grid = (c = '0 0 0 / .14', step = T) => `repeating-linear-gradient(0deg, transparent 0 ${step - 1}px, rgb(${c}) ${step - 1}px ${step}px), repeating-linear-gradient(90deg, transparent 0 ${step - 1}px, rgb(${c}) ${step - 1}px ${step}px)`
const FLOOR = {
  lino: (b) => `${grid()}, ${b}`,
  tiles: (b) => `${grid('255 255 255 / .18', T / 2)}, repeating-conic-gradient(rgb(255 255 255 / .09) 0 25%, transparent 0 50%) 0 0 / ${T}px ${T}px, ${b}`,
  wood: (b) => `repeating-linear-gradient(0deg, transparent 0 ${T / 3 - 1}px, rgb(0 0 0 / .18) ${T / 3 - 1}px ${T / 3}px), repeating-linear-gradient(90deg, transparent 0 ${T * 1.5}px, rgb(0 0 0 / .12) ${T * 1.5}px ${T * 1.5 + 1}px), ${b}`,
  parquet: (b) => `repeating-linear-gradient(90deg, transparent 0 ${T / 2 - 1}px, rgb(0 0 0 / .16) ${T / 2 - 1}px ${T / 2}px), linear-gradient(#c08a52, #b07c46)`,
  rubber: (b) => `radial-gradient(rgb(255 255 255 / .12) 1px, transparent 1.5px) 0 0 / 9px 9px, radial-gradient(rgb(0 0 0 / .2) 1px, transparent 1.5px) 4px 5px / 11px 11px, ${b}`,
}
function Floor({ r, color, label }) {
  const base = `color-mix(in oklab, ${color} 42%, #1d2a27)`
  return (
    <div className="absolute" style={{
      left: r.x * T, top: r.y * T, width: r.w * T, height: r.h * T,
      background: (FLOOR[r.floor] || FLOOR.lino)(base),
      boxShadow: label ? 'inset 0 0 0 3px rgb(0 0 0 / .25), inset 0 10px 14px -8px rgb(0 0 0 / .5)' : undefined,
    }} />
  )
}

// Cedulka nad dveřmi, aby ji vybavení u zadní stěny nezakrylo.
const Label = ({ r, text }) => (
  <span className="absolute -translate-x-1/2 rounded-lg bg-black/60 px-2 py-1 font-display text-sm font-bold whitespace-nowrap" style={{ left: (r.x + r.w / 2) * T, top: (r.up ? r.y + r.h - 0.75 : r.y + 0.2) * T, zIndex: 1 }}>{text}</span>
)

function Joystick({ joy }) {
  const knob = useRef(null), base = useRef(null)
  const set = (e) => {
    const b = base.current.getBoundingClientRect(), R = b.width / 2
    let x = e.clientX - b.left - R, y = e.clientY - b.top - R
    const d = Math.hypot(x, y); if (d > R) { x *= R / d; y *= R / d }
    joy.current = { x: x / R, y: y / R }
    knob.current.style.transform = `translate(${x}px, ${y}px)`
  }
  const end = () => { joy.current = { x: 0, y: 0 }; knob.current.style.transform = '' }
  return (
    <div ref={base} aria-label="Ovladač pohybu" className="pointer-events-auto grid size-32 place-items-center rounded-full border-2 border-chalk/30 bg-black/35" style={{ touchAction: 'none' }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); set(e) }} onPointerMove={(e) => e.buttons && set(e)} onPointerUp={end} onPointerCancel={end}>
      <span ref={knob} className="size-14 rounded-full bg-chalk/80 shadow-lg" />
    </div>
  )
}
