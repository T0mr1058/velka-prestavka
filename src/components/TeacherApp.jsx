import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Download, FileJson, LogOut, Maximize2, Plus, Upload, Users, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import base from '../data/defaultScenario.json'
import { makeTemplate } from '../data/template.js'
import { download, request, socket, store } from '../lib/client.js'
import { validateScenario } from '../engine/validateScenario.js'
import { classStats, getCharacter, replay, timeline } from '../engine/gameEngine.js'
import { Avatar, Badge } from './Avatar.jsx'
import { Projector, StatBars } from './Projector.jsx'

const KEY = 'vp:ucitel'
// Heslo drží jen tato karta prohlížeče (pro „Nová místnost“ bez opakovaného zadávání).
const PASS = 'vp:heslo'
const getPass = () => { try { return sessionStorage.getItem(PASS) || '' } catch { return '' } }
const setPass = (v) => { try { v ? sessionStorage.setItem(PASS, v) : sessionStorage.removeItem(PASS) } catch { /* */ } }

export function TeacherApp({ onHome }) {
  const [room, setRoom] = useState(null)
  const [students, setStudents] = useState([])
  const [notice, setNotice] = useState('')
  const [online, setOnline] = useState(true)

  const enter = (r) => { setRoom(r); setStudents(r.students); store.set(KEY, { code: r.code, token: r.token }) }
  useEffect(() => {
    const resume = async () => {
      setOnline(true)
      const saved = store.get(KEY)
      if (!saved) return
      const r = await request('teacher:resume', saved)
      if (!r.error) enter(r)
      else if (r.error.startsWith('Místnost')) { store.del(KEY); setRoom(null); setNotice('Předchozí místnost už neexistuje. Založte novou.') }
    }
    const drop = () => setOnline(false)
    socket.on('connect', resume); socket.on('disconnect', drop); socket.on('room:students', setStudents)
    socket.connect()
    return () => { socket.off('connect', resume); socket.off('disconnect', drop); socket.off('room:students', setStudents); socket.disconnect() }
  }, [])

  // again = true: ukončí místnost a hned založí novou se stejným scénářem.
  const close = async (again) => {
    const r = await request('teacher:close')
    if (r.error && !r.error.startsWith('Nemáte')) return setNotice(r.error)
    store.del(KEY); setStudents([]); setNotice('')
    if (!again) return setRoom(null)
    const n = await request('teacher:create', { scenario: room.scenario, password: getPass() })
    if (n.error) { setRoom(null); setNotice(n.error) } else enter(n)
  }
  if (!room) return <Setup onCreated={enter} onHome={onHome} notice={notice} />
  return <>
    {(!online || notice) && <p role="status" className="bg-coral px-6 py-2 font-medium text-board">{online ? notice : 'Spojení se serverem vypadlo, obnovuji…'}</p>}
    <Dashboard room={room} students={students} onClose={close} />
  </>
}

function Setup({ onCreated, onHome, notice }) {
  const [scenario, setScenario] = useState(null)
  const [errors, setErrors] = useState([])
  const [busy, setBusy] = useState(false)
  const [needPass, setNeedPass] = useState(false)
  const [password, setPassword] = useState(getPass)
  const file = useRef(null)
  useEffect(() => { fetch('/api/config').then((r) => r.json()).then((c) => setNeedPass(c.passwordRequired)).catch(() => {}) }, [])
  const current = scenario || base
  const load = async (e) => {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    setErrors([])
    if (f.size > 1.5e6) return setErrors(['Soubor je větší než 1,5 MB.'])
    try {
      const data = JSON.parse(await f.text()), errs = validateScenario(data)
      if (errs.length) setErrors(errs)
      else setScenario(data)
    } catch { setErrors(['Soubor není platný JSON. Zkontrolujte čárky a uvozovky.']) }
  }
  const create = async () => {
    setBusy(true); setErrors([])
    const r = await request('teacher:create', { ...(scenario ? { scenario } : {}), password })
    setBusy(false)
    if (r.error) { if (r.password) setPass(''); setErrors([r.error, ...(r.errors || [])]) }
    else { setPass(password); onCreated(r) }
  }
  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col justify-center gap-8 p-6">
      <button onClick={onHome} className="inline-flex min-h-11 items-center gap-2 self-start text-dim"><ArrowLeft size={18} /> Zpět</button>
      {notice && <p role="status" className="rounded-xl bg-raise p-4">{notice}</p>}
      <div className="grid gap-8 md:grid-cols-[1.2fr_1fr]">
        <section>
          <h1 className="text-5xl font-extrabold">Připravit hodinu</h1>
          <p className="mt-3 text-lg text-dim">Založte místnost a promítněte kód. Žáci se připojí mobilem bez registrace.</p>
          {needPass && <label className="mt-8 block max-w-sm"><span className="font-semibold">Heslo pro učitele</span>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && password && create()} autoComplete="current-password"
              className="mt-2 w-full rounded-xl border-2 border-line bg-panel px-4 py-3 text-lg" /></label>}
          <button className="btn-sun mt-6 px-8 text-xl" disabled={busy || (needPass && !password)} onClick={create}><Plus /> {busy ? 'Zakládám…' : 'Založit místnost'}</button>
          {errors.length > 0 && <div role="alert" className="mt-6 rounded-xl border border-coral p-4"><b className="text-coral">Nejde použít:</b><ul className="mt-2 max-h-60 list-disc overflow-auto pl-5 text-sm">{errors.map((e, i) => <li key={i}>{e}</li>)}</ul></div>}
        </section>
        <section className="card flex flex-col gap-4 p-6">
          <h2 className="flex items-center gap-2 text-xl font-bold"><FileJson className="text-sun" /> Scénář hodiny</h2>
          <div><b className="text-lg">{current.title}</b><p className="text-dim">{current.description}</p><p className="mt-1 text-sm text-dim">Postavy: {current.characters.length}, lokace: {current.locations.length}, přestávka: {current.settings.breakMinutes} min</p></div>
          <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={load} aria-label="Soubor scénáře" />
          <button className="btn-line" onClick={() => file.current.click()}><Upload size={18} /> Nahrát vlastní scénář (.json)</button>
          <button className="btn-line" onClick={() => download('sablona-scenare.json', makeTemplate())}><Download size={18} /> Stáhnout šablonu JSONu</button>
          <button className="btn text-dim hover:text-chalk" onClick={() => download('vychozi-scenar.json', base)}><Download size={18} /> Stáhnout celý výchozí scénář</button>
          {scenario && <button className="btn text-sun" onClick={() => setScenario(null)}>Vrátit výchozí scénář</button>}
        </section>
      </div>
    </main>
  )
}

const LOCAL = ['localhost', '127.0.0.1', '[::1]']
function useJoinBase() {
  const [bases, setBases] = useState(LOCAL.includes(location.hostname) ? [] : [location.origin])
  useEffect(() => {
    if (!LOCAL.includes(location.hostname)) return
    fetch('/api/network').then((r) => r.json()).then(({ ips }) => setBases(ips.map((ip) => `${location.protocol}//${ip}${location.port ? ':' + location.port : ''}`))).catch(() => {})
  }, [])
  return bases
}

const STATUS = { intro: ["Čeká na start", '#b3c4ba'], break: ['Přestávka', '#f5c84c'], bell: ['Přestávka', '#f5c84c'], gym: ['Tělocvik', '#8cb8ff'], done: ['Hotovo', '#7fd6b0'] }

function Dashboard({ room, students, onClose }) {
  const s = room.scenario
  const rows = useMemo(() => students.map((x) => ({ ...x, state: replay(s, x.journal) })), [students, s])
  const states = useMemo(() => rows.map((r) => r.state), [rows])
  const bases = useJoinBase()
  const [pick, setPick] = useState(0)
  const [student, setStudent] = useState(null)
  const [proj, setProj] = useState(null)
  const [bigQr, setBigQr] = useState(false)
  const [ask, setAsk] = useState(null)
  const host = bases[pick] || bases[0]
  const url = host && `${host}/hra?kod=${room.code}`
  const done = states.filter((x) => x.phase === 'done').length
  const selected = rows.find((r) => r.id === student)
  return (
    <main className="mx-auto max-w-[1700px] p-4 lg:p-6">
      <header className="mb-6 flex flex-wrap items-center gap-4">
        <h1 className="text-3xl font-extrabold">{s.title}</h1>
        <p className="text-dim">Hotovo {done} z {rows.length}</p>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {ask ? <>
            <span className="font-semibold">{ask === 'new' ? 'Založit novou místnost?' : 'Ukončit místnost?'} Data třídy se smažou.</span>
            <button className="btn-sun" onClick={() => { setAsk(null); onClose(ask === 'new') }}>Ano</button>
            <button className="btn-line" onClick={() => setAsk(null)}>Zrušit</button>
          </> : <>
            <button className="btn-sun" onClick={() => setAsk('new')}><Plus size={18} /> Nová místnost</button>
            <button className="btn-line" onClick={() => setAsk('end')}><LogOut size={18} /> Ukončit a změnit scénář</button>
          </>}
        </div>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
        <aside className="flex flex-col gap-6 lg:sticky lg:top-6">
          <section className="card p-5 text-center">
            <p className="text-dim">Kód místnosti</p>
            <p className="font-display text-7xl font-extrabold tracking-widest text-sun tabular-nums">{room.code}</p>
            {url ? <>
              <button onClick={() => setBigQr(true)} aria-label="Zvětšit QR kód" className="mx-auto mt-3 block rounded-xl bg-white p-3"><QRCodeSVG value={url} size={190} /></button>
              <p className="mt-3 text-sm break-all">{host}</p>
              {bases.length > 1 && <label className="mt-3 block text-sm text-dim">Síť pro žáky<select value={pick} onChange={(e) => setPick(+e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-raise p-2 text-chalk">{bases.map((b, i) => <option key={b} value={i}>{b}</option>)}</select></label>}
            </> : <p className="mt-3 text-sm text-coral">Nenašla se místní síť. Připojte počítač k Wi-Fi a obnovte stránku.</p>}
          </section>
          <section className="card p-4">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><Users size={20} /> Žáci ({rows.length})</h2>
            {!rows.length && <p className="text-dim">Čekáme na prvního žáka. Ukažte třídě kód nebo QR.</p>}
            <ul className="flex max-h-[45vh] flex-col gap-1 overflow-auto">
              {rows.map((r) => { const [label, color] = STATUS[r.state.phase]; return (
                <li key={r.id}><button onClick={() => setStudent(r.id)} className={`flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left hover:bg-raise ${r.online ? '' : 'opacity-50'}`}>
                  <Badge student={r} className="size-8" /><span className="min-w-0 flex-1 truncate">{r.nickname}</span><span className="text-sm font-semibold" style={{ color }}>{label}{r.online ? '' : ' (offline)'}</span>
                </button></li>) })}
            </ul>
          </section>
        </aside>
        <section>
          <h2 className="mb-4 text-2xl font-bold">Jak se třída rozhoduje</h2>
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {s.characters.map((c) => { const st = classStats(s, states, c.id); return (
              <article key={c.id} className="card flex flex-col gap-4 p-5">
                <div className="flex items-center gap-3"><Avatar character={c} className="w-16 shrink-0" /><div><h3 className="text-xl font-bold">{c.name}</h3><p className="text-sm text-dim">{c.topic}</p></div>
                  <p className="ml-auto text-right"><b className="font-display text-2xl">{st.percent} %</b><span className="block text-sm text-dim">oslovilo ({st.visited} z {st.total})</span></p></div>
                <StatBars stats={st} styles={s.styles} details />
                <button className="btn-line mt-auto" onClick={() => setProj(c.id)}><Maximize2 size={18} /> Promítnout do kruhu</button>
              </article>) })}
          </div>
        </section>
      </div>
      {selected && <Timeline s={s} row={selected} onClose={() => setStudent(null)} />}
      {proj && <Projector s={s} states={states} cid={proj} setCid={setProj} onClose={() => setProj(null)} />}
      {bigQr && url && <div role="dialog" aria-label="Připojení" onClick={() => setBigQr(false)} className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-6 bg-board p-6">
        <button autoFocus aria-label="Zavřít" onKeyDown={(e) => e.key === 'Escape' && setBigQr(false)} className="btn-line absolute top-4 right-4"><X /></button>
        <div className="rounded-3xl bg-white p-6"><QRCodeSVG value={url} style={{ width: 'min(60vh,80vw)', height: 'auto' }} /></div>
        <p className="font-display text-8xl font-extrabold tracking-widest text-sun">{room.code}</p><p className="text-2xl">{host}</p></div>}
    </main>
  )
}

function Timeline({ s, row, onClose }) {
  const items = timeline(s, row.journal)
  useEffect(() => { const f = (e) => e.key === 'Escape' && onClose(); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [onClose])
  return (
    <div className="fixed inset-0 z-20 flex justify-end bg-black/60" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-label={`Průchod: ${row.nickname}`} onClick={(e) => e.stopPropagation()} className="h-full w-full max-w-lg animate-rise overflow-auto border-l border-line bg-panel p-6">
        <header className="mb-6 flex items-center gap-3"><Badge student={row} className="size-12 text-2xl" /><div><h2 className="text-2xl font-bold">{row.nickname}</h2><p className="text-dim">{STATUS[row.state.phase][0]}</p></div><button autoFocus aria-label="Zavřít" className="btn-line ml-auto" onClick={onClose}><X /></button></header>
        {!items.length && <p className="text-dim">Žák zatím nezačal hrát.</p>}
        <ol className="flex flex-col gap-4 border-l-2 border-line pl-5">
          {items.map((x, i) => {
            const c = x.cid && getCharacter(s, x.cid), style = s.styles.find((y) => y.id === x.option?.style)
            return <li key={i} className="relative">
              <span className="absolute top-1.5 -left-[27px] size-3 rounded-full" style={{ background: style?.color || '#b3c4ba' }} />
              <p className="text-sm text-dim tabular-nums">{new Date(x.at).toLocaleTimeString('cs-CZ')}{['talk', 'choice', 'cancel'].includes(x.kind) && `, ${x.minute}. minuta přestávky`}</p>
              {x.kind === 'phase' && <p className="font-display text-lg font-bold">{x.text}</p>}
              {x.kind === 'talk' && <p className="font-semibold">Oslovení: {c.name} ({c.topic})</p>}
              {x.kind === 'cancel' && <p className="text-dim">Rozmyslel/a si to a od postavy {c.name} odešel/odešla bez odpovědi.</p>}
              {['choice', 'gym'].includes(x.kind) && <><p>{x.kind === 'gym' ? `${c.name}, 2. dějství: ` : `${x.step}. volba: `}{x.option.label}</p>{style && <p className="text-sm" style={{ color: style.color }}>{style.short}</p>}</>}
            </li>
          })}
        </ol>
      </section>
    </div>
  )
}
