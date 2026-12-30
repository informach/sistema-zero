import * as T from 'three'
import * as A from '../motor'

const { sin, cos, PI, hypot, max, min, abs, atan2 } = Math
const TAU = PI * 2

import R from '@dimforge/rapier3d-compat'
import { centroDoRio, LAGO } from '../aguas'
import { decorarPracas, matizesDaIlha, prepararPracas } from '../cenariosMapa'
import { jardins } from '../cenariosSinais'
import { camada, grupo } from '../fisica/camadas'
import { percursos } from '../jornada'
import { atracoes } from '../passeios'
import { prepararRecantos } from '../recantos'
import { lugares } from '../sinais'
import { gems, sites, tracks } from './geografia'
import { sorteio } from './sementes'

const V = T.Vector3
export function montarIlha(
  i,
  {
    offset,
    put,
    flats,
    land,
    geo,
    lotX,
    shape,
    pals,
    solid,
    solids,
    shadows,
    mapImages,
    mesh,
    ground,
    world,
  },
) {
  const { between, pick, rnd } = sorteio(i ? 'bosque' : 'faisca')
  let trunk, alternate
  const Z = offset(i),
    paths = [],
    safe = [],
    road = [],
    putL = (id, x, z, h, a = 0, b = 0, v = 0, d = 0) => put(id, x, z + Z, h, a, b, v, d)
  function main(id, x, z, h, a = 0, block = 0.78) {
    const o = putL(id, x, z, h, a, block, -0.07, 195)
    safe.push([x, z, max(o.w, o.d) * 0.52])
    return o
  }
  function grove(x, z, s, k = 0) {
    const h = s * between(0.87, 1.12)
    putL(
      pick(
        k === 3
          ? ['sakura', 'sakura', 'oak']
          : k === 2
            ? ['palm']
            : k || i
              ? ['pine', 'pine2', 'oak', 'pine', 'tree']
              : ['tree', 'oak', 'orchard', 'tree', 'sakura'],
      ),
      x,
      z,
      h,
      rnd() * TAU,
      0.14,
      -0.18,
      k === 2 ? 132 : 96,
    )
    if (rnd() < 0.68) putL('bush', x + 1, z + 0.83, h * 0.16, rnd() * TAU, 0, -0.1, 46)
  }
  for (const [x, z, r] of i
    ? [
        [-103, 60, 15],
        [-8, -128, 24],
        [153, 73, 12],
        [-144, -140, 16],
        [70, 132, 12],
      ]
    : [
        [114, -97, 28],
        [-78, 7, 29],
        [-139, 65, 8],
        [124, 126, 8],
        [-93, -78, 16],
        [10, -23, 9],
        [38, 198, 6],
        [26, 33, 12],
      ])
    flats.push({ i, x, z, r, h: land(x, z + Z) })
  for (const { x, z, segredo } of lugares.slice(i * 2, i * 2 + 2)) {
    flats.push({ i, x, z: z - 4, r: 13, h: land(x, Z + z - 4) })
    safe.push([...segredo, 2])
  }
  prepararPracas(i, flats, land)
  const pista = percursos[i]
  flats.push({ i, x: pista.x, z: pista.z - 12, r: 18, h: land(pista.x, Z + pista.z - 12) })
  const acesso = i
    ? [
        [-144, -134],
        [-130, -126],
        [-119, -118],
        [-109, -117],
      ]
    : [
        [-137, 75],
        [-129, 64],
        [-130, 56],
        [-136, 51],
      ]
  const atalhos = i
    ? [
        [
          [-65, 51],
          [-63, 67],
        ],
        [
          [35, -142],
          [36, -139],
        ],
      ]
    : [
        [
          [-38, 90],
          [-34, 149],
          [-36, 189],
        ],
        [
          [25, 201],
          [23, 223],
        ],
        [
          [76, 150],
          [83, 167],
        ],
        [
          [-128, -83],
          [-124, -98],
        ],
      ]
  for (const p of [...tracks[i], acesso, ...atalhos]) {
    const pts = new T.CatmullRomCurve3(p.map(([x, z]) => new V(x, 0, z))).getSpacedPoints(
      max(
        8,
        Math.round(
          p.reduce((v, b, j) => v + (j ? hypot(b[0] - p[j - 1][0], b[1] - p[j - 1][1]) : 0), 0) /
            1.6,
        ),
      ),
    )
    paths.push(pts)
    road.push(...pts)
  }
  const tx = document.createElement('canvas')
  tx.width = tx.height = 3072
  const q = tx.getContext('2d'),
    scale = tx.width / 640
  q.scale(scale, scale)
  q.translate(320, 320)
  q.fillStyle = i ? '#79be55' : '#9edb58'
  q.fillRect(-320, -320, 640, 640)
  function dot(x, z, w, d, c) {
    q.fillStyle = c
    q.beginPath()
    q.ellipse(x, z, w, d, 0, 0, TAU)
    q.fill()
  }
  q.beginPath()
  for (let k = 0; k <= 360; k++) {
    const a = (k * TAU) / 360,
      r = A.raioDoContorno(geo[i], a) - 6
    q.lineTo(r * cos(a), r * sin(a))
  }
  q.closePath()
  q.lineWidth = 28
  q.strokeStyle = '#fcdf8c'
  q.stroke()
  for (let j = 0; j < 4500; j++) {
    const x = between(-300, 300),
      z = between(-300, 300)
    dot(
      x,
      z,
      between(1, 10),
      between(1, 9),
      pick(['#ffe45715', '#0fa25612', '#ffdd4010', '#3388350f']),
    )
  }
  for (let j = 0; j < 52000; j++)
    dot(
      between(-290, 290),
      between(-290, 290),
      between(0.08, 0.38),
      between(0.06, 0.21),
      pick(['#fff99066', '#2e8d3535']),
    )
  matizesDaIlha(i, q)
  q.lineCap = q.lineJoin = 'round'
  for (let j = 0; j < 3; j++)
    for (const [p, pts] of paths.entries()) {
      q.beginPath()
      for (const a of pts) q.lineTo(a.x, a.z)
      q.strokeStyle = ['#d2d759', '#e9b75e', '#ffd98d'][j]
      q.lineWidth = (i ? 4.2 : 5.4) + (p === 0 ? 1 : 0) - j * 0.52
      q.stroke()
    }
  for (const a of road)
    for (let j = 0; j < 5; j++)
      dot(
        a.x + between(-1.9, 1.9),
        a.z + between(-1.9, 1.9),
        between(0.06, 0.19),
        between(0.04, 0.14),
        pick(['#fff1b2', '#edbd72']),
      )
  for (const [label, x, z] of sites[i]) {
    if (label === 'Morada' || label === 'Cabana') continue
    const w = label === 'Parque' ? 23 : label.startsWith('Praça') ? 13 : 5.2
    dot(x, z, w, w, '#f0bd69')
    dot(x, z, w - 0.45, w - 0.45, '#ffe2a3')
  }
  if (!i) {
    for (let z = 124; z <= 236; z++) dot(centroDoRio(z), z, 11.6, 11.6, '#fcdf8c')
    q.strokeStyle = '#ffdfa2'
    q.lineWidth = 4.8
    for (const { x, z } of atracoes) {
      q.beginPath()
      q.moveTo(62, 28)
      q.lineTo(x, z)
      q.stroke()
      dot(x, z, 3.2, 3.2, '#ffe2a3')
    }
  }
  for (const lado of [-1, 1]) {
    dot(pista.x + lado * 4.6, pista.z - 12, 2.5, 16, i ? '#4d994e' : '#7cbd43')
    for (let j = 0; j < 9; j++)
      dot(pista.x + lado * 4.6, pista.z - j * 3, 1.48, 1.6, i ? '#64af4c' : '#91d945')
  }
  dot(pista.x, pista.z - 12, 4, 16, i ? '#80ce92' : '#eccc77')
  if (!i) {
    q.fillStyle = '#ce8741'
    q.fillRect(-86, 4, 14, 4)
    q.fillStyle = '#f0c375'
    q.fillRect(-86, 8, 14, 4)
  }
  jardins(i, putL, safe, dot)
  const floor = i ? 50 : 40
  q.fillStyle = i ? '#85c459' : '#a5d95d'
  q.fillRect(lotX - 16, floor - 16, 32, 28)
  for (let j = 0; j < 12; j++) dot(lotX + 2.5, floor + j + 0.5, 1.25, 0.56, '#f4d992')
  for (const k of [-1, 1]) {
    const z = i ? 250 : -196
    putL('post', k * 4, z, 3.5, k === 1 ? PI : 0, 0.18)
    putL('bush', k * 5, z + 0.6, 1.2)
    putL('flowers', k * 5, z + 1.65, 0.7)
  }
  for (const a of [-1, 1]) {
    for (let j = 0; j < (a > 0 ? 3 : 4); j++)
      putL('fence', lotX + (4.7 + j * 3.7) * a + 2.5, floor + 12.4, 1, 0, 0.82)
    for (let j = 0; j < 6; j++)
      if (a === -1 || j === 0 || j >= 3)
        putL('fence', lotX + a * 16.45, floor + 10 - j * 4, 1, -PI / 2, 0.77)
    putL('post', -8.6 + 3.51 * a, floor + 13.25, 3, a > 0 ? PI : 0, 0.13)
    for (let j = 0; j < 8; j++) {
      const x = -8.5 + (4.1 + j * 0.92) * a
      putL('bush', x, floor + 13.34, between(0.65, 1.12), rnd() * 2)
      putL(j % 2 ? 'pink' : 'red', x, floor + 14.22, 0.62)
    }
  }
  for (const [x, z, h] of [
    [-29, floor - 11, 10],
    [-31, floor + 3, 7],
    [-30, floor + 6, 6],
    [-29, floor - 3, 8],
    [1, floor - 18, 6],
    [-2, floor - 18, 7],
    [-5, floor - 18, 8],
  ])
    grove(x, z, h, i ? 1 : 0)
  if (!i) {
    main('light2', 10, -23, 24, 0, 0.67)
    for (let j = 0; j < 14; j++) {
      const a = j * 0.46
      if (cos(a) < 0.8 && !(sin(a) > 0.26 && cos(a) > -0.42))
        putL('rock', 10 + sin(a) * 6, -23 + cos(a) * 6, between(1.4, 3.5), a, 0.44, -0.32)
    }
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
    ])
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
    ])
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
    ]) {
      putL('bush', x, z, 1.15, 0)
      putL('flowers', x, z + 1.2, 0.62, 0.18)
    }
    for (const [x, z] of [
      [32, 26],
      [38, 8],
    ]) {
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
    ]) {
      putL('bush', x, z, 1.1, 0.3)
      for (let j = 0; j < 6; j++)
        putL(
          ['tulip', 'pink', 'red', 'daisy'][j % 4],
          x + j * 0.32 - 1,
          z + 1,
          0.54 + (j % 3) * 0.11,
          j,
        )
    }
    safe.push([72, 19, 53], [112, -100, 24])
    main('pop', 68, 33, 4, 1)
    main('ice', 101, 15, 6, -0.68)
    // Os balões usam o modelo original, agora com a base fixa e as cestas móveis.
    main('seat', 56, 36, 1, PI)
    main('fountain', 118, -81, 3, 0, 0.55)
    for (let j = 0; j < 14; j++) {
      const a = (j * TAU) / 14
      putL('flag2', 72 + sin(a) * 39, 19 + cos(a) * 41, 4.2, a)
    }
    for (const [x, z, h] of [
      [-79, -7, 10],
      [-102, 9, 7],
      [-63, -11, 8],
    ])
      main(x === -79 ? 'barn' : x === -102 ? 'farm' : 'green', x, z, h)
    main('mill', -139, 65, 17)
    main('cart', -70, 16, 2)
    main('pit', -87, 16, 3)
    for (let j = 0; j < 4; j++)
      for (let l = 0; l < 4; l++)
        putL(j < 2 ? 'tomato' : 'carrots', -88 + j * 5, 24 + l * 2, j < 2 ? 1.4 : 0.76, 0)
    for (let j = 0; j < 9; j++) {
      putL('sunflower', -61, j * 2, 1.7)
      putL('wheat', -114 + j * 2, 65, 1.4)
    }
    for (let j = 0; j < 5; j++)
      for (let l = 0; l < 4; l++) putL('orchard', -113 + j * 6, -76 - l * 7, 4.2, rnd() * TAU, 0.22)
    for (let j = 0; j < 6; j++) putL('sheep', -96 + rnd() * 14, 44 + rnd() * 12, 1.25, rnd() * TAU)
    main('sakura', -151, -127, 16, 0, 0.13)
    main('arch', -151, -117, 5, 0, 0)
    main('surf', 124, 126, 7)
    main('lighthouse', 38, 198, 18)
    putL('ship', 11, 261, 13, 0.92, 0.74, -0.23 - land(11, 261), 132)
    for (let j = 0; j < 7; j++) {
      putL('umb', 92 + j * 5, 156 - j * 3, 3.4, j)
      grove(110 + 4 * j, 146 - 4 * j, 7, 2)
    }
    for (let j = 0; j < 6; j++) {
      const x = 25 + j * 6,
        z = 264 + rnd() * 4
      putL('boat', x, z, 4, rnd() * 2, 0.84, -0.12 - land(x, z), 88)
    }
  } else {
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
    main('treehouse', 153, 70, 19)
    main('zoo', 10, 46, 5, 0, 0)
    main('log', -7, -1, 3, 0, 0.64)
    main('rock', 28, 2, 4)
    trunk = main('rock', 17, 11, 3.4, 0, 0.63)
    alternate = main('rock', 3, 11, 3.4, 0, 0.63)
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
    ])
      grove(x, z, between(7, 14), 1)
    for (let j = 0; j < 12; j++) {
      const a = (j * TAU) / 12
      putL('mush', 10 + cos(a) * 2.35, 11 + sin(a) * 5, between(0.44, 1.44), j)
    }
    for (let j = 0; j < 4; j++) {
      main('mushhouse', -29 + 13 * j, -142 + abs(j - 1) * 5, 9.5)
      main('cap', -21 + j * 11, -116, 6, 0, 0.24)
    }
    for (let j = 0; j < 7; j++)
      putL('tent', -107 + sin(j) * 10, 60 + cos(j) * 10, 3.2, j + PI, 0.58)
    main('fire', -103, 57, 0.88)
    main('treehouse', -131, 75, 17, 0, 0.48)
    main('arch', -141, -138, 7, 0, 0)
    main('castle2', -152, -146, 12)
    main('castle2', -129, -147, 9)
    for (let j = 0; j < 12; j++)
      grove(104 + cos(j * 0.53) * 17, -154 + sin(j * 0.53) * 13, between(6, 11), 3)
    for (let j = 0; j < 4; j++) putL('parasol', 62 + j * 6, 130, 3.3, j)
    for (let j = 0; j < 16; j++) {
      if (j === 4) continue
      const a = (j * TAU) / 16
      putL('rock', -92 + 31 * cos(a), -62 + 23 * sin(a), j > 8 ? between(5, 15) : 2, a, 0.48)
    }
    for (let j = 0; j < 4; j++)
      putL('duck', -94 + sin(j) * 6, -62 + cos(j) * 5, 0.95, j, 0, LAGO - 10.7 - 0.14, 84)
    for (const [id, x, z, h] of [
      ['deer', 117, -49, 2.8],
      ['squirrel', 149, 77, 1.2],
      ['bunny', -7, -130, 1.3],
      ['panda', 103, -157, 2],
      ['duck', -86, -40, 1.2],
      ['sheep', 73, 135, 1.6],
    ]) {
      const o = shape(id, x, land(x, z + Z), z + Z, h, 0.25)
      pals.push({ id, x, z: z + Z, o, h })
      solid(x, z + Z, h * 0.48, h * 0.48, 0.25, false, land(x, z + Z), h)
    }
  }
  if (!i) {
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
  prepararRecantos(i, putL, safe)
  decorarPracas(i, safe, putL, solid, land)
  for (let j = 0; j < (i ? 3350 : 1900); j++) {
    const x = between(-288, 288),
      z = between(-288, 288),
      margin = A.raioDoContorno(geo[i], atan2(z, x)) - hypot(x, z)
    if (
      margin < 9 ||
      gems.some(([a, b]) => hypot(a - x, b - z - Z) < 4) ||
      (abs(x) < 6 && abs(z) > 166) ||
      solids.some((o) => abs(o.x - x) < 4 && abs(o.z - z - Z) < 4) ||
      (abs(x + 11) < 20 && abs(z - floor) < 18) ||
      safe.some(([a, b, r]) => hypot(a - x, b - z) < r + 3) ||
      sites[i].some(([, a, b]) => hypot(a - x, b - z) < 8) ||
      (i && hypot((x + 92) * 0.78, z + 62) < 34) ||
      (abs(x - 8) < 30 && abs(z - 20) < 43) ||
      road.some((v) => abs(v.x - x) < 5 && abs(v.z - z) < 5)
    )
      continue
    if (j % 8 === 1) putL('rock', x, z, between(1, 6), rnd() * 6, 0.51, -0.42)
    else
      grove(
        x,
        z,
        between(4, i ? 14 : 9),
        margin < 20 && !i ? 2 : z < -95 && x > 61 && i ? 3 : z < 0 ? 1 : 0,
      )
  }
  for (let j = 0; j < road.length; j += 2) {
    const a = road[j],
      b = road[j + 1] || road[j - 1],
      ang = atan2(b.z - a.z, b.x - a.x),
      d = (rnd() < 0.5 ? -1 : 1) * between(3.4, 4.8),
      x = a.x + sin(ang) * d,
      z = a.z - cos(ang) * d
    if ((abs(x + 11) < 16 && abs(z - floor) < 12) || (i && abs(x - 10) < 9 && z > -10 && z < 27))
      continue
    if (
      safe.some(([a, b, r]) => hypot(a - x, b - z) < r + 1) ||
      sites[i].some(([, a, b]) => hypot(a - x, b - z) < 3) ||
      gems.some(([a, b]) => hypot(a - x, b - z - Z) < 2)
    )
      continue
    if (j % 24 === 0) putL('post', x, z, 3, ang, 0.15)
    else if (j % 6 === 0) putL('bush', x, z, 1.4, rnd() * 6)
    else
      for (let k = 0; k < 4; k++)
        putL(
          pick(i ? ['mush', 'grass', 'leaf', 'daisy'] : ['pink', 'daisy', 'grass', 'tulip', 'red']),
          x + between(-0.65, 0.65),
          z + between(-0.6, 0.6),
          between(0.29, 0.8),
          rnd() * 6,
        )
  }
  for (let j = 0; j < 200; j++) {
    const a = (TAU * j) / 200,
      r = A.raioDoContorno(geo[i], a) - between(3, 9),
      x = cos(a) * r,
      z = sin(a) * r
    if (abs(x) > 4 && (i || z < 195 || x < -85 || x > 147)) putL('stone', x, z, between(1, 4), a, 0)
  }
  for (const [title, x, z] of sites[i]) {
    if (
      title.includes('Ponte') ||
      title.includes('Capi') ||
      title === 'Morada' ||
      title === 'Cabana' ||
      title === 'Abrigo'
    )
      continue
    for (let j = 0; j < 12; j++) {
      const f = (j * TAU) / 12,
        r = between(9, 15),
        px = x + sin(f) * r,
        pz = z + cos(f) * r
      if (i && hypot((px + 92) * 0.78, pz + 62) < 26) continue
      if (
        safe.some(([a, b, d]) => hypot(px - a, pz - b) < d + 1.4) ||
        road.some((v) => abs(v.x - px) < 3 && abs(v.z - pz) < 3)
      )
        continue
      putL(j % 2 ? 'bush' : i ? 'mush' : 'grass', px, pz, between(0.7, 1.6), f)
      for (let u = 0; u < 4; u++)
        putL(
          pick(['pink', 'red', 'daisy', 'tulip']),
          px + u * 0.35,
          pz + 0.82,
          0.52 + rnd() * 0.42,
          u,
        )
    }
  }
  for (let [x, z, r] of shadows) {
    z -= Z
    if (abs(z) > 325) continue
    const gr = q.createRadialGradient(x, z, 0, x, z, r * 1.33)
    gr.addColorStop(0, '#24371991')
    gr.addColorStop(0.55, '#39571652')
    gr.addColorStop(1, '#3c531600')
    dot(x, z, r * 1.4, r * 1.4, gr)
  }
  const tex = new T.CanvasTexture(tx)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  mapImages.push(tx)
  const seg = 320,
    geom = new T.PlaneGeometry(640, 640, seg, seg)
  geom.rotateX(-PI / 2)
  const pos = geom.attributes.position
  for (let j = 0; j < pos.count; j++) {
    const x = pos.getX(j),
      v = pos.getZ(j),
      h = land(x, v + Z)
    pos.setY(j, h)
  }
  geom.computeVertexNormals()
  const groundM = mesh(geom, new T.MeshLambertMaterial({ map: tex }), 0, 0, Z)
  groundM.castShadow = false
  groundM.visible = false
  ground.push(groundM)
  let corners = [],
    tri = [],
    uv = []
  for (let a = 0; a < 320; a += 40)
    for (let b = 0; b < 320; b += 40) {
      corners = []
      tri = []
      uv = []
      for (let j = 0; j <= 40; j++)
        for (let k = 0; k <= 40; k++) {
          const index = (a + j) * 321 + b + k
          corners.push(pos.getX(index), pos.getY(index), pos.getZ(index))
          uv.push((b + k) / 320, 1 - (a + j) / 320)
          if (j < 40 && k < 40) {
            const p = j * 41 + k
            tri.push(p, p + 41, p + 1, p + 1, p + 41, p + 42)
          }
        }
      const piece = new T.BufferGeometry()
      piece.setAttribute('position', new T.Float32BufferAttribute(corners, 3))
      piece.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      piece.setIndex(tri)
      piece.computeVertexNormals()
      const groundPart = mesh(piece, groundM.material, 0, 0, Z)
      groundPart.castShadow = false
    }
  const col = R.ColliderDesc.trimesh(pos.array, geom.index.array).setTranslation(0, 0, Z)
  world.createCollider(col.setCollisionGroups(grupo(camada.mundo)))
  return { trunk, alternate }
}
