// Melodies by hand, one bar per line. Bass, harmony and drums come from the chords and a groove.
const N = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const TYPE = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 10], m7: [0, 3, 10], M7: [0, 4, 11] }
const chord = c => { const [, r, t] = c.match(/^([A-G]#?)(.*)$/), k = N.indexOf(r); return TYPE[t].map(i => k + i) }
const at = (pc, lo) => { let m = pc % 12; while (m < lo) m += 12; return N[m % 12] + (Math.floor(m / 12) - 1) }
// Groove tokens: r root, f fifth, o octave, t third for the bass. 0, 1, 2 chord notes for the harmony.
const part = (chords, groove, lo, pick) => chords.map((c, i) => groove[i % groove.length].split(' ').map(t => { const [k, n] = t.split(':'); return `${k === '-' ? '-' : pick(chord(c), k, lo)}:${n}` }).join(' ')).join('\n')
const bass = (c, k, lo) => { const r = at(c[0], lo); if (k === 'r') return r; if (k === 'o') return at(c[0], lo + 12); return at(k === 'f' ? c[0] + 7 : c[1], lo + (k === 'f' ? 5 : 3)) }
const harm = (c, k, lo) => at(c[+k], lo)
const song = (bpm, chords, b, h, d, lead) => { const cs = chords.split(' '); return { bpm, lead, bass: part(cs, b, 33, bass), harm: part(cs, h, 55, harm), drum: cs.map((_, i) => d[i % d.length]).join('\n') } }

export default {
  titulo: song(84, 'CM7 Am7 Dm7 G7 Em7 A7 Dm7 G7', ['r:3 r:1 f:4 r:3 r:1 f:4'], ['-:2 1:2 2:3 1:3 -:2 2:4'], ['k:3 h:1 s:2 h:2 k:2 h:1 k:1 s:2 h:2'], `
    E5:3 G5:3 B5:4 A5:2 G5:4
    E5:6 -:2 C5:2 D5:2 E5:4
    F5:3 A5:3 C6:4 B5:2 A5:4
    G5:8 -:4 F5:2 G5:2
    E5:3 G5:3 B5:4 D6:2 B5:4
    C#6:6 -:2 A5:2 G5:2 E5:4
    F5:3 E5:3 D5:4 F5:2 A5:4
    G5:4 F5:2 D5:2 B4:4 -:4`),
  1: song(116, 'Am G F E Am G F E', ['r:4 f:2 f:2 r:4 f:4'], ['-:2 1:1 1:1 2:2 1:2 -:2 1:2 2:4'], ['k:4 s:1 s:1 s:2 k:4 s:4', 'k:4 s:1 s:1 s:2 k:2 s:2 s:2 s:2'], `
    A5:2 A5:1 B5:1 C6:4 B5:2 A5:2 E5:4
    G5:2 G5:1 A5:1 B5:4 A5:2 G5:2 D5:4
    F5:2 F5:1 G5:1 A5:4 G5:2 F5:2 C5:4
    E5:2 F5:2 G#5:2 F5:2 E5:4 -:4
    A5:2 C6:2 E6:4 D6:2 C6:2 B5:4
    B5:2 D6:2 D6:4 C6:2 B5:2 G5:4
    A5:2 C6:2 C6:4 B5:2 A5:2 F5:4
    G#5:3 F5:1 E5:4 E5:1 F5:1 G#5:1 B5:1 E5:4`),
  2: song(108, 'Dm A7 Dm Gm D G A7 D', ['r:4 t:4 f:4 r:4', 'r:4 f:4 t:4 f:4'], ['0:2 1:2 2:2 1:2 0:2 1:2 2:2 1:2'], ['h:4 h:2 h:2 h:4 h:4', 'k:4 h:4 s:4 h:4'], `
    D5:2 E5:2 F5:2 G5:2 A5:4 F5:4
    E5:2 C#5:2 A4:2 C#5:2 E5:4 -:4
    F5:2 G5:2 A5:2 A#5:2 A5:4 D6:4
    A#5:2 A5:2 G5:2 F5:2 G5:4 -:4
    F#5:2 G5:2 A5:2 B5:2 A5:4 F#5:4
    G5:2 F#5:2 E5:2 D5:2 B4:4 -:4
    C#5:2 E5:2 A5:2 G5:2 F5:4 E5:4
    D5:4 F#5:4 D5:4 -:4`),
  3: song(126, 'Gm Gm Cm D7 Gm D# Cm D7', ['r:4 t:4 f:4 o:4', 'o:4 f:4 t:4 r:4'], ['-:4 1:3 1:1 -:4 2:4', '-:3 2:1 1:4 -:4 1:4'], ['h:4 s:3 h:1 h:4 s:3 h:1', 'k:4 s:3 h:1 k:3 k:1 s:4'], `
    G5:3 A#5:1 D6:3 A#5:1 G5:4 -:4
    F5:3 F#5:1 G5:3 D5:1 A#4:4 -:4
    D#5:3 G5:1 C6:3 A#5:1 G5:4 D#5:4
    F#5:3 A5:1 C6:3 A5:1 F#5:4 -:4
    G5:3 A#5:1 D6:3 F6:1 D6:4 A#5:4
    D#6:3 D6:1 A#5:3 G5:1 D#5:4 -:4
    C5:3 D#5:1 G5:3 C6:1 A#5:4 G5:4
    A5:3 F#5:1 D5:3 C5:1 D5:4 -:4`),
  4: song(88, 'Em Am B7 Em C Am B7 Em', ['r:6 f:2 r:4 f:4'], ['0:2 1:2 2:2 1:2 0:2 1:2 2:2 1:2'], ['k:4 h:2 h:2 s:4 k:2 h:2'], `
    B5:8 G5:4 E5:4
    C6:6 B5:2 A5:8
    D#5:4 F#5:4 A5:4 B5:4
    G5:10 -:6
    E6:8 D6:4 C6:4
    B5:2 C6:4 A5:2 E5:8
    F#5:4 A5:4 C6:4 B5:4
    E5:12 -:4`),
  5: song(138, 'Em Em Am Am Em B7 Am B7', ['r:2 r:2 r:2 r:2 f:2 f:2 o:2 f:2'], ['-:4 1:2 1:2 -:4 2:4'], ['k:2 h:2 s:1 s:1 h:2 k:2 k:2 s:2 h:2'], `
    E5:2 E5:2 F5:1 F#5:1 G5:2 E5:2 E5:2 D5:2 B4:2
    E5:2 G5:2 B5:2 A#5:1 A5:1 G5:4 -:4
    A5:2 A5:2 A#5:1 B5:1 C6:2 A5:2 A5:2 G5:2 E5:2
    A5:2 C6:2 E6:2 D#6:1 D6:1 C6:4 -:4
    B5:2 B5:2 C6:1 B5:1 A#5:2 B5:4 G5:4
    F#5:2 A5:2 B5:2 A5:2 F#5:4 D#5:4
    C6:2 B5:2 A5:2 G5:2 F#5:2 E5:2 D#5:4
    E5:4 F#5:2 D#5:2 B4:4 -:4`),
  6: song(112, 'Bm Em F#7 Bm G Em F#7 Bm', ['r:3 f:3 o:2 r:3 f:3 o:2'], ['-:4 1:2 -:2 2:4 1:4'], ['h:2 h:2 h:2 h:2 h:2 h:2 h:2 h:2', 'h:2 h:2 h:2 s:2 h:2 h:2 s:2 h:2'], `
    F#5:3 F#5:3 D5:2 F#5:3 B5:5
    G5:3 G5:3 E5:2 G5:3 B5:5
    A#5:3 C#6:3 E6:2 C#6:3 A#5:5
    B5:6 -:2 F#5:3 D5:5
    D6:3 D6:3 B5:2 G5:3 B5:5
    E6:3 D6:3 B5:2 G5:3 E5:5
    C#6:3 A#5:3 F#5:2 E5:3 C#5:5
    D5:3 C#5:3 B4:6 -:4`),
  7: song(150, 'Fm C# G# D# Fm C# G# D#', ['r:2 o:2 r:2 o:2 r:2 o:2 r:2 o:2'], ['-:2 1:2 -:2 1:2 -:2 2:2 -:2 2:2'], ['k:2 h:2 k:2 h:2 k:2 h:2 k:2 h:2', 'k:2 h:2 k:2 h:2 k:2 h:2 s:1 s:1 s:1 s:1'], `
    F5:1 -:1 F5:1 -:1 G#5:2 F5:2 C6:2 A#5:2 G#5:2 F5:2
    F5:1 -:1 F5:1 -:1 G#5:2 C#6:2 C6:4 G#5:4
    D#5:1 -:1 D#5:1 -:1 G#5:2 C6:2 D#6:2 C6:2 G#5:4
    A#5:2 G5:2 D#5:2 G5:2 A#5:4 -:4
    C6:1 -:1 C6:1 -:1 F6:2 C6:2 G#5:2 C6:2 F5:4
    C#6:2 C6:2 G#5:2 F5:2 C#6:4 F6:4
    D#6:2 C6:2 G#5:2 C6:2 D#6:2 F6:2 D#6:4
    A#5:2 C6:2 D#6:2 G6:2 D#6:4 -:4`),
}
