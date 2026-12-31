import { afterAll, beforeAll, expect, test } from 'bun:test'
import R from '@dimforge/rapier3d-compat'
import { BoxGeometry, Scene } from 'three'
import { LAGUINHO, leito } from '../src/aventura/aguas'
import { construirParque } from '../src/aventura/brinquedos'
import { criarMovimento, locomover } from '../src/aventura/fisica/locomocao'
import { MundoDasIlhas } from '../src/aventura/fisica/mundo'
import { cavalinhos, cestos, embarqueProximo } from '../src/aventura/parque/exploracao'

const piso = LAGUINHO.piso
const terrain = (x, z) => leito(x, z, piso)
let world, avatar
beforeAll(async () => {
  await R.init()
  world = new MundoDasIlhas()
  avatar = world.criarAvatar()
  construirParque({
    scene: new Scene(),
    solid: (x, z, w, d, a = 0, casa = false, b = terrain(x, z), h = 6, c = false) =>
      world.criarObstaculo(x, z, w, d, a, casa, b, h, c),
    land: terrain,
    baloes: new BoxGeometry(),
  })
  const vertices = [],
    indices = []
  for (let j = 0; j <= 50; j++)
    for (let i = 0; i <= 50; i++) {
      const x = 24 + i * 2,
        z = -20 + j * 2,
        k = i + 51 * j
      vertices.push(x, terrain(x, z), z)
      if (i * j) indices.push(k - 52, k - 1, k, k - 52, k, k - 51)
    }
  world.createCollider(R.ColliderDesc.trimesh(new Float32Array(vertices), new Uint32Array(indices)))
  world.sincronizar()
})
afterAll(() => world.free())
function caminhar(x, z, rapido = false) {
  const mov = criarMovimento(),
    user = { x, z, y: terrain(x, z) + 0.05, vy: 0, angle: 0 }
  mov.yaw = 0
  let t = 0
  const percurso = new Set()
  const trilha = []
  function ir(px, pz, pular = false) {
    mov.goal = { path: [{ x: px, z: pz }], best: Infinity, stall: 0 }
    mov.tapJump = pular
    for (let j = 0; j < 1200; j++) {
      locomover(mov, 1 / 60, {
        ...avatar,
        terrain,
        io: {},
        joy: [0, 0],
        controle: { x: 0, z: 0, giro: 0 },
        user,
        toast: () => {},
        correr: () => rapido,
        permitido: () => true,
        time: t++ / 60,
        opts: { reduce: false },
        onDeck: () => false,
      })
      trilha.push({ y: user.y, z: user.z })
      percurso.add(mov.nadando ? 'fundo' : mov.molhado ? 'raso' : 'seco')
      if (!mov.goal && Math.abs(user.vy) < 0.001 && j > 12) break
    }
    return embarqueProximo(user.x, user.z, user.y)
  }
  return { ir, user, mov, percurso, trilha }
}
for (const [id, x, z, caminho] of [
  ['roda', 57, 12.4, [[57, 6.9]]],
  ['carrossel', 76, 25, [[76, 21.4]]],
  [
    'baloes',
    49,
    32,
    [
      [49, 26],
      [50.85, 26],
    ],
  ],
  ['trem', 69.6, 52, [[69.6, 56]]],
  ['montanha', 89.6, 7, [[89.6, 4]]],
  ['pulo', 56, 41, [[49, 41]]],
  ['balanco', 78, 42, [[78, 37]]],
  [
    'toboga',
    90.8,
    35,
    [
      [90.8, 22],
      [93, 22],
    ],
  ],
  ['barco', 94, 51, [[94, 47.45]]],
]) {
  for (const rapido of [true, false])
    test('acesso físico sem atalho • ' + id + (rapido ? ' correndo' : ' andando'), () => {
      const { ir, user } = caminhar(x, z, rapido)
      let a
      for (const [px, pz] of caminho) a = ir(px, pz)
      expect([a?.id, ...(!a ? [user] : [])]).toEqual([id])
      if (id === 'toboga') expect(a.fracao).toBeGreaterThan(0.42)
    })
}
for (const salto of [false, true])
  test('laguinho • entra ' + (salto ? 'saltando' : 'andando') + ', nada e sai sem atalho', () => {
    const { ir, user, mov, percurso } = caminhar(102, 43)
    ir(94, 43, salto)
    expect(mov.nadando).toBe(true)
    expect(user.y).toBeCloseTo(5.54, 1)
    ir(85, 43)
    expect(user.x).toBeLessThan(86)
    expect(mov.molhado).toBe(false)
    expect([...percurso].sort()).toEqual(['fundo', 'raso', 'seco'])
  })
test('a escolha corresponde a cada sela e cesto', () => {
  for (const opcoes of [cavalinhos, cestos])
    for (const [i, { x, z }] of opcoes.entries())
      expect(embarqueProximo(x, z, piso + 0.72)?.indice).toBe(i)
})

test('a escada lateral não prende a cápsula nem a deixa descer entre dois degraus', () => {
  for (const x of [90.39, 90.8, 91.2]) {
    const { ir, user, trilha } = caminhar(x, 35)
    ir(x, 22)
    expect(user.y).toBeGreaterThan(piso + 4.1)
    const meio = trilha.filter((p) => p.z < 33.2 && p.z > 23.1)
    expect(meio.length).toBeGreaterThan(200)
    for (let i = 1; i < meio.length; i++) {
      expect(meio[i - 1].z - meio[i].z).toBeGreaterThan(0.015)
      expect(meio[i].y).toBeGreaterThanOrEqual(meio[i - 1].y)
    }
  }
})
test('a escada frontal permite chegar andando ao alto e escolher quando escorregar', () => {
  for (const rapido of [true, false]) {
    const { ir, user, mov, trilha } = caminhar(93, 18, rapido)
    const embarque = ir(93, 22)
    expect(embarque?.acao).toBe('Escorregar')
    expect(mov.naEscada).toBe(false)
    expect(user.y).toBeGreaterThan(piso + 4)
    for (let i = 1; i < trilha.length; i++)
      expect(Math.abs(trilha[i].y - trilha[i - 1].y)).toBeLessThan(0.09)
  }
})
