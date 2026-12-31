import type {
  Adicionar,
  Distrito,
  Mesh,
  Objeto,
  Shape,
  Solido,
  Terreno,
  Volume,
} from '../contratos'
import type { MundoDasIlhas } from '../fisica/mundo'
export interface Morador {
  id: string
  x: number
  z: number
  o: Objeto
  h: number
  distrito: number
}
export interface Patamar {
  i: number
  x: number
  z: number
  r: number
  h: number
}
interface Montagem {
  offset(i: number): number
  put: Adicionar
  flats: Patamar[]
  land: Terreno
  geo: (typeof A.ARQUIPELAGO)[number][]
  lotX: number
  shape: Shape
  pals: Morador[]
  solid: Solido
  solids: Volume[]
  shadows: [number, number, number][]
  prepararMapa(textura: T.CanvasTexture): void
  mesh: Mesh
  ground: T.Mesh[]
  world: MundoDasIlhas
}

import * as T from 'three'
import * as A from '../motor'
import { pincel2D, texturaDeCor } from '../recursos/canvas'

const { sin, cos, PI, hypot, max, min, abs, atan2 } = Math
const TAU = PI * 2

import R from '@dimforge/rapier3d-compat'
import { centroDoRio } from '../aguas'
import { decorarPracas, matizesDaIlha, prepararPracas } from '../cenariosMapa'
import { jardins } from '../cenariosSinais'
import { camada, grupo } from '../fisica/camadas'
import { locaisDosBichos, percursos } from '../jornada'
import { atracoes } from '../passeios'
import { prepararRecantos } from '../recantos'
import { lugares } from '../sinais'
import { bosque, moradores } from './bosque'
import { faisca } from './faisca'
import { gems, patamares, sites, tracks } from './geografia'
import { sorteio } from './sementes'

const V = T.Vector3
export function* montarIlha(
  i: number,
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
    prepararMapa,
    mesh,
    ground,
    world,
  }: Montagem,
) {
  const { between, pick, rnd } = sorteio(i ? 'bosque' : 'faisca')
  const portoes: Distrito['portoes'] = {}
  const Z = offset(i),
    paths: T.Vector3[][] = [],
    safe: [number, number, number][] = [],
    road: T.Vector3[] = [],
    putL: Adicionar = (id, x, z, h, a = 0, b = 0, v = 0, d = 0) => put(id, x, z + Z, h, a, b, v, d)
  function main(id: string, x: number, z: number, h: number, a = 0, block = 0.78) {
    const o = putL(id, x, z, h, a, block, -0.07, 195)
    safe.push([x, z, max(o.w, o.d) * 0.52])
    return o
  }
  function grove(x: number, z: number, s: number, k = 0) {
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
  for (const [x, z, r] of patamares[i]!) flats.push({ i, x, z, r, h: land(x, z + Z) })
  for (const { x, z, segredo } of lugares.slice(i * 2, i * 2 + 2)) {
    flats.push({ i, x, z: z - 4, r: 13, h: land(x, Z + z - 4) })
    safe.push([segredo[0]!, segredo[1]!, 2])
  }
  prepararPracas(i, flats, land)
  const pista = percursos[i]!
  flats.push({ i, x: pista.x, z: pista.z - 12, r: 18, h: land(pista.x, Z + pista.z - 12) })
  const acesso: [number, number][] = i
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
  const atalhos: [number, number][][] = i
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
  for (const p of [...tracks[i]!, acesso, ...atalhos]) {
    const pts = new T.CatmullRomCurve3(p.map(([x, z]) => new V(x, 0, z))).getSpacedPoints(
      max(
        8,
        Math.round(
          p.reduce((v, b, j) => v + (j ? hypot(b[0] - p[j - 1]![0], b[1] - p[j - 1]![1]) : 0), 0) /
            1.6,
        ),
      ),
    )
    paths.push(pts)
    road.push(...pts)
  }
  yield 'caminhos'
  const tx = document.createElement('canvas')
  tx.width = tx.height = 3072
  const q = pincel2D(tx),
    scale = tx.width / 640
  q.scale(scale, scale)
  q.translate(320, 320)
  q.fillStyle = i ? '#79be55' : '#9edb58'
  q.fillRect(-320, -320, 640, 640)
  function dot(x: number, z: number, w: number, d: number, c: string | CanvasGradient) {
    q.fillStyle = c
    q.beginPath()
    q.ellipse(x, z, w, d, 0, 0, TAU)
    q.fill()
  }
  q.beginPath()
  for (let k = 0; k <= 360; k++) {
    const a = (k * TAU) / 360,
      r = A.raioDoContorno(geo[i]!, a) - 6
    q.lineTo(r * cos(a), r * sin(a))
  }
  q.closePath()
  q.lineWidth = 28
  q.strokeStyle = '#fcdf8c'
  q.stroke()
  for (let j = 0; j < 4500; j++) {
    if (j % 1024 === 0) yield 'mapa'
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
  for (let j = 0; j < 52000; j++) {
    if (j % 2048 === 0) yield 'mapa'
    dot(
      between(-290, 290),
      between(-290, 290),
      between(0.08, 0.38),
      between(0.06, 0.21),
      pick(['#fff99066', '#2e8d3535']),
    )
  }
  yield 'mapa'
  matizesDaIlha(i, q)
  q.lineCap = q.lineJoin = 'round'
  for (let j = 0; j < 3; j++)
    for (const [p, pts] of paths.entries()) {
      q.beginPath()
      for (const a of pts) q.lineTo(a.x, a.z)
      q.strokeStyle = ['#d2d759', '#e9b75e', '#ffd98d'][j]!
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
  for (const [label, x, z] of sites[i]!) {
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
  ] as const)
    grove(x, z, h, i ? 1 : 0)
  yield 'pracas'
  const recursos = { main, grove, safe, putL, between, pick, rnd, land, portoes }
  for (const [j, compor] of i ? bosque : faisca) {
    if (!sites[i]![j]) throw Error('Distrito inexistente ' + i + ':' + j)
    compor(recursos)
    yield 'distrito-' + j
  }
  if (i)
    for (const [k, [id, x, z, h]] of moradores.entries()) {
      const distrito = locaisDosBichos[k]!
      const o = shape(id, x, land(x, z + Z), z + Z, h, 0.25)
      pals.push({ id, x, z: z + Z, o, h, distrito })
      solid(x, z + Z, h * 0.48, h * 0.48, 0.25, false, land(x, z + Z), h)
    }
  prepararRecantos(i, putL, safe)
  decorarPracas(i, safe, putL, solid, land)
  yield 'moradores'
  for (let j = 0; j < (i ? 3350 : 1900); j++) {
    if (j && j % 80 === 0) yield 'vegetacao'
    const x = between(-288, 288),
      z = between(-288, 288),
      margin = A.raioDoContorno(geo[i]!, atan2(z, x)) - hypot(x, z)
    if (
      margin < 9 ||
      gems.some(([a, b]) => hypot(a - x, b - z - Z) < 4) ||
      (abs(x) < 6 && abs(z) > 166) ||
      solids.some((o) => abs(o.x - x) < 4 && abs(o.z - z - Z) < 4) ||
      (abs(x + 11) < 20 && abs(z - floor) < 18) ||
      safe.some(([a, b, r]) => hypot(a - x, b - z) < r + 3) ||
      sites[i]!.some(([, a, b]) => hypot(a - x, b - z) < 8) ||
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
  yield 'vegetacao'
  for (let j = 0; j < road.length; j += 2) {
    if (j && j % 128 === 0) yield 'estradas'
    const a = road[j]!,
      b = road[j + 1] || road[j - 1]!,
      ang = atan2(b.z - a.z, b.x - a.x),
      d = (rnd() < 0.5 ? -1 : 1) * between(3.4, 4.8),
      x = a.x + sin(ang) * d,
      z = a.z - cos(ang) * d
    if ((abs(x + 11) < 16 && abs(z - floor) < 12) || (i && abs(x - 10) < 9 && z > -10 && z < 27))
      continue
    if (
      safe.some(([a, b, r]) => hypot(a - x, b - z) < r + 1) ||
      sites[i]!.some(([, a, b]) => hypot(a - x, b - z) < 3) ||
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
      r = A.raioDoContorno(geo[i]!, a) - between(3, 9),
      x = cos(a) * r,
      z = sin(a) * r
    if (abs(x) > 4 && (i || z < 195 || x < -85 || x > 147)) putL('stone', x, z, between(1, 4), a, 0)
  }
  for (const [title, x, z] of sites[i]!) {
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
  yield 'volumes'
  for (let [x, z, r] of shadows) {
    z -= Z
    if (abs(z) > 325) continue
    const gr = q.createRadialGradient(x, z, 0, x, z, r * 1.33)
    gr.addColorStop(0, '#24371991')
    gr.addColorStop(0.55, '#39571652')
    gr.addColorStop(1, '#3c531600')
    dot(x, z, r * 1.4, r * 1.4, gr)
  }
  yield 'sombras'
  const tex = texturaDeCor(tx)
  tex.anisotropy = 4
  const seg = 320,
    geom = new T.PlaneGeometry(640, 640, seg, seg)
  geom.rotateX(-PI / 2)
  // A partir da primeira espera, o encerramento já alcança geometria e textura.
  const groundM = mesh(geom, new T.MeshLambertMaterial({ map: tex }), 0, 0, Z)
  groundM.castShadow = false
  groundM.visible = false
  ground.push(groundM)
  yield 'plano'
  // O material já pertence à cena. A montagem pode ceder ou ser cancelada
  // entre o envio do mapa e o cálculo do relevo.
  prepararMapa(tex)
  yield 'textura-terreno'
  const pos = geom.getAttribute('position')
  for (let j = 0; j < pos.count; j++) {
    if (j && j % 2048 === 0) yield 'relevo'
    const x = pos.getX(j),
      v = pos.getZ(j),
      h = land(x, v + Z)
    pos.setY(j, h)
  }
  yield 'relevo'
  geom.computeVertexNormals()
  yield 'normais'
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
      yield 'malhas'
    }
  if (!(pos.array instanceof Float32Array) || !geom.index)
    throw Error('Geometria do terreno inválida')
  const indices = geom.index.array
  const col = R.ColliderDesc.trimesh(
    pos.array,
    indices instanceof Uint32Array ? indices : new Uint32Array(indices),
  ).setTranslation(0, 0, Z)
  world.createCollider(col.setCollisionGroups(grupo(camada.mundo)))
  yield 'colisor-terreno'
  return portoes
}
