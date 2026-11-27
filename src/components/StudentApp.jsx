import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Bell, Clock, DoorOpen, HeartHandshake, MapPin, WifiOff } from 'lucide-react'
import { icons } from './icons.js'
import { World } from './World.jsx'
import { Avatar, Badge } from './Avatar.jsx'
import { request, ringBell, socket, store, unlockAudio } from '../lib/client.js'
import { dominantStyle, getCharacter, getPath, gymCards, reduce, replay, summaryFor } from '../engine/gameEngine.js'

const KEY = 'vp:zak'

export function StudentApp({ onHome }) {
  const [session, setSession] = useState(null)
  const [journal, setJournal] = useState([])
  const [offline, setOffline] = useState(false)
  const [closed, setClosed] = useState(false)
  const ref = useRef({ session: null, journal: [] })
  ref.current = { session, journal }

  const join = useCallback(async (code, token, local) => {
    const r = await request('student:join', { code, token, journal: local })
    if (r.error) return r
    setSession(r)
    setClosed(false)
    const j = local && local.length > r.journal.length ? local : r.journal
    // Během čekání na odpověď mohl žák hrát dál; delší deník vyhrává.
    setJournal((cur) => (ref.current.session?.token === r.token && cur.length > j.length ? cur : j))
    store.set(KEY, { code: r.code, token: r.token })
    return r
  }, [])

  useEffect(() => {
    const onConnect = () => {
      setOffline(false)
      const { session: s, journal: j } = ref.current
      if (s) join(s.code, s.token, j).then((r) => r.gone && setClosed(true))
    }
    const onDrop = () => setOffline(true)
    const onClosed = () => setClosed(true)
    socket.on('connect', onConnect); socket.on('disconnect', onDrop); socket.on('room:closed', onClosed)
    return () => { socket.off('connect', onConnect); socket.off('disconnect', onDrop); socket.off('room:closed', onClosed); socket.disconnect() }
  }, [join])

  useEffect(() => { if (session && journal.length && socket.connected) request('student:sync', { journal }) }, [journal, session])

  const state = useMemo(() => session && replay(session.scenario, journal), [session, journal])
  const act = (t, data = {}) => setJournal((j) => {
    const a = { t, at: Date.now(), ...data }, st = replay(session.scenario, j)
    return reduce(session.scenario, st, a) === st ? j : [...j, a]
  })
  const reset = () => { store.del(KEY); setSession(null); setJournal([]); history.replaceState(null, '', '/hra'); onHome() }

  if (!session) return <Join join={join} onHome={onHome} />
  const p = { s: session.scenario, state, act }
  const View = { intro: Intro, break: state.active ? Talk : Break, bell: BellScreen, gym: Gym, done: Done }[state.phase]
  return (
    <div className={`mx-auto flex min-h-dvh flex-col ${state.phase === 'break' && !state.active ? 'h-dvh' : 'max-w-xl'}`}>
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-board/95 px-4 py-2.5">
        <Badge student={session} className="size-9 text-lg" />
        <span className="font-semibold">{session.nickname}</span>
        {['break', 'bell'].includes(state.phase) && (
          <span className="ml-auto flex items-center gap-1.5 rounded-full bg-raise px-3 py-1 font-semibold tabular-nums" aria-label={`Zbývá ${state.minutesLeft} minut přestávky`}><Clock size={16} className="text-sun" />{state.minutesLeft} min</span>
        )}
      </header>
      {closed ? <p role="status" className="bg-coral px-4 py-2 text-sm font-medium text-board">Místnost byla ukončena. Svůj příběh můžeš v klidu dohrát.</p>
        : offline && <p role="status" className="flex items-center gap-2 bg-sun px-4 py-2 text-sm font-medium text-board"><WifiOff size={16} /> Spojení vypadlo. Hraj dál, volby se po připojení odešlou.</p>}
      <View key={state.phase + (state.active || '')} {...p} session={session} reset={reset} />
    </div>
  )
}

function Join({ join, onHome }) {
  const url = new URLSearchParams(location.search).get('kod')
  const saved = store.get(KEY)
  const [code, setCode] = useState(/^\d{4}$/.test(url || '') ? url : '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const started = useRef(false)
  const go = async (c, token) => {
    setBusy(true); setError('')
    const r = await join(c, token)
    if (r.error) { setBusy(false); setError(r.error); if (r.gone && token) { store.del(KEY); if (!url) setError('') } }
  }
  useEffect(() => {
    if (started.current) return
    started.current = true
    // Návrat po obnovení stránky, nebo připojení přes QR kód.
    if (saved && (!url || saved.code === url)) go(saved.code, saved.token)
    else if (/^\d{4}$/.test(url || '')) go(url)
  }, [])
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-5">
      <button onClick={onHome} className="mb-8 inline-flex min-h-11 items-center gap-2 self-start text-dim"><ArrowLeft size={18} /> Zpět</button>
      <h1 className="text-4xl font-extrabold">Zadej kód z tabule</h1>
      <p className="mt-2 text-dim">Nepotřebuješ jméno ani účet. Přezdívku ti přidělíme.</p>
      <form className="mt-6 flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); unlockAudio(); go(code, saved?.code === code ? saved.token : undefined) }}>
        <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" autoComplete="off" aria-label="Čtyřmístný kód místnosti" placeholder="0000"
          className="w-full rounded-2xl border-2 border-line bg-panel py-4 text-center font-display text-6xl font-bold tracking-[.2em] tabular-nums placeholder:text-line" />
        {error && <p role="alert" className="text-coral">{error}</p>}
        <button className="btn-sun" disabled={code.length !== 4 || busy}>{busy ? 'Připojuji…' : 'Vstoupit'}</button>
      </form>
    </main>
  )
}

const Main = ({ children, className = '' }) => <main className={`flex flex-1 animate-rise flex-col gap-5 p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] ${className}`}>{children}</main>

function Intro({ s, act, session }) {
  return (
    <Main className="justify-center">
      <Badge student={session} className="size-24 text-5xl" />
      <p className="text-lg">Dnes jsi <b>{session.nickname}</b>.</p>
      <h1 className="text-4xl font-extrabold">{s.title}</h1>
      {s.texts.act1Intro.map((t) => <p key={t} className="text-lg leading-relaxed text-dim">{t}</p>)}
      <button className="btn-sun mt-2" onClick={() => { unlockAudio(); act('start') }}>Jít na přestávku</button>
    </Main>
  )
}

function Break(props) {
  const [list, setList] = useState(false)
  const { s, state } = props
  return list ? <MapList {...props} onWorld={() => setList(false)} /> : <World {...props} moodOf={(c) => moodOf(s, state, c)} onList={() => setList(true)} />
}

function MapList({ s, state, act, onWorld }) {
  const [loc, setLoc] = useState(null)
  const location_ = s.locations.find((l) => l.id === loc)
  if (location_) return <Location s={s} state={state} act={act} l={location_} back={() => setLoc(null)} />
  return (
    <Main>
      <div>
        <h1 className="text-3xl font-extrabold">{s.texts.act1Title}</h1>
        <p className="mt-1 text-dim">Kam půjdeš? Jeden rozhovor trvá {s.settings.talkCostMinutes} min.</p>
        <button onClick={onWorld} className="mt-2 font-semibold text-sun underline">Zpět do 2D školy</button>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-raise"><div className="h-full rounded-full bg-sun transition-all duration-700" style={{ width: `${(state.minutesLeft / s.settings.breakMinutes) * 100}%` }} /></div>
      </div>
      <nav aria-label="Mapa školy" className="grid grid-cols-2 gap-1.5 rounded-2xl border-4 border-raise bg-raise">
        {s.locations.map((l, i) => {
          const Icon = icons[l.icon] || MapPin
          const people = s.characters.filter((c) => c.locationId === l.id)
          const wide = s.locations.length % 2 === 1 && i === s.locations.length - 1
          return (
            <button key={l.id} onClick={() => { setLoc(l.id); scrollTo(0, 0) }} className={`flex min-h-40 flex-col rounded-xl p-3 text-left transition hover:brightness-125 ${wide ? 'col-span-2' : ''}`} style={{ background: `color-mix(in oklab, ${l.color} 38%, #13231f)` }}>
              <span className="flex items-start gap-2 font-display text-lg leading-tight font-bold"><Icon size={20} className="mt-0.5 shrink-0" />{l.name}</span>
              <span className="mt-auto flex flex-wrap justify-around gap-x-2 pt-3">
                {people.map((c) => <span key={c.id} className={`flex flex-col items-center ${state.talks[c.id] ? 'opacity-45' : ''}`}><Avatar character={c} mood={moodOf(s, state, c)} className="size-16" /><span className="text-sm font-semibold">{c.name}</span></span>)}
              </span>
            </button>
          )
        })}
      </nav>
    </Main>
  )
}
const moodOf = (s, state, c) => { const p = getPath(s, state, c.id); return (p.second || p.first || c).mood }

function Location({ s, state, act, l, back }) {
  return (
    <Main>
      <button onClick={back} className="inline-flex min-h-11 items-center gap-2 self-start text-dim"><ArrowLeft size={18} /> Mapa školy</button>
      <div><h1 className="text-3xl font-extrabold">{l.name}</h1><p className="mt-2 text-dim">{l.description}</p></div>
      <ul className="flex flex-col gap-3">
        {s.characters.filter((c) => c.locationId === l.id).map((c) => {
          const done = !!state.talks[c.id]
          return (
            <li key={c.id}>
              <button disabled={done} onClick={() => { act('talk', { c: c.id }); scrollTo(0, 0) }} className="flex w-full items-end gap-4 overflow-hidden rounded-2xl pr-4 text-left transition hover:brightness-125" style={{ background: `color-mix(in oklab, ${l.color} 38%, #13231f)` }}>
                <Avatar character={c} mood={moodOf(s, state, c)} className="mt-3 w-28 shrink-0" />
                <span className="flex flex-col gap-1 py-4">
                  <b className="font-display text-xl">{c.name}</b>
                  {c.spot && <span className="flex items-center gap-1 text-sm"><MapPin size={14} />{c.spot}</span>}
                  <span>{done ? 'Už jste spolu mluvili.' : c.teaser}</span>
                  {!done && <span className="mt-1 flex items-center gap-1.5 font-semibold text-sun"><Clock size={15} /> Oslovit, {s.settings.talkCostMinutes} min</span>}
                </span>
              </button>
            </li>
          )
        })}
        {!s.characters.some((c) => c.locationId === l.id) && <li className="text-dim">Teď tu nikdo není.</li>}
      </ul>
    </Main>
  )
}

// Pořadí odpovědí se u postav liší, aby pozice neprozrazovala typ reakce.
const shuffle = (opts, seed) => {
  let h = [...seed].reduce((a, ch) => (a * 33 + ch.charCodeAt(0)) >>> 0, 5381)
  const out = [...opts]
  for (let i = out.length - 1; i > 0; i--) { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; const j = (h >>> 16) % (i + 1); [out[i], out[j]] = [out[j], out[i]] }
  return out
}
const Bubble = ({ children, me }) => <p className={`max-w-[90%] animate-rise rounded-2xl px-4 py-3 text-lg leading-snug ${me ? 'self-end rounded-br-sm bg-sun text-board' : 'self-start rounded-bl-sm bg-raise'}`}>{children}</p>

function Talk({ s, state, act, session }) {
  const { character: c, first, second } = getPath(s, state, state.active)
  const l = s.locations.find((x) => x.id === c.locationId)
  const end = useRef(null)
  useEffect(() => { if (first) end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [first, second])
  useEffect(() => {
    if (first) return
    const esc = (e) => e.key === 'Escape' && act('cancel')
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [first])
  const opts = second ? [] : shuffle(first ? first.followUps : c.options, session.id + c.id + (first?.id || ''))
  return (
    <Main className="!p-0">
      <div className="flex items-end gap-3 px-4 pt-4" style={{ background: `linear-gradient(color-mix(in oklab, ${l.color} 50%, #13231f), color-mix(in oklab, ${l.color} 22%, #13231f))` }}>
        <Avatar character={c} mood={(second || first || c).mood} className="w-36" />
        <div className="min-w-0 pb-5"><h1 className="text-3xl font-extrabold">{c.name}</h1><p>{c.spot || l.name}</p></div>
        {!first && <button onClick={() => act('cancel')} className="btn-line mb-4 ml-auto min-h-10 shrink-0 self-start bg-board/70 px-3 py-2 text-sm whitespace-nowrap"><ArrowLeft size={16} /> Zpět</button>}
      </div>
      <div className="flex flex-1 flex-col gap-3 px-4" aria-live="polite">
        {c.intro.map((t) => <Bubble key={t}>{t}</Bubble>)}
        {first && <><Bubble me>{first.label}</Bubble><Bubble>{first.reaction}</Bubble></>}
        {second && <><Bubble me>{second.label}</Bubble><Bubble>{second.reaction}</Bubble></>}
      </div>
      <div ref={end} className="flex scroll-mb-4 flex-col gap-2.5 border-t border-line bg-panel p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {second ? <button className="btn-sun" onClick={() => { act('leave'); scrollTo(0, 0) }}><DoorOpen size={20} /> Jít dál</button>
          : <><p className="font-semibold text-dim">Co uděláš?{!first && <span className="font-normal"> Ještě můžeš odejít bez ztráty času (Esc).</span>}</p>{opts.map((o) => <button key={o.id} onClick={() => act('choose', { o: o.id })} className="min-h-12 rounded-xl border border-line bg-raise px-4 py-3 text-left text-lg leading-snug transition-colors hover:border-sun">{o.label}</button>)}</>}
      </div>
    </Main>
  )
}

function BellScreen({ s, act }) {
  useEffect(() => { ringBell(); try { navigator.vibrate?.([200, 100, 200]) } catch { /* bez vibrací */ } }, [])
  return (
    <Main className="items-center justify-center text-center">
      <Bell size={96} className="animate-ring text-sun" />
      <h1 className="text-5xl font-extrabold">{s.texts.bellTitle}</h1>
      <p className="max-w-sm text-lg text-dim">{s.texts.bellText}</p>
      <button className="btn-sun mt-4 w-full" onClick={() => act('gym')}>Pokračovat: {s.texts.act2Title}</button>
    </Main>
  )
}

function Gym({ s, state, act }) {
  const cards = gymCards(s, state), card = cards[state.gymIndex]
  const next = () => { act('next'); scrollTo(0, 0) }
  const p = card.cid && getPath(s, state, card.cid), cons = p?.second.consequence
  const blocked = cons?.choices?.length && !p.gym
  return (
    <Main>
      <div className="flex gap-1.5" aria-label={`Karta ${state.gymIndex + 1} z ${cards.length}`}>{cards.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= state.gymIndex ? 'bg-sun' : 'bg-raise'}`} />)}</div>
      <article key={state.gymIndex} className="flex animate-rise flex-col gap-4 rounded-2xl bg-[#4a3324] p-5">
        {card.type === 'intro' && <><h1 className="text-4xl font-extrabold">{s.texts.act2Title}</h1><p className="text-xl leading-relaxed">{s.texts.act2Intro}</p></>}
        {card.type === 'consequence' && <>
          <div className="flex items-end gap-4"><Avatar character={p.character} mood={cons.mood} className="w-28" /><h1 className="pb-3 text-3xl font-extrabold">{p.character.name}</h1></div>
          <p className="text-xl leading-relaxed">{cons.text}</p>
          {p.gym && <><Bubble me>{p.gym.label}</Bubble><p className="animate-rise text-xl leading-relaxed">{p.gym.result}</p></>}
        </>}
        {card.type === 'missed' && <>
          <h1 className="text-3xl font-extrabold">{s.texts.missedTitle}</h1><p>{s.texts.missedIntro}</p>
          {card.cids.map((id) => { const c = getCharacter(s, id); return <div key={id} className="flex items-start gap-3"><Avatar character={c} mood="stressed" className="w-16 shrink-0" /><p><b>{c.name}.</b> {c.missed}</p></div> })}
        </>}
      </article>
      <div className="mt-auto flex flex-col gap-2.5">
        {blocked ? cons.choices.map((g) => <button key={g.id} onClick={() => act('gymChoose', { o: g.id })} className="min-h-12 rounded-xl border border-line bg-raise px-4 py-3 text-left text-lg hover:border-sun">{g.label}</button>)
          : <button className="btn-sun" onClick={next}>{state.gymIndex + 1 === cards.length ? 'Zobrazit ohlédnutí' : 'Dál'}</button>}
      </div>
    </Main>
  )
}

function Done({ s, state, reset }) {
  const { main, secondary } = dominantStyle(s, state)
  return (
    <Main>
      <div><h1 className="text-4xl font-extrabold">{s.texts.endTitle}</h1><p className="mt-2 text-dim">{s.texts.endText}</p></div>
      <section className="rounded-2xl p-5 text-board" style={{ background: main.color }}>
        <p className="font-semibold">Nejčastěji komunikuješ jako</p>
        <h2 className="text-3xl font-extrabold">{main.name}</h2><p className="mt-2 text-lg">{main.description}</p>
        {secondary && <p className="mt-3">Objevil se u tebe také styl <b>{secondary.name}</b>.</p>}
      </section>
      <h2 className="text-2xl font-bold">Co tvá rozhodnutí znamenala</h2>
      {state.order.map((cid) => { const { character: c, second } = getPath(s, state, cid); return (
        <article key={cid} className="card flex items-start gap-3 p-4"><Avatar character={c} mood={second.consequence.mood} className="w-16 shrink-0" /><div><h3 className="text-lg font-bold">{c.name}</h3><p className="text-dim">{summaryFor(s, state, cid)}</p></div></article>
      ) })}
      {s.help.length > 0 && <section className="rounded-2xl border-2 border-mint p-5">
        <h2 className="flex items-center gap-2 text-xl font-bold"><HeartHandshake className="text-mint" /> {s.texts.helpTitle}</h2>
        <ul className="mt-3 flex flex-col gap-3">{s.help.map((h) => <li key={h.name}><b>{h.name}:</b> {/^[\d +]+$/.test(h.contact) ? <a className="font-bold text-mint underline" href={`tel:${h.contact.replace(/ /g, '')}`}>{h.contact}</a> : h.contact}{h.note && <span className="block text-sm text-dim">{h.note}</span>}</li>)}</ul>
      </section>}
      <button className="btn-line" onClick={reset}>Uvolnit zařízení pro dalšího žáka</button>
    </Main>
  )
}
