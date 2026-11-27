// Herní engine: čisté funkce, žádný obsah. Stav hry = přehrání deníku akcí nad scénářem.
const byId = (arr, id) => arr?.find((x) => x.id === id)

export const getCharacter = (s, id) => byId(s.characters, id)
export const maxTalks = (s) => Math.min(s.characters.length, Math.floor(s.settings.breakMinutes / s.settings.talkCostMinutes))

export const initialState = (s) => ({
  phase: 'intro', minutesLeft: s.settings.breakMinutes, active: null, order: [], talks: {}, gymIndex: 0, gymChoices: {},
})

/** Rozhodnutí žáka u postavy jako objekty scénáře. */
export function getPath(s, state, cid) {
  const c = getCharacter(s, cid), t = state.talks[cid] || {}
  const first = byId(c?.options, t.first), second = byId(first?.followUps, t.second)
  return { character: c, first, second, gym: byId(second?.consequence.choices, state.gymChoices[cid]) }
}

export function gymCards(s, state) {
  const missed = s.characters.filter((c) => !state.order.includes(c.id))
  return [
    { type: 'intro' },
    ...state.order.map((cid) => ({ type: 'consequence', cid })),
    ...(missed.length ? [{ type: 'missed', cids: missed.map((c) => c.id) }] : []),
  ]
}

/** Neplatnou akci vrátí jako beze změny (tentýž objekt stavu). */
export function reduce(s, st, a) {
  switch (a.t) {
    case 'start': return st.phase === 'intro' ? { ...st, phase: 'break' } : st
    case 'talk':
      if (st.phase !== 'break' || st.active || st.talks[a.c] || !getCharacter(s, a.c) || st.minutesLeft < s.settings.talkCostMinutes) return st
      return { ...st, active: a.c, order: [...st.order, a.c], talks: { ...st.talks, [a.c]: {} }, minutesLeft: st.minutesLeft - s.settings.talkCostMinutes }
    case 'choose': {
      if (st.phase !== 'break' || !st.active) return st
      const { character, first, second } = getPath(s, st, st.active)
      const patch = !first ? byId(character.options, a.o) && { first: a.o } : !second && byId(first.followUps, a.o) && { second: a.o }
      return patch ? { ...st, talks: { ...st.talks, [st.active]: { ...st.talks[st.active], ...patch } } } : st
    }
    case 'cancel': {
      // Rozmyšlení: dokud nepadla první volba, rozhovor se ruší a čas se vrací.
      if (st.phase !== 'break' || !st.active || st.talks[st.active].first) return st
      const { [st.active]: _, ...talks } = st.talks
      return { ...st, active: null, talks, order: st.order.slice(0, -1), minutesLeft: st.minutesLeft + s.settings.talkCostMinutes }
    }
    case 'leave': {
      if (!st.active || !st.talks[st.active].second) return st
      return { ...st, active: null, phase: st.order.length >= maxTalks(s) ? 'bell' : 'break' }
    }
    case 'gym': return st.phase === 'bell' ? { ...st, phase: 'gym' } : st
    case 'gymChoose': {
      const card = gymCards(s, st)[st.gymIndex]
      if (st.phase !== 'gym' || card?.type !== 'consequence' || st.gymChoices[card.cid]) return st
      const ok = byId(getPath(s, st, card.cid).second.consequence.choices, a.o)
      return ok ? { ...st, gymChoices: { ...st.gymChoices, [card.cid]: a.o } } : st
    }
    case 'next': {
      if (st.phase !== 'gym') return st
      const cards = gymCards(s, st), card = cards[st.gymIndex]
      if (card.type === 'consequence') {
        const { second, gym } = getPath(s, st, card.cid)
        if (second.consequence.choices?.length && !gym) return st
      }
      return st.gymIndex + 1 >= cards.length ? { ...st, phase: 'done' } : { ...st, gymIndex: st.gymIndex + 1 }
    }
    default: return st
  }
}

export const replay = (s, journal) => journal.reduce((st, a) => reduce(s, st, a), initialState(s))

export function dominantStyle(s, state) {
  const counts = {}, last = {}
  let n = 0
  for (const cid of state.order) {
    const { first, second } = getPath(s, state, cid)
    for (const o of [first, second]) if (o) { counts[o.style] = (counts[o.style] || 0) + 1; last[o.style] = n++ }
  }
  // Při shodě rozhoduje novější volba.
  const ids = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || last[b] - last[a])
  return { main: byId(s.styles, ids[0]), secondary: byId(s.styles, ids[1]) }
}

export const summaryFor = (s, state, cid) => {
  const { second, gym } = getPath(s, state, cid)
  return gym?.summary || second?.summary || ''
}

const pct = (n, total) => (total ? Math.round((n / total) * 100) : 0)

/** Souhrn třídy u jedné postavy. states = přehrané stavy všech žáků. */
export function classStats(s, states, cid) {
  const c = getCharacter(s, cid)
  const count = (list, get) => {
    const picked = states.map(get).filter(Boolean)
    const rows = list.map((o) => { const n = picked.filter((x) => x === o.id).length; return { option: o, count: n, percent: pct(n, picked.length) } })
    const max = Math.max(0, ...rows.map((r) => r.count))
    return rows.map((r) => ({ ...r, top: r.count > 0 && r.count === max }))
  }
  const visited = states.filter((st) => st.talks[cid]).length
  return {
    visited, total: states.length, percent: pct(visited, states.length),
    answered: states.filter((st) => st.talks[cid]?.first).length,
    options: count(c.options, (st) => st.talks[cid]?.first).map((r) => ({
      ...r, followUps: count(r.option.followUps, (st) => st.talks[cid]?.first === r.option.id && st.talks[cid].second),
    })),
  }
}

/** Časová osa žáka z deníku akcí; minute = herní minuta přestávky. */
export function timeline(s, journal) {
  let st = initialState(s)
  const out = []
  for (const a of journal) {
    const before = st
    st = reduce(s, st, a)
    if (st === before) continue
    const minute = s.settings.breakMinutes - st.minutesLeft
    const add = (kind, data) => out.push({ kind, at: a.at, minute, ...data })
    if (a.t === 'cancel') add('cancel', { cid: before.active })
    if (a.t === 'start') add('phase', { text: s.texts.act1Title })
    if (a.t === 'talk') add('talk', { cid: a.c })
    if (a.t === 'choose') { const p = getPath(s, st, st.active); add('choice', { cid: st.active, option: p.second || p.first, step: p.second ? 2 : 1 }) }
    if (a.t === 'gym') add('phase', { text: s.texts.act2Title })
    if (a.t === 'gymChoose') { const cid = gymCards(s, st)[st.gymIndex].cid; add('gym', { cid, option: getPath(s, st, cid).gym }) }
    if (st.phase === 'done') add('phase', { text: s.texts.endTitle })
  }
  return out
}
