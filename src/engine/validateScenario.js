// Kontrola libovolného scénáře. Sdílí ji prohlížeč (nahrání) i server (založení místnosti).
export const MOODS = ['neutral', 'stressed', 'relieved', 'angry']
const isStr = (v) => typeof v === 'string' && v.trim() !== ''
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const COLOR = /^#[0-9a-f]{6}$/i
const ICONS = ['armchair', 'book', 'bus', 'coffee', 'cup-soda', 'door-open', 'droplets', 'dumbbell', 'home', 'map-pin', 'monitor', 'school', 'shirt', 'trees', 'users', 'utensils']
export const DECOR = ['lockers', 'vending', 'toilets', 'hallway', 'commons', 'classroom', 'canteen', 'lounge', 'gym', 'plants']
export const ACTIVITY = { pose: ['stand', 'sit'], prop: ['none', 'phone', 'tin', 'bottle', 'vape', 'bag'], seat: ['any', 'bench', 'corner'], effect: ['none', 'lookaround', 'tremble', 'dizzy', 'tap', 'tears', 'laugh', 'hearts', 'drip'] }
export const GESTURES = ['reach', 'point', 'shrug', 'cheer', 'talk']
const ID = /^[\w-]{1,40}$/

export function validateScenario(s) {
  const errors = []
  const err = (path, msg) => errors.length < 30 && errors.push(`${path}: ${msg}`)
  if (!isObj(s)) return ['Soubor neobsahuje objekt scénáře.']
  const str = (v, path) => isStr(v) || err(path, 'chybí text')
  const mood = (v, path) => MOODS.includes(v) || err(path, `nálada musí být jedna z: ${MOODS.join(', ')}`)
  const lines = (v, path) => (Array.isArray(v) && v.length && v.every(isStr)) || err(path, 'má být neprázdné pole textů')
  const list = (v, path, min, max) => {
    if (!Array.isArray(v)) { err(path, 'má být pole'); return [] }
    if (v.length < min || v.length > max) err(path, min === max ? `počet položek musí být ${min}` : `počet položek musí být ${min} až ${max}`)
    const seen = new Set()
    return v.filter((x, i) => {
      if (!isObj(x)) { err(`${path}[${i}]`, 'má být objekt'); return false }
      if (typeof x.id !== 'string' || !ID.test(x.id)) err(`${path}[${i}].id`, 'použijte písmena bez diakritiky, číslice, - nebo _')
      else if (seen.has(x.id)) err(`${path}[${i}].id`, `„${x.id}“ se opakuje`)
      seen.add(x.id)
      return true
    })
  }
  str(s.title, 'title')
  if (s.description !== undefined) str(s.description, 'description')
  const { breakMinutes: b, talkCostMinutes: t } = isObj(s.settings) ? s.settings : {}
  if (!(Number.isInteger(b) && b > 0 && b <= 180)) err('settings.breakMinutes', 'má být celé číslo 1 až 180')
  if (!(Number.isInteger(t) && t > 0 && t <= b)) err('settings.talkCostMinutes', 'má být celé číslo, nejvýše délka přestávky')
  if (!isObj(s.texts)) err('texts', 'chybí')
  else {
    for (const k of ['act1Title', 'bellTitle', 'bellText', 'act2Title', 'act2Intro', 'missedTitle', 'missedIntro', 'endTitle', 'endText', 'helpTitle']) str(s.texts[k], `texts.${k}`)
    lines(s.texts.act1Intro, 'texts.act1Intro')
    for (const k of ['startRoom', 'lockedRoom', 'exitHint']) if (s.texts[k] !== undefined) str(s.texts[k], `texts.${k}`)
  }
  if (!Array.isArray(s.help)) err('help', 'má být pole')
  else s.help.forEach((h, i) => { if (!isObj(h)) return err(`help[${i}]`, 'má být objekt'); str(h.name, `help[${i}].name`); str(h.contact, `help[${i}].contact`); if (h.note !== undefined) str(h.note, `help[${i}].note`) })

  const styles = new Set(list(s.styles, 'styles', 1, 8).map((x) => {
    const p = `styles.${x.id}`
    str(x.name, p + '.name'); str(x.short, p + '.short'); str(x.description, p + '.description')
    if (!COLOR.test(x.color)) err(p + '.color', 'použijte barvu ve tvaru #aabbcc')
    if (x.gesture !== undefined && !GESTURES.includes(x.gesture)) err(p + '.gesture', `použijte jedno z gest: ${GESTURES.join(', ')}`)
    return x.id
  }))
  if (Array.isArray(s.locations) && s.locations.filter((l) => l?.area === 'corridor').length > 1) err('locations', 'chodbu (area: corridor) může mít jen jedna lokace')
  const locs = new Set(list(s.locations, 'locations', 1, 12).map((x) => {
    str(x.name, `locations.${x.id}.name`); if (x.area !== undefined && !['room', 'corridor'].includes(x.area)) err(`locations.${x.id}.area`, 'použijte room nebo corridor'); if (x.decor !== undefined && !DECOR.includes(x.decor)) err(`locations.${x.id}.decor`, `použijte jedno z vybavení: ${DECOR.join(', ')}`); if (x.icon !== undefined && !ICONS.includes(x.icon)) err(`locations.${x.id}.icon`, `použijte jednu z ikon: ${ICONS.join(', ')}`); str(x.description, `locations.${x.id}.description`)
    if (!COLOR.test(x.color)) err(`locations.${x.id}.color`, 'použijte barvu ve tvaru #aabbcc')
    return x.id
  }))
  for (const c of list(s.characters, 'characters', 1, 16)) {
    const p = `characters.${c.id}`
    for (const k of ['name', 'topic', 'teaser', 'missed']) str(c[k], `${p}.${k}`)
    if (c.spot !== undefined) str(c.spot, p + '.spot')
    if (!locs.has(c.locationId)) err(`${p}.locationId`, `lokace „${c.locationId}“ neexistuje`)
    mood(c.mood, p + '.mood'); lines(c.intro, p + '.intro')
    if (c.avatar !== undefined) {
      if (!isObj(c.avatar)) err(p + '.avatar', 'má být objekt')
      else for (const k of ['skin', 'hair', 'shirt']) if (c.avatar[k] !== undefined && !COLOR.test(c.avatar[k])) err(`${p}.avatar.${k}`, 'použijte barvu ve tvaru #aabbcc')
    }
    if (c.activity !== undefined) {
      if (!isObj(c.activity)) err(p + '.activity', 'má být objekt')
      else for (const [k, allowed] of Object.entries(ACTIVITY)) if (c.activity[k] !== undefined && !allowed.includes(c.activity[k])) err(`${p}.activity.${k}`, `použijte jedno z: ${allowed.join(', ')}`)
    }
    if (!isObj(c.facilitator)) err(p + '.facilitator', 'chybí')
    else {
      str(c.facilitator.question, p + '.facilitator.question')
      if (c.facilitator.followUps !== undefined) lines(c.facilitator.followUps, p + '.facilitator.followUps')
      if (c.facilitator.note !== undefined) str(c.facilitator.note, p + '.facilitator.note')
    }
    const choice = (o, q) => {
      str(o.label, q + '.label'); str(o.reaction, q + '.reaction'); mood(o.mood, q + '.mood')
      if (!styles.has(o.style)) err(q + '.style', `styl „${o.style}“ neexistuje`)
      if (o.gesture !== undefined && !GESTURES.includes(o.gesture)) err(q + '.gesture', `použijte jedno z gest: ${GESTURES.join(', ')}`)
    }
    for (const o of list(c.options, p + '.options', 3, 3)) {
      const q = `${p}.options.${o.id}`
      choice(o, q)
      for (const f of list(o.followUps, q + '.followUps', 2, 2)) {
        const r = `${q}.${f.id}`
        choice(f, r); str(f.summary, r + '.summary')
        if (!isObj(f.consequence)) { err(r + '.consequence', 'chybí'); continue }
        str(f.consequence.text, r + '.consequence.text'); mood(f.consequence.mood, r + '.consequence.mood')
        if (f.consequence.choices !== undefined) for (const g of list(f.consequence.choices, r + '.consequence.choices', 2, 4)) {
          str(g.label, `${r}.${g.id}.label`); str(g.result, `${r}.${g.id}.result`)
          if (g.summary !== undefined) str(g.summary, `${r}.${g.id}.summary`)
        }
      }
    }
  }
  return errors
}
