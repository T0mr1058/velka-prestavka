// Jeviště rozhovoru: hráč a postava v lokaci. Po každé volbě se přehraje krátká scénka:
// hráč udělá gesto podle stylu odpovědi, postava pak zareaguje emocí podle nové nálady.
import { useEffect, useState } from 'react'
import { PlayerSprite, Sprite } from './Sprite.jsx'

const EMOTE = { angry: '💢', stressed: '💦', relieved: '✨', neutral: '💭' }
const SAY_MS = 800, END_MS = 2200
export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export function TalkStage({ s, c, loc, session, mood, prevMood, pick, playing, onDone, children }) {
  const [step, setStep] = useState('idle') // idle → say → react → idle
  useEffect(() => {
    if (!playing) return setStep('idle')
    if (reducedMotion()) return onDone()
    setStep('say')
    const a = setTimeout(() => setStep('react'), SAY_MS), b = setTimeout(onDone, END_MS)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [playing, pick?.id])
  const gesture = pick?.gesture || s.styles.find((x) => x.id === pick?.style)?.gesture || 'talk'
  const npcMood = step === 'say' ? prevMood : mood
  return (
    <div className="sticky top-[57px] z-[5] h-52 shrink-0 overflow-hidden shadow-[0_6px_12px_rgb(0_0_0/.35)]" onClick={() => playing && onDone()}
      style={{ background: `linear-gradient(color-mix(in oklab, ${loc.color} 30%, #2a3330) 0 42%, #1a2421 42% 45%, color-mix(in oklab, ${loc.color} 48%, #1d2a27) 45%)` }}>
      <div className="absolute inset-x-0 top-[45%] bottom-0 opacity-40" style={{ background: 'repeating-linear-gradient(90deg, transparent 0 47px, rgb(0 0 0 / .25) 47px 48px), repeating-linear-gradient(0deg, transparent 0 31px, rgb(0 0 0 / .2) 31px 32px)' }} />
      <div className="absolute inset-x-0 bottom-4 flex items-end justify-center gap-12 sm:gap-20">
        <div className={`actor relative ${step !== 'idle' ? 'g-' + gesture : ''}`} data-dir="right">
          {step !== 'idle' && <p className="absolute bottom-full left-0 mb-1 line-clamp-3 w-44 animate-rise rounded-xl rounded-bl-sm bg-sun px-2.5 py-1.5 text-sm leading-snug font-semibold text-board shadow-lg">{pick.label}</p>}
          <PlayerSprite student={session} size={1.75} />
        </div>
        <div className={`actor relative ${step === 'react' ? 'e-' + mood : ''}`}>
          {step === 'react' && <span className="emote absolute -top-7 -right-3 z-10 text-4xl drop-shadow">{EMOTE[mood]}</span>}
          <Sprite look={c.avatar || {}} mood={npcMood} activity={c.activity} size={1.75} />
        </div>
      </div>
      {children}
    </div>
  )
}
