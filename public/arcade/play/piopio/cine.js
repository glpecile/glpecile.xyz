// The two animated stories: how the week starts and how it ends.
// Each story is a generator: yield the milliseconds to wait.
import { EXES } from './exes.js'
import { VW, VH, INK, PLACES, clips, still, sprite, anim, tex, label, balloon, duck, icon, keycap, Pad, heard } from './game.js'
import * as audio from './audio.js'
const { sfx } = audio
const ink = c => parseInt(c.slice(1), 16)

class Cine extends Phaser.Scene {
  create(data = {}) {
    still(this); this.n = 0; this.pad = new Pad(this); this.t = 0; this.wait = 0; this.birds = {}; this.left = false; this.data0 = data
    audio.play('titulo'); audio.calm(false)
    this.gen = this.story()
    const k = keycap(this, VW - 24, 13, 'ok')
    this.add.rectangle(VW - (k ? 33 : 18), 13, k ? 62 : 24, 20, 0x211b39, 0.7).setInteractive().setDepth(99); for (const o of [icon(this, VW - (k ? 54 : 18), 13, 'saltear', 'w'), k]) o?.setDepth(100)
    this.cameras.main.fadeIn(500, 33, 27, 57)
  }
  update(_, ms) {
    if (this.left) return
    const dt = Math.min(ms, 50); this.t += dt; this.wait -= dt
    const i = this.pad.read(); if (this.t > 500 && (i.hit.ok || i.hit.pause)) return this.leave()
    while (this.wait <= 0) { const v = this.gen.next(); if (v.done) return this.leave(); this.wait += v.value }
  }
  leave() { this.left = true; this.exit() }
  to(targets, props, duration = 400, ease = 'Sine.inOut') { return this.tweens.add({ targets, duration, ease, ...props }) }
  caption(text) {
    const old = this.cap; if (old) this.to(old, { alpha: 0, onComplete: () => old.destroy() }, 200)
    this.cap = text ? label(this, 14, 10, text, 'w', { edge: 'k' }).setDepth(90).setAlpha(0) : null; if (text) this.to(this.cap, { alpha: 1 }, 250)
  }
  say(x, y, text, ms, style) {
    const b = this.add.image(x, y, balloon(this, text, { tail: 1, ...style })).setOrigin(0.5, 1).setDepth(60).setScale(0.6); sfx('blip', style?.pitch || 1)
    this.to(b, { scale: 1 }, 140, 'Back.out'); this.time.delayedCall(ms, () => b.destroy()); return b
  }
  // ── the bench, seen from behind ──
  bench() { this.sky = this.add.image(0, 0, tex(this, 'escena_banco', 0)).setOrigin(0) }
  light(place, ms) { const old = this.sky, s = this.sky = this.add.image(0, 0, tex(this, 'escena_banco', place)).setOrigin(0).setAlpha(0).setDepth(1); this.to(s, { alpha: 1, onComplete: () => { s.setDepth(0); old.destroy() } }, ms, 'Linear') }
  bird(seat, clip) {
    const [x, y] = clips.espaldas['seat_' + seat]
    if (!this.birds[seat]) this.birds[seat] = sprite(this, x, y, 'espaldas', clip, 0).setOrigin(0).setDepth(10)
    return anim(this.birds[seat], 'espaldas', clip)
  }
  gone(seat) { this.birds[seat]?.destroy(); delete this.birds[seat] }
  heart(x, y, clip = 'corazon') { const h = sprite(this, x, y, 'cosas', clip, 0).setDepth(50); this.to(h, { y: y - 34, alpha: { from: 1, to: 0 } }, 1500, 'Quad.in'); return h }
  // Paloma flies between two points, always facing where she goes.
  fly(x0, y0, x1, y1, ms, done) {
    const p = sprite(this, x0, y0, 'paloma', 'vuela', 0).setDepth(30).setFlipX(x1 > x0)
    for (let i = 0; i < ms / 200; i++) this.time.delayedCall(i * 200, () => sfx('flap'))
    this.to(p, { x: x1, onComplete: () => { p.destroy(); done?.() } }, ms, 'Sine.in'); this.to(p, { y: y1 }, ms, 'Sine.out')
  }
}
const L = [154, 74], R = [246, 74]

export class Intro extends Cine {
  constructor() { super('Intro') }
  exit() { heard(); audio.calm(false); this.cameras.main.fadeOut(260, 33, 27, 57); this.time.delayedCall(280, () => this.scene.start('Agenda', {})) }
  *story() {
    document.title = 'Piopio y Paloma'
    this.bench(); this.bird('left', 'pio'); this.bird('right', 'pal'); yield 900
    this.heart(200, 80); yield 1300
    this.bird('right', 'pal_mira'); yield 350
    this.bird('right', 'pal_habla'); this.say(...R, 'Voy al kiosco.', 1500, { pitch: 1.6 }); yield 1500
    this.bird('right', 'pal_mira'); this.bird('left', 'pio_mira'); yield 250
    this.bird('left', 'pio_habla'); this.say(...L, '¿Me traés un alfajor?', 1500); yield 1500
    this.bird('left', 'pio_mira'); this.bird('right', 'pal_habla'); this.say(...R, 'Ya vuelvo.', 1100, { pitch: 1.6 }); yield 1100
    this.gone('right'); this.fly(246, 112, 440, -30, 1300); sfx('splash'); yield 500
    const f = sprite(this, 262, 84, 'cosas', 'pluma', 0).setDepth(30); this.to(f, { y: 150 }, 3600, 'Linear'); this.to(f, { x: 286, yoyo: true, repeat: 2 }, 600); yield 1300
    this.bird('left', 'pio'); this.caption('Cinco minutos después.'); audio.calm(true); yield 1500
    this.light('noche', 900); this.caption('Cinco horas después.'); yield 1700
    this.light(0, 700); this.bird('left', 'pio_solo'); this.caption('El martes.'); f.destroy(); yield 1500
    this.light('noche', 500); yield 650; this.light(7, 500); yield 650
    this.light('noche', 500); this.bird('left', 'pio_viejo'); yield 650; this.light(6, 700); this.caption('El otro martes.'); yield 1500
    this.heart(156, 70, 'roto'); sfx('plant'); yield 1500
    yield* this.phone(); yield* this.week()
  }
  // ── the app ──
  *phone() {
    const room = this.add.image(0, 0, tex(this, 'escena_cuarto', 0)).setOrigin(0).setDepth(70).setAlpha(0); this.to(room, { alpha: 1 }, 600, 'Linear'); this.caption(null); yield 1100
    const c = this.phoneBox = this.add.container(268, VH + 130).setDepth(80), put = o => { c.add(o); return o }
    const box = (x, y, w, h, color) => put(this.add.rectangle(x, y, w, h, ink(color)))
    box(0, 0, 132, 204, INK.g); box(0, 0, 130, 202, INK.k); const screen = box(0, 0, 122, 190, INK.r); box(0, -98, 30, 3, INK.t)
    const logo = [put(sprite(this, 0, -26, 'cosas', 'app', 0).setScale(2)), put(label(this, 0, 14, 'PICO', 'w', { ox: 0.5, scale: 2 })), put(label(this, 0, 42, 'Nunca más solo.\nO sí.', 'w', { ox: 0.5 }))]
    sfx('msg'); this.to(c, { y: 112 }, 520, 'Back.out'); audio.calm(false); yield 2500
    logo.forEach(o => o.destroy()); screen.setFillStyle(ink(INK.w)); put(label(this, 0, -90, 'PICO', 'r', { ox: 0.5 }))
    for (let k = 1; k <= 7; k++) {
      const x = EXES[k - 1], last = k === 7, card = this.add.container(0, 0); c.add(card)
      const add = o => { card.add(o); return o }
      add(this.add.rectangle(0, 8, 116, 172, ink(INK.w)).setStrokeStyle(1, ink(INK.k))); add(this.add.rectangle(0, -20, 114, 114, ink(PLACES[k].s || INK.s)))
      add(anim(this.add.sprite(0, -19, tex(this, 'retratos', 0, last)), 'retratos', 'p' + k)); add(label(this, 0, 40, last ? '¿?' : x.name, 'k', { ox: 0.5 })); add(label(this, 0, 53, x.bio, 't', { ox: 0.5, max: 18 }))
      card.setScale(0.9).setAlpha(0); this.to(card, { scale: 1, alpha: 1 }, 130); yield k === 1 ? 1500 : last ? 2000 : 900
      const m = add(label(this, 0, -22, 'MATCH', 'y', { ox: 0.5, oy: 0.5, edge: 'k', scale: 4 }).setAngle(-12)); this.to(m, { scale: 2 }, 130, 'Quad.in'); sfx('pop'); yield last ? 900 : 380
      this.to(card, { x: 190, angle: 14, alpha: 0, onComplete: () => card.destroy() }, 260, 'Quad.in'); sfx('blip', 1 + k * 0.1); yield 170
    }
    this.room = room; put(label(this, 0, -20, '7 citas', 'k', { ox: 0.5, scale: 2 })); put(label(this, 0, 8, 'para esta semana', 't', { ox: 0.5 })); sfx('win'); yield 1500
  }
  // ── what he expects from the week ──
  *week() {
    const talk = ['Yo vine. Yo vi. Yo, yo, yo.', '¿Pedimos? ¿O no pedimos?', 'Pregunta 38 de 40.', 'Shhh. Así estás precioso.', '¿La foto? Es mía. Del 2009.', 'Listo. Pasaron tus 20 minutos.'], look = ['dot', 'dot', 'blink', 'wide', 'wide', 'blink'], power = [3, 3, 2, 2, 1, 0]
    let before = null; this.caption('Piopio se imagina la semana.'); yield 900
    for (let k = 1; k <= 6; k++) {
      const x = EXES[k - 1], c = this.add.container(VW, 0).setDepth(85), put = o => { c.add(o); return o }
      put(this.add.image(0, 0, tex(this, 'fondo' + k, k)).setOrigin(0)); put(this.add.rectangle(0, 192, VW, 33, ink(INK.k)).setOrigin(0)); put(this.add.rectangle(0, 192, VW, 3, ink(INK.y)).setOrigin(0))
      put(sprite(this, 278, 192, x.id, 'idle', 0).setOrigin(0.5, 1).setScale(2)); put(sprite(this, 192, 192, 'mesa', 'vela', 0).setOrigin(0.5, 1).setScale(2)); const d = duck(this, 146, 144, { scale: 2, id: 'natural' }); d.all.forEach(put); d.look(look[k - 1])
      for (let j = 0; j < 3; j++) put(sprite(this, 130 + j * 16, 106, 'props', 'bateria', 0).setAlpha(j < power[k - 1] ? 1 : 0.25))
      const b = put(this.add.image(264, x.id === 'garza' ? 70 : 92, balloon(this, talk[k - 1], { tail: 1, max: 18 })).setOrigin(0.5, 1).setScale(0.5))
      this.to(c, { x: 0 }, 260, 'Quad.out'); if (before) { const q = before; this.to(q, { x: -VW, onComplete: () => q.destroy() }, 260, 'Quad.out') } else this.caption(null)
      before = c; sfx('flap'); yield 200; this.to(b, { scale: 1 }, 160, 'Back.out'); sfx('blip', 1.7 - k * 0.15); yield 1350
    }
    this.phoneBox.destroy(); this.to(before, { alpha: 0 }, 500, 'Linear'); audio.calm(true); yield 800
    this.say(86, 92, 'Preferiría no hacerlo.', 1900).setDepth(95); yield 2000
    this.say(86, 92, 'Pero ya puse que sí.', 1700).setDepth(95); yield 1700
  }
}

export class Epilogo extends Cine {
  constructor() { super('Epilogo') }
  exit() { this.scene.start('Fin', { seated: true }) }
  *story() {
    document.title = 'Domingo a la tarde'
    this.bench(); this.bird('left', 'pio'); this.caption('Domingo a la tarde.'); yield 2200
    this.fly(430, -10, 246, 112, 1000); yield 1000
    this.bird('right', 'pal_mira'); this.caption(null); yield 500
    this.bird('left', 'pio_mira'); this.bird('right', 'pal_habla'); this.say(...R, '¡Volví! Había cola en el kiosco.', 2300, { pitch: 1.6, max: 18 }); yield 2300
    this.bird('right', 'pal_mira'); yield 700
    this.bird('left', 'pio_habla'); sfx('no'); this.say(...L, 'Preferiría no.', 1700); yield 1500
    this.bird('left', 'pio_mira'); yield 700
    this.gone('right'); this.fly(246, 112, 440, -30, 1200); yield 1300
    this.bird('left', 'pio'); audio.calm(true); yield 1500
    const o = this.bird('right', 'oip_mira'), x = o.x; o.x = x + 150; this.to(o, { x }, 900, 'Quad.out'); for (let i = 0; i < 4; i++) this.time.delayedCall(i * 190, () => sfx('step')); yield 1300
    this.say(...R, '¿Hay lugar?', 1600, { pitch: 1.2 }); yield 1300
    this.bird('left', 'pio_mira'); yield 900
    this.bird('left', 'pio_habla'); this.say(...L, 'Siempre hubo.', 1900); yield 1900
    audio.calm(false); this.bird('left', 'pio'); this.bird('right', 'oip'); this.heart(200, 80); sfx('charge'); yield 1700
    const p = sprite(this, 200, 138, 'cosas', 'celular', 0).setDepth(20); sfx('msg'); this.to(p, { x: 203, yoyo: true, repeat: 5 }, 50); this.say(200, 126, 'PICO: ¡tenés 1 match nuevo!', 1700, { max: 30, fill: 'r', ink: 'w' }); yield 1900
    p.setDepth(5); this.to(p, { x: 336, angle: 400 }, 800, 'Linear'); this.to(p, { y: 40 }, 340, 'Quad.out'); this.time.delayedCall(340, () => this.to(p, { y: 122 }, 460, 'Quad.in')); sfx('no'); yield 800
    p.destroy(); sprite(this, 336, 118, 'cosas', 'gota', 0).setDepth(5).once('animationcomplete', (a, f, s) => s.destroy()); sfx('splash'); yield 1700
  }
}
