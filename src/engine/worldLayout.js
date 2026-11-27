// 2D mapa školy generovaná ze scénáře: místnosti nad a pod chodbou, každá s dveřmi.
// Jednotky jsou dlaždice; rozvržení nemá žádný obsah, jen geometrii.
import { DECOR_SETS, FLOORS, decorFor } from './decor.js'

export const ROOM_W = 9, ROOM_H = 7, CORRIDOR_H = 3

export function buildLayout(s) {
  // Lokace s area: 'corridor' je chodba uprostřed; ostatní jsou místnosti nahoře a dole.
  const hall = s.locations.find((l) => l.area === 'corridor') || null
  const list = s.locations.filter((l) => l !== hall)
  // Sloty: místnosti + třída (vždy vpravo dole). Lichý zbytek zaplní zamčená tělocvična.
  const cols = Math.max(1, Math.ceil((list.length + 1) / 2))
  const W = cols * (ROOM_W + 1) + 1
  const corridor = { x: 1, y: ROOM_H + 2, w: W - 2, h: CORRIDOR_H, up: false, location: hall, id: hall?.id ?? '_corridor' }
  const bottomY = corridor.y + CORRIDOR_H + 1
  const H = bottomY + ROOM_H + 1
  const slot = (up, col) => ({ up, x: 1 + col * (ROOM_W + 1), y: up ? 1 : bottomY, w: ROOM_W, h: ROOM_H })
  const rooms = list.map((l, i) => ({ id: l.id, location: l, ...(i < cols ? slot(true, i) : slot(false, i - cols)) }))
  const classroom = { id: '_classroom', ...slot(false, cols - 1) }
  const used = new Set(rooms.map((r) => `${r.up}${r.x}`).concat(`false${classroom.x}`))
  const locked = [true, false].flatMap((up) => Array.from({ length: cols }, (_, c) => slot(up, c))).filter((r) => !used.has(`${r.up}${r.x}`)).map((r, i) => ({ ...r, id: '_gym' + i }))
  const doorOf = (r) => ({ x: r.x + Math.floor(r.w / 2) - 1, y: r.up ? r.y + r.h : r.y - 1, w: 3, h: 1, up: r.up })
  const doors = [...rooms, classroom].map(doorOf)

  const grid = Array.from({ length: H }, () => new Uint8Array(W))
  for (const r of [corridor, ...rooms, ...doors, classroom, ...locked])
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) grid[y][x] = 1

  // Vybavení místností: souřadnice sady jsou od zadní stěny; místnosti pod chodbou se zrcadlí.
  const decor = []
  for (const r of [...rooms, classroom, ...locked]) {
    for (const d of DECOR_SETS[r.location ? decorFor(r.location) : r === classroom ? 'classroom' : 'gym']) {
      decor.push({ ...d, x: r.x + d.x, y: r.up ? r.y + d.y : r.y + r.h - d.y - d.h, flip: !r.up })
    }
  }
  for (const r of [...rooms, classroom, ...locked]) r.floor = FLOORS[r.location ? decorFor(r.location) : r === classroom ? 'classroom' : 'gym']
  for (const r of locked) decor.push({ kind: 'lockedDoor', ...doorOf(r), solid: true, flip: !r.up })

  // Chodba jako lokace: postávající u horní zdi mezi dveřmi, lavičky u dolní zdi, lavice v rohu na konci.
  const npcs = []
  const free = (up) => {
    const ds = doors.filter((d) => d.up === up).sort((a, b) => a.x - b.x)
    const out = []
    let from = corridor.x
    for (const d of [...ds, { x: corridor.x + corridor.w, w: 0 }]) { if (d.x - from >= 2.5) out.push([from, d.x]); from = d.x + d.w }
    return out
  }
  const here = (id) => s.characters.filter((c) => c.locationId === id)
  if (hall) {
    const cy = corridor.y, end = corridor.x + corridor.w
    const people = here(hall.id)
    const standing = people.filter((c) => c.activity?.pose !== 'sit')
    const spots = free(true).map(([a, b]) => ({ x: (a + b) / 2, len: b - a })).filter((p) => p.x > corridor.x + 2 && p.x < end - 2).sort((a, b) => b.len - a.len)
    standing.forEach((c, i) => {
      const p = spots[i % Math.max(1, spots.length)] || { x: corridor.x + 2 + i * 2 }
      npcs.push({ id: c.id, x: p.x + (i >= spots.length ? 1.6 : 0), y: cy + 0.75 })
    })
    decor.push({ kind: 'bench', x: end - 1.3, y: cy + 0.2, w: 0.7, h: corridor.h - 0.4, solid: true, vertical: true, seat: 'corner' })
    decor.push({ kind: 'plant', x: corridor.x + 0.1, y: cy + 0.1, w: 0.8, h: 0.8, solid: true })
    const [ba, bb] = free(true).find(([a, b]) => b - a >= 4 && !npcs.some((n) => n.x > a && n.x < b)) || free(true).find(([a, b]) => b - a >= 4) || []
    if (ba !== undefined) decor.push({ kind: 'board', x: (ba + bb) / 2 - 1.3, y: cy, w: 2.6, h: 0.35 })
    // Plakáty na horní zdi, hodiny, hasicí přístroj a koše.
    let tone = 0
    for (const [a, b] of free(true)) {
      if (a === ba || b - a < 3 || a <= corridor.x || b >= end) continue
      const x = (a + b) / 2 + (npcs.some((n) => n.x > a && n.x < b) ? 2 : 0)
      if (x + 0.6 < b) decor.push({ kind: 'poster', x: x - 0.55, y: cy, w: 1.1, h: 0.32, tone: tone++ })
    }
    decor.push({ kind: 'clock', x: corridor.x + corridor.w / 2 - 0.3, y: cy - 0.05, w: 0.6, h: 0.4 })
    decor.push({ kind: 'extinguisher', x: corridor.x + 1.1, y: cy + 0.1, w: 0.4, h: 0.55, solid: true })
    decor.push({ kind: 'bin', x: corridor.x + 0.15, y: cy + corridor.h - 0.75, w: 0.6, h: 0.6, solid: true })
    for (const [a0, b0] of free(false)) {
      const a = Math.max(a0 + 0.4, corridor.x + 1.2), b = Math.min(b0 - 0.4, end - 1.2), len = b - a
      if (len < 2.8) continue
      const k = Math.max(1, Math.floor(len / 6))
      for (let i = 0; i < k; i++) {
        const x = a + ((i + 0.5) * len) / k
        // Pod stojící postavou by se hráč neprotáhl.
        if (npcs.some((n) => Math.abs(n.x - x) < 2.6)) continue
        decor.push({ kind: 'bench', x: x - 1.3, y: cy + corridor.h - 0.6, w: 2.6, h: 0.6, solid: true, seat: 'bench' })
      }
    }
  }
  const solids = decor.filter((d) => d.solid)

  const inside = (d, r) => d.x >= r.x && d.x < r.x + r.w && d.y >= r.y && d.y < r.y + r.h
  for (const r of [...rooms, ...(hall ? [corridor] : [])]) {
    const seats = decor.filter((d) => d.seat && inside(d, r))
    const standing = []
    for (const c of here(r.id)) {
      if (c.activity?.pose !== 'sit') { if (r !== corridor) standing.push(c); continue }
      // Sedící postava si vybere lavičku podle přání (corner / bench), jinak první volnou.
      const want = c.activity.seat
      const i = seats.findIndex((d) => !want || want === 'any' || d.seat === want || (want === 'bench' && d.seat === true))
      const seat = seats.splice(i >= 0 ? i : 0, 1)[0]
      if (seat) npcs.push({ id: c.id, seated: true, x: seat.x + seat.w / 2, y: seat.vertical ? seat.y + seat.h / 2 + 0.3 : seat.y + seat.h + 0.05 })
      else standing.push(c)
    }
    standing.forEach((c, i) => {
      const k = standing.length
      const x = r === corridor ? corridor.x + 2 + i * 2 : r.x + ((i + 1) * r.w) / (k + 1)
      let y = r === corridor ? corridor.y + 0.75 : r.y + (r.up ? 3 : 4) + (k > 3 ? (i % 2) * 1.6 - 0.8 : 0)
      // Stojí-li postava v nábytku nebo na sedící postavě, posune se směrem ke dveřím.
      const blocked = (yy) => solids.some((d) => x > d.x - 0.6 && x < d.x + d.w + 0.6 && yy > d.y - 0.6 && yy < d.y + d.h + 0.6)
        || npcs.some((n) => Math.abs(n.x - x) < 1.2 && Math.abs(n.y - yy) < 1.4)
      for (let n = 0; n < 12 && blocked(y) && r !== corridor; n++) y += r.up ? 0.25 : -0.25
      npcs.push({ id: c.id, x, y })
    })
  }
  const spawn = { x: classroom.x + classroom.w / 2, y: classroom.y + 2.3 }
  return { W, H, grid, rooms, classroom, locked, corridor, doors, npcs, spawn, decor, solids }
}

export const walkable = (L, x, y) => {
  const row = L.grid[Math.floor(y)]
  return !!row && row[Math.floor(x)] === 1 && !L.solids.some((d) => x > d.x && x < d.x + d.w && y > d.y && y < d.y + d.h)
}

/** Posune hráče (kruh o poloměru r) s klouzáním po stěnách a postavách. */
export function move(L, p, dx, dy, r = 0.3) {
  const free = (x, y) => [[-r, -r], [r, -r], [-r, r], [r, r]].every(([ox, oy]) => walkable(L, x + ox, y + oy))
    // Postava zabírá elipsu: avatar je širší a sahá níž, než je bod jejích nohou.
    && L.npcs.every((n) => ((n.x - x) / 0.95) ** 2 + ((n.y - y) / (y > n.y ? 1.15 : 0.7)) ** 2 >= 1)
  let { x, y } = p
  if (dx && free(x + dx, y)) x += dx
  if (dy && free(x, y + dy)) y += dy
  return { x, y }
}

export function nearestNpc(L, p, reach = 1.9) {
  let best = null, d = reach ** 2
  for (const n of L.npcs) { const k = (n.x - p.x) ** 2 + (n.y - p.y) ** 2; if (k <= d) { d = k; best = n } }
  return best
}
