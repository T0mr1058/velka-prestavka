import { io } from 'socket.io-client'
export const socket = io({ autoConnect: false })
export const request = (event, payload = {}) => {
  if (!socket.connected) socket.connect()
  return new Promise((res) => socket.timeout(8000).emit(event, payload, (err, r) =>
    res(err ? { error: 'Server neodpovídá. Zkontrolujte připojení k síti.' } : r)))
}
export const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* soukromé okno */ } },
  del(k) { try { localStorage.removeItem(k) } catch { /* soukromé okno */ } },
}
export function download(name, data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
let ctx
export const unlockAudio = () => { try { ctx ??= new AudioContext(); ctx.resume() } catch { /* bez zvuku */ } }
export function ringBell() {
  if (!ctx) return
  for (let i = 0; i < 28; i++) {
    const t = ctx.currentTime + i * 0.065, o = ctx.createOscillator(), g = ctx.createGain()
    o.type = 'square'; o.frequency.value = i % 2 ? 1180 : 1480
    g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06)
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.065)
  }
}
