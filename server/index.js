import express from 'express'
import http from 'node:http'
import os from 'node:os'
import fs from 'node:fs'
import path from 'node:path'
import { randomUUID, randomInt, createHash, timingSafeEqual } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { Server } from 'socket.io'
import { validateScenario } from '../src/engine/validateScenario.js'
import { NICKNAMES } from './nicknames.js'

const PORT = Number(process.env.PORT) || 3001
// Volitelné heslo pro zakládání místností (na veřejném serveru doporučeno). Žáci ho nepotřebují.
const PASSWORD = process.env.TEACHER_PASSWORD || ''
const digest = (v) => createHash('sha256').update(String(v ?? '')).digest()
const passwordOk = (v) => !PASSWORD || timingSafeEqual(digest(v), digest(PASSWORD))
const ROOM_TTL = 12 * 3600e3
const MAX_STUDENTS = 60, MAX_ROOMS = 200
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const defaultScenario = JSON.parse(fs.readFileSync(path.join(root, 'src/data/defaultScenario.json'), 'utf8'))

const app = express()
const server = http.createServer(app)
const io = new Server(server, { maxHttpBufferSize: 2e6 })
const rooms = new Map()

app.get('/api/config', (_req, res) => res.json({ passwordRequired: !!PASSWORD }))
app.get('/api/health', (_req, res) => res.json({ ok: true, rooms: rooms.size }))
// Adresy v místní síti dávají smysl jen pro učitele na stejném počítači (QR kód pro Wi-Fi ve třídě).
app.get('/api/network', (req, res) => {
  if (!['localhost', '127.0.0.1', '[::1]'].includes(req.hostname)) return res.json({ ips: [] })
  const ips = Object.values(os.networkInterfaces()).flat()
    .filter((i) => i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254.')).map((i) => i.address)
  res.json({ ips })
})
const dist = path.join(root, 'dist')
if (fs.existsSync(dist)) {
  app.use(express.static(dist))
  app.get('/{*any}', (_req, res) => res.sendFile(path.join(dist, 'index.html')))
}

const newCode = () => { let c; do c = String(randomInt(1000, 10000)); while (rooms.has(c)); return c }
const teacherChannel = (room) => `teacher:${room.code}`
const studentView = ({ id, nickname, emoji, color, online, journal }) => ({ id, nickname, emoji, color, online, journal })
const snapshot = (room) => [...room.students.values()].map(studentView)

function notify(room) {
  room.touched = Date.now()
  room.timer ??= setTimeout(() => { room.timer = null; io.to(teacherChannel(room)).emit('room:students', snapshot(room)) }, 120)
}

const ACTIONS = new Set(['start', 'talk', 'cancel', 'choose', 'leave', 'gym', 'gymChoose', 'next'])
function cleanJournal(j) {
  if (!Array.isArray(j) || j.length > 400) return null
  const out = []
  for (const a of j) {
    if (!a || !ACTIONS.has(a.t)) return null
    const e = { t: a.t, at: Number.isFinite(a.at) ? a.at : 0 }
    for (const k of ['c', 'o']) if (a[k] !== undefined) { if (typeof a[k] !== 'string' || a[k].length > 40) return null; e[k] = a[k] }
    out.push(e)
  }
  return out
}

io.on('connection', (socket) => {
  // Jednotná obálka: klient bez callbacku ani chybná data server neshodí.
  const on = (name, fn) => socket.on(name, (payload, ack) => {
    const reply = typeof ack === 'function' ? ack : () => {}
    try { reply(fn(payload && typeof payload === 'object' ? payload : {})) }
    catch (e) { console.error(name, e); reply({ error: 'Na serveru nastala chyba. Zkuste to znovu.' }) }
  })
  const leave = () => {
    const { room, student } = socket.data
    if (room) socket.leave(teacherChannel(room))
    if (student && --student.sockets <= 0) { student.sockets = 0; student.online = false; notify(room) }
    socket.data = {}
  }
  const asTeacher = (room) => { leave(); socket.data = { room, teacher: true }; socket.join(teacherChannel(room)) }

  let failed = 0
  on('teacher:create', ({ scenario, password }) => {
    if (failed >= 5) return { error: 'Příliš mnoho pokusů. Obnovte stránku a zkuste to znovu.', password: true }
    if (!passwordOk(password)) { failed++; return { error: 'Nesprávné heslo pro učitele.', password: true } }
    if (rooms.size >= MAX_ROOMS) return { error: 'Na serveru je příliš mnoho místností.' }
    const sc = scenario || defaultScenario
    const errors = validateScenario(sc)
    if (errors.length) return { error: 'Scénář obsahuje chyby.', errors }
    const room = { code: newCode(), token: randomUUID(), scenario: sc, students: new Map(), touched: Date.now(), timer: null }
    rooms.set(room.code, room)
    asTeacher(room)
    return { code: room.code, token: room.token, scenario: sc, students: [] }
  })

  on('teacher:resume', ({ code, token }) => {
    const room = rooms.get(code)
    if (!room || room.token !== token) return { error: 'Místnost už neexistuje.' }
    asTeacher(room)
    return { code, token, scenario: room.scenario, students: snapshot(room) }
  })

  on('teacher:close', () => {
    const { room, teacher } = socket.data
    if (!room || !teacher) return { error: 'Nemáte otevřenou místnost.' }
    clearTimeout(room.timer)
    rooms.delete(room.code)
    for (const s of room.students.values()) io.to(`student:${s.id}`).emit('room:closed')
    leave()
    return { ok: true }
  })

  on('student:join', ({ code, token, journal }) => {
    const room = rooms.get(String(code))
    if (!room) return { error: 'Místnost s tímto kódem neexistuje. Zkontrolujte čísla na tabuli.', gone: true }
    let student = token && [...room.students.values()].find((s) => s.token === token)
    if (!student) {
      if (room.students.size >= MAX_STUDENTS) return { error: 'Místnost je plná.' }
      const used = new Set([...room.students.values()].map((s) => s.nickname))
      const free = NICKNAMES.filter((n) => !used.has(n.nickname))
      student = { id: randomUUID(), token: randomUUID(), ...free[randomInt(free.length)], journal: [], online: true, sockets: 0 }
      room.students.set(student.id, student)
    }
    leave()
    const local = cleanJournal(journal)
    if (local && local.length > student.journal.length) student.journal = local
    student.sockets++; student.online = true
    socket.data = { room, student }
    socket.join(`student:${student.id}`)
    notify(room)
    const { id, nickname, emoji, color } = student
    return { code: room.code, token: student.token, id, nickname, emoji, color, scenario: room.scenario, journal: student.journal }
  })

  on('student:sync', ({ journal }) => {
    const { room, student } = socket.data
    const clean = cleanJournal(journal)
    if (!student || !clean) return { error: 'Neplatná data.' }
    if (clean.length > student.journal.length) { student.journal = clean; notify(room) }
    return { ok: true }
  })

  socket.on('disconnect', leave)
})

setInterval(() => {
  for (const [code, r] of rooms) if (Date.now() - r.touched > ROOM_TTL) rooms.delete(code)
}, 600e3).unref()

server.listen(PORT, '0.0.0.0', () => console.log(`Velká přestávka: herní server běží na portu ${PORT}`))
