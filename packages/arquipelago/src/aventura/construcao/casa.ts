import type { Mesh, Objeto, Shape, Solido, Terreno, Volume } from '../contratos'
import type { MundoDasIlhas } from '../fisica/mundo'
import type { Casa } from './catalogo'
export interface Construcao {
  vasos: ReturnType<typeof montarVasos>
  group: T.Group
  upper: T.Group
  plan: ReturnType<typeof A.planta>
  giram: [Objeto, number][]
  colliders: Volume[]
  tall: Objeto[]
}
export type Lote = Parameters<typeof A.planta>[1]
interface Montagem {
  boxGeo: T.BoxGeometry
  mesh: Mesh
  common: T.Material
  buildings: Construcao[]
  scene: Objeto
  world: MundoDasIlhas
  lotX: number
  lotZ: (i: number) => number
  land: Terreno
  lots: Lote[]
  editing: boolean
  solid: Solido
  cube: (
    p: Objeto,
    x: number,
    y: number,
    z: number,
    w: number,
    dy: number,
    d: number,
    c: string | number,
    dir?: number,
  ) => T.Mesh
  shape: Shape
  files: Record<string, { d: number[] }>
  ordenarCulturas: (i: number, c: Casa) => number[]
  homeSolids: Volume[]
}

import * as T from 'three'
import * as A from '../motor'

const { sin, cos, PI, hypot, max, min, abs, atan2 } = Math
const TAU = PI * 2

import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { montarVasos } from '../estufaCasa'
import { furniture, roofs } from './catalogo'

export function consolidate(group: Objeto, boxGeo: T.BoxGeometry, mesh: Mesh, common: T.Material) {
  const list = []
  group.updateMatrixWorld(true)
  for (const child of [...group.children]) {
    if (
      !(child instanceof T.Mesh) ||
      !(child.material instanceof T.MeshLambertMaterial) ||
      child.geometry !== boxGeo
    )
      continue
    const geo = boxGeo.clone()
    child.updateMatrix()
    geo.applyMatrix4(child.matrix)
    const rgb = new Float32Array(24 * 3)
    for (let j = 0; j < 24; j++) child.material.color.toArray(rgb, j * 3)
    geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
    list.push(geo)
    group.remove(child)
  }
  if (list.length) {
    const merged = mergeGeometries(list)
    const o = mesh(merged, common, 0, 0, 0, group)
    o.userData.join = true
    for (const x of list) x.dispose()
  }
}

export function montarCasa(
  i: number,
  design: Casa,
  {
    boxGeo,
    mesh,
    common,
    buildings,
    scene,
    world,
    lotX,
    lotZ,
    land,
    lots,
    editing,
    solid,
    cube,
    shape,
    files,
    ordenarCulturas,
    homeSolids,
  }: Montagem,
) {
  const prev = buildings[i]
  if (prev) {
    scene.remove(prev.group)
    prev.group.traverse((o) => {
      if (o.userData.join && o instanceof T.Mesh) o.geometry.dispose()
    })
    for (const a of prev.colliders) world.removeCollider(a.hit, true)
  }
  const group = new T.Group(),
    upper = new T.Group(),
    lower = new T.Group(),
    ox = lotX,
    oz = lotZ(i),
    h = land(ox, oz) + 0.05,
    obra = design.obra,
    plan = A.planta(obra, lots[i]!),
    [tile, dark, wall] = roofs[design.roof]!,
    wood = '#a45932',
    tan = '#e6984d'
  group.add(upper, lower)
  scene.add(group)
  group.position.set(ox, h, oz)

  const block = (x: number, z: number, w: number, d: number, angle = 0, height = 3.46) => {
    if (!editing) solid(x + ox, z + oz, w, d, angle, true, h, height)
  }
  function panel(
    x: number,
    y: number,
    z: number,
    w: number,
    dy: number,
    d: number,
    c: string | number,
    dir = 0,
    p = lower,
  ) {
    return cube(p, x, y, z, w, dy, d, c, dir)
  }
  for (const room of plan.comodos) {
    const colors = {
      tabua: ['#eeb470', '#f5c486'],
      azulejo: ['#b3e6ec', '#e7ffff'],
      ladrilho: ['#faab76', '#ffebd5'],
    }[room.quarto && design.baseFloor ? design.baseFloor : room.piso]
    for (const c of room.celulas)
      panel(c.x + 0.5, 0.01, c.z + 0.5, 1, 0.07, 1, colors[abs(c.x + c.z) % 2]!)
    const r = A.retanguloDoComodo(room)
    if (!r) {
      for (const c of room.celulas) panel(c.x + 0.5, 3.6, c.z + 0.5, 1, 0.31, 1, tile, 0, upper)
      continue
    }
    const w = r.x1 - r.x0,
      d = r.z1 - r.z0,
      x = (r.x0 + r.x1) / 2,
      z = (r.z0 + r.z1) / 2
    for (const side of [-1, 1]) {
      const slope = Math.atan(0.5),
        o = panel(
          x,
          3.45 + d / 8,
          z + (side * d) / 4,
          w + 0.94,
          0.33,
          (d * 0.5 + 0.85) * 1.12,
          tile,
          0,
          upper,
        )
      o.rotation.x = side * slope
      for (let j = 0; j <= d; j++) {
        const f = j * 0.5 + 0.21
        panel(
          x,
          3.62 + (d / 2 - f) * 0.5,
          z + side * f,
          w + 1,
          0.12,
          0.16,
          j % 2 ? tile : dark,
          0,
          upper,
        )
      }
      panel(x, 3.21, z + side * (d / 2 + 0.58), w + 1.08, 0.24, 0.25, '#fff6d9', 0, upper)
      for (const n of [-1, 1])
        panel(
          x + n * (w / 2 + 0.48),
          3.56 + d / 8,
          z + (side * d) / 4,
          0.24,
          0.32,
          (d * 0.5 + 0.88) * 1.12,
          '#fff0c7',
          0,
          upper,
        ).rotation.x = side * slope
    }
    for (let j = 0; j < d; j++)
      panel(x, 3.51 + j * 0.25, z, w, 0.28, (d - j) * 0.98, wall, 0, upper)
    panel(x, 3.63 + d / 4, z, w + 1.2, 0.4, 0.48, dark, 0, upper)
    if (w >= 8) {
      panel(x - w * 0.26, 3.73 + d / 4, z - 0.9, 1, 0.5 + d * 0.24, 1, wood, 0, upper)
      panel(x - w * 0.26, 4.02 + d * 0.36, z - 0.9, 1.26, 0.38, 1.26, '#ffdcaf', 0, upper)
    }
  }
  for (const k of plan.paredes) {
    const ar = A.arestaDaChave(k),
      zAxis = ar.eixo === 'z',
      x = ar.x + (zAxis ? 0 : 0.5),
      z = ar.z + (zAxis ? 0.5 : 0),
      rot = zAxis ? PI / 2 : 0,
      ap = obra.aberturas[A.aberturaEm(obra, ar)]
    const edge = (
      v: number,
      y: number,
      w: number,
      t: number,
      c: string | number,
      dep = 0.24,
      part = upper,
    ) => panel(x + (zAxis ? 0 : v), y, z + (zAxis ? v : 0), w, t, dep, c, rot, part)
    if (ap?.tipo !== 'porta') {
      edge(0, 0.14, 1, 0.28, ap ? '#4ebbe9' : wood, 0.32, lower)
      edge(0, 0.65, 1, 0.86, wall)
      block(x, z, zAxis ? 0.24 : 1, zAxis ? 1 : 0.24)
      if (!ap) edge(0, 1.84, 1, 1.6, wall)
      else {
        edge(0, 1.81, 1, 1.58, '#52b6df', 0.21)
        edge(0, 1.84, 1, 0.095, '#fffcea', 0.31)
        edge(0, 1.84, 0.09, 1.58, '#fffcea', 0.31)
        edge(0, 1.1, 1, 0.17, wood, 0.54)
        edge(0, 2.62, 1, 0.14, wood, 0.38)
      }
    } else {
      edge(0, 0.04, 1, 0.1, tan, 0.6, lower)
    }
    edge(0, 3, 1, 0.87, wall)
    edge(0, 3.34, 1, 0.18, wood, 0.34)
    if (!ap && (ar.x + ar.z) % 3 === 0) edge(-0.42, 1.75, 0.13, 3.5, tan, 0.29)
  }
  for (const ap of obra.aberturas) {
    const v = ap.eixo === 'z',
      len = A.LARGURA_DA_ABERTURA[ap.tipo],
      door = ap.tipo === 'porta'
    for (const t of [0, len]) {
      const x = ap.x + (v ? 0 : t)
      const z = ap.z + (v ? t : 0)
      if (door) block(x, z, 0.22, 0.35, v ? PI / 2 : 0, 2.83 + A.RECUO_OBSTACULO)
      panel(x, door ? 1.41 : 1.87, z, 0.22, door ? 2.84 : 1.75, 0.35, wood, v ? PI / 2 : 0, upper)
    }
    if (door && !editing) {
      const cx = ox + ap.x + (v ? 0 : len / 2),
        cz = oz + ap.z + (v ? len / 2 : 0)
      // O painel superior começa em 3 - 0,87/2. Compensar o recuo
      // vertical aplicado pelo mundo nas caixas de obstáculos.
      const fundo = 3 - 0.87 / 2
      solid(
        cx,
        cz,
        v ? 0.53 : len + 0.46,
        v ? len + 0.46 : 0.53,
        0,
        true,
        h + fundo + A.RECUO_OBSTACULO,
        3.435 - fundo,
      )
    }
    if (door)
      panel(
        ap.x + (v ? 0 : len / 2),
        2.73,
        ap.z + (v ? len / 2 : 0),
        len + 0.46,
        0.31,
        0.53,
        wood,
        v ? PI / 2 : 0,
        upper,
      )
  }
  for (const t of obra.cercas)
    for (const a of A.arestasDoTrecho(t)) {
      const v = a.eixo === 'z',
        x = a.x + (v ? 0 : 0.5),
        z = a.z + (v ? 0.5 : 0)
      for (const y of [0.3, 0.7]) panel(x, y, z, 1, 0.17, 0.11, tan, v ? PI / 2 : 0)
      panel(a.x, 0.5, a.z, 0.17, 1, 0.17, wood)
      block(a.x, a.z, 0.17, 0.17, 0, 1 + A.RECUO_OBSTACULO)
      block(x, z, v ? 0.11 : 1, v ? 1 : 0.11, 0, 0.785 + A.RECUO_OBSTACULO)
    }
  for (const c of obra.caminhos) panel(c.x + 0.5, 0.034, c.z + 0.5, 0.98, 0.064, 0.98, '#e1c7a0')
  if (i === 0) panel(2.5, 0.03, 1, 5, 0.08, 2, '#ca8c4c')
  const giram: [Objeto, number][] = []
  for (const [idx, [id, x, z, dir]] of design.decor.entries()) {
    const size = furniture[id][0]
    const o = shape(id, x, 0.078, z, size, (dir * PI) / 2, lower),
      d = files[id]!.d
    const w = (size * d[0]!) / d[1]!,
      l = (size * d[2]!) / d[1]!
    if (id === 'rodaVento') giram.push([o, dir])
    o.userData.decorIndex = idx
    const f = ['sakura', 'orchard', 'parasol'].includes(id) ? 0.21 : id === 'flowers' ? 0.7 : 0.88
    block(x, z, max(0.2, w * f), max(0.2, l * f), (dir * PI) / 2, size + 0.12)
  }
  for (const [o] of giram) group.add(o)
  consolidate(lower, boxGeo, mesh, common)
  consolidate(upper, boxGeo, mesh, common)
  upper.visible = !editing
  const vasos = montarVasos(design.decor, group, shape, cube)
  vasos.atualizar(ordenarCulturas(i, design))
  buildings[i] = {
    vasos,
    group,
    upper,
    plan,
    giram,
    colliders: homeSolids,
    tall: lower.children.filter((o) => ['orchard', 'sakura', 'parasol', 'tent'].includes(o.name)),
  }

  if (!editing) world.sincronizar()
}
