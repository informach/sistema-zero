import { LAGO } from '../aguas'
import type * as C from '../contratos'

const { abs, cos, sin, PI } = Math
const TAU = PI * 2

function abrigo({ main, grove, putL, between, pick, rnd }: C.Distrito) {
  main('cabin', 10, -16, 7.5)
  for (const k of [-1, 1]) {
    for (let j = 0; j < 16; j++) {
      const x = 10 + k * (16 + sin(j) * 3.8),
        z = -21 + j * 3.14
      if (abs(z - 2) > 4 && !(k === -1 && z > 16)) grove(x, z, between(6, 11), 1)
    }
    for (let j = 0; j < 7; j++) {
      const a = -7 + j * 4
      putL('bush', 10 + k * 11, a, between(1, 2.3))
      putL('flowers', 10 + k * 11, a + 1, 0.68, 0.5)
    }
    for (let j = 0; j < 4; j++) putL('fence', 10 + k * 3.25, 5.6 + j * 3.54, 0.94, PI / 2, 0.65)
    for (let j = 0; j < 26; j++) {
      const x = 10 + k * between(2.8, 4.8),
        z = between(-5, 19)
      putL(pick(['pink', 'red', 'tulip', 'daisy']), x, z, 0.84, rnd() * 6)
    }
    for (let j = 0; j < 5; j++) {
      putL('stone', 10 + k * between(13, 17), between(-12, -8), between(2, 4), j)
    }
    putL('post', 10 + k * 3.6, -8, 3.4, k > 0 ? PI : 0)
  }
  main('mushhouse', -16, -16, 10)
  main('treehouse', 36, -18, 13, 0, 0.37)
}

function casaNaArvore({ main }: C.Distrito) {
  main('treehouse', 153, 70, 19)
}

function cabana({ main }: C.Distrito) {
  main('zoo', 10, 46, 5, 0, 0)
}

function trilhaDaCapi({ main, grove, putL, between, portoes }: C.Distrito) {
  main('log', -7, -1, 3, 0, 0.64)
  main('rock', 28, 2, 4)
  portoes.trunk = main('rock', 17, 11, 3.4, 0, 0.63)
  portoes.alternate = main('rock', 3, 11, 3.4, 0, 0.63)
  for (const [x, z] of [
    [-10, 13],
    [31, 15],
    [19, -8],
    [1, -7],
    [4, 29],
    [20, 30],
    [-13, 6],
    [29, 30],
    [23, -17],
    [-12, -12],
  ] as const)
    grove(x, z, between(7, 14), 1)
  for (let j = 0; j < 12; j++) {
    const a = (j * TAU) / 12
    putL('mush', 10 + cos(a) * 2.35, 11 + sin(a) * 5, between(0.44, 1.44), j)
  }
}

function cogumelos({ main }: C.Distrito) {
  for (let j = 0; j < 4; j++) {
    main('mushhouse', -29 + 13 * j, -142 + abs(j - 1) * 5, 9.5)
    main('cap', -21 + j * 11, -116, 6, 0, 0.24)
  }
}

function acampamento({ main, putL }: C.Distrito) {
  for (let j = 0; j < 7; j++) putL('tent', -107 + sin(j) * 10, 60 + cos(j) * 10, 3.2, j + PI, 0.58)
  main('fire', -103, 57, 0.88)
  main('treehouse', -131, 75, 17, 0, 0.48)
}

function ruinas({ main }: C.Distrito) {
  main('arch', -141, -138, 7, 0, 0)
  main('castle2', -152, -146, 12)
  main('castle2', -129, -147, 9)
}

function bosqueRosa({ grove, between }: C.Distrito) {
  for (let j = 0; j < 12; j++)
    grove(104 + cos(j * 0.53) * 17, -154 + sin(j * 0.53) * 13, between(6, 11), 3)
}

function piquenique({ putL }: C.Distrito) {
  for (let j = 0; j < 4; j++) putL('parasol', 62 + j * 6, 130, 3.3, j)
}

function lago({ putL, between }: C.Distrito) {
  for (let j = 0; j < 16; j++) {
    if (j === 4) continue
    const a = (j * TAU) / 16
    putL('rock', -92 + 31 * cos(a), -62 + 23 * sin(a), j > 8 ? between(5, 15) : 2, a, 0.48)
  }
  for (let j = 0; j < 4; j++)
    putL('duck', -94 + sin(j) * 6, -62 + cos(j) * 5, 0.95, j, 0, LAGO - 10.7 - 0.14, 84)
}

// A ordem conserva as sementes da montagem de referência. Um distrito pode
// receber mais de uma passada, por exemplo vegetação depois das construções.
export const bosque: C.Passagem[] = [
  [8, abrigo],
  [5, casaNaArvore],
  [0, cabana],
  [7, trilhaDaCapi],
  [3, cogumelos],
  [1, acampamento],
  [9, ruinas],
  [11, bosqueRosa],
  [10, piquenique],
  [2, lago],
]

export const moradores: [string, number, number, number][] = [
  ['deer', 117, -49, 2.8],
  ['squirrel', 149, 77, 1.2],
  ['bunny', -7, -130, 1.3],
  ['panda', 103, -157, 2],
  ['duck', -86, -40, 1.2],
  ['sheep', 73, 135, 1.6],
]
