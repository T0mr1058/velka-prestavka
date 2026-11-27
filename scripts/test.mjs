// Projde všech 48 větví výchozího scénáře a ověří server přes skutečné sockety.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { io } from 'socket.io-client'
import { validateScenario } from '../src/engine/validateScenario.js'
import { classStats, dominantStyle, gymCards, initialState, reduce, replay, summaryFor, timeline, getPath } from '../src/engine/gameEngine.js'

const s = JSON.parse(fs.readFileSync(new URL('../src/data/defaultScenario.json', import.meta.url)))
assert.deepEqual(validateScenario(s), [])
assert.ok(validateScenario({}).length > 5)
for (const bad of [null, [], { characters: [null] }, { styles: {}, characters: [{ options: [{}] }] }]) assert.ok(validateScenario(bad).length)
{ // rozmyšlení vrací čas, po první volbě už odejít nejde
  let st = replay(s, [{ t: 'start' }, { t: 'talk', c: 'mara' }])
  assert.equal(st.minutesLeft, 16)
  st = reduce(s, st, { t: 'cancel' })
  assert.deepEqual([st.minutesLeft, st.active, st.order.length, !!st.talks.mara], [20, null, 0, false])
  st = reduce(s, reduce(s, reduce(s, st, { t: 'talk', c: 'mara' }), { t: 'choose', o: 'a' }), { t: 'cancel' })
  assert.equal(st.active, 'mara')
  assert.equal(timeline(s, [{ t: 'start' }, { t: 'talk', c: 'sara' }, { t: 'cancel' }]).at(-1).kind, 'cancel')
}
let paths = 0
for (const c of s.characters) for (const o of c.options) for (const f of o.followUps) for (const g of f.consequence.choices || [null]) {
  const all = [c, ...s.characters.filter((x) => x !== c)].slice(0, 5)
  const j = [{ t: 'start' }]
  for (const x of all) { const [a, b] = x === c ? [o, f] : [x.options[0], x.options[0].followUps[0]]; j.push({ t: 'talk', c: x.id }, { t: 'choose', o: a.id }, { t: 'choose', o: b.id }, { t: 'leave' }) }
  let st = replay(s, j)
  assert.equal(st.phase, 'bell'); assert.equal(st.minutesLeft, 0)
  assert.equal(reduce(s, st, { t: 'talk', c: s.characters[7].id }), st, '6. rozhovor nejde')
  const push = (a) => { const n = reduce(s, st, a); assert.notEqual(n, st); st = n; j.push(a) }
  push({ t: 'gym' })
  for (const card of gymCards(s, st)) {
    if (card.cid) { const ch = getPath(s, st, card.cid).second.consequence.choices; if (ch) { assert.equal(reduce(s, st, { t: 'next' }), st); push({ t: 'gymChoose', o: (card.cid === c.id && g ? g : ch[0]).id }) } }
    push({ t: 'next' })
  }
  assert.equal(st.phase, 'done')
  assert.ok(dominantStyle(s, st).main)
  const sum = summaryFor(s, st, c.id)
  assert.equal((sum.match(/[.!?](?=\s|$)/g) || []).length, 2, `2 věty: ${sum}`)
  assert.ok(timeline(s, j).length >= 17)
  assert.equal(classStats(s, [st, initialState(s)], c.id).percent, 50)
  paths++
}
import { buildLayout, move, nearestNpc, walkable } from '../src/engine/worldLayout.js'
// Každá postava musí být z místa startu dosažitelná chůzí (pro 1 až 12 lokací).
for (let n = 1; n <= 12; n++) {
  const sc = { ...s, locations: Array.from({ length: n }, (_, i) => ({ ...s.locations[i % 5], id: 'l' + i })), characters: s.characters.map((c, i) => ({ ...c, locationId: 'l' + (i % n) })) }
  const L = buildLayout(sc), seen = new Set(), q = [[Math.floor(L.spawn.x), Math.floor(L.spawn.y)]]
  assert.ok(walkable(L, L.spawn.x, L.spawn.y))
  while (q.length) { const [x, y] = q.pop(), k = x + ',' + y; if (seen.has(k) || !walkable(L, x + 0.5, y + 0.5)) continue; seen.add(k); q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]) }
  for (const r of [...L.rooms, L.classroom]) {
    let ok = false
    for (let y = r.y; y < r.y + r.h && !ok; y++) for (let x = r.x; x < r.x + r.w; x++) if (seen.has(x + ',' + y)) { ok = true; break }
    assert.ok(ok, `n=${n} místnost ${r.id} je odříznutá`)
  }
  assert.equal(L.npcs.length, sc.characters.length, 'všechny postavy jsou v mapě')
  for (const p of L.npcs.filter((q) => q.seated)) {
    let ok = false
    for (const k of seen) { const [x, y] = k.split(',').map(Number); if (nearestNpc(L, { x: x + 0.5, y: y + 0.5 })?.id === p.id) { ok = true; break } }
    assert.ok(ok, `n=${n} sedící ${p.id} nejde oslovit`)
  }
  for (const p of L.npcs) { assert.ok(p.seated || walkable(L, p.x, p.y), 'postava ve zdi'); assert.ok(p.seated || [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => seen.has(Math.floor(p.x + a) + ',' + Math.floor(p.y + b))), `n=${n} ${p.id} nedosažitelná`) }
}
{ const L = buildLayout(s)
  const n = (id) => L.npcs.find((x) => x.id === id)
  assert.ok(n('tereza').seated && n('lukas').seated, 'Tereza a Lukáš sedí na lavičkách')
  assert.ok(!L.decor.some((d) => d.kind === 'stairs'), 'bez schodů')
  for (const id of ['matej', 'tereza', 'lukas']) { const p = n(id); assert.ok(p.y > L.corridor.y && p.y <= L.corridor.y + L.corridor.h + 0.1, id + ' je na chodbě') }
  assert.equal(L.decor.find((d) => d.seat === 'corner' && d.x > L.corridor.x && d.y >= L.corridor.y).x + 0.35, n('lukas').x, 'Lukáš sedí v rohu')
  assert.equal(L.rooms.find((r) => r.id === 'spolecne').x, 1, 'chill zóna vlevo dole')
  assert.equal(L.locked.length, 1)
}
{ const L = buildLayout(s); let p = { ...L.spawn }; for (let i = 0; i < 200; i++) p = move(L, p, 0, 0.2); assert.ok(walkable(L, p.x, p.y + 0.3) && p.y < L.H, 'zeď zastaví'); assert.equal(nearestNpc(L, { x: L.npcs[0].x, y: L.npcs[0].y + 1 }).id, L.npcs[0].id) }
const env = { ...process.env, PORT: '3999' }
const srv = spawn(process.execPath, ['server/index.js'], { cwd: new URL('..', import.meta.url), env })
try {
  await new Promise((r) => srv.stdout.once('data', r))
  const mk = () => io('http://localhost:3999', { forceNew: true })
  const ask = (k, e, p) => k.timeout(3000).emitWithAck(e, p)
  const t = mk(), a = mk()
  const room = await ask(t, 'teacher:create', {})
  assert.match(room.code, /^\d{4}$/)
  assert.ok((await ask(t, 'teacher:create', { scenario: { title: 'x' } })).errors.length)
  const st = await ask(a, 'student:join', { code: room.code })
  assert.ok(st.nickname && st.scenario && st.token)
  const seen = new Promise((r) => t.on('room:students', (l) => l[0]?.journal.length === 2 && r(l)))
  await ask(a, 'student:sync', { journal: [{ t: 'start', at: 1 }, { t: 'talk', c: 'mara', at: 2 }] })
  const list = await seen
  assert.equal(list[0].token, undefined, 'token žáka neuniká')
  a.disconnect()
  const b = mk()
  const back = await ask(b, 'student:join', { code: room.code, token: st.token })
  assert.equal(back.nickname, st.nickname); assert.equal(back.journal.length, 2)
  assert.ok((await ask(b, 'teacher:resume', { code: room.code, token: 'x' })).error)
  assert.ok((await ask(b, 'student:sync', { journal: [{ t: 'hack' }] })).error)
  const many = await Promise.all(Array.from({ length: 30 }, () => ask(mk(), 'student:join', { code: room.code })))
  assert.equal(new Set(many.map((m) => m.nickname)).size, 30)
  const closed = new Promise((r) => b.on('room:closed', r))
  await ask(t, 'teacher:close', {}); await closed
  assert.ok((await ask(b, 'student:join', { code: room.code })).gone)
  // Heslo pro učitele
  const env2 = { ...process.env, PORT: '3998', TEACHER_PASSWORD: 'tajne' }
  const srv2 = spawn(process.execPath, ['server/index.js'], { cwd: new URL('..', import.meta.url), env: env2 })
  await new Promise((r) => srv2.stdout.once('data', r))
  const k2 = io('http://localhost:3998', { forceNew: true })
  assert.ok((await k2.timeout(3000).emitWithAck('teacher:create', {})).password)
  assert.ok((await k2.timeout(3000).emitWithAck('teacher:create', { password: 'spatne' })).password)
  assert.match((await k2.timeout(3000).emitWithAck('teacher:create', { password: 'tajne' })).code, /^\d{4}$/)
  assert.equal((await (await fetch('http://localhost:3998/api/config')).json()).passwordRequired, true)
  k2.disconnect(); srv2.kill()
  console.log(`OK: ${paths} cest scénářem, 32 žáků, návrat po výpadku, zavření místnosti, heslo učitele`)
} finally { srv.kill() }
process.exit(0)
