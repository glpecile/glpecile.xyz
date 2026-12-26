import { EXES, PASS, ROOMS } from './exes.js'
import { ROPA } from './ropa.js'
import { Intro, Epilogo } from './cine.js'
import * as audio from './audio.js'
import l1 from './levels/1.js'
import l2 from './levels/2.js'
import l3 from './levels/3.js'
import l4 from './levels/4.js'
import l5 from './levels/5.js'
import l6 from './levels/6.js'
import l7 from './levels/7.js'

const LEVELS = [l1, l2, l3, l4, l5, l6, l7], T = 16
export const VW = 400, VH = 225
const { sfx } = audio
const COARSE = matchMedia('(pointer:coarse)').matches
const S = Math.max(2, Math.min(COARSE ? 4 : 6, Math.ceil(Math.min(Math.max(screen.width, screen.height) / VW, Math.min(screen.width, screen.height) / VH) * devicePixelRatio)))
const OX = (VW * S - VW) / 2, OY = (VH * S - VH) / 2
const px = v => Math.round(v * S) / S
export const still = sc => sc.cameras.main.setZoom(S).setScroll(-OX, -OY)
export const INK = { k: '#211b39', t: '#34757c', g: '#6db8a2', s: '#abe5c5', w: '#fff7dc', y: '#ffe552', r: '#ff4c54' }
// Sky, far bank and deep water per day. 0 is the title.
export const PLACES = [
  {}, {}, { s: '#d9c8ee', g: '#a58bc9', t: '#5d4a8c' }, { s: '#c8dc9a', g: '#86ad62', t: '#3f6b45' }, { s: '#8fa8e8', g: '#5f72c4', t: '#353c86' },
  { s: '#9fe0ea', g: '#4fb0c6', t: '#20668a' }, { s: '#e3d8b4', g: '#b5a57c', t: '#6e6350' }, { s: '#ffd3b0', g: '#e69a86', t: '#8a4a6b' },
]
PLACES.noche = { s: '#3a3f8f', g: '#2c3276', t: '#1e2257', y: '#fff7dc', w: '#8fa8e8', r: '#a03a6a' }; PLACES.oip = { y: INK.r }; PLACES.cisne = { y: INK.w }
const WORD = 'FERIADO'
const rnd = a => a[Math.floor(Math.random() * a.length)]
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

const SAVE = 'piopio-1'
const blank = () => ({ done: {}, letters: '', said: 0, learned: {}, poder: {}, ropa: [], puesta: 'natural' })
export let save = blank()
try { save = { ...save, ...JSON.parse(localStorage.getItem(SAVE) || '{}') } } catch {}
export const heard = () => { save.intro = 1; store() }
// A week that went back to zero after its Sunday was a finished one.
if ((save.letters.includes('7') && !save.done[6]) || save.ropa.includes('cisne')) save.won = 1
const store = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)) } catch {} }

// ── art ──
export let clips
let images = {}, fontChars
const canvasOf = px => { const c = document.createElement('canvas'); c.width = px.width; c.height = px.height; c.getContext('2d').putImageData(px, 0, 0); c.px = px; return c }
// Decodes an 8-bit RGBA PNG. The pixels never come from a canvas: some browsers add noise to canvas reads.
async function img(src) {
  const res = await fetch(src); if (!res.ok) throw new Error('falta ' + src)
  const file = new Uint8Array(await res.arrayBuffer()), v = new DataView(file.buffer), w = v.getUint32(16), h = v.getUint32(20), parts = []
  if (file[24] !== 8 || file[25] !== 6 || file[28]) throw new Error('formato de ' + src)
  for (let p = 8; p < file.length; p += v.getUint32(p) + 12) if (v.getUint32(p + 4) === 0x49444154) parts.push(file.subarray(p + 8, p + 8 + v.getUint32(p)))
  const raw = new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), px = new ImageData(w, h), out = px.data, row = w * 4
  for (let y = 0; y < h; y++) {
    const f = raw[y * (row + 1)]
    for (let x = 0; x < row; x++) {
      const i = y * row + x, a = x > 3 ? out[i - 4] : 0, b = y ? out[i - row] : 0, c = x > 3 && y ? out[i - row - 4] : 0, q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c)
      out[i] = (raw[y * (row + 1) + 1 + x] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f]) & 255
    }
  }
  return canvasOf(px)
}
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
function recolor(image, map) {
  const from = new Map(Object.keys(map).map(k => [hex(INK[k]).join(), hex(map[k])])), px = new ImageData(image.px.data.slice(), image.width, image.height), a = px.data
  if (from.size) for (let i = 0; i < a.length; i += 4) { const to = a[i + 3] && from.get(`${a[i]},${a[i + 1]},${a[i + 2]}`); if (to) [a[i], a[i + 1], a[i + 2]] = to }
  return canvasOf(px)
}
// Texture of a sheet, painted for a place. `shade` fills the whole shape with ink.
export function tex(scene, name, place = 0, shade) {
  const key = `${name}@${shade ? 'x' : place}`
  if (!scene.textures.exists(key)) {
    const map = shade ? Object.fromEntries(Object.keys(INK).map(k => [k, INK.k])) : PLACES[place]
    const t = scene.textures.addCanvas(key, recolor(images[name], map)), s = clips[name]
    if (s?.w) for (let i = 0; i < images[name].width / s.w; i++) t.add(i, 0, i * s.w, 0, s.w, s.h)
  }
  return key
}
export function anim(spr, name, clip) {
  if (spr.clip === name + clip) return spr
  spr.clip = name + clip
  const key = spr.texture.key + ':' + clip, [first, n, rate, loop] = clips[name].clips[clip], sc = spr.scene
  if (n === 1) { spr.anims.stop(); spr.setFrame(first); return spr }
  if (!sc.anims.exists(key)) sc.anims.create({ key, frames: Array.from({ length: n }, (_, i) => ({ key: spr.texture.key, frame: first + i })), frameRate: rate, repeat: loop ? -1 : 0 })
  return spr.play(key)
}
export const sprite = (sc, x, y, name, clip, place = sc.n ?? 0) => anim(sc.add.sprite(x, y, tex(sc, name, place)), name, clip)

const glyph = {}
function glyphs(color) {
  if (!glyph[color]) { const c = recolor(images.font, {}), g = c.getContext('2d'); g.globalCompositeOperation = 'source-in'; g.fillStyle = INK[color]; g.fillRect(0, 0, c.width, c.height); glyph[color] = c }
  return glyph[color]
}
const CW = 6
function drawText(g, str, x, y, color) {
  const f = clips._font, sheet = glyphs(color)
  g.fillStyle = INK[color]
  for (const ch of str) { if (ch === '·') g.fillRect(x + 2, y + 5, 2, 2); const i = fontChars.indexOf(ch); if (i > 0) g.drawImage(sheet, (i % f.perRow) * f.w, Math.floor(i / f.perRow) * f.h, f.w, f.h, x, y, f.w, f.h); x += CW }
}
function canvasTex(scene, key, w, h, draw) {
  if (!scene.textures.exists(key)) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); scene.textures.addCanvas(key, c) }
  return key
}
function wrap(str, max) {
  const out = ['']
  for (const w of str.split(' ')) { const l = out[out.length - 1]; if (l && (l + ' ' + w).length > max) out.push(w); else out[out.length - 1] = l ? l + ' ' + w : w }
  return out
}
export function label(sc, x, y, str, color = 'k', { max = 60, ox = 0, oy = 0, scale = 1, edge } = {}) {
  const lines = str.split('\n').flatMap(s => wrap(s, max)), w = Math.max(...lines.map(l => l.length)) * CW + 3, h = lines.length * 11 + 2
  const key = canvasTex(sc, `t:${color}${edge || ''}${max}${ox}:${str}`, w, h, g => lines.forEach((l, i) => {
    const lx = 1 + Math.round((w - 3 - l.length * CW) * ox), ly = 1 + i * 11
    if (edge) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) drawText(g, l, lx + a, ly + b, edge)
    drawText(g, l, lx, ly, color)
  }))
  const snap = (v, size) => Math.round(v - size) + size
  return sc.add.image(snap(x, w * ox), snap(y, h * oy), key).setOrigin(ox, oy).setScale(scale)
}
// A speech balloon. Style: fill ink + text ink.
export function balloon(sc, str, { fill = 'w', ink = 'k', max = 26, tail = 0 } = {}) {
  const lines = wrap(str, max), w = Math.max(...lines.map(l => l.length)) * CW + 9, h = lines.length * 11 + 4
  return canvasTex(sc, `b:${fill}${ink}${max}${tail}:${str}`, w, h + (tail ? 5 : 0), g => {
    g.fillStyle = INK.k; g.fillRect(2, 0, w - 4, h); g.fillRect(0, 2, w, h - 4); g.fillRect(1, 1, w - 2, h - 2)
    g.fillStyle = INK[fill]; g.fillRect(2, 1, w - 4, h - 2); g.fillRect(1, 2, w - 2, h - 4)
    if (tail) { const m = w >> 1; g.fillStyle = INK.k; for (let i = 0; i < 5; i++) g.fillRect(m - 4 + i, h - 1 + i, 8 - i * 1.5, 1); g.fillStyle = INK[fill]; for (let i = 0; i < 4; i++) g.fillRect(m - 3 + i, h - 1 + i, 6 - i * 1.5, 1) }
    lines.forEach((l, i) => drawText(g, l, 5, 2 + i * 11, ink))
  })
}

export const icon = (sc, x, y, name, color = 'k') => {
  const s = clips.ui, i = s.names.indexOf(name)
  return sc.add.image(x, y, canvasTex(sc, `i:${name}${color}`, s.w, s.h, g => { g.drawImage(images.ui, -i * s.w, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = INK[color]; g.fillRect(0, 0, s.w, s.h) }))
}
const iconBox = (sc, name) => sc.add.image(0, 0, canvasTex(sc, 'ib:' + name, 19, 19, g => {
  const s = clips.ui, i = s.names.indexOf(name), c = document.createElement('canvas'), q = c.getContext('2d'); c.width = s.w; c.height = s.h
  q.drawImage(images.ui, -i * s.w, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = INK.y; q.fillRect(0, 0, s.w, s.h)
  g.fillStyle = INK.k; g.fillRect(1, 0, 17, 19); g.fillRect(0, 1, 19, 17); g.drawImage(c, 3, 3)
}))
const KEYS = {
  kb: { left: '<', right: '>', up: '^', down: 'v', jump: 'Z', no: 'X', ok: 'ENTER', pause: 'ESC' },
  wasd: { left: 'A', right: 'D', up: 'W', down: 'S', jump: 'K', no: 'J', ok: 'ENTER', pause: 'ESC' },
  pad: { left: '<', right: '>', up: '^', down: 'v', jump: 'A', no: 'X', ok: 'A', pause: 'START' }, touch: {},
}
const ARROW = { '<': 'izq', '>': 'der', '^': 'arriba', v: 'abajo' }
// The button to press, drawn as a key, a gamepad button, or nothing on touch screens.
export function keycap(sc, x, y, act) {
  const k = KEYS[device][act]; if (!k) return null
  const round = device === 'pad' && k.length === 1 && !ARROW[k], w = ARROW[k] || k.length === 1 ? 15 : k.length * CW + 8
  return sc.add.image(x, y, canvasTex(sc, `k:${round}${k}`, w, 16, g => {
    g.fillStyle = INK.k; g.fillRect(2, 0, w - 4, 16); g.fillRect(0, 2, w, 12); g.fillRect(1, 1, w - 2, 14)
    g.fillStyle = INK.g; g.fillRect(2, 2, w - 4, 12); g.fillStyle = round ? INK.y : INK.w; g.fillRect(2, 1, w - 4, round ? 13 : 10); g.fillRect(1, 2, w - 2, round ? 11 : 8)
    if (ARROW[k]) g.drawImage(images.ui, clips.ui.names.indexOf(ARROW[k]) * clips.ui.w, 0, clips.ui.w, clips.ui.h, 1, 0, clips.ui.w, clips.ui.h)
    else drawText(g, k, k.length > 1 ? 3 : 5, round ? 2 : 0, 'k')
  }))
}
// Pause and sound menu. Rows: { icon, text, go } or { icon, text, vol }.
class Menu {
  constructor(sc, title, sub, rows, off = [0, 0], alert = false) {
    Object.assign(this, { sc, rows, pick: 0, off }); const put = (o, d = 101) => { o.x += off[0]; o.y += off[1]; o.setScrollFactor(off[0] ? 0 : 1).setDepth(d); this.all.push(o); return o }
    this.put = put; this.all = []; this.live = []
    put(sc.add.rectangle(0, 0, VW, VH, 0x211b39, off[0] ? 0.86 : 1).setOrigin(0).setInteractive(), 100); put(label(sc, VW / 2, alert ? 28 : 34, title, alert ? 'r' : 'y', { ox: 0.5, scale: 2 })); sub.split('\n').forEach((t, j) => t && put(label(sc, VW / 2, 60 + j * 13, t, alert ? 'w' : 'g', { ox: 0.5 }))); if (alert) put(sc.add.rectangle(VW / 2, VH / 2, VW - 16, VH - 16).setStrokeStyle(3, 0xff4c54))
    rows.forEach((q, i) => {
      q.y = (alert ? 146 : 88) + i * 21
      const hit = put(sc.add.rectangle(VW / 2, q.y, 240, 20, 0x34757c, 0.001).setInteractive()); q.hit = hit
      hit.on('pointerover', () => { this.pick = i; this.draw() })
      hit.on('pointerdown', e => { this.pick = i; if (q.vol) { const x = (e.x / S - 212) / 8; if (x > -1 && x < 11) audio.setVol(q.vol, Math.ceil(clamp(x, 0, 10))); this.draw() } else if (q.turn) { q.turn(1); this.draw() } else q.go() })
    })
    this.draw()
  }
  draw() {
    this.live.forEach(o => { o.destroy(); this.all.splice(this.all.indexOf(o), 1) }); const a = this.all.length
    this.rows.forEach((q, i) => {
      const on = i === this.pick, c = q.c || (on ? 'y' : 'w'); q.hit.setFillStyle(0x34757c, on ? 0.6 : 0.001)
      this.put(icon(this.sc, 98, q.y, q.icon, c)); this.put(label(this.sc, 112, q.y - 6, q.text, c))
      if (q.vol) for (let j = 0; j < 10; j++) this.put(this.sc.add.rectangle(216 + j * 8, q.y, 6, 4 + j * 0.8, j < audio.vol[q.vol] ? (on ? 0xffe552 : 0xfff7dc) : 0x34757c))
      if (on && (q.vol || q.turn)) { const l = keycap(this.sc, 203, q.y, 'left'), r = keycap(this.sc, 304, q.y, 'right'); if (l) { this.put(l); this.put(r) } }
      else if (on) { const k = keycap(this.sc, 300, q.y, 'ok'); if (k) this.put(k) }
    })
    this.live = this.all.slice(a)
  }
  move(i) {
    const d = (i.hit.down ? 1 : 0) - (i.hit.up ? 1 : 0), q = this.rows[this.pick], x = (i.hit.right ? 1 : 0) - (i.hit.left ? 1 : 0)
    if (d) { this.pick = (this.pick + d + this.rows.length) % this.rows.length; sfx('blip', 1.2); this.draw() }
    else if (x && q.vol) { audio.setVol(q.vol, audio.vol[q.vol] + x); this.draw() }
    else if (q.turn && (x || (i.hit.ok && !i.hit.tap))) { q.turn(x || 1); this.draw() }
    else if (i.hit.ok && !i.hit.tap && q.go) q.go()
  }
  close() { this.all.forEach(o => o.destroy()) }
}
// The alert before the whole game goes back to zero. `back` closes it.
const startOver = (sc, back) => {
  const looks = ROPA.filter(g => own(g.id) && g.id !== 'natural').length, poderes = Object.keys(save.poder).length, some = (n, one, many) => `${n} ${n === 1 ? one : many}`
  return new Menu(sc, '¿EMPEZAR DE CERO?', `Vas a perder TODO:\nlas siete citas, ${some(save.letters.length, 'letra', 'letras')},\n${some(looks, 'look', 'looks')} y ${some(poderes, 'poder secreto', 'poderes secretos')}.\n\nNo se puede deshacer.`, [
    { icon: 'jugar', text: 'No, dejar todo como está', go: back },
    { icon: 'otra', text: 'Sí, borrar todo', c: 'r', go: () => { save = blank(); store(); sfx('stamp'); sc.menu = null; sc.scene.start('Title') } },
  ], [0, 0], true)
}
const SOUND = [{ icon: 'musica', text: 'Música', vol: 'music' }, { icon: 'sonido', text: 'Efectos', vol: 'sfx' }]

// ── input ──
const touch = {}, taps = new Set()
let device = COARSE ? 'touch' : 'kb'
const thumbs = new Map()
const hold = (b, on) => { touch[b.dataset.k] = on; if (on) taps.add(b.dataset.k); b.classList.toggle('on', on) }
const lift = e => { const b = thumbs.get(e.pointerId); thumbs.delete(e.pointerId); if (b && ![...thumbs.values()].includes(b)) hold(b, false) }
const slide = e => {
  const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('button[data-k]')
  if (!b || thumbs.get(e.pointerId) === b) return
  lift(e); thumbs.set(e.pointerId, b); hold(b, true)
}
for (const b of document.querySelectorAll('button[data-k]')) {
  b.addEventListener('pointerdown', e => { e.preventDefault(); audio.unlock(); device = 'touch'; slide(e) })
  b.addEventListener('pointermove', e => { if (thumbs.has(e.pointerId)) slide(e) })
  for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, lift)
}
export class Pad {
  constructor(sc) {
    this.sc = sc; this.was = {}; this.tap = false
    this.keys = sc.input.keyboard.addKeys({ left: 'LEFT', a: 'A', right: 'RIGHT', d: 'D', down: 'DOWN', s: 'S', up: 'UP', w: 'W', z: 'Z', space: 'SPACE', x: 'X', j: 'J', k: 'K', enter: 'ENTER', esc: 'ESC', p: 'P' })
    sc.input.keyboard.on('keydown', e => { audio.unlock(); device = 'wasdjk'.includes(e.key?.toLowerCase()) ? 'wasd' : /^Arrow|^[zx]$/i.test(e.key) || !KEYS[device].ok || device === 'pad' ? 'kb' : device })
    this.fresh = new Set(); for (const [n, q] of Object.entries(this.keys)) q.on('down', () => this.fresh.add(n))
    sc.input.keyboard.addCapture('UP,DOWN,LEFT,RIGHT,SPACE')
    sc.input.on('pointerdown', () => { audio.unlock(); this.tap = true })
  }
  read() {
    const k = this.keys, fresh = this.fresh, d = n => k[n].isDown || fresh.has(n), g = [...(navigator.getGamepads?.() || [])].find(Boolean), b = i => !!g?.buttons[i]?.pressed, ax = g?.axes[0] || 0, ay = g?.axes[1] || 0
    if (g && g.buttons.some(q => q.pressed)) device = 'pad'
    const now = {
      up: d('up') || d('w') || b(12) || ay < -0.5,
      left: d('left') || d('a') || !!touch.left || b(14) || ax < -0.4, right: d('right') || d('d') || !!touch.right || b(15) || ax > 0.4,
      down: d('down') || d('s') || !!touch.down || taps.has('down') || b(13) || ay > 0.5, jump: d('up') || d('w') || d('z') || d('space') || d('k') || !!touch.jump || b(0),
      no: d('x') || d('j') || !!touch.no || b(2) || b(1), ok: d('enter') || d('space') || d('z') || d('x') || !!touch.no || !!touch.jump || b(0), pause: d('esc') || d('p') || b(9) || b(8) || !!touch.pause,
    }
    const hit = {}, tapped = (b, ...ks) => taps.has(b) || ks.some(q => fresh.has(q)); for (const n in now) hit[n] = now[n] && this.was[n] === false
    if (this.was.no !== undefined) { if (tapped('no', 'x', 'j')) hit.no = true; if (tapped('jump', 'up', 'w', 'z', 'space', 'k')) hit.jump = true }
    taps.clear()
    if (this.tap) { hit.ok = hit.tap = true; this.tap = false }
    this.was = now; this.fresh = new Set()
    return { ...now, hit, x: (now.right ? 1 : 0) - (now.left ? 1 : 0), any: Object.values(now).some(Boolean) || !!hit.tap }
  }
}

// ── hero ──
const FACE = { idle: ['dot', 'none', 'shut'], bored: ['blink', 'plain', 'shut'], run: ['dot', 'focus', 'shut'], jump: ['dot', 'alert', 'open'], flap: ['dot', 'focus', 'open'], fall: ['wide', 'worry', 'gasp'], swim: ['dot', 'worry', 'gasp'], ride: ['dot', 'plain', 'grin'], death: ['ko', 'none', 'ko'], item: ['happy', 'alert', 'grin'], danger: ['wide', 'worry', 'open'], no: ['dot', 'plain', 'open'] }
const WEAPONS = {
  no: { text: 'NO', vx: 230, dmg: 1 },
  arc: { text: 'MAÑANA', vx: 150, vy: -210, g: 560, dmg: 2 },
  bounce: { text: 'DESPUÉS', vx: 170, vy: 60, g: 420, dmg: 1, bounce: 4 },
  fast: { text: 'JAMÁS', vx: 400, dmg: 1, pierce: true },
}
// The garment Piopio wears: a frame of the sheet, a body dye, or nothing.
const garment = id => ROPA.find(q => q.id === id) || ROPA[0]
const hatFrame = id => clips.pilchas.names.indexOf(id)
const own = id => id === 'natural' || save.ropa.includes(id)
export function grant(id) { if (own(id)) return null; save.ropa.push(id); save.puesta = id; store(); return garment(id) }
const hat = (sc, x, y, id, shade) => { const i = hatFrame(id); return sc.add.sprite(x, y, tex(sc, 'pilchas', 0, shade), Math.max(0, i)).setOrigin(0.5, 0.7).setVisible(i >= 0) }
// Piopio as a still figure, dressed, for every screen that is not a level.
export function duck(sc, x, y, { scale = 1, sit = true, id = save.puesta, shade, flip = false } = {}) {
  const dye = garment(id).dye || 0, body = sc.add.sprite(x, y, tex(sc, sit ? 'sit' : 'hero', dye, shade)), [dx, dy] = sit ? clips.sit.anchor : [0, 0], at = [x + (flip ? -dx : dx) * scale, y + dy * scale]
  anim(body, sit ? 'sit' : 'hero', sit ? 'sit' : 'idle'); if (shade) body.anims.stop()
  const eyes = anim(sc.add.sprite(...at, tex(sc, 'eyes', 0, shade)), 'eyes', 'dot'), bill = anim(sc.add.sprite(...at, tex(sc, 'bill', 0, shade)), 'bill', 'shut'), top = hat(sc, ...at, id, shade)
  const all = [body, eyes, bill, top]; all.forEach(o => o.setScale(scale).setFlipX(flip))
  return { all, body, eyes, bill, look: (e, b = 'shut') => { anim(eyes, 'eyes', e); anim(bill, 'bill', b) }, destroy: () => all.forEach(o => o.destroy()), depth: d => all.forEach(o => o.setDepth(d)) }
}
// A new garment in a card, with Piopio wearing it.
function giftCard(sc, y, g) {
  const text = `Ropa nueva: ${g.name}`, w = text.length * CW + 52, x = Math.round((VW - w) / 2)
  return [sc.add.rectangle(x, y - 18, w, 36, 0xffe552).setOrigin(0).setStrokeStyle(1, 0x211b39), sc.add.rectangle(x + 3, y - 15, 34, 30, 0xfff7dc).setOrigin(0).setStrokeStyle(1, 0x211b39), label(sc, x + 43, y - 6, text), ...duck(sc, x + 20, y + 4, { id: g.id }).all]
}
// Things to ride. `box` is the body of rider and vehicle together: [w, h, x, y] in the hero frame.
const RIDES = {
  skate: { name: '¡skate!', speed: 225, grip: 5, jump: -335, roll: true, box: [12, 14, 4, 4] },
  caballo: { name: '¡calesita!', speed: 165, grip: 7, jump: -430, hop: -165, coyote: 0.45, box: [14, 26, 3, -8] },
  nandu: { name: '¡ñandú!', speed: 180, grip: 9, jump: -460, box: [14, 26, 3, -8] },
  bote: { name: '¡cisne a pedal!', speed: 45, grip: 5, jump: -220, box: [18, 20, 1, -2] },
  silla: { name: '¡silla con rueditas!', speed: 130, grip: 3, jump: -330, roll: true, recoil: 75, box: [12, 22, 4, -4] },
  pava: { name: '¡pava!', speed: 125, grip: 7, jump: -250, steam: 1.5, box: [14, 26, 3, -8] },
}
// The letter of each vehicle in the level maps.
const PARKED = { A: 'skate', H: 'caballo', N: 'nandu', W: 'bote', O: 'silla', T: 'pava' }
class Hero {
  constructor(sc, x, y, weapon) {
    this.sc = sc; this.hp = 3; this.weapon = weapon || 'no'; this.dir = 1; this.inv = 0; this.flapT = 0; this.sitT = 0; this.breath = 8; this.mood = null; this.moodT = 0; this.blinkT = 2; this.coyote = 0; this.state = 'walk'
    this.spr = sc.physics.add.sprite(x, y, tex(sc, 'hero', garment(save.puesta).dye || 0)).setDepth(20)
    this.raised = sc.add.sprite(x, y, this.spr.texture.key).setDepth(20).setVisible(false)
    this.sitSpr = sprite(sc, x, y, 'sit', 'sit', garment(save.puesta).dye || 0).setDepth(20).setVisible(false)
    this.face = ['eyes', 'brows', 'bill'].map(n => sc.add.sprite(x, y, tex(sc, n, 0)).setDepth(21))
    this.skin = save.puesta; this.max = this.skin === 'granadero' ? 4 : 3; this.hp = this.max; this.quiet = 9; this.lifts = 0; this.guard = 0; this.mateT = 0
    this.hat = hat(sc, x, y, save.puesta).setDepth(21); this.ring = sc.add.circle(x, y, 15).setStrokeStyle(1, 0xfff7dc).setDepth(23).setAlpha(0)
    this.body = this.spr.body; this.body.setMaxVelocityY(330); this.shape('walk')
  }
  get x() { return this.spr.x } get y() { return this.spr.y }
  get sitting() { return this.state === 'sit' }
  shape(s) { const [w, h, x, y] = this.on ? RIDES[this.on.kind].box : { sit: [10, 9, 5, 9], ride: [16, 23, 2, 4] }[s] || [10, 14, 5, 4]; this.body.setSize(w, h, false).setOffset(x, y) }
  // Room for the body of a vehicle with the feet where they are now.
  fits(kind, foot = this.body.bottom) { const [w, h] = RIDES[kind].box; return ![1 - w / 2, w / 2 - 1].some(x => [2, 16, h - 1].some(y => this.sc.solid(this.x + x, foot - y))) }
  stuck() { const foot = this.body.bottom; return !!this.safe && (this.sc.solid(this.x, foot - 5) || foot > this.sc.H - 8) }
  set(s) { if (this.state === s) return; const was = this.state; this.state = s; if ([was, s].some(v => v === 'sit' || v === 'ride')) this.shape(s); this.sitT = 0 }
  is(id) { return this.skin === id }
  // True while the garment `id` acts. The first time, the game tells its name.
  power(id) { if (this.skin !== id) return false; this.sc.discover(garment(id)); return true }
  get hidden() { return this.is('bigote') && this.quiet > 1.6 }
  wear(id) { this.skin = id; const max = id === 'granadero' ? 4 : 3; this.hp = clamp(this.hp + max - this.max, 1, max); this.max = max; const i = hatFrame(id); this.hat.setFrame(Math.max(0, i)).setVisible(i >= 0); for (const [o, n] of [[this.spr, 'hero'], [this.sitSpr, 'sit']]) { const clip = o.clip.slice(n.length); o.setTexture(tex(this.sc, n, garment(id).dye || 0)); o.clip = ''; anim(o, n, clip) } }
  feel(m, t = 0.6) { this.mood = m; this.moodT = t }
  box() { const b = this.body; return [b.x, b.y, b.right, b.bottom] }
  update(dt, i) {
    const sc = this.sc, b = this.body, ground = b.blocked.down || b.touching.down
    this.inv -= dt; this.moodT -= dt; this.flapT -= dt; this.coyote = ground ? (this.on && RIDES[this.on.kind].coyote) || 0.09 : this.coyote - dt
    if (this.state === 'dead') return
    if (this.stuck()) { b.reset(this.safe.x, this.safe.y); this.dropRow = undefined; this.set('air') } else if (ground) this.safe = { x: this.x, y: this.y }
    if (this.dropRow !== undefined && (ground || b.top >= this.dropRow * T || b.velocity.y < 0)) this.dropRow = undefined
    this.quiet += dt; this.guard -= dt; if (ground) this.lifts = 0
    if (this.hp === 3) this.power('granadero')
    b.setMaxVelocityY(this.is('vincha') || (this.on && RIDES[this.on.kind].jump < -400) ? 480 : 330)
    if (this.is('mate') && this.hp < this.max && (this.mateT += dt) > 9) { this.mateT = 0; this.hp++; sfx('charge'); this.feel('item'); this.power('mate') }
    const wet = sc.tile(this.x, this.y - 2) === '~', ride = this.state === 'ride', v = this.on && RIDES[this.on.kind]
    if (ride) {
      b.setGravityY(150 - 900); b.setAccelerationX(i.x * 190); b.setDragX(60); b.setMaxVelocityX(sc.n === 4 ? 100 : 80)
      if (i.jump) b.velocity.y -= 420 * dt
      b.velocity.y = clamp(b.velocity.y, -85, 90)
      if (i.down && i.hit.jump) sc.leaveBalloon(false)
    } else if (this.on?.kind === 'bote' && this.float(dt, i)) {
    } else if (wet) {
      if (this.on) sc.unride(false)
      if (this.state !== 'swim') { sfx('splash'); this.set('swim') }
      b.setGravityY(-900); b.setAccelerationX(0); b.setMaxVelocityX(110)
      const fast = this.power('snorkel') ? 1.7 : 1, vy = (i.jump ? -78 : i.down ? 85 : 14) * fast; b.setMaxVelocityX(110 * fast)
      b.velocity.x += (i.x * 88 * fast - b.velocity.x) * Math.min(1, dt * 7); b.velocity.y += (vy - b.velocity.y) * Math.min(1, dt * 6)
      if (i.jump && sc.tile(this.x, this.y - 14) !== '~') b.velocity.y = -285
    } else {
      b.setGravityY(0); b.setAccelerationX(0); b.setMaxVelocityX(400)
      if (v && i.down && i.hit.jump) { sc.unride(false); b.setVelocityY(-240); this.set('air') }
      else if (i.down && i.hit.jump && ground && [b.x + 1, b.right - 1].some(x => sc.tile(x, b.bottom + 4) === '=') && ![b.x + 1, b.right - 1].some(x => sc.solid(x, b.bottom + 4))) {
        this.dropRow = Math.floor((b.bottom + 4) / T)
        this.coyote = 0
        this.set('air')
      }
      else if (i.down && ground) this.set('sit')
      else this.set(ground ? 'walk' : 'air')
      const roll = v?.roll, want = this.sitting ? (roll ? b.velocity.x * 0.8 : 0) : i.x ? i.x * (v ? v.speed : this.is('gaucho') ? 175 : 112) : roll ? b.velocity.x * 0.55 : 0; if (!v && Math.abs(b.velocity.x) > 150) this.power('gaucho')
      b.velocity.x += (want - b.velocity.x) * Math.min(1, dt * (roll ? (i.x ? (ground ? v.grip : 2) : 0.7) : v ? v.grip : ground ? 16 : 9))
      if (i.hit.jump && !i.down) {
        if (this.coyote > 0) { b.setVelocityY((v ? v.jump : -318) * (this.power('vincha') ? 1.28 : 1)); this.coyote = 0; sfx('jump') }
        else { this.flapT = 0.28; sfx('flap'); if (this.is('cisne') || (this.is('vedette') && this.lifts++ < 3)) { b.setVelocityY(-215); this.power(this.skin) } }
      }
      if (v?.hop && ground && i.x && !this.sitting && b.velocity.y >= 0) b.setVelocityY(v.hop)
      if (v?.steam) {
        if (ground) this.fuel = v.steam
        this.jet = i.jump && !i.down && !ground && b.velocity.y > -170 && this.fuel > 0
        if (this.jet) { this.fuel -= dt; b.velocity.y = Math.max(-170, b.velocity.y - 2100 * dt); if ((this.jetT = (this.jetT || 0) - dt) < 0) { this.jetT = 0.12; sfx('steam') } }
      }
      const wall = i.x > 0 ? b.blocked.right && b.right + 5 : i.x < 0 && b.blocked.left && b.x - 5
      if (v && ground && wall && !sc.solid(wall, b.bottom - 4) && !sc.solid(wall, b.bottom - 13)) { sc.puff(this.x, this.y - 34, 'por ahí no entra'); sc.unride(false) }
      if (!ground && !this.jet && (this.flapT > 0 || (i.jump && b.velocity.y > 0))) { if (b.velocity.y > 16) this.power('calzon'); b.velocity.y = Math.min(b.velocity.y, this.is('calzon') ? 16 : 58) }
    }
    if (i.x && !this.sitting) this.dir = i.x
    this.breath = wet && !this.is('snorkel') ? this.breath - dt : Math.min(8, this.breath + dt * 5)
    if (this.breath <= 0) { this.breath = 2; this.hurt(0, true) }
    if (this.sitting) {
      if (!this.sitT) { sfx('sit'); audio.calm(true) }
      this.sitT += dt
      if (this.sitT > 0.45 && !this.phrase) this.phrase = sc.say(this, 'Preferiría no hacerlo.', 1e6)
      if (this.sitT > this.nextCharge) { this.nextCharge += this.is('laureles') ? 0.4 : 1.6; if (this.hp < this.max) { this.power('laureles'); this.hp++; sfx('charge'); this.feel('item') } }
    } else {
      if (this.phrase) { this.phrase.destroy(); this.phrase = null }
      if (this.wasSit) audio.calm(false)
      this.nextCharge = this.is('laureles') ? 0.4 : 1.5
    }
    this.wasSit = this.sitting
    this.stepT = this.state === 'walk' && Math.abs(b.velocity.x) > 40 ? (this.stepT || 0) + dt * Math.abs(b.velocity.x) / 112 : 0.1; if (this.stepT > 0.2) { this.stepT = 0; sfx('step') }
    if (i.hit.no && !this.sitting) this.shoot()
    if (sc.tile(this.x, b.bottom - 3) === '^' || sc.tile(this.x, this.y) === '^') this.hurt(0)
  }
  // The swan stays on the surface. Hold down to leave it and dive.
  float(dt, i) {
    const sc = this.sc, b = this.body, foot = b.bottom
    if (sc.tile(this.x, foot - 1) !== '~' || b.velocity.y < -150) return false
    let top = Math.floor((foot - 1) / T) * T; while (sc.tile(this.x, top - 1) === '~') top -= T
    const dy = top + 7 - foot
    b.setGravityY(-900); b.setAccelerationX(0); b.setMaxVelocityX(190); this.set(i.down ? 'sit' : 'walk')
    b.velocity.x += (i.x * 165 - b.velocity.x) * Math.min(1, dt * 3); b.velocity.y += (clamp(dy * 9, -140, 140) - b.velocity.y) * Math.min(1, dt * 10)
    if (this.sitT > 0.5) { sc.unride(false); this.set('swim'); b.setVelocityY(120); return true }
    if (i.hit.jump && !i.down) { b.setGravityY(0); b.setVelocityY(-350); this.coyote = 0; sfx('splash') }
    return true
  }
  // How far above the ground line the rider sits.
  get up() { const r = this.on; return r ? clips[r.kind].h - clips[r.kind].seat[1] : 0 }
  shoot() {
    const w = WEAPONS[this.power('galera') ? rnd(Object.keys(WEAPONS)) : this.weapon]
    this.quiet = 0; this.feel('no', 0.25); sfx('no'); save.said++
    this.sc.shots.push(this.sc.mkWord(w.text, this.x + this.dir * 14, this.y - 1 - this.up, this.dir * w.vx, w.vy || 0, { fill: 'y', g: w.g, team: 'hero', w }))
    if (this.power('peluca')) this.sc.shots.push(this.sc.mkWord(w.text, this.x - this.dir * 14, this.y - 1 - this.up, -this.dir * w.vx, w.vy || 0, { fill: 'y', g: w.g, team: 'hero', w }))
    if (this.on && RIDES[this.on.kind].recoil) this.body.velocity.x = clamp(this.body.velocity.x - this.dir * RIDES[this.on.kind].recoil, -320, 320)
    this.sc.onShoot?.()
  }
  hurt(fromX, force) {
    if ((this.inv > 0 && !force) || this.state === 'dead' || this.sc.over) return
    if (this.sitting && !force && this.power('maceta')) return
    if (this.state === 'ride') { this.sc.leaveBalloon(true); this.inv = 1; return }
    if (this.on) { this.sc.unride(true); this.inv = 1.2; this.body.setVelocityY(-220); sfx('ouch'); this.feel('danger', 0.7); return }
    this.hp--; this.inv = 1.5; this.feel('danger', 0.7); sfx('ouch'); this.sc.kick(Math.sign(this.x - fromX || -this.dir) * 2.5, 1.5)
    if (fromX) this.body.setVelocity(Math.sign(this.x - fromX || 1) * 150, -150)
    if (this.hp <= 0) { this.phrase?.destroy(); this.phrase = null; this.wasSit = false; audio.calm(false); this.sc.cap?.forEach(o => o.setVisible(false)); this.set('dead'); this.body.setVelocity(0, -190).setAccelerationX(0).setGravityY(0); this.sc.died() }
  }
  draw(dt) {
    const s = this.state, b = this.body, sitting = s === 'sit'
    const r = this.on, clip = r ? (r.kind !== 'skate' ? 'ride' : s === 'air' ? 'jump' : 'idle') : s === 'dead' ? 'death' : s === 'ride' ? 'ride' : s === 'swim' ? 'swim' : s === 'air' ? (this.flapT > 0 || this.sc.pad.was.jump && b.velocity.y > 0 ? 'flap' : b.velocity.y < 0 ? 'jump' : 'fall') : Math.abs(b.velocity.x) > 18 ? 'run' : 'idle'
    if (!sitting) anim(this.spr, 'hero', clip)
    this.blinkT -= dt; if (this.blinkT < -0.12) this.blinkT = 2 + Math.random() * 2
    const look = [...(this.moodT > 0 && s !== 'dead' ? FACE[this.mood] : sitting ? FACE[this.sitT > 1 ? 'bored' : 'idle'] : FACE[clip])]
    if (this.blinkT < 0 && s !== 'dead') look[0] = 'blink'
    const [dx, dy] = sitting ? clips.sit.anchor : clips._anchors[+this.spr.frame.name] || [0, 0], flip = this.dir < 0
    const x = px(this.x), y = px(this.y - this.up); if (r) this.sc.drawRide(r, this.x, b.bottom, this.dir, sitting ? 'sit' : s === 'air' ? (r.kind === 'pava' && !this.jet ? 'idle' : 'jump') : Math.abs(b.velocity.x) > 18 ? 'move' : 'idle')
    this.spr.setFlipX(flip).setVisible(!sitting && !r); this.raised.setVisible(!!r && !sitting).setTexture(this.spr.texture.key, this.spr.frame.name).setPosition(x, y).setFlipX(flip); this.sitSpr.setPosition(x, y).setFlipX(flip).setVisible(sitting)
    this.face.forEach((f, i) => { const n = ['eyes', 'brows', 'bill'][i]; anim(f, n, look[i]).setPosition(x + (flip ? -dx : dx), y + dy).setFlipX(flip) })
    this.hat.setPosition(x + (flip ? -dx : dx), y + dy).setFlipX(flip); this.ring.setPosition(x, y).setAlpha(s === 'dead' ? 0 : clamp(this.inv * 2.5, 0, 0.9))
    this.phrase?.setPosition(x, y - 13)
  }
}

// ── the dates ──
class Play extends Phaser.Scene {
  constructor() { super('Play') }
  init({ n, fight = false, weapon, retry = 0, hp, mascot }) { Object.assign(this, { n, fight, weapon, retry, hp, mascot, ex: EXES[n - 1], over: false, held: false, shots: [], words: [], foes: [], bubbles: [], balloons: [], boxes: [], items: [], ui: [], clock: 0, touched: false, mounted: null, urgent: null, boss: null, onShoot: null, decoys: [], peace: 0, boxN: 0, at: null, push: [0, 0], vel: [0, 0], ropa: [], rides: [], hush: 3.2, need: null, needT: 0, fallT: 0, warned: false, noT: 6, beat: false, told: false, askN: 0 }) }
  create() {
    const { n } = this, rows = this.fight ? ROOMS[n - 1] : LEVELS[n - 1]
    this.marks = rows; this.rows = rows.map(q => q.replace(/[LRSAHNWOT]/g, (c, i) => (q[i - 1] === '~' || q[i + 1] === '~' ? '~' : '.'))); this.W = rows[0].length * T; this.H = rows.length * T
    this.pad = new Pad(this); this.dt = 0
    this.bg = this.add.tileSprite(0, 0, VW, VH, tex(this, 'fondo' + n, n)).setOrigin(0); this.pin(this.bg, 0)
    this.physics.world.gravity.y = 900; this.physics.world.setBounds(0, -60, this.W, this.H + 120)
    this.seats = this.physics.add.staticGroup()
    this.buildTiles()
    const p = this.find('P')[0] || [4, 11]
    this.spawn = { x: p[0] * T + 8, y: p[1] * T + 6 }
    this.hero = new Hero(this, this.spawn.x, this.spawn.y, this.weapon)
    // Temporarily pass through the selected ledge without disabling solid floors below it.
    this.physics.add.collider(this.hero.spr, this.layer, undefined, (_, tile) => tile.index !== 2 || tile.y !== this.hero.dropRow)
    this.physics.add.collider(this.hero.spr, this.seats, (_, object) => {
      if (object.active && this.boxes.includes(object)) this.openBox(object)
    })
    this.hero.spr.setCollideWorldBounds(true)
    const cam = this.cameras.main
    cam.setZoom(S).fadeIn(220, 33, 27, 57); this.look(1)
    this.hud()
    this.fight ? this.startFight() : this.startLevel()
    this.events.off('postupdate', this.after, this).on('postupdate', this.after, this)
    audio.play(n)
    document.title = `${this.ex.day}: ${this.ex.name}`
  }
  after() { this.hero.draw(this.dt); this.spring(Math.min(this.dt, 0.02)); this.look(1 - Math.exp(-this.dt * 8)); this.follow() }
  // One frame of physics, in steps of 18 ms at most.
  step(ms) { const w = this.physics.world, n = Math.ceil(ms / 18) || 1; for (let j = 0; j < n; j++) { if (j) w.postUpdate(); w.update(0, ms / n) } }
  discover(g) { if (save.poder[g.id] || !g.power || this.clock < this.hush || this.over) return; save.poder[g.id] = 1; store(); sfx('win'); this.banner(`Poder secreto: ${g.power}`, g.does); this.hush = this.clock + 3 }
  look(k) {
    const h = this.hero, want = [clamp(h.x + (this.fight ? 0 : h.dir * 26) - VW / 2, 0, this.W - VW), this.fight ? 0 : clamp(h.y - VH * 0.56, 0, this.H - VH)]
    this.at ??= want; this.at = this.at.map((v, j) => v + (want[j] - v) * k)
    this.cameras.main.setScroll(px(clamp(this.at[0] + this.push[0], 0, this.W - VW)) - OX, px(this.at[1] + this.push[1]) - OY)
  }
  // A hit pushes the world, and a spring brings it back. The HUD and the sky stay still.
  kick(x, y = 0) { this.vel = this.fight ? [0, -Math.hypot(x, y) * 70] : [x * 70, -y * 70] }
  spring(dt) { this.push = this.push.map((v, j) => { this.vel[j] += (-v * 900 - this.vel[j] * 60) * dt; const n = v + this.vel[j] * dt; return Math.abs(n) < 0.02 && Math.abs(this.vel[j]) < 1 ? 0 : clamp(n, -4, 4) }) }
  find(c) { return this.marks.flatMap((r, y) => [...r].flatMap((k, x) => (k === c ? [[x, y]] : []))) }
  tile(px, py) { return this.rows[Math.floor(py / T)]?.[Math.floor(px / T)] ?? '.' }
  solid(px, py) { return '#?'.includes(this.tile(px, py)) }
  buildTiles() {
    const at = (x, y) => this.rows[y]?.[x] ?? '#'
    const data = this.rows.map((r, y) => [...r].map((c, x) => c === '#' ? (at(x, y - 1) === '#' ? 1 : 0) : c === '=' ? 2 : c === '^' ? 3 : c === '~' ? (at(x, y - 1) === '~' || at(x, y - 1) === '#' ? 8 : 4) : -1))
    const map = this.make.tilemap({ data, tileWidth: T, tileHeight: T }), set = map.addTilesetImage('tiles', tex(this, 'tiles', this.n), T, T, 0, 0)
    this.layer = map.createLayer(0, set, 0, 0).setDepth(2); this.layer.setCollision([0, 1])
    this.water = []
    this.layer.forEachTile(t => { if (t.index === 2) t.setCollision(false, false, true, false); if (t.index === 4 || t.index === 8) { t.base = t.index; this.water.push(t) } })
    // Edges of the solid tiles. A one-way ledge next to one does not hide its edge.
    const rock = (x, y) => at(x, y) === '#'
    this.layer.forEachTile(t => { const { x, y } = t; if (rock(x, y)) Object.assign(t, { faceTop: !rock(x, y - 1), faceBottom: !rock(x, y + 1), faceLeft: !rock(x - 1, y), faceRight: !rock(x + 1, y) }); else if (at(x, y) === '=') t.faceTop = true })
    for (const [x, y] of this.find('?')) {
      const b = this.physics.add.staticSprite(x * T + 8, y * T + 8, tex(this, 'tiles', 0), 13).setDepth(3); this.seats.add(b); this.boxes.push(b)
    }
    if (!this.fight) for (let x = 3; x < this.rows[0].length - 2; x += 1) for (let y = 2; y < this.rows.length; y++) if (at(x, y) === '#' && at(x, y - 1) === '.' && (x * 7 + y * 13) % 17 === 0) sprite(this, x * T + 8, y * T, 'plants', 'reeds').setOrigin(0.5, 1).setDepth(1).setAlpha(1)
  }
  startLevel() {
    const { n } = this, put = (c, fn) => this.find(c).forEach(([x, y]) => fn(x * T + 8, y * T + 8, x, y))
    put('C', (x, y) => { this.mesa = sprite(this, x, y + 8, 'mesa', 'vela').setOrigin(0.5, 1).setDepth(5); this.waiting = sprite(this, x + (n === 7 ? -34 : 20), y + 8, this.ex.id, 'idle', 0).setOrigin(0.5, 1).setDepth(4) })
    put('K', (x, y) => { this.bench = sprite(this, x, y + 8, 'banco', 'off', 0).setOrigin(0.5, 1).setDepth(5) })
    put('L', (x, y) => { if (!save.letters.includes(String(n))) this.letter = this.add.sprite(x, y, tex(this, 'feriado', 0), n - 1).setDepth(6) })
    put('f', (x, y) => this.foe('frog', x, y)); put('m', (x, y) => this.foe('fly', x, y)); put('b', (x, y) => this.foe('ciego', x, y))
    put('E', (x, y) => this.foes.push({ kind: 'portal', x, y, t: 0, left: 3, spr: sprite(this, x, y, 'portal', 'open').setDepth(6).setScale(0.5).setAlpha(0.4) }))
    put('V', (x, y) => this.mkBalloon(x, y - 14, false)); put('v', (x, y) => this.mkBalloon(x, y - 14, true))
    for (const [c, q] of [['R', 0], ['S', 1]]) put(c, (x, y) => {
      const g = ROPA.filter(o => o.n === n)[q]; if (own(g.id)) return
      const ring = this.add.circle(x, y, 15, 0xfff7dc, 0.5).setStrokeStyle(1, 0x211b39).setDepth(5), s = hat(this, x, y, g.id).setOrigin(...clips.pilchas.mid[hatFrame(g.id)]).setDepth(6)
      this.ropa.push({ id: g.id, x, y, ring, s, dot: this.pin(this.add.rectangle(this.mx + 2 + x / T, 8 + y / T, 2, 2, 0xffe552), 81) })
    })
    for (const [c, kind] of Object.entries(PARKED)) put(c, (x, y) => this.mkRide(kind, x, y + 8))
    this.limit = n === 6 ? 45 : 100
    this.chat = []; this.chatN = 0; this.chatT = 3.2; this.shortWait = false; this.phone = null
    this.banner(`${this.ex.day} · ${this.ex.place}`, n === 1 ? 'Tenés una cita. Andá. O no.' : ['', '', 'El hornero ya hizo la casa. Vos no.', 'El tero grita en un lado y está en otro.', 'De noche, las gallinas tampoco van.', 'Más vale pájaro en casa.', 'Al que madruga, nadie le preguntó.', 'Domingo. Ni el benteveo.'][n])
  }
  foe(kind, x, y) {
    const spr = sprite(this, x, kind === 'frog' ? y - 2 : y, kind, 'idle').setDepth(8)
    const f = { kind, x, y: spr.y, hx: x, hy: spr.y, spr, t: Math.random() * 2, sat: false, a: Math.random() * 6 }
    this.foes.push(f); return f
  }
  mkBalloon(x, y, pilot) {
    const b = { x, y, hx: x, hy: y, pilot, t: Math.random() * 5, cool: 0, back: sprite(this, x, y, 'balloon', 'float').setDepth(7), front: sprite(this, x, y, 'balloon', 'basket').setDepth(22) }
    if (pilot) b.frog = sprite(this, x, y + 8, 'frog', 'idle').setDepth(9)
    this.balloons.push(b); return b
  }
  mkRide(kind, x, y) {
    const r = { kind, x, y, hx: x, hy: y, vx: 0, vy: 0, dir: 1, near: false, lost: 0, spr: sprite(this, x, y, kind, 'idle', 0).setDepth(19) }
    if (clips[kind + '_frente']) r.front = sprite(this, x, y, kind + '_frente', 'idle', 0).setDepth(22)
    this.rides.push(r); this.drawRide(r, x, y, 1, 'idle'); return r
  }
  drawRide(r, x, y, dir, clip) {
    const s = clips[r.kind]
    for (const [o, n] of [[r.spr, r.kind], [r.front, r.kind + '_frente']]) if (o) anim(o, n, s.clips[clip] ? clip : 'idle').setOrigin(s.seat[0] / s.w, 1).setPosition(px(x), px(y)).setFlipX(dir < 0).setOrigin(dir < 0 ? 1 - s.seat[0] / s.w : s.seat[0] / s.w, 1)
  }
  ride(r, waterline) {
    const h = this.hero, vx = h.body.velocity.x + r.vx
    h.on = r; r.near = true; r.lost = 0; h.shape(h.state)
    if (waterline !== undefined) h.body.reset(h.x, waterline - 8)
    h.body.velocity.x = vx; h.feel('item'); sfx('item'); this.puff(h.x, h.y - 34, RIDES[r.kind].name)
  }
  unride(knocked) {
    const h = this.hero, r = h.on; if (!r) return
    Object.assign(r, { x: h.x, y: h.body.bottom, dir: h.dir, vx: knocked ? -h.dir * 70 : h.body.velocity.x * 0.8, vy: knocked ? -170 : 0, near: true })
    h.on = null; h.shape(h.state)
    if (knocked && this.fight) { this.rides = this.rides.filter(q => q !== r); r.spr.destroy(); r.front?.destroy(); this.burst(h.x, h.y, 9) }
  }
  moveRides(dt) {
    const h = this.hero
    for (const r of this.rides) {
      if (r === h.on) continue
      const wet = this.tile(r.x, r.y - 2) === '~'
      if (wet && r.kind === 'bote') { let top = Math.floor((r.y - 2) / T) * T; while (this.tile(r.x, top - 1) === '~') top -= T; r.vy = clamp((top + 7 + Math.sin(this.clock * 2) - r.y) * 8, -120, 120) } else r.vy = Math.min(r.vy + 800 * dt, wet ? 60 : 300)
      r.vx *= 1 - Math.min(1, dt * (RIDES[r.kind].roll ? 0.7 : 5)); const nx = r.x + r.vx * dt; if ([5, RIDES[r.kind].box[1] - 1].some(q => this.solid(nx + Math.sign(r.vx) * 8, r.y - q))) r.vx *= -0.4; else r.x = nx
      const ny = r.y + r.vy * dt, under = this.tile(r.x, ny), top = Math.floor(ny / T) * T
      if (r.vy >= 0 && '#=?'.includes(under) && r.y <= top + 4) { r.y = top; r.vy = 0 } else r.y = ny
      if (wet && r.kind !== 'bote') { r.lost += dt; if (r.lost > 2.5) { Object.assign(r, { x: r.hx, y: r.hy, vx: 0, vy: 0, lost: 0 }); this.puff(r.x, r.y - 14, 'volvió solo') } }
      this.drawRide(r, r.x, r.y, r.dir, Math.abs(r.vx) > 12 ? 'move' : 'idle')
      const over = this.overlap({ x: r.x, y: r.y - 8 }, 11, 9)
      const waterline = wet && r.kind === 'bote' ? r.y : undefined
      if (Math.abs(r.x - h.x) > 20 || (waterline !== undefined && h.body.top > waterline + 2)) r.near = false
      if (over && !r.near && !h.on && !['dead', 'ride'].includes(h.state) && (h.state !== 'swim' || r.kind === 'bote') && h.fits(r.kind, waterline)) this.ride(r, waterline)
    }
  }
  mkWord(text, x, y, vx, vy, o = {}) {
    const spr = this.add.image(x, y, balloon(this, text, { fill: o.fill || 'r', ink: o.ink || (o.fill === 'y' ? 'k' : 'w') })).setDepth(30)
    return { text, x, y, vx, vy, spr, t: 0, w2: spr.width / 2, h2: spr.height / 2, ...o }
  }
  say(who, text, ms = 1500, style = {}) {
    if (who.talk?.active) who.talk.destroy()
    const s = this.add.image(who.x, who.y - 14, balloon(this, text, { tail: 1, ...style })).setOrigin(0.5, 1).setDepth(40)
    if (who !== this.hero) { who.talk = s; s.who = who }
    s.off = who.off || 14
    this.bubbles.push(s); if (ms < 1e5) this.time.delayedCall(ms, () => s.destroy())
    return s
  }
  follow() {
    this.bubbles = this.bubbles.filter(s => s.active)
    const c = this.cameras.main.worldView
    for (const s of this.bubbles) { if (s.who) s.setPosition(px(s.who.x), px(s.who.y - s.off)); s.x = px(clamp(s.x, c.x + s.width / 2 + 3, c.right - s.width / 2 - 3)); s.y = Math.max(s.y, c.y + s.height + 22) }
  }
  burst(x, y, n = 7) {
    for (let i = 0; i < n; i++) {
      const p = sprite(this, x, y, 'props', i % 2 ? 'comilla_a' : 'comilla_b', 0).setDepth(35), a = Math.random() * 6.3, r = 24 + Math.random() * 26
      this.tweens.add({ targets: p, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, alpha: { from: 1, to: 0 }, duration: 480 + Math.random() * 260, ease: 'Quad.out', onComplete: () => p.destroy() })
    }
  }
  puff(x, y, text, color = 'k') { const l = label(this, x, y, text, color, { ox: 0.5, oy: 0.5, edge: color === 'k' ? 'w' : 'k' }).setDepth(45); this.tweens.add({ targets: l, y: y - 22, alpha: { from: 1, to: 0 }, duration: 1100, onComplete: () => l.destroy() }) }

  // ── HUD ──
  pin(o, depth = 80) { o.x += OX; o.y += OY; return o.setScrollFactor(0).setDepth(depth) }
  hud() {
    this.hearts = [0, 1, 2, 3].map(i => this.pin(sprite(this, 14 + i * 15, 13, 'props', 'bateria', 0)))
    this.word = this.pin(this.add.image(58, 13, balloon(this, WEAPONS[this.hero.weapon].text, { fill: 'y' })).setOrigin(0, 0.5))
    this.air = this.pin(this.add.rectangle(8, 25, 48, 4, 0x499ed0).setOrigin(0)).setVisible(false)
    if (!this.fight) {
      const w = this.rows[0].length, h = this.rows.length
      const key = canvasTex(this, 'mini' + this.n, w + 4, h + 4, g => {
        g.fillStyle = INK.k; g.fillRect(0, 0, w + 4, h + 4); g.fillStyle = PLACES[this.n].s || INK.s; g.fillRect(1, 1, w + 2, h + 2)
        this.rows.forEach((r, y) => [...r].forEach((c, x) => { const f = c === '#' ? INK.k : c === '~' ? PLACES[this.n].t || INK.t : c === '=' ? PLACES[this.n].g || INK.g : c === 'C' ? INK.r : 0; if (f) { g.fillStyle = f; g.fillRect(x + 2, y + 2, 1, 1) } }))
        const [[cx, cy]] = this.find('C'); g.fillStyle = INK.r; g.fillRect(cx + 1, cy + 1, 3, 3)
      })
      this.mx = VW - w - 10; this.pin(this.add.image(this.mx, 6, key).setOrigin(0))
      this.dot = this.pin(this.add.rectangle(0, 0, 3, 3, 0xffe552).setStrokeStyle(1, 0x211b39), 81)
    }
  }
  banner(a, b) {
    this.sign?.forEach(o => o.destroy()); const y = this.fight ? 96 : 60, l = this.sign = [label(this, VW / 2, y, a, 'w', { ox: 0.5, edge: 'k', scale: 1 }), label(this, VW / 2, y + 15, b, 'y', { ox: 0.5, edge: 'k' })].map(o => this.pin(o, 90))
    this.tweens.add({ targets: l, alpha: 0, delay: 2600, duration: 400, onComplete: () => l.forEach(o => o.destroy()) })
  }
  tip(text) { this.tipL?.destroy(); const l = this.tipL = this.pin(this.add.image(VW / 2, VH - 6, balloon(this, text, { fill: 'k', ink: 'w', max: 60 })).setOrigin(0.5, 1), 90); this.time.delayedCall(7500, () => l.destroy()) }

  // ── stood up ──
  standUp(dt) {
    this.chatT -= dt
    if (this.chatT > 0) return
    if (this.chatN < this.ex.chat.length) {
      if (!this.phone) this.phone = this.pin(label(this, VW - 8, 46, `${this.ex.name} · escribiendo…`, 'w', { ox: 1, edge: 'k' }), 91)
      for (const m of this.chat) m.y -= 0
      const b = this.pin(this.add.image(VW - 8, VH - 8, balloon(this, this.ex.chat[this.chatN], { max: 30 })).setOrigin(1, 1), 91)
      for (const m of this.chat) this.tweens.add({ targets: m, y: `-=${b.height + 4}`, duration: 140 })
      this.chat.push(b); if (this.chat.length > 5) this.chat.shift().destroy()
      sfx('msg'); this.chatN++; this.chatT = 3.9
    } else this.finish('planted')
  }
  finish(how) {
    if (this.over) return
    this.over = true; this.cameras.main.fadeOut(350, 33, 27, 57)
    this.time.delayedCall(400, () => this.scene.start('Result', { n: this.n, how }))
  }
  died() {
    this.hero.spr.body.checkCollision.none = true
    this.hero.dropRow = undefined
    const d = this.pin(label(this, VW / 2, 92, 'TE QUEDASTE SIN BATERÍA SOCIAL', 'w', { ox: 0.5, edge: 'k' }), 95)
    this.time.delayedCall(1500, () => {
      if (this.fight) { this.cameras.main.fadeOut(220, 33, 27, 57); return this.time.delayedCall(240, () => this.scene.restart({ n: this.n, retry: this.retry + 1 })) }
      d.destroy(); const h = this.hero
      h.body.checkCollision.none = false; h.body.reset(this.spawn.x, this.spawn.y); h.hp = h.max; h.breath = 8; h.inv = 2; h.weapon = 'no'; h.set('walk'); this.rides.forEach(q => Object.assign(q, { x: q.hx, y: q.hy, vx: 0, vy: 0 })); this.clock = Math.min(this.clock, 30); this.urgent?.spr.destroy(); this.urgent = null
    })
  }
  pause() {
    this.held = !this.held
    this.held ? this.physics.pause() : this.physics.resume(); this.anims.paused = this.held; this.tweens.paused = this.held; this.time.paused = this.held; audio.calm(this.held)
    if (!this.held) { this.menu.close(); return }
    const hero = this.hero
    this.menu = new Menu(this, 'PAUSA', 'Así me gusta.', [
      { icon: 'jugar', text: 'Seguir', go: () => this.pause() }, ...SOUND.map(q => ({ ...q })),
      { icon: 'percha', text: garment(save.puesta).name, turn(d) { const mine = ROPA.filter(g => own(g.id)), g = mine[(mine.findIndex(q => q.id === save.puesta) + d + mine.length) % mine.length]; save.puesta = g.id; store(); this.text = g.name; sfx('item'); hero.wear(g.id); hero.draw(0) } },
      { icon: 'otra', text: 'Empezar de nuevo', go: () => { this.pause(); this.scene.restart({ n: this.n }) } },
      { icon: 'agenda', text: 'Volver a la agenda', go: () => { this.pause(); this.scene.start('Agenda', { n: this.n }) } },
    ], [OX, OY])
  }
  // A key appears only when somebody needs it and has not found it yet.
  teach(dt, i) {
    const h = this.hero, L = save.learned, b = h.body, know = k => { if (!L[k]) { L[k] = 1; store() } }
    if (i.hit.jump) know('jump'); if (i.hit.no) know('no'); if (h.sitT > 1) know('sit'); if (h.flapT > 0) know('flap'); if (this.mounted && i.jump) know('ride')
    this.fallT = !b.blocked.down && b.velocity.y > 60 ? this.fallT + dt : 0
    const near = this.foes.some(f => !f.sat && f.kind !== 'portal' && Math.hypot(f.x - h.x, f.y - h.y) < 110) || this.words.some(w => !w.team)
    const first = this.n === 1 && !save.done[1] && !this.retry
    const need = this.mounted ? (!L.ride && 'ride') : !L.jump && i.x && (b.blocked.left || b.blocked.right) ? 'jump' : first && !L.no && (near || (h.x > this.spawn.x + 70 && this.noT > 0)) ? 'no' : !L.sit && (this.urgent || (h.hp < h.max && !near)) ? 'sit' : !L.flap && this.fallT > 0.3 ? 'flap' : null
    if (need === 'no' && !near) this.noT -= dt
    this.needT = need && need === this.need ? this.needT + dt : 0
    if (!need || need !== this.need) { if (this.need !== need && this.needT <= 0 && !(this.need === 'jump' && !L.jump && this.cap)) { this.cap?.forEach(o => o.destroy()); this.cap = null; document.querySelector('#pad .hint')?.classList.remove('hint'); this.need = need } }
    if (this.need && L[this.need]) { this.cap?.forEach(o => o.destroy()); this.cap = null; this.need = null; document.querySelector('#pad .hint')?.classList.remove('hint') }
    if (this.needT > { jump: 0.5, no: 0.3, sit: 1, flap: 0.05, ride: 0.6 }[this.need] && !this.cap) {
      const act = { jump: 'jump', no: 'no', sit: 'down', flap: 'jump', ride: 'jump' }[this.need], k = keycap(this, 0, 0, act), ic = iconBox(this, { jump: 'salto', no: 'no', sit: 'sentar', flap: 'ala', ride: 'arriba' }[this.need])
      this.cap = [ic, k].filter(Boolean); this.cap.forEach(o => o.setDepth(60)); document.querySelector(`#pad [data-k=${act}]`)?.classList.add('hint')
    }
    if (this.cap && h.state !== 'dead') { const y = px(h.y - h.up - (this.mounted ? 48 : 26) + Math.sin(this.clock * 6) * 1.5), two = this.cap.length > 1; this.cap.forEach((o, j) => o.setVisible(!h.sitting).setPosition(px(h.x + (j ? -10 : two ? 9 : 0)), y)) }
  }

  update(_, ms) {
    this.step(Math.min(ms, 50))
    const dt = this.dt = Math.min(ms, 50) / 1000, i = this.pad.read(), h = this.hero
    if (i.hit.pause && !this.over) return this.pause()
    if (this.held) return this.menu.move(i)
    if (this.over) { h.body.setVelocityX(0); return }
    if (!this.fight && !this.touched) {
      const going = i.left || i.right || i.jump || i.hit.jump || i.no || i.hit.no || (i.ok && !i.hit.tap)
      if (going) { this.touched = true; this.chat.forEach(m => this.tweens.add({ targets: m, x: OX + VW + 220, duration: 250 })); this.phone?.destroy() }
      else {
        if (i.down && !this.shortWait) {
          this.shortWait = true
          this.puff(h.x, h.y - 45, 'Mitad de espera')
        }
        this.standUp(this.shortWait ? dt * 2 : dt)
        i.down = this.shortWait || this.clock > 5
      }
    }
    this.clock += dt
    h.update(dt, i); if (this.touched || this.fight) this.teach(dt, i)
    if (Math.floor(this.clock * 5) !== this.wf) { this.wf = Math.floor(this.clock * 5); for (const t of this.water) t.index = t.base + (this.wf % 4) }
    this.bg.tilePositionX = px(this.cameras.main.worldView.x * 0.35)
    this.hearts.forEach((s, j) => s.setVisible(j < h.max).setAlpha(j < h.hp ? 1 : 0.25)); this.word.x = OX + 58 + (h.max - 3) * 15; this.word.setTexture(balloon(this, WEAPONS[h.weapon].text, { fill: 'y' }))
    this.air.setVisible(h.breath < 7.9); this.air.width = 48 * h.breath / 8; this.air.fillColor = h.breath < 3 ? 0xff4c54 : 0x499ed0
    if (this.dot) this.dot.setPosition(OX + px(this.mx + 2 + h.x / T), OY + px(8 + h.y / T))
    this.moveWords(dt); this.moveFoes(dt); this.moveBalloons(dt, i); this.moveRides(dt); this.moveUrgent(dt)
    if (this.fight) this.moveBoss(dt, i); else this.goals(dt)
  }
  overlap(o, w2, h2) { const [l, t, r, b] = this.hero.box(); return l < o.x + w2 && r > o.x - w2 && t < o.y + h2 && b > o.y - h2 }
  kill(w) { w.dead = true; w.spr.destroy() }
  moveWords(dt) {
    const cam = this.cameras.main.worldView, out = w => w.x < cam.x - 60 || w.x > cam.right + 60 || w.y > cam.bottom + 40 || w.y < cam.y - 90
    for (const s of this.shots) {
      if (this.hero.is('rulos')) this.curl(s, dt)
      s.t += dt; s.vy += (s.g || 0) * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.spr.setPosition(px(s.x), px(s.y))
      if (this.solid(s.x + Math.sign(s.vx) * 4, s.y)) {
        const box = this.boxes.find(b => b.active && Math.abs(b.x - s.x) < 18 && Math.abs(b.y - s.y) < 14)
        if (box) this.openBox(box)
        if (s.w.bounce && s.t > 0.05 && (s.hops = (s.hops || 0) + 1) <= s.w.bounce) { if (this.solid(s.x - Math.sign(s.vx) * 8, s.y)) { s.y -= s.vy * dt * 2; s.vy = -Math.abs(s.vy) * 0.85 } else { s.vx *= -1; s.x += s.vx * dt * 2 } }
        else { this.kill(s); continue }
      }
      if (out(s) || s.t > 3) { this.kill(s); continue }
      for (const w of this.words) if (!w.dead && !w.team && !w.warn && Math.abs(w.x - s.x) < w.w2 + s.w2 && Math.abs(w.y - s.y) < w.h2 + s.h2) { this.negate(w); if (!s.w.pierce) { this.kill(s); break } }
      if (s.dead) continue
      for (const f of this.foes) if (!f.sat && f.kind !== 'portal' && Math.abs(f.x - s.x) < s.w2 + 9 && Math.abs(f.y - s.y) < s.h2 + 9) { this.convince(f); if (!s.w.pierce) { this.kill(s); break } }
    }
    for (const w of this.words) {
      w.t += dt
      if (w.warn) { const k = Math.min(1, w.t / w.warn); w.spr.setAlpha(0.3 + k * 0.7).setScale(0.5 + k * 0.5); if (k === 1) w.warn = 0; else continue }
      if (!w.hold) { w.x += w.vx * dt; w.y += w.vy * dt }
      w.spr.setPosition(px(w.x), px(w.y + (w.hold ? Math.sin(w.t * 5) * 2 : 0)))
      if (out(w) || w.t > 9) { this.kill(w); continue }
      if (!w.team && !w.hold && this.overlap(w, w.w2 - 3, w.h2 - 3)) {
        const h = this.hero
        if (h.is('golilla') && h.guard <= 0 && h.inv <= 0 && Math.sign(w.x - h.x) === h.dir) { h.guard = 1.5; h.power('golilla'); this.negate(w); continue }
        if (h.sitting && h.power('maceta')) { this.negate(w); continue }
        if (h.is('alreves') && h.inv <= 0 && h.state !== 'dead' && (this.back = !this.back)) { h.power('alreves'); this.kill(w); h.hp = Math.min(h.max, h.hp + 1); h.inv = 0.6; h.feel('item'); sfx('charge'); this.puff(h.x, h.y - 18, 'gracias'); continue }
        if (this.hero.inv <= 0) this.kill(w); this.hero.hurt(w.x) }
    }
    this.shots = this.shots.filter(s => !s.dead); this.words = this.words.filter(w => !w.dead)
  }
  // A free kick: the word bends towards the nearest target.
  curl(s, dt) {
    const e = this.boss, near = [...this.foes.filter(f => !f.sat && f.kind !== 'portal'), ...this.words.filter(w => !w.team && !w.warn), ...(e && !e.ghost && !this.beat && this.ex.id !== 'quesi' ? [{ x: e.x, y: e.y - 20 }] : [])].map(o => [Math.hypot(o.x - s.x, o.y - s.y), o]).filter(([d]) => d < 190).sort((a, b) => a[0] - b[0])[0]
    if (!near) return
    this.hero.power('rulos'); s.g = 0; const v = Math.max(200, Math.hypot(s.vx, s.vy)), a = Math.atan2(s.vy, s.vx), turn = Phaser.Math.Angle.Wrap(Math.atan2(near[1].y - s.y, near[1].x - s.x) - a), n = a + clamp(turn, -9 * dt, 9 * dt)
    s.vx = Math.cos(n) * v; s.vy = Math.sin(n) * v
  }
  // NO + a quote = the quote goes home.
  negate(w) {
    const twice = w.text.startsWith('NO '), text = 'NO ' + w.text
    const b = this.boss, sp = Math.max(170, Math.hypot(w.vx, w.vy) * 1.7)
    this.kill(w); sfx('negate'); this.burst(w.x, w.y, 4)
    if (twice) {
      const a = Math.atan2(this.hero.y - w.y, this.hero.x - w.x)
      this.words.push(this.mkWord('¡SÍ SER!', w.x, w.y, Math.cos(a) * 150, Math.sin(a) * 150)); this.puff(w.x, w.y - 12, '¡doble negación!', 'r'); return
    }
    const to = w.from && !w.from.dead ? w.from : b, a = to ? Math.atan2(to.y - 22 - w.y, to.x - w.x) : Math.atan2(-w.vy, -w.vx)
    this.words.push(this.mkWord(text, w.x, w.y, Math.cos(a) * sp, Math.sin(a) * sp, { team: 'hero', fill: 'y' }))
  }
  convince(f, by) {
    f.sat = true; sfx('pop'); this.burst(f.x, f.y, 5); this.say(f, rnd(PASS), 1500)
    let y = f.y; while (y < this.H && !this.solid(f.x, y + 11) && this.tile(f.x, y + 11) !== '=' && this.tile(f.x, y + 11) !== '~') y++
    y = Math.floor((y + 11) / T) * T
    if (f.kind === 'ciego') anim(f.spr, 'ciego', 'sit'); else { f.spr.setTexture(tex(this, 'sentados', this.n)); f.spr.clip = ''; anim(f.spr, 'sentados', f.kind) }
    f.spr.y += f.spr.height / 2; f.spr.setOrigin(0.5, 1)
    this.tweens.add({ targets: f.spr, y, duration: Math.max(60, (y - f.y) * 5), ease: 'Quad.in', onComplete: () => { f.y = y - 8; const z = this.add.zone(f.x, y - 10, 20, 6); this.physics.add.existing(z, true); z.body.checkCollision.left = z.body.checkCollision.right = z.body.checkCollision.down = false; this.seats.add(z) } })
    if (by) return
    const far = this.hero.is('boina') ? 190 : 64
    this.foes.filter(o => !o.sat && o !== f && o.kind !== 'portal' && Math.hypot(o.x - f.x, o.y - f.y) < far).forEach((o, j) => this.time.delayedCall(700 + j * 300, () => { if (!o.sat) { this.hero.power('boina'); this.convince(o) } }))
  }
  moveFoes(dt) {
    const h = this.hero, hid = h.hidden
    for (const f of this.foes) {
      const dx = h.x - f.x, dy = h.y - f.y, d = Math.hypot(dx, dy)
      f.t += dt
      if (f.kind === 'portal') {
        if (f.left && d < 170 && f.t > 2.6 && this.foes.filter(o => o.from === f && !o.sat).length < 2) { f.t = 0; f.left--; f.spr.setAlpha(1).setScale(1); sfx('msg'); this.time.delayedCall(1000, () => { if (this.over) return; const k = this.foe(rnd(['fly', 'ciego']), f.x, f.y); k.from = f; if (!f.left) { f.spr.destroy(); f.gone = true } else f.spr.setScale(0.5).setAlpha(0.4) }) }
        continue
      }
      if (f.sat) continue
      if (hid && d < 70) h.power('bigote')
      f.spr.setFlipX(dx > 0)
      if (f.kind === 'frog') {
        if (!hid && f.t > 2.4 && Math.abs(dx) < 150 && Math.abs(dy) < 50) { f.t = 0; anim(f.spr, 'frog', 'attack'); this.time.delayedCall(380, () => { if (f.sat || this.over) return; const a = Math.atan2(h.y - f.y, h.x - f.x); this.words.push(this.mkWord(rnd(['¿Y?', '¿VENÍS?', '¿DALE?', 'CHE', '¿HOY?']), f.x + Math.sign(dx) * 12, f.y, Math.cos(a) * 72, Math.sin(a) * 40, { from: f })) }) }
        else if (f.t > 0.9) anim(f.spr, 'frog', 'idle')
        if (h.is('funyi') || h.on) this.bump(f)
        continue
      }
      if (f.kind === 'fly') {
        if (!hid && !f.dive && f.t > 2 && Math.abs(dx) < 80 && dy > 0 && dy < 110) { f.dive = 1.1; f.t = 0; f.vx = clamp(dx, -70, 70); f.vy = Math.min(dy + 6, 90); anim(f.spr, 'fly', 'attack') }
        if (f.dive) { f.dive -= dt; const k = f.dive > 0.7 ? 0 : f.dive > 0.3 ? 2.2 : 0; if (k && !this.solid(f.x + f.vx * k * dt, f.y + f.vy * k * dt)) { f.x += f.vx * k * dt; f.y += f.vy * k * dt } if (f.dive <= 0) f.dive = 0 }
        else { anim(f.spr, 'fly', 'idle'); f.x += (f.hx + Math.sin(f.t * 0.9 + f.a) * 22 - f.x) * dt * 1.5; f.y += (f.hy + Math.sin(f.t * 2.3) * 5 - f.y) * dt * 1.5 }
      } else {
        f.a += (Math.random() - 0.5) * dt * 9
        if (d < 90 && !hid) { const w = Math.atan2(dy, dx), k = Math.sin(w - f.a); f.a += k * dt * 1.6; if (!f.asked) { f.asked = true; this.say(f, rnd(['¿sos vos?', '¿cita a ciegas?', '¿hola?'])) } }
        if (Math.hypot(f.x - f.hx, f.y - f.hy) > 90) f.a = Math.atan2(f.hy - f.y, f.hx - f.x)
        const nx = f.x + Math.cos(f.a) * 46 * dt, ny = f.y + Math.sin(f.a) * 46 * dt
        if (this.solid(nx, ny)) f.a += 2; else { f.x = nx; f.y = ny }
      }
      f.spr.setPosition(px(f.x), px(f.y))
      this.bump(f)
    }
    this.foes = this.foes.filter(f => !f.gone)
  }
  bump(f) {
    const h = this.hero; if (h.state === 'dead' || !this.overlap(f, 8, 8)) return
    if (h.is('funyi') && h.body.velocity.y > 30 && h.y < f.y - 3) { h.power('funyi'); this.convince(f); h.body.setVelocityY(-330); return }
    if (h.on && (Math.abs(h.body.velocity.x) > 70 || h.body.velocity.y > 60)) { this.convince(f); this.kick(h.dir * 1.5, 0); return }
    if (f.kind === 'frog' || h.sitting || h.hidden || h.power('fantasma')) return
    h.hurt(f.x)
  }
  moveBalloons(dt, i) {
    const h = this.hero
    for (const b of this.balloons) {
      b.t += dt; b.cool -= dt
      if (this.mounted === b) { b.x = h.x; b.y = h.y - 11 }
      else {
        if (b.pilot) { b.x = b.hx + Math.sin(b.t * 0.6) * 28; b.y = b.hy + Math.sin(b.t * 1.4) * 8 } else b.y += (b.hy + Math.sin(b.t * 1.6) * 3 - b.y) * Math.min(1, dt * 2)
        if (h.state !== 'dead' && h.state !== 'ride' && !h.on && b.cool <= 0 && this.overlap({ x: b.x, y: b.y + 12 }, 13, 16)) {
          if (b.pilot) { b.pilot = false; const f = this.foe('frog', b.x + 14, b.y); b.frog.destroy(); this.convince(f); this.puff(b.x, b.y - 20, '¡ey!') }
          this.mounted = b; h.set('ride'); h.body.reset(b.x, b.y + 11); h.feel('item'); sfx('item')
        }
      }
      b.back.setPosition(px(b.x), px(b.y)); b.front.setPosition(px(b.x), px(b.y)); b.frog?.active && b.frog.setPosition(px(b.x), px(b.y + 8))
    }
  }
  leaveBalloon(broken) {
    const b = this.mounted; if (!b) return
    this.mounted = null; b.cool = 1.2; b.hx = b.x; b.hy = b.y
    this.hero.set('air'); this.hero.body.setGravityY(0).setAccelerationX(0).setDragX(0).setVelocityY(-240)
    if (broken) { sfx('pop'); this.burst(b.x, b.y, 9); b.back.destroy(); b.front.destroy(); this.balloons = this.balloons.filter(o => o !== b) }
  }
  moveUrgent(dt) {
    const h = this.hero
    if (!this.fight && !this.urgent && this.touched) {
      if (this.clock > this.limit - 12 && !this.warned) { this.warned = true; this.banner('¡APURATE!', 'Viene Lo Urgente. No ve a quien está sentado.'); sfx('msg') }
      if (this.clock > this.limit) this.callUrgent(1e9)
    }
    const u = this.urgent; if (!u) return
    u.life -= dt
    const blind = h.sitting || h.hidden, dx = h.x - u.x, dy = h.y - u.y, d = Math.hypot(dx, dy) || 1
    anim(u.spr, 'reloj', blind ? 'lost' : 'fly')
    if (blind) { u.lost += dt; u.x += Math.sin(u.lost * 3) * 30 * dt; u.y -= 14 * dt; if (u.lost > 3.2 && !this.fight) { this.puff(u.x, u.y, 'no era urgente'); u.spr.destroy(); this.urgent = null; this.clock = this.limit - 25; this.warned = false; return } }
    else { u.lost = 0; u.v = Math.min(u.v + dt * 5, 92); u.x += (dx / d) * u.v * dt; u.y += (dy / d) * u.v * dt; if (d < 17) { h.hurt(u.x); u.x -= dx * 5; u.y -= 50; u.v = 45 } }
    if (u.life < 0) { u.spr.destroy(); this.urgent = null; return }
    u.spr.setPosition(px(u.x), px(u.y)).setFlipX(dx > 0)
  }
  callUrgent(life) { if (this.urgent) return; const c = this.cameras.main.worldView, x = this.hero.x > c.centerX ? c.x - 16 : c.right + 16; this.urgent = { x, y: c.y + 40, v: 55, lost: 0, life, spr: sprite(this, x, 40, 'reloj', 'fly', 0).setDepth(33) } }
  openBox(b) {
    b.setActive(false); b.setTint(0x8a8a9a); sfx('item')
    const kinds = ['arc', 'bounce', 'fast'], k = this.hero.hp < 2 ? 'hp' : kinds[(this.n + this.boxN++) % 3]
    const it = { k, x: b.x, y: b.y - 18, t: 0, spr: k === 'hp' ? sprite(this, b.x, b.y, 'props', 'corazon', 0) : this.add.image(b.x, b.y, balloon(this, WEAPONS[k].text, { fill: 'y' })) }
    it.spr.setDepth(12); this.tweens.add({ targets: it.spr, y: b.y - 18, duration: 260, ease: 'Back.out' }); this.items.push(it)
  }
  goals(dt) {
    const h = this.hero; if (h.state === 'dead') return
    for (const b of this.boxes) if (b.active && Math.abs(b.x - h.x) < 15 && Math.abs(b.y - h.y) < 22) this.openBox(b)
    for (const it of this.items) { it.t += dt; if (it.t > 0.35 && this.overlap(it, 10, 10)) { it.gone = true; it.spr.destroy(); sfx('item'); h.feel('item'); if (it.k === 'hp') h.hp = h.max; else { h.weapon = it.k; this.puff(h.x, h.y - 18, `ahora decís ${WEAPONS[it.k].text}`) } } }
    this.items = this.items.filter(i => !i.gone)
    for (const g of this.ropa) {
      const y = px(g.y + Math.sin(this.clock * 2.4 + g.x) * 2); g.ring.y = g.s.y = y
      if (this.overlap(g, 12, 12)) { g.gone = true; [g.ring, g.s, g.dot].forEach(o => o.destroy()); const o = grant(g.id); h.wear(g.id); h.feel('item', 1.2); sfx('win'); this.burst(g.x, g.y, 10); this.banner(o.name, o.joke); this.hush = this.clock + 2.6 }
    }
    this.ropa = this.ropa.filter(g => !g.gone)
    if (this.letter && this.overlap(this.letter, 9, 9)) {
      save.letters += this.n; store(); this.letter.destroy(); this.letter = null; sfx('win'); h.feel('item', 1.2)
      this.banner([...WORD].map((c, j) => (save.letters.includes(String(j + 1)) ? c : '·')).join(' '), save.letters.length === 7 ? '¡Feriado! Se suspenden las citas.' : 'Una letra del día que no se trabaja.')
      if (save.letters.length === 7 && grant('mate')) { h.wear('mate'); this.hush = this.clock + 3 }
    }
    if (this.bench && this.bench.clip !== 'bancoon' && this.overlap({ x: this.bench.x, y: this.bench.y - 10 }, 14, 14)) { anim(this.bench, 'banco', 'on'); this.spawn = { x: this.bench.x, y: this.bench.y - 10 }; h.hp = h.max; sfx('charge'); this.puff(this.bench.x, this.bench.y - 30, 'un banco y un mate') }
    if (this.overlap({ x: this.mesa.x, y: this.mesa.y - 16 }, 18, 18)) { this.over = true; sfx('stamp'); this.cameras.main.fadeOut(300, 33, 27, 57); this.time.delayedCall(330, () => this.scene.start('Versus', { n: this.n, weapon: h.weapon, retry: this.retry, hp: h.hp, mascot: this.mounted ? 'globo' : h.on?.kind })) }
  }

  // ── boss ──
  startFight() {
    const h = this.hero; h.hp = Math.min(this.hp ?? h.max, h.max)
    if (this.mascot === 'globo') this.mkBalloon(h.x, h.y - 11, false); else if (this.mascot) this.ride(this.mkRide(this.mascot, h.x, h.body.bottom))
    const x = this.ex, e = this.boss = (x.id === 'quesi' ? this.physics.add : this.add).sprite(330, 192, tex(this, x.id, 0)).setDepth(15)
    const tall = clips[x.id].h
    if (x.id === 'quesi') { e.body.setSize(10, 14, false).setOffset(5, 4); e.y = 180; this.physics.add.collider(e, this.layer); e.setCollideWorldBounds(true) } else e.setOrigin(0.5, 1)
    this.hard = save.won ? 1.6 : 1; const hp = x.hp * 2.5 * this.hard
    Object.assign(e, { hp, max: hp, vy: 0, fly: 0, off: x.id === 'quesi' ? 14 : tall - 2, clip: '' }); anim(e, x.id, 'idle')
    this.bar = this.pin(this.add.graphics()); this.pin(label(this, VW - 8, 20, x.name, 'w', { ox: 1, edge: 'k' }))
    this.f = this.api(); this.gen = x.fight(this.f); this.wait = 1.1
    this.banner(`«${x.quote}»`, this.retry ? x.hint : '—Preferiría no hacerlo.')
    if (x.id === 'quesi') this.onShoot = () => { if (!this.over) { const d = Math.sign(this.hero.x - e.x) || 1; this.words.push(this.mkWord('SÍ', e.x + d * 14, e.y, d * 190, 0)); anim(e, 'quesi', 'jump') } }
  }
  api() {
    const s = this, e = this.boss, mouth = o => (s.ex.id === 'quesi' ? o.y : o.y - 24)
    const f = {
      ex: e, floor: 192, decoys: this.decoys, reciting: false, shushed: false,
      get hero() { return s.hero }, get rage() { return (e.hp <= e.max / 2 ? 1.35 : 1) * (save.won ? 1.2 : 1) },
      say: (t, ms) => { s.say(e, t, ms || 1200); sfx('blip', 1.6 - s.n * 0.15) }, anim: c => anim(e, s.ex.id, c), hop: v => { e.vy = v; e.y -= 1 }, toHero: () => Math.sign(s.hero.x - e.x) || 1,
      word: (t, x, y, vx, vy, o) => { const w = s.mkWord(t, x, y, vx, vy, o); w.from = e; s.words.push(w); return w },
      aimFrom: (o, t, sp, turn = 0) => { const x = o.x + Math.sign(s.hero.x - o.x) * 16, y = mouth(o), a = Math.atan2(s.hero.y - 3 - y, s.hero.x - x) + turn + (s.hero.power('bigote') ? (Math.random() - 0.5) * 1.3 : 0); return f.word(t, x, y, Math.cos(a) * sp, Math.sin(a) * sp) },
      aim: (t, sp, turn) => f.aimFrom(e, t, sp, turn),
      rename: (w, t) => { const k = balloon(s, t, { fill: 'r', ink: 'w' }); w.text = t; w.spr.setTexture(k); w.w2 = w.spr.width / 2 },
      launch: (w, sp) => { const a = Math.atan2(s.hero.y - w.y, s.hero.x - w.x); w.hold = false; w.t = 0; w.vx = Math.cos(a) * sp; w.vy = Math.sin(a) * sp },
      moveTo: (x, sp) => dt => { const d = x - e.x; e.heading = Math.sign(d); if (Math.abs(d) < sp * dt + 1) { e.x = x; e.heading = 0; return true } e.x += Math.sign(d) * sp * dt; return false },
      decoy: x => { const d = this.add.sprite(x, 192, tex(s, s.ex.id, 0)).setOrigin(0.5, 1).setDepth(14); anim(d, s.ex.id, 'idle'); d.off = e.off; s.decoys.push(d) },
      clearDecoys: () => { s.decoys.forEach(d => { s.burst(d.x, d.y - 20, 3); d.destroy() }); s.decoys.length = 0 },
      urgent: ms => s.callUrgent(ms / 1000),
    }
    if (s.ex.id === 'poeta') s.onShoot = () => { if (f.reciting) { f.shushed = true; const w = f.word('¡SHHH!', s.hero.x, 30, 0, 120); w.warn = 0.3 } }
    return f
  }
  moveBoss(dt, i) {
    const e = this.boss, h = this.hero, id = this.ex.id
    const g = this.bar; g.clear(); g.fillStyle(0x211b39); g.fillRect(VW - 110, 8, 102, 9); g.fillStyle(0xfff7dc); g.fillRect(VW - 109, 9, 100, 7); g.fillStyle(0xff4c54); g.fillRect(VW - 109, 9, Math.round(100 * (id === 'quesi' ? 1 - this.peace / (8 * this.hard) : e.hp / e.max)), 7)
    if (this.beat) return
    e.hurtT = (e.hurtT || 0) - dt
    if (id === 'quesi') this.twin(dt, i)
    else {
      e.vy += 700 * dt; const floor = 192 - e.fly
      if (e.fly || e.y < floor - 1 || e.vy < 0) { if (e.fly) { e.y += (floor + Math.sin(this.clock * 3) * 4 - e.y) * Math.min(1, dt * 3); e.vy = 0 } else { e.y = Math.min(floor, e.y + e.vy * dt); if (e.y >= floor) e.vy = 0 } } else { e.y = floor; e.vy = 0 }
      e.setFlipX(e.heading ? e.heading > 0 : h.x > e.x)
      for (const d of this.decoys) d.setFlipX(h.x > d.x)
      const q = Math.max(0, e.hurtT) / 0.4, want = e.ghost && id !== 'poeta' ? 0.22 : 1; e.setAlpha(e.alpha + (want - e.alpha) * Math.min(1, dt * 14)).setScale(1 + q * 0.14 * Math.cos(q * 9), 1 - q * 0.14 * Math.cos(q * 9))
      if (id === 'bagre' && !e.ghost && Math.floor(this.clock * 3) !== this.bf) { this.bf = Math.floor(this.clock * 3); const b = this.add.circle(e.x + (Math.random() - 0.5) * 16, e.y - 44, 2, 0xfff7dc).setStrokeStyle(1, 0x211b39).setDepth(16); this.tweens.add({ targets: b, y: b.y - 34, alpha: 0, duration: 900, onComplete: () => b.destroy() }) }
      const on = this.overlap({ x: e.x, y: e.y - 18 }, 13, 18)
      if (on && !e.ghost && h.is('funyi') && h.body.velocity.y > 30 && h.y < e.y - 24) { h.power('funyi'); h.body.setVelocityY(-340); h.inv = Math.max(h.inv, 0.4); this.wound(6) }
      else if (on && (!e.ghost || id === 'poeta')) this.crash(e)
    }
    if (h.state !== 'dead') {
      if (typeof this.wait === 'function') { if (this.wait(dt)) this.wait = 0 } else this.wait -= dt
      if (typeof this.wait === 'number' && this.wait <= 0) { const v = this.gen.next().value; this.wait = typeof v === 'number' ? v / 1000 : v }
    }
    const cy = id === 'quesi' ? e.y : e.y - 20, hw = id === 'quesi' ? 8 : 15, hh = id === 'quesi' ? 9 : 20
    const hit = (w, t, y = cy) => Math.abs(w.x - t.x) < w.w2 + hw && Math.abs(w.y - y) < w.h2 + hh
    for (const s of this.shots) {
      for (const d of [...this.decoys]) if (!s.dead && hit(s, d, d.y - 20)) { this.kill(s); this.say({ x: d.x, y: d.y, off: 46 }, '«Cita falsa.» —Yo', 1300); this.burst(d.x, d.y - 20); this.f.aimFrom(d, 'MENTIRA', 120); this.decoys.splice(this.decoys.indexOf(d), 1); d.destroy() }
      if (!s.dead && !e.ghost && hit(s, e)) { this.kill(s); this.wound(s.w.dmg) }
    }
    for (const w of this.words) if (w.team && !w.dead && !(e.ghost && id !== 'poeta') && hit(w, e)) { this.kill(w); this.wound(8) }
    this.shots = this.shots.filter(s => !s.dead); this.words = this.words.filter(w => !w.dead)
  }
  crash(e) { if (!this.hero.power('fantasma')) this.hero.hurt(e.x) }
  wound(n) {
    const e = this.boss, id = this.ex.id; if (this.beat || this.hero.state === 'dead') return
    if (id === 'quesi') { this.say(e, rnd(['¡Sí, otra!', '¡Me encanta!', '¡Dale, más!']), 800); this.burst(e.x, e.y, 3); sfx('pop'); return }
    e.hp -= n; e.hurtT = 0.4; sfx('hit'); this.burst(e.x, e.y - 22, Math.min(8, n * 2 + 1)); this.kick((Math.sign(e.x - this.hero.x) || 1) * Math.min(3, n), 0)
    if (e.hp <= 0) this.beaten()
  }
  beaten() {
    const e = this.boss; this.beat = true; e.hp = 0; e.fly = 0; e.setAlpha(1).setScale(1)
    this.words.forEach(w => this.kill(w)); this.words = []; this.f.clearDecoys(); this.urgent?.spr.destroy(); this.urgent = null
    if (this.ex.id !== 'quesi') { e.clip = ''; anim(e, this.ex.id, 'hurt'); this.tweens.add({ targets: e, y: 192, duration: 400, ease: 'Bounce.out' }) }
    sfx('win'); this.burst(e.x, e.y - 20, 22); this.kick(0, 3)
    this.time.delayedCall(700, () => { anim(e, this.ex.id, this.ex.id === 'quesi' ? 'ride' : 'sad') })
    this.time.delayedCall(1500, () => this.say(e, this.ex.beaten, 1e5))
    this.time.delayedCall(4300, () => this.finish('beaten'))
  }
  // The twin copies every move. Only rest is not contagious to him, until it is.
  twin(dt, i) {
    const e = this.boss, h = this.hero, b = e.body, ground = b.blocked.down
    e.setAlpha(1)
    if (h.sitting) {
      this.peace += dt; b.setVelocityX(0); anim(e, 'quesi', 'idle'); e.setFlipX(h.x < e.x)
      const at = [[0.8, '¿Qué hacés?'], [2.6, '¿Nada?'], [4.4, '¿Y eso… se puede?'], [6.2, 'Yo… sí. O sea, no.']], k = at.filter(([t]) => this.peace > t).length
      if (k > (this.askN || 0)) { this.askN = k; this.say(e, at[k - 1][1], 1700); this.wait = 99 }
      if (this.peace > 8 * this.hard) this.beaten()
      return
    }
    if (this.overlap(e, 5, 7)) this.crash(e)
    if (this.wait > 50) this.wait = 0.6
    this.peace = Math.max(0, this.peace - dt * 0.7); this.askN = [0.8, 2.6, 4.4, 6.2].filter(t => this.peace > t).length
    const x = i.x ? -i.x : Math.sin(this.clock * 1.7) > 0 ? 1 : -1
    b.setVelocityX(x * 118); e.setFlipX(x < 0)
    if ((i.hit.jump || (!i.any && Math.random() < dt * 0.8)) && ground) b.setVelocityY(-330)
    anim(e, 'quesi', ground ? 'run' : b.velocity.y < 0 ? 'jump' : 'fall')
    this.auto = (this.auto || 0) + dt; if (this.auto > 1.9) { this.auto = 0; this.f.aim('SÍ', 120) }
    if (this.clock > 22 && !this.told) { this.told = true; this.tip('No para nunca. ¿Y si parás vos?') }
  }
}

// ── versus ──
class Versus extends Phaser.Scene {
  constructor() { super('Versus') }
  create(data) {
    const { n } = data; still(this); this.n = n; const x = EXES[n - 1], P = PLACES[n], ink = c => Phaser.Display.Color.HexStringToColor(c).color
    this.pad = new Pad(this); this.t = 0; this.go = () => this.scene.start('Play', { ...data, fight: true })
    this.add.rectangle(0, 0, VW, VH, ink(P.t || INK.t)).setOrigin(0)
    this.lines = Array.from({ length: 26 }, () => this.add.rectangle(Math.random() * VW, 34 + Math.random() * 120, 30 + Math.random() * 70, 1, ink(P.g || INK.g)))
    this.add.rectangle(0, 0, VW, 24, ink(INK.k)).setOrigin(0); this.add.rectangle(0, 158, VW, 67, ink(INK.k)).setOrigin(0)
    const a = sprite(this, -70, 158, 'retratos', 'p0', 0).setOrigin(0.5, 1), b = sprite(this, VW + 70, 158, 'retratos', 'p' + n, 0).setOrigin(0.5, 1)
    this.tweens.add({ targets: a, x: 78, duration: 420, ease: 'Back.out' }); this.tweens.add({ targets: b, x: VW - 78, duration: 420, delay: 120, ease: 'Back.out' })
    label(this, VW / 2, 7, `MATCH Nº ${n} DE 7 · ${x.day}`, 'w', { ox: 0.5 })
    const vs = label(this, VW / 2, 92, 'VS', 'y', { ox: 0.5, oy: 0.5, edge: 'k', scale: 8 }).setAlpha(0)
    this.tweens.add({ targets: vs, scale: 4, alpha: 1, delay: 480, duration: 180, ease: 'Quad.in', onComplete: () => { sfx('stamp') } })
    label(this, 12, 164, 'PIOPIO', 'y'); label(this, VW - 12, 164, x.name, 'r', { ox: 1 })
    const q = label(this, VW - 12, 180, `«${x.quote}»`, 'w', { ox: 1 }).setAlpha(0), by = label(this, VW - 12, 192, `—${x.by}`, 'g', { ox: 1 }).setAlpha(0), me = label(this, 12, 206, '«Preferiría no hacerlo.»', 'w').setAlpha(0)
    this.tweens.add({ targets: [q, by], alpha: 1, delay: 900, duration: 120 }); this.tweens.add({ targets: me, alpha: 1, delay: 2100, duration: 120 })
    this.time.delayedCall(900, () => sfx('blip', 1.2)); this.time.delayedCall(2100, () => sfx('blip', 0.7)); this.cameras.main.fadeIn(120, 33, 27, 57); audio.play(n)
  }
  update(_, ms) { this.t += ms; for (const l of this.lines) { l.x -= ms * 0.4; if (l.x < -60) l.x = VW + 60 } const i = this.pad.read(); if (this.t > 4600 || (this.t > 900 && i.hit.ok)) this.go() }
}

// ── result ──
class Result extends Phaser.Scene {
  constructor() { super('Result') }
  create({ n, how }) {
    still(this); this.n = n; const x = EXES[n - 1], planted = how === 'planted', worn = save.puesta
    this.pad = new Pad(this); this.t = 0
    const before = Object.keys(save.done).length
    if (!(save.done[n] === 'planted' && !planted)) save.done[n] = how
    this.last = Object.keys(save.done).length === 7 && (before < 7 || n === 7)
    const how7 = Object.values(save.done), gift = [planted && grant('fantasma'), how7.length === 7 && how7.every(h => h === 'planted') && grant('maceta'), n === 7 && !planted && grant('alreves')].filter(Boolean).pop()
    store()
    this.add.image(0, 0, tex(this, 'fondo' + n, n)).setOrigin(0)
    this.add.rectangle(0, 176, VW, 49, 0x211b39).setOrigin(0)
    sprite(this, 200, 176, 'mesa', 'vela').setOrigin(0.5, 1)
    const e = x.id === 'quesi' ? sprite(this, 223, 162, x.id, 'ride', 0).setOrigin(0.5, 1).setFlipX(true) : sprite(this, 236, 176, x.id, planted ? 'idle' : 'sad', 0).setOrigin(0.5, 1)
    if (!planted) duck(this, 177, 152, { id: worn }).look('happy')
    const pot = sprite(this, 236, 176, 'maceta', 'p' + n, 0).setOrigin(0.5, 1).setVisible(false)
    const stamp = (str, d) => this.time.delayedCall(d, () => { const l = label(this, VW / 2, 52, str, planted ? 'y' : 'w', { ox: 0.5, oy: 0.5, edge: 'k', scale: 6 }).setAngle(-4); this.tweens.add({ targets: l, scale: 2, duration: 160, ease: 'Quad.in', onComplete: () => { sfx('stamp') } }) })
    const quote = (str, d) => this.time.delayedCall(d, () => { label(this, VW / 2, 181, `—${str}`, 'w', { ox: 0.5, max: 60 }); label(this, VW / 2, 193, planted ? x.free : x.note, 'y', { ox: 0.5, max: 62 }); sfx('blip', 1)
      if (gift) { this.tweens.add({ targets: giftCard(this, 106, gift), alpha: { from: 0, to: 1 }, duration: 250 }); sfx('item') }
      label(this, VW / 2, 209, 'seguir (o no)', 'g', { ox: 0.5 }) })
    if (planted) {
      const s = label(this, 200, 110, 'Nadie vino.', 'k', { ox: 0.5, edge: 'w' })
      this.time.delayedCall(1500, () => { s.destroy(); sfx('plant'); e.setVisible(false); pot.setVisible(true).setScale(1, 0.2); this.tweens.add({ targets: pot, scaleY: 1, duration: 420, ease: 'Back.out' }); for (let i = 0; i < 12; i++) { const c = this.add.circle(236, 150, 4 + Math.random() * 5, 0xfff7dc).setStrokeStyle(1, 0x211b39), a = Math.random() * 6.3; this.tweens.add({ targets: c, x: 236 + Math.cos(a) * 34, y: 150 + Math.sin(a) * 26, scale: 0, duration: 520, onComplete: () => c.destroy() }) } })
      stamp('LO DEJASTE PLANTADO', 2300); quote(x.planted, 3000); this.ready = 3200
    } else { stamp(n === 7 ? 'CITA CON VOS' : 'CITA CANCELADA', 500); quote(x.beaten, 1200); this.ready = 1400 }
    this.cameras.main.fadeIn(250, 33, 27, 57)
  }
  update(_, ms) { this.t += ms; if (this.pad.read().hit.ok && this.t > this.ready) { const h = Object.values(save.done); this.scene.start(!this.last ? 'Agenda' : h.every(q => q === 'planted') ? 'Fin' : 'Epilogo', { n: this.n }) } }
}

// ── agenda ──
class Agenda extends Phaser.Scene {
  constructor() { super('Agenda') }
  create({ n = 0, same = false } = {}) {
    still(this); this.n = 0; this.pad = new Pad(this); this.open = save.won ? 7 : Math.min(7, Object.keys(save.done).length + 1); this.sel = clamp(n ? Math.min(n + (save.done[n] && !same ? 1 : 0), this.open) : [1, 2, 3, 4, 5, 6, 7].find(k => !save.done[k]) || 7, 1, 7)
    document.title = 'PICO: siete citas'; audio.play('titulo'); audio.calm(false)
    this.add.rectangle(0, 0, VW, VH, 0x211b39).setOrigin(0); this.add.rectangle(8, 8, VW - 16, VH - 16, 0xfff7dc).setOrigin(0)
    for (let x = 22; x < VW - 16; x += 14) { this.add.rectangle(x, 8, 4, 10, 0x211b39); this.add.rectangle(x, 7, 2, 12, 0x6db8a2) }
    sprite(this, 34, 33, 'cosas', 'app', 0); label(this, 54, 23, 'PICO', 'r', { scale: 2 }); label(this, VW - 20, 24, this.open === 7 && !Object.keys(save.done).length ? 'Otra semana.' : 'Siete matches.', 'k', { ox: 1 }); this.menu = null
    if (save.won) { const t = label(this, VW - 20, 36, 'Empezar de cero', 'r', { ox: 1 }), x = VW - 30 - t.width; icon(this, x, 42, 'otra', 'r'); keycap(this, x - 17, 42, 'up'); this.add.rectangle(VW - 72, 42, 126, 16, 0x34757c, 0.001).setInteractive().on('pointerdown', () => this.ask()) } else label(this, VW - 20, 36, 'Todos esta semana.', 't', { ox: 1 })
    this.add.rectangle(VW / 2 + 2, 33, 46, 18, 0x34757c, 0.001).setInteractive().on('pointerdown', () => this.options()); icon(this, VW / 2 - 8, 33, 'sonido', 't'); keycap(this, VW / 2 + 14, 33, 'pause')
    this.cells = EXES.map((x, i) => {
      const k = i + 1, cx = 44 + i * 52, how = save.done[k], lock = k > this.open
      const r = this.add.rectangle(cx, 104, 50, 92, lock ? 0xabe5c5 : 0xffffff).setStrokeStyle(1, 0x211b39).setInteractive(); r.on('pointerdown', () => { if (lock) return; if (this.sel === k) this.enter(); this.sel = k; this.show() })
      this.add.rectangle(cx, 65, 50, 14, i === 6 ? 0xff4c54 : 0x34757c).setStrokeStyle(1, 0x211b39); label(this, cx, 60, x.day, 'w', { ox: 0.5 })
      if (how === 'planted') sprite(this, cx, 146, 'maceta', 'p' + k, 0).setOrigin(0.5, 1)
      else { const s = this.add.sprite(cx, 146, tex(this, x.id, 0, lock)).setOrigin(0.5, 1); anim(s, x.id, how ? (x.id === 'quesi' ? 'ride' : 'sad') : 'idle'); if (lock) s.anims.stop(); if (x.id === 'quesi') s.setScale(2) }
      if (how) label(this, cx, 79, how === 'planted' ? 'plantado' : 'chau', how === 'planted' ? 't' : 'r', { ox: 0.5 }).setAngle(-6)
      ROPA.filter(g => g.n === k).forEach((g, j) => this.add.image(cx - 8 + j * 16, 154, hanger(this, own(g.id))))
      return r
    })
    this.mark = this.add.rectangle(0, 104, 53, 95).setStrokeStyle(3, 0xffe552); this.info = []
    const w = [...WORD].map((c, j) => save.letters.includes(String(j + 1)) ? this.add.sprite(170 + j * 17, 206, tex(this, 'feriado', 0), j) : this.add.circle(170 + j * 17, 206, 6).setStrokeStyle(1, 0x6db8a2)); this.w = w
    this.add.rectangle(VW - 42, 188, 46, 50, 0xabe5c5).setStrokeStyle(1, 0x211b39); duck(this, VW - 42, 201, { sit: false }); keycap(this, VW - 76, 206, 'down'); this.add.rectangle(VW - 46, 190, 72, 50, 0x34757c, 0.001).setInteractive().on('pointerdown', () => this.dress())
    this.show(); this.cameras.main.fadeIn(200, 33, 27, 57)
  }
  show() {
    const x = EXES[this.sel - 1]; this.mark.x = 44 + (this.sel - 1) * 52; this.info.forEach(o => o.destroy())
    this.info = [label(this, 20, 162, `${x.name}`, 'k'), label(this, 20, 174, x.place, 't'), label(this, 20, 186, x.bio, 'k'), label(this, 38, 200, 'ir', 'r'), icon(this, 28, 206, 'jugar', 'r'), keycap(this, 74, 206, 'ok')].filter(Boolean)
  }
  dress() { sfx('blip', 1.4); this.scene.start('Ropero', { n: this.sel }) }
  enter() { sfx('stamp'); this.scene.start('Play', { n: this.sel }) }
  options() {
    if (this.menu) { this.menu.close(); this.menu = null; return }
    this.menu = new Menu(this, 'OPCIONES', 'Podés dejarlas como están.', [{ icon: 'jugar', text: 'Volver', go: () => this.options() }, ...SOUND.map(q => ({ ...q })), { icon: 'otra', text: 'Empezar de cero', go: () => this.ask() }, { icon: 'corazon', text: 'Ver la historia', go: () => this.scene.start('Intro') }])
  }
  ask() { this.menu?.close(); sfx('msg'); this.menu = startOver(this, () => this.options()) }
  update() { const i = this.pad.read(); if (i.hit.pause) return this.options(); if (this.menu) return this.menu.move(i); if (save.won && i.hit.up) return this.ask(); const d = (i.hit.right ? 1 : 0) - (i.hit.left ? 1 : 0); if (d) { this.sel = clamp(this.sel + d, 1, this.open); sfx('blip', 1 + this.sel * 0.1); this.show() } if (i.hit.down) return this.dress(); if (i.hit.ok && !i.hit.tap) this.enter() }
}

// ── wardrobe ──
const hanger = (sc, on) => canvasTex(sc, 'percha' + on, 11, 7, g => { g.fillStyle = on ? INK.r : INK.g; for (const [x, y, w] of [[5, 0, 2], [5, 2, 1], [4, 3, 3], [2, 4, 2], [7, 4, 2], [1, 5, 1], [9, 5, 1], [0, 6, 11]]) g.fillRect(x, y, w, 1) })
const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
class Ropero extends Phaser.Scene {
  constructor() { super('Ropero') }
  create({ n }) {
    still(this); this.n = 0; this.day = n; this.pad = new Pad(this); this.info = []; this.sel = Math.max(0, ROPA.findIndex(g => g.id === save.puesta)); document.title = 'El ropero de Piopio'
    this.add.rectangle(0, 0, VW, VH, 0x211b39).setOrigin(0); this.add.rectangle(6, 6, 140, VH - 12, 0xfff7dc).setOrigin(0); this.add.rectangle(6, 34, 140, 112, 0xabe5c5).setOrigin(0); this.add.rectangle(6, 142, 140, 4, 0x34757c).setOrigin(0)
    label(this, 14, 10, 'ROPERO', 'k', { scale: 2 }); label(this, 138, 20, `${ROPA.filter(g => own(g.id)).length}/${ROPA.length}`, 'r', { ox: 1 })
    ROPA.forEach((g, i) => {
      const [x, y] = this.at(i), on = own(g.id); this.add.rectangle(x, y, 46, 50, on ? 0xfff7dc : 0x34757c).setInteractive().on('pointerdown', () => this.pick(i)); duck(this, x, y + 12, { sit: false, id: g.id, shade: !on })
    })
    this.mark = this.add.rectangle(0, 0, 47, 51).setStrokeStyle(3, 0xffe552)
    const k = keycap(this, 30, 208, 'pause'); icon(this, k ? 56 : 20, 208, 'agenda', 't'); label(this, k ? 66 : 30, 202, 'volver', 't'); this.add.rectangle(50, 208, 88, 20, 0, 0.001).setInteractive().on('pointerdown', () => this.back())
    this.pick(this.sel, true); this.cameras.main.fadeIn(160, 33, 27, 57)
  }
  at(i) { return [177 + (i % 5) * 49, 32 + Math.floor(i / 5) * 53.5] }
  pick(i, quiet) {
    const g = ROPA[i], on = own(g.id); this.sel = i; this.mark.setPosition(...this.at(i)); this.info.forEach(o => o.destroy()); if (on) { save.puesta = g.id; store() } if (!quiet) sfx(on ? 'item' : 'blip', 0.7)
    const d = duck(this, 76, 116, { scale: 3, id: g.id, shade: !on }); if (on) d.look('happy')
    this.info = [d, label(this, 76, 150, on ? g.name : '¿?', 'k', { ox: 0.5, max: 22 }), label(this, 76, 163, on ? g.joke : g.how || `Anda por algún lugar del ${DIAS[g.n - 1]}.`, 't', { ox: 0.5, max: 21 })]
    if (on && g.power) this.info.push(label(this, 76, 187, save.poder[g.id] ? g.power : 'Poder: ¿?', 'r', { ox: 0.5 }))
  }
  back() { this.scene.start('Agenda', { n: this.day, same: true }) }
  update() {
    const i = this.pad.read().hit, x = (i.right ? 1 : 0) - (i.left ? 1 : 0), y = (i.down ? 1 : 0) - (i.up ? 1 : 0)
    if (i.pause || (i.ok && !i.tap && !y)) return this.back()
    if (x || y) this.pick((this.sel + x + y * 5 + ROPA.length) % ROPA.length)
  }
}

// ── title and endings ──
class Title extends Phaser.Scene {
  constructor() { super('Title') }
  create() {
    still(this); this.n = 0; this.pad = new Pad(this); this.t = 0; document.title = 'Piopio vs. las citas'; audio.play('titulo')
    this.add.image(0, 0, tex(this, 'fondo1', 0)).setOrigin(0); this.add.rectangle(0, 184, VW, 41, 0x211b39).setOrigin(0); this.add.rectangle(0, 184, VW, 3, 0xffe552).setOrigin(0)
    this.add.image(VW / 2, 12, tex(this, 'logo')).setOrigin(0.5, 0)
    label(this, VW / 2, 104, 'Siete matches. Un solo pato.', 'k', { ox: 0.5, edge: 'w' })
    this.eyes = duck(this, 200, 168, { scale: 2 }).eyes
    this.msg = label(this, VW / 2, 194, COARSE ? 'Tocá la pantalla' : 'Apretá una tecla', 'w', { ox: 0.5 }); this.sub = label(this, VW / 2, 207, '(o preferí no hacerlo)', 'g', { ox: 0.5 }); this.menu = null
    this.add.rectangle(VW - 34, 205, 64, 30, 0x34757c, 0.001).setInteractive().on('pointerdown', () => { this.skip = true; this.options() }); icon(this, VW - 50, 206, 'sonido', 'g'); keycap(this, VW - 26, 206, 'pause')
    this.cameras.main.fadeIn(300, 33, 27, 57)
  }
  update(_, ms) {
    this.t += ms; anim(this.eyes, 'eyes', this.t % 2900 < 130 ? 'blink' : 'dot'); this.msg.setAlpha(0.75 + Math.cos(this.t / 320) * 0.25)
    if (this.t > 12000 && !this.a) { this.a = 1; this.sub.destroy(); this.sub = label(this, VW / 2, 207, 'Vas bien.', 'g', { ox: 0.5 }) }
    if (this.t > 22000 && this.a === 1) { this.a = 2; this.sub.destroy(); this.sub = label(this, VW / 2, 207, 'Un poco más. O un poco menos.', 'g', { ox: 0.5 }) }
    if (this.t > 33000) { this.a = 0; return this.scene.start('Fin', { zero: true }) }
    const i = this.pad.read()
    if (i.hit.pause) return this.options()
    if (this.menu) { this.t = 1000; return this.menu.move(i) }
    if (this.skip) { this.skip = false; return }
    if (this.t > 350 && Object.values(i.hit).some(Boolean)) { this.a = 0; sfx('no'); this.scene.start(save.intro ? 'Agenda' : 'Intro', {}) }
  }
  options() { if (this.menu) { this.menu.close(); this.menu = null; this.skip = true; return } this.menu = new Menu(this, 'OPCIONES', 'Podés dejarlas como están.', [{ icon: 'jugar', text: 'Volver', go: () => this.options() }, ...SOUND.map(q => ({ ...q })), ...(save.won || Object.keys(save.done).length ? [{ icon: 'otra', text: 'Empezar de cero', go: () => { this.menu.close(); sfx('msg'); this.menu = startOver(this, () => this.options()) } }] : [])]) }
}
class Fin extends Phaser.Scene {
  constructor() { super('Fin') }
  create({ zero, seated } = {}) {
    still(this); this.n = 0; this.pad = new Pad(this); this.t = 0; this.a = 0; audio.play('titulo'); audio.calm(false)
    const how = Object.values(save.done), pots = how.filter(h => h === 'planted').length, garden = zero || pots === 7
    this.add.image(0, 0, tex(this, garden ? 'fin_jardin' : 'fin_banco')).setOrigin(0)
    const [t, l] = zero ? ['FINAL 0', 'No jugaste. Ganaste igual. Nadie lo entendió mejor que vos.']
      : pots === 7 ? ['FINAL PERFECTO', `Siete citas, siete plantones. Dijiste NO ${save.said} veces y no hacía falta ninguna.`]
      : pots ? ['FINAL RAZONABLE', `${7 - pots} citas canceladas, ${pots} en maceta. El que quería todo se sentó al lado tuyo.`]
      : ['FINAL TRABAJADOR', `Dijiste NO ${save.said} veces. Para no querer nada, trabajaste un montón.`]
    const strip = [this.add.rectangle(0, 178, VW, 47, 0x211b39).setOrigin(0), label(this, VW / 2, 182, t, 'y', { ox: 0.5 }), label(this, VW / 2, 194, l, 'w', { ox: 0.5, max: 62 })]
    this.tweens.add({ targets: strip, y: '+=50', delay: 8000, duration: 900, ease: 'Quad.in' })
    if (save.letters.length === 7) [...WORD].forEach((c, j) => this.add.sprite(146 + j * 18, 14, tex(this, 'feriado', 0), j))
    const gift = !zero && grant('cisne'); if (!zero) save.won = 1; store(); if (gift) this.tweens.add({ targets: giftCard(this, 156, gift), y: '+=90', delay: 8000, duration: 900, ease: 'Quad.in' })
    document.title = t.toLowerCase(); sfx('win'); if (!seated) this.cameras.main.fadeIn(900, 33, 27, 57)
  }
  update(_, ms) { this.t += ms; if (this.pad.read().hit.ok && this.t > 2500) { if (Object.keys(save.done).length === 7) { save = { ...save, done: {}, said: 0 }; store() } this.scene.start('Title') } }
}

// ── boot ──
export async function boot(progress) {
  const manifest = await fetch('art/clips.json')
  if (!manifest.ok) throw new Error('falta art/clips.json')
  clips = await manifest.json()
  fontChars = clips._font.chars
  let loaded = 1
  const total = clips._files.length + 2
  progress(loaded / total)
  await Promise.all(clips._files.map(async n => {
    images[n] = await img(`art/${n}.png`)
    progress(++loaded / total)
  }))
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', width: VW * S, height: VH * S, pixelArt: true, roundPixels: false, backgroundColor: INK.k, banner: false, audio: { noAudio: true },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, physics: { default: 'arcade', arcade: { gravity: { y: 900 }, fixedStep: false, customUpdate: true } }, scene: [Title, Intro, Agenda, Ropero, Play, Versus, Result, Epilogo, Fin],
  })
  for (const b of document.querySelectorAll('button[data-k]')) { const c = document.createElement('canvas'), u = clips.ui; c.width = c.height = u.w; c.getContext('2d').drawImage(images.ui, -u.names.indexOf(b.dataset.i) * u.w, 0); b.prepend(c) }
  window.piopio = { game, save: () => save, trabajar: () => 'Preferiría no hacerlo.' }
  console.log('%c Preferiría no tener errores. ', 'background:#ffe552;color:#211b39;font:700 14px monospace', '\nProbá piopio.trabajar()')
  let was; document.addEventListener('visibilitychange', () => { if (document.hidden) { was = document.title; document.title = 'Bien. Andate nomás.' } else document.title = was })
  await new Promise(resolve => {
    const ready = () => {
      if (!game.scene.isActive('Title')) return
      game.events.off('postrender', ready)
      resolve()
    }
    game.events.on('postrender', ready)
  })
  progress(1)
}
