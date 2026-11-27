// 2. dějství (tělocvik) a závěrečné slovní hodnocení.
import { ArrowRight, HeartHandshake, Timer } from 'lucide-react'
import { dominantStyle, getCharacter, getPath, gymCards, summaryFor } from '../engine/gameEngine.js'
import { PlayerSprite, Sprite } from './Sprite.jsx'

const MOOD = { neutral: 'v klidu', stressed: 've stresu', relieved: 's úlevou', angry: 'naštvaně' }

// Ilustrovaná tělocvična: parkety, čáry hřiště, žebřiny a koš.
function GymStage({ children, tall }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl ${tall ? 'h-64' : 'h-56'}`} aria-hidden
      style={{ background: 'repeating-linear-gradient(90deg, #b7834f 0 46px, #a8743f 46px 48px), #b7834f' }}>
      <div className="absolute inset-x-0 top-0 h-[38%]" style={{ background: 'linear-gradient(#d9d0bd, #c9bfaa)' }}>
        <div className="absolute inset-x-4 bottom-0 top-3 flex justify-between">
          {Array.from({ length: 14 }, (_, i) => <span key={i} className="h-full w-1.5 rounded-sm bg-[#9a6a3c]" />)}
        </div>
        <div className="absolute inset-x-4 top-[30%] h-1 bg-[#8a5c32]" /><div className="absolute inset-x-4 top-[65%] h-1 bg-[#8a5c32]" />
        <svg className="absolute top-1 left-1/2 w-24 -translate-x-1/2" viewBox="0 0 96 60">
          <rect x="18" y="2" width="60" height="38" rx="3" fill="#fff" stroke="#c74a3f" strokeWidth="3" /><rect x="36" y="16" width="24" height="16" fill="none" stroke="#c74a3f" strokeWidth="2.5" />
          <ellipse cx="48" cy="44" rx="14" ry="4" fill="none" stroke="#e07a33" strokeWidth="3" /><path d="M35 45l4 13M48 48v12M61 45l-4 13M41 52h14" stroke="#f4efe2" strokeWidth="1.5" />
        </svg>
      </div>
      <div className="absolute inset-x-0 top-[38%] h-2 bg-[#7a4f2b]" />
      <svg className="absolute inset-x-0 bottom-0 h-[62%] w-full" viewBox="0 0 400 140" preserveAspectRatio="none">
        <path d="M-10 130 Q200 40 410 130" fill="none" stroke="#f4efe2" strokeOpacity=".75" strokeWidth="3" />
        <path d="M200 0V140" stroke="#c74a3f" strokeOpacity=".7" strokeWidth="3" />
        <ellipse cx="200" cy="85" rx="46" ry="22" fill="none" stroke="#c74a3f" strokeOpacity=".7" strokeWidth="3" />
      </svg>
      <div className="absolute inset-x-0 bottom-3 flex items-end justify-center gap-6">{children}</div>
    </div>
  )
}

const Chip = ({ children, color }) => <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold text-board" style={{ background: color }}>{children}</span>
const Me = ({ children }) => <p className="max-w-[90%] animate-rise self-end rounded-2xl rounded-br-sm bg-sun px-4 py-3 text-lg leading-snug text-board">{children}</p>

export function Gym({ s, state, act, session }) {
  const cards = gymCards(s, state), card = cards[state.gymIndex]
  const next = () => { act('next'); scrollTo(0, 0) }
  const p = card.cid && getPath(s, state, card.cid), cons = p?.second.consequence
  const blocked = cons?.choices?.length && !p.gym
  const minute = Math.min(40, 3 + state.gymIndex * 6)
  return (
    <main className="flex flex-1 flex-col gap-4 p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-3">
        <div className="flex flex-1 gap-1.5" aria-label={`Karta ${state.gymIndex + 1} z ${cards.length}`}>{cards.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= state.gymIndex ? 'bg-sun' : 'bg-raise'}`} />)}</div>
        <span className="flex items-center gap-1 text-sm font-semibold text-dim tabular-nums"><Timer size={15} /> {minute}. min</span>
      </div>
      <article key={state.gymIndex} className="flex animate-rise flex-col gap-4">
        {card.type === 'intro' && <>
          <GymStage tall><span className="walking run-across"><PlayerSprite student={session} size={1.9} /></span></GymStage>
          <p className="text-sm font-bold tracking-wide text-sun uppercase">2. dějství</p>
          <h1 className="-mt-3 text-4xl font-extrabold">{s.texts.act2Title}</h1>
          <p className="text-xl leading-relaxed">{s.texts.act2Intro}</p>
        </>}
        {card.type === 'consequence' && <>
          <GymStage>
            <div className="flex flex-col items-center"><Sprite look={p.character.avatar || {}} mood={p.gym ? (p.gym.mood || cons.mood) : cons.mood} activity={{ pose: cons.mood === 'stressed' ? 'sit' : 'stand', effect: cons.mood === 'stressed' ? 'tremble' : 'none' }} size={2.1} />
              <span className="mt-1 rounded-md bg-black/55 px-2 text-sm font-bold">{p.character.name}</span></div>
          </GymStage>
          <div className="flex flex-wrap items-center gap-2"><Chip color="#f5c84c">Odložený důsledek</Chip><span className="text-sm text-dim">{p.character.topic}</span></div>
          <p className="text-xl leading-relaxed">{cons.text}</p>
          {p.gym && <><Me>{p.gym.label}</Me><p className="animate-rise text-xl leading-relaxed">{p.gym.result}</p></>}
          {blocked && <p className="font-semibold text-dim">Co uděláš?</p>}
        </>}
        {card.type === 'missed' && <>
          <GymStage>{card.cids.slice(0, 4).map((id) => { const c = getCharacter(s, id); return <Sprite key={id} look={c.avatar || {}} mood="stressed" activity={{ pose: 'sit' }} size={1.15} /> })}</GymStage>
          <h1 className="text-3xl font-extrabold">{s.texts.missedTitle}</h1><p className="text-dim">{s.texts.missedIntro}</p>
          <ul className="flex flex-col gap-3">{card.cids.map((id) => { const c = getCharacter(s, id); return (
            <li key={id} className="card flex items-start gap-3 p-3"><span className="shrink-0"><Sprite look={c.avatar || {}} mood="stressed" size={0.9} /></span><p><b>{c.name}</b> <span className="text-sm text-dim">({c.topic})</span><br />{c.missed}</p></li>) })}</ul>
        </>}
      </article>
      <div className="mt-auto flex flex-col gap-2.5 pt-2">
        {blocked ? cons.choices.map((g) => <button key={g.id} onClick={() => act('gymChoose', { o: g.id })} className="min-h-12 rounded-xl border border-line bg-raise px-4 py-3 text-left text-lg transition-colors hover:border-sun">{g.label}</button>)
          : <button className="btn-sun" onClick={next}>{state.gymIndex + 1 === cards.length ? 'Zobrazit ohlédnutí' : 'Dál'} <ArrowRight size={20} /></button>}
      </div>
    </main>
  )
}

export function Done({ s, state, reset, session }) {
  const { main, secondary } = dominantStyle(s, state)
  const picks = state.order.flatMap((cid) => { const p = getPath(s, state, cid); return [p.first, p.second] }).filter(Boolean)
  const mix = s.styles.map((st) => ({ st, n: picks.filter((o) => o.style === st.id).length })).filter((x) => x.n)
  const missed = s.characters.filter((c) => !state.order.includes(c.id))
  const style = (id) => s.styles.find((x) => x.id === id)
  return (
    <main className="flex flex-1 animate-rise flex-col gap-6 p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <header className="flex items-end gap-4">
        <PlayerSprite student={session} />
        <div><p className="text-sm font-bold tracking-wide text-sun uppercase">Ohlédnutí</p><h1 className="text-4xl font-extrabold">{s.texts.endTitle}</h1></div>
      </header>
      <p className="-mt-3 text-dim">{s.texts.endText}</p>

      <section className="overflow-hidden rounded-2xl text-board" style={{ background: main.color }}>
        <div className="p-5">
          <p className="font-semibold">Nejčastěji reaguješ jako</p>
          <h2 className="text-3xl font-extrabold">{main.name}</h2>
          <p className="mt-2 text-lg leading-snug">{main.description}</p>
          {secondary && <p className="mt-3">Objevil se u tebe také styl <b>{secondary.name}</b>.</p>}
        </div>
        <div className="bg-black/10 p-5">
          <p className="mb-2 text-sm font-bold">Mix tvých {picks.length} rozhodnutí</p>
          <div className="flex h-4 overflow-hidden rounded-full bg-black/15">{mix.map(({ st, n }) => <span key={st.id} style={{ width: `${(n / picks.length) * 100}%`, background: st.color }} className="border-r-2 border-black/20 last:border-0" />)}</div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">{mix.map(({ st, n }) => <li key={st.id} className="flex items-center gap-1.5"><span className="size-3 rounded-full border border-black/30" style={{ background: st.color }} />{st.short} ({n}×)</li>)}</ul>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-bold">Tvoje rozhovory</h2>
        {state.order.map((cid) => {
          const { character: c, first, second } = getPath(s, state, cid)
          const after = second.consequence.mood
          return (
            <article key={cid} className="card overflow-hidden">
              <div className="flex items-end gap-2 bg-raise px-4 pt-3">
                <figure className="flex flex-col items-center"><Sprite look={c.avatar || {}} mood={c.mood} size={0.95} /><figcaption className="pb-1 text-xs text-dim">před: {MOOD[c.mood]}</figcaption></figure>
                <ArrowRight className="mb-8 text-dim" size={18} />
                <figure className="flex flex-col items-center"><Sprite look={c.avatar || {}} mood={after} size={0.95} /><figcaption className="pb-1 text-xs text-dim">po: {MOOD[after]}</figcaption></figure>
                <div className="mb-3 ml-auto text-right"><h3 className="text-xl font-bold">{c.name}</h3><p className="text-sm text-dim">{c.topic}</p></div>
              </div>
              <div className="flex flex-col gap-3 p-4">
                <p className="leading-relaxed">{summaryFor(s, state, cid)}</p>
                <div className="flex flex-wrap gap-1.5">{[first, second].map((o, i) => { const st = style(o.style); return <Chip key={i} color={st.color}>{i + 1}. {st.short}</Chip> })}</div>
              </div>
            </article>
          )
        })}
      </section>

      {missed.length > 0 && <section className="card p-4">
        <h2 className="text-xl font-bold">Na ně nezbyl čas</h2>
        <p className="mt-1 text-sm text-dim">Jejich příběh běžel dál bez tebe. Ve třídě se k nim můžete vrátit společně.</p>
        <ul className="mt-3 flex flex-wrap gap-3">{missed.map((c) => <li key={c.id} className="flex flex-col items-center opacity-80"><Sprite look={c.avatar || {}} mood="stressed" size={0.8} /><span className="text-xs font-semibold">{c.name}</span></li>)}</ul>
      </section>}

      {s.help.length > 0 && <section className="rounded-2xl border-2 border-mint p-5">
        <h2 className="flex items-center gap-2 text-xl font-bold"><HeartHandshake className="text-mint" /> {s.texts.helpTitle}</h2>
        <ul className="mt-3 flex flex-col gap-3">{s.help.map((h) => <li key={h.name}><b>{h.name}:</b> {/^[\d +]+$/.test(h.contact) ? <a className="font-bold text-mint underline" href={`tel:${h.contact.replace(/ /g, '')}`}>{h.contact}</a> : h.contact}{h.note && <span className="block text-sm text-dim">{h.note}</span>}</li>)}</ul>
      </section>}
      <button className="btn-line" onClick={reset}>Uvolnit zařízení pro dalšího žáka</button>
    </main>
  )
}
