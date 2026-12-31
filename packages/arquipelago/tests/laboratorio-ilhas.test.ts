import { beforeAll, expect, test } from 'bun:test'
import R from '@dimforge/rapier3d-compat'
import { PerspectiveCamera } from 'three'
import { centroDoRio, MAR } from '../src/aventura/aguas'
import { trajetoLivre } from '../src/aventura/canoa'
import {
  acessoMovel,
  apoioMovel,
  bracoCamera,
  camada,
  grupo,
  moverCapsula,
  noChao,
} from '../src/aventura/contato'
import { CORPO, MUNDO } from '../src/aventura/motor'
import { controleAnalogico, poseVisual, relogio } from '../src/aventura/simulacao'

beforeAll(async () => {
  await R.init()
})
interface Bancada {
  w: R.World
  u: { x: number; y: number; z: number; vy: number; angle: number }
  caixa(
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    tipo?: number,
  ): R.Collider & { funcao?: string }
  corpo: R.Collider
  andar(dt: number, x: number, z: number): void
  motor: R.KinematicCharacterController
}
function laboratorio<T>(exercicio: (b: Bancada) => T) {
  const w = new R.World({ x: 0, y: -MUNDO.gravidade, z: 0 })
  try {
    const caixa: Bancada['caixa'] = (x, y, z, a, b, c, tipo = camada.mundo) =>
      w.createCollider(
        R.ColliderDesc.cuboid(a, b, c).setTranslation(x, y, z).setCollisionGroups(grupo(tipo)),
      )
    caixa(0, -0.5, 0, 120, 0.5, 120)
    const corpo = w.createCollider(
      R.ColliderDesc.capsule(CORPO.meiaAltura, CORPO.raio).setCollisionGroups(grupo(camada.corpo)),
    )
    const motor = w.createCharacterController(0.012)
    motor.enableSnapToGround(0.26)
    motor.enableAutostep(MUNDO.degrau, 0.16, false)
    motor.setMaxSlopeClimbAngle((MUNDO.sobeAte * Math.PI) / 180)
    const u = { x: 0, y: 0.02, z: 0, vy: 0, angle: 0 }
    const andar: Bancada['andar'] = (dt, x, z) => {
      u.vy -= MUNDO.gravidade * dt
      const d = moverCapsula(motor, corpo, u, { x, z }, dt, CORPO.doCentroAoPe)
      u.x += d.x
      u.y += d.y
      u.z += d.z
      if (motor.computedGrounded() && u.vy < 0) u.vy = 0
    }
    w.step()
    return exercicio({ w, u, caixa, corpo, andar, motor })
  } finally {
    w.free()
  }
}
test('10 s a 30, 60, 90, 120 e 144 Hz com o mesmo salto e a mesma distância', () => {
  const repetir = (fps: number) =>
    laboratorio(({ u, andar }) => {
      const r = relogio()
      let pico = 0
      for (let i = 0; i <= fps * 10; i++)
        r.avancar(r.quadro((i * 1000) / fps), (dt) => {
          if (r.tick === 60) u.vy = MUNDO.pulo
          andar(dt, 4.5, 0)
          pico = Math.max(pico, u.y)
        })
      expect(r.tick).toBe(600)
      expect(pico).toBeGreaterThan(0.5)
      expect(u.x).toBeCloseTo(45, 1)
      return [u.x, pico]
    })
  const referencia = repetir(60)
  for (const f of [30, 90, 120, 144]) expect(repetir(f)).toEqual(referencia)
})
test('100 bordas, inclusive comandos mantidos e zona morta', () => {
  const c = controleAnalogico()
  let x = 0,
    y = 0
  for (let i = 0; i < 100; i++)
    for (const pressed of [true, true, true, false]) {
      c.atualizar({ axes: [0.05, -0.02], buttons: [{ pressed }, { pressed }] })
      expect(c.x).toBe(0)
      x += Number(c.pulo)
      y += Number(c.acao)
    }
  expect([x, y]).toEqual([100, 100])
})
test('30 s suspenso, limite de recuperação e salto de posição', () => {
  const r = relogio(),
    p = poseVisual(),
    u = { x: 0, y: 1, z: 0, angle: 3.13 }
  r.quadro(0)
  r.pausar()
  expect(r.quadro(30000)).toBe(0)
  r.avancar(0.125, () => {})
  expect(r.tick).toBe(5)
  p.antes(u)
  u.x = 0.4
  u.angle = -3.13
  p.depois(u)
  expect(p.ler(u, 0.5).x).toBeCloseTo(0.2)
  expect(p.ler(u, 0.5).angle).toBeCloseTo(Math.PI)
  u.z = -700
  expect(p.ler(u, 0.1)).toBe(u)
})
test('parede fina, deslizamento, teto, sensor e margem de apoio', () =>
  laboratorio(({ w, u, caixa, andar }) => {
    caixa(1, 2, 0, 0.012, 2, 9)
    caixa(0, 2.1, 0, 4, 0.05, 4)
    caixa(0.23, 2, 0, 0.02, 2, 4, camada.sensor).setSensor(true)
    w.step()
    u.vy = 23
    andar(1 / 60, 125, 7)
    expect(u.x).toBeGreaterThan(0.3)
    expect(u.x).toBeLessThan(1)
    expect(u.z).toBeGreaterThan(0.02)
    for (let i = 0; i < 3; i++) andar(1 / 60, 3, 6)
    expect(u.vy).toBeLessThanOrEqual(0)
    const contato = { computedGrounded: () => false }
    expect(noChao(contato, { vy: 0, y: 0.03 }, 0, false)).toBe(false)
    expect(noChao(contato, { vy: 0, y: 0.03 }, 0, true)).toBe(true)
  }))
test('porta e parede entre avatar, câmera e móvel, nos dois sentidos', () =>
  laboratorio(({ w, caixa, corpo, u }) => {
    const parede = caixa(0, 2, 2, 2, 2, 0.09, camada.casa)
    w.step()
    const camera = new PerspectiveCamera()
    const braco = bracoCamera(R, w, corpo)
    const ponto = { x: 0, y: 0.7, z: 3 }
    for (let i = 0; i < 10; i++) {
      parede.setEnabled(true)
      w.step()
      camera.position.set(0, 1.4, 6)
      const d = braco.ajustar(camera, u, 1.38, 1 / 60)
      if (d === undefined) throw Error('Braço da câmera sem comprimento')
      expect(d).toBeLessThan(1.8)
      expect(d).toBeGreaterThan(1)
      expect(acessoMovel(R, w, corpo, u, ponto)).toBe(false)
      parede.setEnabled(false)
      w.step()
      expect(acessoMovel(R, w, corpo, u, ponto)).toBe(true)
      camera.position.set(0, 1.4, 6)
      const retorno = braco.ajustar(camera, u, 1.38, 1 / 60)
      expect(retorno).toBeGreaterThan(d)
      expect(retorno).toBeLessThan(3)
    }
  }))
test('o casco não atravessa uma barreira entre posições livres', () => {
  const z = 189,
    x = centroDoRio(z)
  const u = { x: x - 3, z }
  expect(trajetoLivre(u, x + 3, z, 2, () => MAR - 3)).toBe(true)
  expect(trajetoLivre(u, x + 3, z, 2, (a) => (Math.abs(a - x) < 0.1 ? MAR + 1 : MAR - 3))).toBe(
    false,
  )
})
test('o pé acompanha translação e rotação uma única vez e solta ao desativar', () =>
  laboratorio(({ w, caixa }) => {
    const plataforma = caixa(0, 0.5, 0, 3, 0.1, 3, camada.apoio)
    plataforma.funcao = 'apoio'
    const motor = {
      numComputedCollisions: () => 1,
      computedCollision: () => ({ normal1: { y: 1 }, collider: plataforma }),
    }
    const apoio = apoioMovel()
    apoio.registrar(motor)
    plataforma.setTranslation({ x: 0.1, y: 0.6, z: 0 })
    plataforma.setRotation({ x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 })
    w.step()
    const p = { x: 1, z: 0 },
      d = apoio.deslocar(p)
    if (!d) throw Error('O apoio foi perdido')
    expect(d.x).toBeCloseTo(-0.9)
    expect(d.y).toBeCloseTo(0.1)
    expect(d.z).toBeCloseTo(-1)
    expect(apoio.deslocar(p)).toBeUndefined()
    apoio.registrar(motor)
    plataforma.setEnabled(false)
    expect(apoio.deslocar(p)).toBeUndefined()
  }))
test('degrau baixo, rampa e canto fechado conservam o apoio', () =>
  laboratorio(({ w, caixa, andar, u }) => {
    caixa(1.5, 0.075, 0, 0.65, 0.075, 2)
    const a = 0.16
    caixa(3.52, 0.26, 0, 1.44, 0.1, 2).setRotation({
      x: 0,
      y: 0,
      z: Math.sin(a / 2),
      w: Math.cos(a / 2),
    })
    caixa(6, 1.5, 0, 0.1, 1.5, 4)
    caixa(4, 1.5, 2, 2, 1.5, 0.1)
    w.step()
    let pico = 0
    for (let i = 0; i < 150; i++) {
      andar(1 / 60, 3, i < 90 ? 0 : 3)
      pico = Math.max(pico, u.y)
    }
    expect(pico).toBeGreaterThan(0.38)
    expect(u.x).toBeGreaterThan(4.8)
    expect(u.x).toBeLessThan(5.9)
    expect(u.z).toBeLessThan(1.9)
  }))

test('F04 no ar, a parede bloqueia apenas a componente normal', () =>
  laboratorio(({ w, caixa, u, andar }) => {
    caixa(0.7, 2, 0, 0.05, 2, 4)
    w.step()
    u.y = 1.5
    u.vy = 2
    for (let i = 0; i < 20; i++) andar(1 / 60, 3, 2)
    expect(u.x).toBeLessThan(0.65 - CORPO.raio)
    expect(u.z).toBeCloseTo((2 * 20) / 60, 3)
    expect(u.y).toBeGreaterThan(1)
  }))

test('F05 descer três degraus de 15 cm conserva a altura dentro da aderência', () =>
  laboratorio(({ w, caixa, u, andar }) => {
    for (let j = 0; j < 3; j++) caixa(j, (3 - j) * 0.075, 0, 0.5, (3 - j) * 0.075, 1)
    w.step()
    u.y = 0.47
    for (let i = 0; i < 120; i++) {
      const antes = u.y
      andar(1 / 60, 1.6, 0)
      expect(u.y - antes).toBeLessThan(0.01)
      expect(antes - u.y).toBeLessThan(0.18)
    }
    expect(u.x).toBeGreaterThan(3)
    expect(u.y).toBeLessThan(0.04)
  }))

test('F07 a rampa de 65 graus supera o limite de subida do avatar', () =>
  laboratorio(({ w, caixa, u, andar }) => {
    const a = (65 * Math.PI) / 180
    caixa(1 + 2 * Math.cos(a), 2 * Math.sin(a), 0, 2, 0.09, 2).setRotation({
      x: 0,
      y: 0,
      z: Math.sin(a / 2),
      w: Math.cos(a / 2),
    })
    w.step()
    for (let i = 0; i < 150; i++) andar(1 / 60, 2, 0)
    expect(u.x).toBeLessThan(1.4)
    expect(u.y).toBeLessThan(0.25)
  }))
