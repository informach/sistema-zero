import { expect, test } from 'bun:test'
import { BoxGeometry, Group, PerspectiveCamera, Scene, Vector3 } from 'three'
import { construirParque } from '../src/aventura/brinquedos'
import { alturaLago } from '../src/aventura/lagoParque'
import { saltoNaLona } from '../src/aventura/pulaPula'

function montar() {
  const scene = new Scene(),
    hero = new Group(),
    cam = new PerspectiveCamera(47, 1, 0.09, 480)
  const parque = construirParque({
    scene,
    land: () => 6,
    solid: () => ({ setEnabled() {} }),
    baloes: new BoxGeometry(1, 1, 1),
  })
  return { parque, scene, hero, cam }
}
test('seis voos, contato com a malha, borda imóvel e retorno ao repouso', () => {
  const { parque, scene, hero, cam } = montar()
  const lona = scene.getObjectByName('lona-elastica')
  const pos = lona.geometry.getAttribute('position')
  let antes = true,
    voos = 0,
    pousos = 0,
    minimo = 1.07,
    pico = 0
  for (let i = 0; i <= 1440; i++) {
    const f = i / 1440,
      estado = saltoNaLona(f)
    parque.animar('pulo', f, 0, hero, cam, false)
    const superficie = 6 + lona.position.y + pos.getY(0)
    expect(pos.getY(pos.count - 1)).toBeCloseTo(0, 6)
    expect(hero.position.y - superficie).toBeGreaterThan(-0.00001)
    if (estado.contato) expect(hero.position.y).toBeCloseTo(superficie, 5)
    if (!estado.contato && antes) voos++
    if (estado.contato && !antes) pousos++
    antes = estado.contato
    minimo = Math.min(minimo, estado.lona)
    pico = Math.max(pico, hero.position.y - superficie)
  }
  expect([voos, pousos]).toEqual([6, 6])
  expect(minimo).toBeCloseTo(0.64)
  expect(pico).toBeGreaterThan(3)
  parque.animar('pulo', 0.16, 0, hero, cam, false)
  parque.zerar()
  expect(pos.getY(0)).toBeCloseTo(0)
})
test('o casco flutua, o banco gira com o barco e a água reage ao movimento', () => {
  const { parque, scene, hero, cam } = montar()
  const agua = scene.getObjectByName('água-do-barquinho')
  const banco = scene.getObjectByName('encaixe-barquinho')
  const pos = new Vector3()
  expect(alturaLago(0, 0, 0)).not.toBe(alturaLago(0, 0, 1))
  const u = agua.material.uniforms
  for (let i = 0; i <= 1000; i++) {
    const f = i / 1000
    parque.animar('barco', f, 0, hero, cam, false, 19 * f)
    expect(hero.position.distanceTo(banco.getWorldPosition(pos))).toBeLessThan(0.001)
    const p = banco.parent.position
    expect(Math.abs(p.y + 0.74 - alturaLago(p.x - 94, p.z - 43, 19 * f))).toBeLessThan(0.095)
    expect(u.tempo.value).toBeCloseTo(19 * f)
    expect(u.intensidade.value).toBeGreaterThan(0.5)
  }
  parque.repouso(20, false)
  expect(u.intensidade.value).toBe(0)
  expect(u.tempo.value).toBe(20)
  parque.repouso(25, true)
  expect(u.tempo.value).toBe(0)
})
test('o avatar permanece preso ao apoio da roda, balanço, balões e seis selas quando o parque muda de lugar', () => {
  const { parque, scene, hero, cam } = montar()
  const raiz = scene.children[0],
    alvos = []
  raiz.position.set(11, 15, -7)
  raiz.rotation.y = -0.52
  raiz.traverse((o) => {
    if (o.name === 'apoio-do-passageiro') alvos.push(o)
  })
  expect(alvos).toHaveLength(9)
  const p = new Vector3()
  for (const [i, nome] of ['roda', 'baloes', ...Array(6).fill('carrossel'), 'balanco'].entries()) {
    for (let j = 0; j <= 300; j++) {
      parque.animar(nome, (j % 100) / 100, nome === 'carrossel' ? i - 2 : 0, hero, cam, false)
      expect(hero.position.distanceTo(alvos[i].getWorldPosition(p))).toBeLessThan(0.002)
    }
  }
})

test('escada alcança o patamar e a descida acompanha a face superior do escorregador', async () => {
  const { percorrerEscorregador, rampa } = await import('../src/aventura/escorregador')
  for (let i = 1; i < 12; i++) {
    const [, y, z] = percorrerEscorregador((i * 0.42) / 12)
    expect(y).toBeCloseTo((i * 4.125) / 12)
    expect(Math.abs(z + 0.27 - (19.86 + i * 0.105))).toBeLessThan(0.2)
  }
  for (let i = 0; i <= 100; i++) {
    const [, y, z] = percorrerEscorregador(0.58 + (i * 0.42) / 100)
    const h = rampa((z - 23) / 9)[1]
    expect(y - h).toBeGreaterThan(0)
    expect(y - h).toBeLessThan(0.071)
  }
})
test('a câmera da escada mantém a visão fora do quiosque e do carrossel', () => {
  const { parque, hero, cam } = montar()
  for (let i = 0; i <= 180; i++) {
    parque.animar('toboga', i / 180, 0, hero, cam, false)
    for (let j = 0; j <= 12; j++) {
      const p = cam.position.clone().lerp(hero.position, j / 12)
      expect(Math.hypot(p.x - 101, p.z - 15)).toBeGreaterThan(6)
      expect(Math.hypot(p.x - 76, p.z - 17)).toBeGreaterThan(6.5)
    }
  }
})

test('nove atrações preservam pivô, enquadramento e obstáculos ao girar e deslocar a implantação', () => {
  const angulo = 1.13
  const origem = { x: -175, z: -642, angulo }
  const criar = (origem, h) => {
    const volumes = []
    const parque = construirParque({
      scene: new Scene(),
      origem,
      land: () => h,
      baloes: new BoxGeometry(1, 1, 1),
      solid: (x, z, w, d, a, _, base) => {
        if (base === h && volumes.length < 1000) volumes.push({ x, z, w, d, a })
        return { setEnabled() {} }
      },
    })
    return { parque, volumes, hero: new Group(), cam: new PerspectiveCamera(47, 1, 0.09, 480) }
  }
  const a = criar(undefined, 6),
    b = criar(origem, 11)
  const eixo = new Vector3(0, 1, 0),
    dist = new Vector3(origem.x, 5, origem.z)
  const transformar = (v) => v.clone().applyAxisAngle(eixo, angulo).add(dist)
  const giro = new Group()
  giro.rotation.y = angulo
  const preparado = a.volumes.filter((v) => v.z > -30)
  expect(preparado.length).toBeGreaterThan(9)
  for (const [j, v] of preparado.entries()) {
    const u = b.volumes[j]
    const centro = transformar(new Vector3(v.x, 6, v.z))
    expect(Math.hypot(centro.x - u.x, centro.z - u.z)).toBeLessThan(1e-6)
    expect(Math.abs(u.a - v.a - angulo)).toBeLessThan(1e-6)
  }
  for (const id of [
    'roda',
    'carrossel',
    'montanha',
    'trem',
    'balanco',
    'toboga',
    'pulo',
    'barco',
    'baloes',
  ]) {
    for (const fixa of [true, false])
      for (let j = 0; j <= 120; j++) {
        for (const e of [a, b]) e.parque.animar(id, j / 120, 0, e.hero, e.cam, fixa, j / 60)
        for (const k of ['hero', 'cam']) {
          expect(transformar(a[k].position).distanceTo(b[k].position)).toBeLessThan(1e-5)
          expect(
            a[k].quaternion.clone().premultiply(giro.quaternion).angleTo(b[k].quaternion),
          ).toBeLessThan(1e-5)
        }
      }
  }
})
