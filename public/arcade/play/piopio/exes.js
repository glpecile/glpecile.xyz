// The seven dates. Each fight is a generator: yield ms to wait, or yield fn(dt) to wait until it returns true.
const rnd = a => a[Math.floor(Math.random() * a.length)]

function* cesar(f) {
  const e = f.ex
  for (;;) {
    f.say('¡VINE!'); f.anim('attack'); yield 550
    f.anim('move')
    yield f.moveTo(e.x > 200 ? 56 : 344, 150 * f.rage)
    f.anim('idle'); yield 450
    for (let i = 0; i < 2; i++) { f.say('¡VI!'); f.anim('attack'); yield 320; f.aim('VI', 95 * f.rage); yield 480 }
    f.say('¡VENCÍ!'); f.anim('attack'); f.hop(-270); yield 380
    for (const a of [-0.35, 0, 0.35]) f.aim('VENCÍ', 105 * f.rage, a)
    f.anim('idle'); yield 1500 / f.rage
  }
}

function* hamlet(f) {
  const e = f.ex
  for (;;) {
    f.say('No ser…'); e.ghost = true; yield 600
    e.x = rnd([60, 200, 340].filter(x => Math.abs(x - e.x) > 40 && Math.abs(x - f.hero.x) > 50)); yield 450
    e.ghost = false; f.say('Ser.')
    for (let i = 0; i < 3; i++) {
      f.anim('attack'); yield 360
      f.aim(Math.random() < 0.35 ? 'NO SER' : 'SER', 92 * f.rage); yield 420 / f.rage
    }
    f.anim('idle'); yield 1000 / f.rage
  }
}

function* descartes(f) {
  const e = f.ex
  for (;;) {
    f.say('Pienso…'); f.anim('attack')
    const n = f.rage > 1 ? 6 : 4, words = []
    for (let i = 0; i < n; i++) { words.push(f.word('PIENSO', 50 + (300 / (n - 1)) * i, 48 + (i % 2) * 24, 0, 0, { hold: true })); yield 170 }
    f.say('…luego…'); yield 800
    for (const w of words) { if (w.dead || w.team) continue; f.rename(w, 'EXISTO'); f.launch(w, 125 * f.rage); yield 230 }
    f.anim('move'); yield f.moveTo(e.x > 200 ? 60 : 340, 110)
    f.say('¡Truco!'); f.anim('attack'); yield 420
    f.word('QUIERO', e.x, f.floor - 8, f.toHero() * 110 * f.rage, 0); yield 500
    f.anim('idle'); yield 900 / f.rage
  }
}

function* poeta(f) {
  const e = f.ex, verses = ['Me gustas cuando callas…', '…porque estás como ausente…', '…distante y dolorosa…']
  let n = 0
  for (;;) {
    e.ghost = true; f.anim('move'); e.fly = 100
    yield f.moveTo(rnd([90, 200, 310]), 90)
    f.say(verses[n++ % 3], 3200); f.shushed = false; f.reciting = true; f.anim('attack')
    yield 3200
    f.reciting = false
    if (f.shushed) {
      f.say('¡Interrumpís!')
      for (let i = 0; i < 4; i++) { f.aim('CALLAS', 105 * f.rage); yield 380 }
      continue
    }
    f.say('Qué lindo silencio.', 2600); e.fly = 0; f.anim('idle'); yield 500
    e.ghost = false; yield 2600
    for (const a of [-0.3, 0.3]) f.aim('CALLAS', 95 * f.rage, a)
    yield 400
  }
}

function* bagre(f) {
  const e = f.ex, lies = ['LADRAN', 'SANCHO', 'ELEMENTAL', 'TÓCALA']
  for (;;) {
    e.ghost = true; f.clearDecoys(); yield 450
    const spots = [60, 200, 340].sort(() => Math.random() - 0.5).sort((a, b) => (Math.abs(a - f.hero.x) < 50) - (Math.abs(b - f.hero.x) < 50))
    e.x = spots[0]; f.decoy(spots[1]); f.decoy(spots[2]); e.ghost = false
    f.say(rnd(['«Soy yo.» —Yo', '«Es aquel.» —Platón', '«Confiá.» —Maquiavelo']))
    for (let i = 0; i < 3; i++) {
      yield 700 / f.rage
      f.anim('attack')
      for (const s of [e, ...f.decoys]) f.aimFrom(s, rnd(lies), 78 * f.rage)
      yield 500; f.anim('idle')
    }
    yield 900
  }
}

function* garza(f) {
  const e = f.ex
  let turn = 47
  for (;;) {
    f.say(`¡Turno ${turn++}!`); f.anim('attack'); yield 500
    for (let i = 0; i < (f.rage > 1 ? 7 : 5); i++) { f.word('ORO', Math.max(20, Math.min(380, f.hero.x + (Math.random() - 0.5) * 120)), 18, 0, 70 * f.rage, { warn: 0.45 }); yield 330 }
    f.anim('idle'); yield 500
    f.say('¡Es para AYER!'); f.urgent(5500)
    for (let i = 0; i < 3; i++) { f.anim('attack'); yield 600; f.aim('YA', 125 * f.rage); yield 900 }
    f.anim('idle'); yield f.moveTo(e.x > 200 ? 50 : 350, 70); yield 700
  }
}

function* quesi(f) {
  const lines = ['¡Sí!', '¡Dale!', '¡Sumo!', '¡Me prendo!', '¡Otra!', '¡Vamos!', '¡Obvio!']
  for (;;) { f.say(rnd(lines), 900); yield 2100 }
}

export const EXES = [
  {
    bio: 'Hablo de mí en tercera persona. César también.', note: 'Habló dos horas. No me preguntó nada.', free: 'No fui. No pasó nada. Qué lindo.',
    id: 'cesar', name: 'CÉSAR CON POLLO', day: 'LUN', place: 'Parrilla El Rubicón', hp: 16, fight: cesar,
    quote: 'Vine, vi, vencí.', by: 'Julio César, 47 a. C.', hint: 'Su cita vuela. Tirale un NO.',
    chat: ['Vine.', 'Vi.', 'Vi que no estabas.', 'Pedí rabas. La suerte está echada.', '¿Vos también, Piopio?', 'Se enfrió la provoleta. Cayó el Imperio.'],
    planted: 'Vine, vi, eché raíces.', beaten: 'Vine, vi… y me volví.',
  },
  {
    bio: 'Busco algo serio. O no. No sé.', note: 'No sabía lo que quería. Yo tampoco.', free: 'No fui. Comí fideos en la cama.',
    id: 'hamlet', name: 'HÁMLET', day: 'MAR', place: 'Teatro de revista, fila 3', hp: 18, fight: hamlet,
    quote: 'Ser o no ser.', by: 'Shakespeare, Hamlet', hint: 'Ojo: negar un NO SER es un sí.',
    chat: ['¿Venir o no venir?', 'Digo: ¿venís o no venís?', 'Yo vine. Creo.', 'Saqué dos entradas. O una. O dos.', 'Algo huele a podrido. Es el maní.', 'Morir, dormir… Pido un taxi. O no.'],
    planted: 'Ser o no ser: soy un girasol.', beaten: 'No ser. Listo. Qué alivio.',
  },
  {
    bio: 'Primero, cuarenta preguntas. Después vemos.', note: 'Me explicó cómo soy. Le erró.', free: 'No fui. Miré el techo. Buen techo.',
    id: 'descartes', name: 'DESCARTES', day: 'MIÉ', place: 'Club de truco El Método', hp: 22, fight: descartes,
    quote: 'Pienso, luego existo.', by: 'Descartes, 1637', hint: 'Primero piensa. Luego, sentate.',
    chat: ['Pienso, luego llego.', 'Dudo que estés viniendo.', 'Dudo de todo. De vos, más.', 'Repartí. Juego al truco solo. Me mentí y me creí.', 'Si nadie viene, ¿existe la cita?', 'Me canté envido a mí mismo. No quise.'],
    planted: 'Pienso, luego broto.', beaten: 'Pienso, luego me voy.',
  },
  {
    bio: 'Busco musa. Preferentemente muda.', note: 'Me quería callado. Me cansé de callarme.', free: 'No fui. El silencio salió gratis.',
    id: 'poeta', name: 'EL POETA', day: 'JUE', place: 'Terraza con tanque de agua', hp: 14, fight: poeta,
    quote: 'Me gustas cuando callas.', by: 'Neruda, Poema 15', hint: 'Dice que le gustás callado. Probá.',
    chat: ['Me gustas cuando callas.', 'Igual podrías contestar.', 'Te escribí un verso.', 'Te escribí cuarenta.', 'Estás como ausente. Ausente posta.', 'Puedo escribir los mensajes más tristes esta noche.'],
    planted: 'Me gustas cuando riegas.', beaten: 'Me gustas cuando… ¿te vas? Te vas.',
  },
  {
    bio: 'La foto es mía. De otra época. De otro pez.', note: 'No era el de la foto. Yo en la mía tampoco.', free: 'No fui. Igual él tampoco era él.',
    id: 'bagre', name: 'EL BAGRE', day: 'VIE', place: 'Pescadería y copas Lo de Nadie', hp: 18, fight: bagre,
    quote: 'Ladran, Sancho.', by: 'Cervantes (mentira)', hint: 'Dos son falsos. El real hace burbujas.',
    chat: ['«Ya llegué.» —Einstein', '«La foto es de este año.» —Sócrates', '«Mido 1,85.» —Napoleón', '«El que espera, desespera.» —Yo, recién', '«No estoy llorando.» —Cervantes', '«Esto no lo dijo nadie.» —Nadie'],
    planted: '«Soy un alga.» —Un alga. Por fin, una cita textual.', beaten: '«Perdón.» —Yo. Esta es de verdad.',
  },
  {
    bio: 'Tengo un hueco el 14, de 19:00 a 19:20.', note: 'Me dio turno. Yo quería una tarde.', free: 'No fui. Perdí el turno y gané la tarde.',
    id: 'garza', name: 'LA GARZA', day: 'SÁB', place: 'Mesa de Entradas, piso 4', hp: 26, fight: garza,
    quote: 'El tiempo es oro.', by: 'Franklin, 1748', hint: 'Lo Urgente no ve a quien está sentado.',
    chat: ['Su cita es a las 9:00. Sea puntual.', '9:01. Se registra demora.', 'El tiempo es oro. Me debe 4 gramos.', '¿Turno 47? ¿Turno 47?', '¿Trajo fotocopia del DNI? No trajo nada. No vino.', 'Para no venir hay que sacar cita previa.'],
    planted: 'El tiempo es abono.', beaten: 'El tiempo es… ¿mío? Cierro la ventanilla.',
  },
  {
    bio: 'A 0 metros de vos.', note: 'Con este me quedo. Resulta que soy yo.', free: 'No fui. Estaba conmigo igual.',
    id: 'quesi', name: 'OIPOIP', day: 'DOM', place: 'Gimnasio 24 h, 6 a. m.', hp: 99, fight: quesi,
    quote: 'Preferiría hacerlo.', by: 'Piopio al revés', hint: 'A este no se le gana haciendo.',
    chat: ['¡Hola! ¡Sí! ¡Llegué ayer!', '¡Preferiría hacerlo! ¡Todo!', '¡Te espero corriendo una maratón!', '¡Armé un grupo! ¡Somos vos y yo!', '¿Nunca te cansás de decir que no?', 'Yo estoy cansado. Sí. Muy.'],
    planted: 'Sí… quiero… una siesta.', beaten: '¿Me puedo sentar? Sí.',
  },
]

export const PASS = ['yo tampoco', 'ni ahí', 'paso', 'hay paro', 'otro día', 'me cebo un mate', 'estoy en ojotas', 'está fresco', 'te aviso']

// 25x14 rooms, same chars as the levels.
const room = rows => rows.trim().split('\n').map(r => r.padEnd(25, '.'))
const base = mid => room(`
.........................
.........................
.........................
.........................
.........................
.........................
.........................
${mid}
#########################
#########################`)
export const ROOMS = [
  base(`.........................
.........................
....===...........===....
.........................
.........................`),
  base(`.........===.............
.........................
...===.............===...
.........................
.........................`),
  base(`.........................
.........................
...====...........====...
.........................
.........................`),
  base(`.........................
.........=======.........
.........................
...===.............===...
.........................`),
  base(`.........................
.........................
....====.........====....
.........................
.........................`),
  base(`.........................
..........=====..........
.........................
...===.............===...
.........................`),
  base(`.........................
.........................
.....===.........===.....
.........................
.........................`),
]
