import { expect, test } from 'bun:test'
import { gunzipSync } from 'node:zlib'
import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import { montarCasa } from '../src/aventura/construcao/casa'
import { furniture } from '../src/aventura/construcao/catalogo'
import { moverCapsula } from '../src/aventura/contato'
import { MundoDasIlhas } from '../src/aventura/fisica/mundo'
import * as A from '../src/aventura/motor'

await R.init()
test('a cápsula cobre a altura do desenho e cabe sob a verga em repouso', () => {
  const w = new MundoDasIlhas()
  try {
    const { body, controller } = w.criarAvatar()
    expect(2 * (body.halfHeight() + body.radius())).toBeCloseTo(1.62, 5)
    expect(body.radius()).toBeGreaterThan(0.25)
    // O teto de teste está a 1,84 m do chão.
    w.criarObstaculo(0, 0, 4, 4, 0, true, 1.92, 0.4, false)
    w.sincronizar()
    const u = { x: 0, y: 0, z: 0, vy: 7, angle: 0 }
    const delta = moverCapsula(controller, body, u, { x: 0, z: 0 }, 0.125, A.CORPO.doCentroAoPe)
    expect(delta.y).toBeGreaterThan(0.1)
    expect(delta.y + 1.62).toBeLessThanOrEqual(1.84)
    expect(u.vy).toBe(0)
  } finally {
    w.free()
  }
})

const area = { x0: -16, x1: 16, z0: -16, z1: 12 }
const base = { ...A.LOTE_DA_CASA_GRANDE, ocupadas: [], area }
const lotes = [base, { ...A.loteDaCabana('bosque', area), limites: base.limites }]
const modelos = await Bun.file(new URL('../src/aventura/modelos.json', import.meta.url)).json()
const files = {}
for (const nome of Object.keys(furniture))
  files[nome] = JSON.parse(gunzipSync(Buffer.from(modelos[nome], 'base64')).toString())
function cena(i) {
  const scene = new T.Scene(),
    world = new MundoDasIlhas(),
    buildings = [],
    boxGeo = new T.BoxGeometry(),
    common = new T.MeshBasicMaterial()
  const mesh = (geo, mat, x, y, z, parent) => {
    const o = new T.Mesh(geo, mat)
    o.position.set(x, y, z)
    parent.add(o)
    return o
  }
  const cube = (p, x, y, z, w, h, d, c, ang) => {
    const o = mesh(boxGeo, common, x, y, z, p)
    o.scale.set(w, h, d)
    o.rotation.y = ang || 0
    return o
  }
  const shape = (id, x, y, z, h, rot, p) => {
    const o = new T.Group()
    o.name = id
    o.position.set(x, y, z)
    o.rotation.y = rot
    p.add(o)
    return o
  }
  function montar(design, editing = false) {
    const homeSolids = []
    const solid = (...args) => {
      const hit = world.criarObstaculo(...args, false)
      homeSolids.push({ hit })
      return hit
    }
    montarCasa(i, design, {
      boxGeo,
      common,
      files,
      scene,
      world,
      mesh,
      cube,
      shape,
      solid,
      homeSolids,
      buildings,
      lotX: 0,
      lotZ: () => 0,
      land: () => -0.05,
      lots: lotes,
      editing,
      ordenarCulturas: () => [],
    })
    return buildings[i]
  }
  return {
    world,
    montar,
    limpar() {
      world.free()
      boxGeo.dispose()
      common.dispose()
    },
  }
}
for (const [i, lote] of lotes.entries()) {
  test('lote ' + i + ' • paredes, cercas e vãos com as malhas e colisores do construtor', () => {
    const { world, montar, limpar } = cena(i)
    try {
      const obra = structuredClone(base.obraInicial)
      if (i) obra.paredes = structuredClone(base.paredesTravadas)
      const design = { obra, decor: [], roof: 0 }
      const { plan } = montar(design)
      const altura = (x, z, y) =>
        world.castRay(new R.Ray({ x, y, z }, { x: 0, y: 1, z: 0 }), 5, true)?.timeOfImpact
      let portas = 0,
        paredes = 0
      for (const k of plan.paredes) {
        const ar = A.arestaDaChave(k)
        const vertical = ar.eixo === 'z'
        const x = ar.x + (vertical ? 0 : 0.5),
          z = ar.z + (vertical ? 0.5 : 0)
        const porta = obra.aberturas[A.aberturaEm(obra, ar)]?.tipo === 'porta'
        const t = altura(x, z, 0.1)
        if (porta) {
          portas++
          expect(t + 0.1).toBeCloseTo(2.565, 3)
          const origem = { x: x - (vertical ? 0.6 : 0), y: 0.81, z: z - (vertical ? 0 : 0.6) }
          expect(
            world.castShape(
              origem,
              { x: 0, y: 0, z: 0, w: 1 },
              { x: vertical ? 1 : 0, y: 0, z: vertical ? 0 : 1 },
              new R.Capsule(A.CORPO.meiaAltura, A.CORPO.raio),
              0,
              1.2,
              true,
            ),
          ).toBeNull()
        } else {
          paredes++
          expect(t).toBe(0)
          for (const lado of [-1, 1])
            expect(
              altura(x + (vertical ? 0.115 * lado : 0), z + (vertical ? 0 : 0.115 * lado), 0.6),
            ).toBe(0)
        }
      }
      expect(portas).toBeGreaterThan(0)
      expect(paredes).toBeGreaterThan(0)
      const anterior = world.colliders.len()
      montar(design, true)
      expect(world.colliders.len()).toBe(0)
      montar(design)
      expect(world.colliders.len()).toBe(anterior)
    } finally {
      limpar()
    }
  })
}

for (const i of [0, 1]) {
  test('lote ' + i + ' • móveis girados, cerca e retirada dos objetos', () => {
    const { world, montar, limpar } = cena(i)
    try {
      const obra = structuredClone(base.obraInicial)
      if (i) obra.paredes = structuredClone(base.paredesTravadas)
      obra.cercas = [
        { x: 9, z: 4, eixo: 'x', n: 2 },
        { x: 9, z: 4, eixo: 'z', n: 2 },
      ]
      const design = { obra, roof: 0, decor: [] }
      montar(design)
      const contato = (x, y, z, dx, dy, dz) =>
        world.castRay(new R.Ray({ x, y, z }, { x: dx, y: dy, z: dz }), 4, false)?.timeOfImpact
      expect(contato(9.5, 2, 4, 0, -1, 0)).toBeCloseTo(1.215, 4)
      expect(contato(9, 2, 4, 0, -1, 0)).toBeCloseTo(1, 4)
      expect(contato(8, 0.4, 4.5, 1, 0, 0)).toBeCloseTo(0.945, 4)
      const antes = world.colliders.len()
      for (const id of Object.keys(furniture)) {
        const larguras = []
        for (const giro of [0, 1, 2, 3]) {
          montar({ ...design, decor: [[id, 12, 7, giro]] })
          expect(world.colliders.len()).toBe(antes + 1)
          const x = contato(12, 0.1, 7, 1, 0, 0),
            z = contato(12, 0.1, 7, 0, 0, 1)
          expect(x).toBeGreaterThan(0.09)
          expect(z).toBeGreaterThan(0.09)
          larguras.push([x, z])
        }
        for (const [j, [x, z]] of larguras.entries()) {
          expect(x).toBeCloseTo(larguras[0][j % 2], 4)
          expect(z).toBeCloseTo(larguras[0][1 - (j % 2)], 4)
        }
      }
      montar(design)
      expect(contato(12, 0.1, 7, 0, 1, 0)).toBeUndefined()
    } finally {
      limpar()
    }
  })
}
