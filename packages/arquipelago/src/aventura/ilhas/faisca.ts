import { centroDoRio } from '../aguas'
import type * as C from '../contratos'

const { abs, cos, sin, PI } = Math
const TAU = PI * 2

function farol({ main, putL, between }: C.Distrito) {
  main('light2', 10, -23, 24, 0, 0.67)
  for (let j = 0; j < 14; j++) {
    const a = j * 0.46
    if (cos(a) < 0.8 && !(sin(a) > 0.26 && cos(a) > -0.42))
      putL('rock', 10 + sin(a) * 6, -23 + cos(a) * 6, between(1.4, 3.5), a, 0.44, -0.32)
  }
}

function praca({ main, grove, safe, putL }: C.Distrito) {
  main('home', 4, 8, 11, 0.4)
  main('shop', 23, 11, 10, -0.45)
  main('villa', -9, 8, 9, 0.4)
  main('house', 27, 39, 10, -1.99)
  main('market', 21, 28, 3.9, -1.27)
  main('market', 22, 21, 3.9, -1.64)
  safe.push([13, 33, 8])
  main('well', 13, 22, 4)
  main('board', 10, 26, 2.68, 0.48)
  main('bench', 6, 30, 1.16, 1.11, 0.54)
  main('parasol', 20.6, 36, 3.85, 0, 0.4)
  for (const [x, z] of [
    [5, 35],
    [8, 16],
    [19, 18],
    [20, 34],
    [-4, 18],
    [25, 29],
    [-2, 27],
    [33, 15],
  ] as const)
    putL('lamp', x, z, 4.15, 0, 0.15)
  for (const [x, z, h] of [
    [-9, 21, 6],
    [2, 24, 6],
    [3, 15, 7],
    [-1, 34, 5.1],
    [25, 20, 7.8],
    [34, 37, 10],
    [22, 43, 6.7],
    [-18, 17, 10],
    [-14, 22, 8],
    [30, 3, 9],
    [-30, 7, 9],
    [29, 49, 6],
    [24, 55, 8],
    [10, 53, 6],
  ] as const)
    grove(x, z, h)
  for (const [x, z] of [
    [6.9, 38],
    [4, 21],
    [22, 36],
    [24, 15],
    [2, 19],
    [31, 41],
    [-15, 19],
    [-20, 23],
  ] as const) {
    putL('bush', x, z, 1.15, 0)
    putL('flowers', x, z + 1.2, 0.62, 0.18)
  }
  for (const [x, z] of [
    [32, 26],
    [38, 8],
  ] as const) {
    putL('flowers', x, z, 0.72, 0.3)
    putL('post', x - 1, z - 0.65, 3.2, 0.3)
  }
  for (const [x, z] of [
    [-21, 12],
    [-18, 10],
    [8, 39],
    [11, 40],
    [31, 31],
    [39, 17],
    [26, 8],
    [54, 33],
    [29, 35],
  ] as const) {
    putL('bush', x, z, 1.1, 0.3)
    for (let j = 0; j < 6; j++)
      putL(
        ['tulip', 'pink', 'red', 'daisy'][j % 4]!,
        x + j * 0.32 - 1,
        z + 1,
        0.54 + (j % 3) * 0.11,
        j,
      )
  }
}

function parque({ main, safe }: C.Distrito) {
  safe.push([72, 19, 53], [112, -100, 24])
  main('pop', 68, 33, 4, 1)
  main('ice', 101, 15, 6, -0.68)
  // Os balões usam o modelo original, agora com a base fixa e as cestas móveis.
  main('seat', 56, 36, 1, PI)
}

function castelo({ main }: C.Distrito) {
  main('fountain', 118, -81, 3, 0, 0.55)
}

function bandeiras({ putL }: C.Distrito) {
  for (let j = 0; j < 14; j++) {
    const a = (j * TAU) / 14
    putL('flag2', 72 + sin(a) * 39, 19 + cos(a) * 41, 4.2, a)
  }
}

function celeiros({ main }: C.Distrito) {
  for (const [x, z, h] of [
    [-79, -7, 10],
    [-102, 9, 7],
    [-63, -11, 8],
  ] as const)
    main(x === -79 ? 'barn' : x === -102 ? 'farm' : 'green', x, z, h)
}

function moinho({ main }: C.Distrito) {
  main('mill', -139, 65, 17)
}

function horta({ main, putL }: C.Distrito) {
  main('cart', -70, 16, 2)
  main('pit', -87, 16, 3)
  for (let j = 0; j < 4; j++)
    for (let l = 0; l < 4; l++)
      putL(j < 2 ? 'tomato' : 'carrots', -88 + j * 5, 24 + l * 2, j < 2 ? 1.4 : 0.76, 0)
  for (let j = 0; j < 9; j++) {
    putL('sunflower', -61, j * 2, 1.7)
    putL('wheat', -114 + j * 2, 65, 1.4)
  }
}

function pomar({ putL, rnd }: C.Distrito) {
  for (let j = 0; j < 5; j++)
    for (let l = 0; l < 4; l++) putL('orchard', -113 + j * 6, -76 - l * 7, 4.2, rnd() * TAU, 0.22)
}

function rebanho({ putL, rnd }: C.Distrito) {
  for (let j = 0; j < 6; j++) putL('sheep', -96 + rnd() * 14, 44 + rnd() * 12, 1.25, rnd() * TAU)
}

function mirante({ main }: C.Distrito) {
  main('sakura', -151, -127, 16, 0, 0.13)
  main('arch', -151, -117, 5, 0, 0)
}

function surfe({ main }: C.Distrito) {
  main('surf', 124, 126, 7)
}

function porto({ main, putL, land }: C.Distrito) {
  main('lighthouse', 38, 198, 18)
  putL('ship', 11, 261, 13, 0.92, 0.74, -0.23 - land(11, 261), 132)
}

function praia({ grove, putL }: C.Distrito) {
  for (let j = 0; j < 7; j++) {
    putL('umb', 92 + j * 5, 156 - j * 3, 3.4, j)
    grove(110 + 4 * j, 146 - 4 * j, 7, 2)
  }
}

function frota({ putL, rnd, land }: C.Distrito) {
  for (let j = 0; j < 6; j++) {
    const x = 25 + j * 6,
      z = 264 + rnd() * 4
    putL('boat', x, z, 4, rnd() * 2, 0.84, -0.12 - land(x, z), 88)
  }
}

function rio({ safe, putL, land }: C.Distrito) {
  for (const lado of [-1, 1]) {
    for (let j = 0; j < 29; j++) {
      const z = 119 + j * 3.62 + lado * 1.4
      if (Math.abs(z - 186) < 9 || Math.abs(z - 149) < 5) continue
      const x = centroDoRio(z) + lado * (11.9 + Math.sin(j * 1.7))
      if (land(x, z) < 0.35) continue
      putL(j % 4 === 0 ? 'stone' : 'grass', x, z, j % 4 === 0 ? 1.22 : 0.85, j, 0, -0.17)
      putL(j % 2 ? 'bush' : 'daisy', x + lado * 1.2, z - 0.65, 0.72, j, 0, -0.06)
      if (j % 3 === 0 && Math.abs(z - 149) > 9)
        putL(
          z > 194 ? 'palm' : j % 2 ? 'oak' : 'sakura',
          x + lado * 5,
          z,
          6.8 + (j % 4),
          j,
          0.14,
          -0.35,
          108,
        )
    }
    for (let j = 0; j < 4; j++) {
      const x = centroDoRio(119) + lado * (5 + j * 2.7)
      putL('rock', x, 115 + j, 4.6 - j * 0.77, j, 0.42, -0.64)
      putL(j % 2 ? 'oak' : 'tree', x + lado * 1.6, 112 + j, 7 + j, j, 0.14, -0.18)
    }
  }
  for (let z = 116; z < 246; z += 8) safe.push([centroDoRio(z), z, 16])
  safe.push([23, 223, 6])
}

// A ordem conserva as sementes da montagem de referência. Um distrito pode
// receber mais de uma passada, por exemplo vegetação depois das construções.
export const faisca: C.Passagem[] = [
  [8, farol],
  [1, praca],
  [2, parque],
  [9, castelo],
  [2, bandeiras],
  [3, celeiros],
  [4, moinho],
  [3, horta],
  [7, pomar],
  [3, rebanho],
  [11, mirante],
  [6, surfe],
  [5, porto],
  [6, praia],
  [5, frota],
  [15, rio],
]
