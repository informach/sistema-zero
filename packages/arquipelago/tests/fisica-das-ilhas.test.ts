import { expect, test } from 'bun:test'
import R from '@dimforge/rapier3d-compat'
import { PerspectiveCamera } from 'three'
import { acessoMovel } from '../src/aventura/fisica/acesso'
import { bracoCamera } from '../src/aventura/fisica/camera'
import { ALTURA_AVATAR, CORPO, RECUO_OBSTACULO } from '../src/aventura/fisica/corpo'
import { criarMovimento, recuperarAltura } from '../src/aventura/fisica/locomocao'
import { MundoDasIlhas } from '../src/aventura/fisica/mundo'
import { posicionar } from '../src/aventura/fisica/teleporte'
import { poseVisual, relogio } from '../src/aventura/simulacao'

await R.init()
const jogador = () => ({ x: 0, y: 0, z: 0, angle: 0, vy: 0 })
test('cápsula e volumes compostos usam metros, meia-extensão, rotação Y e recuo na base', () => {
  const w = new MundoDasIlhas()
  try {
    const { body } = w.criarAvatar()
    expect(ALTURA_AVATAR).toBe(1.62)
    expect(RECUO_OBSTACULO).toBe(0.08)
    expect(2 * (body.halfHeight() + body.radius())).toBeCloseTo(ALTURA_AVATAR, 5)
    expect(body.radius()).toBeCloseTo(CORPO.raio, 5)
    for (const x of [-2, 2]) {
      const c = w.criarObstaculo(x, 3, 1, 4, Math.PI / 2, true, 5, 2, false)
      expect({ ...c.halfExtents() }).toEqual({ x: 0.5, y: 1, z: 2 })
      expect(c.translation().y).toBeCloseTo(5.92, 5)
      expect(c.rotation().y).toBeCloseTo(Math.SQRT1_2, 5)
      expect(c.rotation().w).toBeCloseTo(Math.SQRT1_2, 5)
    }
    expect(() => w.criarObstaculo(0, 0, 1, 0, 0, false, 0, 1, false)).toThrow()
    w.createRigidBody(R.RigidBodyDesc.dynamic())
    expect(() => w.sincronizar()).toThrow('integração')
  } finally {
    w.free()
  }
})
test('recuperar apenas abaixo de 34 cm registra a posição original', () => {
  const u = jogador(),
    y: number[] = []
  for (const altura of [-0.34, -0.34001]) {
    u.y = altura
    recuperarAltura(u, 0, (p) => y.push(p.y))
  }
  expect(y).toEqual([-0.34001])
  expect(u.y).toBe(0.08)
})
test('F17 destino inválido não altera o estado, destino válido limpa salto e interpolação', () => {
  const mov = criarMovimento(),
    u = jogador(),
    pose = poseVisual(),
    sim = relogio()
  mov.salto = { vx: 2, vz: 1, tempo: 0.02 }
  mov.tapJump = true
  mov.velocity.x = 2
  u.vy = 3
  pose.antes(u)
  sim.quadro(0)
  const sincronizar = () => {
    pose.reset()
    sim.pausar()
  }
  expect(posicionar(u, mov, 0, 0, NaN, 0, sincronizar)).toBeFalse()
  expect(sim.geracao).toBe(0)
  expect(u.vy).toBe(3)
  expect(posicionar(u, mov, 20, 12, 2, 1, sincronizar)).toBeTrue()
  expect([u.x, u.y, u.z, u.vy, mov.velocity.x, mov.velocity.z]).toEqual([20, 2.12, 12, 0, 0, 0])
  expect(mov.salto).toBeNull()
  expect(mov.tapJump).toBeFalse()
  expect(sim.quadro(10000)).toBe(0)
})
for (const aspecto of [390 / 844, 844 / 390])
  test('câmera recolhe imediatamente e retorna pelo tempo nas passagens • ' + aspecto, () => {
    const w = new MundoDasIlhas()
    try {
      const { body } = w.criarAvatar(),
        u = jogador()
      const camera = new PerspectiveCamera(47, aspecto, 0.09, 480)
      const parede = w.criarObstaculo(0, 2, 4, 0.14, 0, true, 0, 3, false)
      const consulta = bracoCamera(R, w, body)
      const ajustar = (dt: number) => {
        camera.position.set(0, 1.4, 6)
        return consulta.ajustar(camera, u, 1.4, dt)!
      }
      function retorno(hz: number) {
        parede.setEnabled(true)
        w.sincronizar()
        expect(ajustar(1 / hz)).toBeLessThan(1.9)
        parede.setEnabled(false)
        w.sincronizar()
        let distancia = 0
        for (let i = 0; i < hz / 10; i++) distancia = ajustar(1 / hz)
        return distancia
      }
      expect(retorno(30)).toBeCloseTo(retorno(120), 6)
      expect(acessoMovel(R, w, body, u, { x: 0, y: 1.22, z: 4.5 })).toBeTrue()
      expect(acessoMovel(R, w, body, u, { x: 0, y: 1.22, z: 4.501 })).toBeFalse()
      w.criarObstaculo(0, 2, 0.8, 0.8, 0, true, 0, 3, true)
      w.sincronizar()
      expect(acessoMovel(R, w, body, u, { x: 0, y: 1.22, z: 4 })).toBeFalse()
    } finally {
      w.free()
    }
  })
