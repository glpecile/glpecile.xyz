import SONGS from './songs.js'

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const freq = n => { const [, l, a, o] = n.match(/([A-G])([#b]?)(\d)/); return 440 * 2 ** ((12 * (+o + 1) + SEMI[l] + (a === '#' ? 1 : a === 'b' ? -1 : 0) - 69) / 12) }
const parse = s => { let at = 0; const ev = {}; for (const t of s.trim().split(/\s+/)) { const i = t.lastIndexOf(':'), k = t.slice(0, i), len = +t.slice(i + 1); if (k !== '-') ev[at] = [k, len]; at += len } return { ev, total: at } }

let ctx, group = {}, bus = {}, noise, song, step = 0, next = 0, timer, current
export const vol = { music: 6, sfx: 8 }
try { Object.assign(vol, JSON.parse(localStorage.getItem('piopio-vol') || '{}')) } catch {}
const gain = k => (vol[k] / 10) ** 1.6
export function setVol(k, v) {
  vol[k] = Math.max(0, Math.min(10, v))
  try { localStorage.setItem('piopio-vol', JSON.stringify(vol)) } catch {}
  if (ctx) group[k].gain.setTargetAtTime(gain(k), ctx.currentTime, 0.02)
  sfx('charge')
}

export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return }
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return
  ctx = new AC()
  const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination)
  for (const k of ['music', 'sfx']) { group[k] = ctx.createGain(); group[k].gain.value = gain(k); group[k].connect(comp) }
  for (const [k, v] of Object.entries({ lead: 0.13, harm: 0.07, bass: 0.2, drum: 0.16, sfx: 0.28 })) { bus[k] = ctx.createGain(); bus[k].gain.value = v; bus[k].base = v; bus[k].connect(group[k === 'sfx' ? 'sfx' : 'music']) }
  noise = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate)
  noise.getChannelData(0).forEach((_, i, d) => { d[i] = Math.random() * 2 - 1 })
  timer = setInterval(tick, 40)
  if (current) play(current, true)
}
export function play(name, force) {
  if (current === name && song && !force) return
  current = name
  if (!ctx) return
  const s = SONGS[name]
  song = s && { bpm: s.bpm, tracks: Object.fromEntries(['lead', 'harm', 'bass', 'drum'].map(t => [t, parse(s[t])])) }
  step = 0; next = ctx.currentTime + 0.08
  calm(false)
}
// Sitting down sends the band on a break: only the bass stays.
export function calm(on) {
  if (!ctx) return
  for (const k of ['lead', 'harm', 'drum']) bus[k].gain.setTargetAtTime(on ? bus[k].base * 0.08 : bus[k].base, ctx.currentTime, 0.25)
}
function tone(type, f, at, len, out, peak = 1, to) {
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type; o.frequency.setValueAtTime(f, at)
  if (to) o.frequency.exponentialRampToValueAtTime(to, at + len)
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + 0.008); g.gain.setTargetAtTime(peak * 0.55, at + 0.01, 0.06); g.gain.setTargetAtTime(0, at + len * 0.85, 0.025)
  o.connect(g).connect(out); o.start(at); o.stop(at + len + 0.15)
}
function hiss(at, len, hz, peak, out) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
  s.buffer = noise; f.type = 'highpass'; f.frequency.value = hz
  g.gain.setValueAtTime(peak, at); g.gain.exponentialRampToValueAtTime(0.001, at + len)
  s.connect(f).connect(g).connect(out); s.start(at); s.stop(at + len)
}
function tick() {
  if (!song || ctx.state !== 'running') return
  if (next < ctx.currentTime - 0.3) next = ctx.currentTime + 0.05
  const dur = 15 / song.bpm
  while (next < ctx.currentTime + 0.14) {
    for (const [t, { ev, total }] of Object.entries(song.tracks)) {
      const e = ev[step % total]; if (!e) continue
      if (t === 'drum') { if (e[0] === 'k') tone('sine', 130, next, 0.12, bus.drum, 1.6, 42); else hiss(next, e[0] === 's' ? 0.13 : 0.04, e[0] === 's' ? 1400 : 7000, e[0] === 's' ? 0.8 : 0.35, bus.drum) }
      else tone(t === 'bass' ? 'triangle' : t === 'harm' ? 'triangle' : 'square', freq(e[0]), next, e[1] * dur * 0.92, bus[t])
    }
    step++; next += dur
  }
}
const SFX = {
  jump: t => tone('square', 260, t, 0.13, bus.sfx, 0.5, 560),
  step: t => hiss(t, 0.03, 2500, 0.12, bus.sfx),
  flap: t => hiss(t, 0.07, 900, 0.35, bus.sfx),
  steam: t => hiss(t, 0.14, 2600, 0.22, bus.sfx),
  no: t => { tone('square', 330, t, 0.06, bus.sfx, 0.6); tone('square', 220, t + 0.06, 0.1, bus.sfx, 0.6) },
  negate: t => { tone('square', 440, t, 0.06, bus.sfx, 0.7); tone('square', 660, t + 0.06, 0.06, bus.sfx, 0.7); tone('square', 880, t + 0.12, 0.14, bus.sfx, 0.7) },
  hit: t => { tone('sawtooth', 200, t, 0.16, bus.sfx, 0.6, 70); hiss(t, 0.1, 600, 0.5, bus.sfx) },
  ouch: t => { tone('square', 500, t, 0.1, bus.sfx, 0.6, 250); tone('square', 300, t + 0.1, 0.2, bus.sfx, 0.6, 110) },
  sit: t => tone('sine', 300, t, 0.18, bus.sfx, 0.8, 150),
  charge: t => { tone('sine', 520, t, 0.1, bus.sfx, 0.8); tone('sine', 780, t + 0.09, 0.2, bus.sfx, 0.8) },
  item: t => [523, 659, 784, 1047].forEach((f, i) => tone('square', f, t + i * 0.06, 0.09, bus.sfx, 0.5)),
  msg: t => { tone('sine', 880, t, 0.07, bus.sfx, 0.7); tone('sine', 1175, t + 0.08, 0.12, bus.sfx, 0.7) },
  blip: (t, p = 1) => tone('square', 300 * p, t, 0.03, bus.sfx, 0.3),
  splash: t => hiss(t, 0.25, 500, 0.6, bus.sfx),
  pop: t => { hiss(t, 0.09, 300, 1, bus.sfx); tone('sine', 300, t, 0.12, bus.sfx, 0.8, 60) },
  stamp: t => { tone('sine', 110, t, 0.25, bus.sfx, 1.8, 40); hiss(t, 0.12, 200, 0.9, bus.sfx) },
  plant: t => [392, 330, 262, 196].forEach((f, i) => tone('triangle', f, t + i * 0.16, 0.2, bus.sfx, 1)),
  win: t => [523, 523, 784, 659, 784, 1047].forEach((f, i) => tone('square', f, t + i * 0.1, 0.13, bus.sfx, 0.55)),
}
export function sfx(name, p) { if (ctx && ctx.state === 'running') SFX[name](ctx.currentTime + 0.005, p) }
