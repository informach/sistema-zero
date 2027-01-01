import { beforeAll, expect, test } from 'bun:test'
import R from '@dimforge/rapier3d-compat'
import { patio } from '@sistemazero/arquipelago-contracts/patio/planta'
import {
  adjacente,
  eixos,
  type Sentido,
  venceu,
} from '@sistemazero/arquipelago-contracts/patio/regras'
import { PerspectiveCamera } from 'three'
import { controlador } from '../../playground/patio/controlador'
import { centro, piso, unidade } from '../../playground/patio/recinto'
import { bracoCamera } from '../../src/aventura/fisica/camera'
import { RECUO_OBSTACULO } from '../../src/aventura/fisica/corpo'
import { relogio } from '../../src/aventura/simulacao'

beforeAll(async () => {
  await R.init()
})
for (const i of patio.salas.keys()) {
  const r = patio.salas[i]!,
    ref = patio.referencias[i]!
  test(`sala ${r.nivel} • percorrer a pé com o integrador da ilha`, () => {
    const c = controlador(r, () => {})
    let casa = r.inicio
    function andar(d: Sentido, empurrar = false) {
      const [dx, dz] = eixos[d]
      casa = adjacente(r, casa, d)
      const { x, z } = centro(r, casa)
      c.ambiente.joy = [dx, dz]
      for (let n = 0; n < 125; n++) {
        c.simular()
        if (empurrar ? c.face()?.d === d : (x - c.user.x) * dx + (z - c.user.z) * dz < 0.05) break
      }
      c.ambiente.joy = [0, 0]
      if (empurrar) {
        expect(c.face()?.d).toBe(d)
        c.simular(true)
        expect(c.ocupado).toBe(true)
        for (let n = 0; n < 90; n++) c.simular()
        expect(c.ocupado).toBe(false)
        c.ambiente.joy = [dx, dz]
        for (let n = 0; n < 90 && (x - c.user.x) * dx + (z - c.user.z) * dz > 0.05; n++) c.simular()
        c.ambiente.joy = [0, 0]
      }
      for (let n = 0; n < 10; n++) c.simular()
      expect(Math.hypot(c.user.x - x, c.user.z - z)).toBeLessThan(0.32)
    }
    try {
      for (const [k, x, z, path, n] of ref.steps) {
        for (const [j, d] of [...path].entries()) andar(d as Sentido, j === path.length - 1)
        expect(c.estado[k]).toBe(x + z * r.w)
        expect(c.sala.grades.filter((g) => !g.col.isEnabled())).toHaveLength(n)
      }
      expect(venceu(r, c.estado)).toBe(true)
      expect(c.sala.saida.col.isEnabled()).toBe(false)
      for (const d of ref.walkOut) andar(d as Sentido)
      expect(casa).toBe(r.fim)
    } finally {
      c.sala.mundo.free()
    }
  })
  test(`sala ${r.nivel} • corrida e salto contra cada grade fechada dos dois lados`, () => {
    for (const t of r.travas)
      for (const sinal of [-1, 1]) {
        const c = controlador(r, () => {})
        try {
          const { x, z } = centro(r, t.grade)
          const dx = t.vertical ? sinal : 0,
            dz = t.vertical ? 0 : sinal
          Object.assign(c.user, { x: x - dx * unidade, z: z - dz * unidade, y: piso + 0.81 })
          c.ambiente.correr = () => true
          c.ambiente.joy = [dx, dz]
          c.mov.tapJump = true
          for (let n = 0; n < 80; n++) {
            c.simular(true)
            expect((c.user.x - x) * dx + (c.user.z - z) * dz).toBeLessThan(0)
          }
          expect(c.sala.grades.every((g) => g.col.isEnabled())).toBe(true)
        } finally {
          c.sala.mundo.free()
        }
      }
  })
}

test('corredor de ensaio • corrida, salto, rampa, parede e recuo de câmera', () => {
  const c = controlador(patio.salas[3]!, () => {})
  const { mundo, avatar } = c.sala
  try {
    const obstaculo = (x: number, z: number, w: number, d: number, h: number, base: number) =>
      mundo.criarObstaculo(x, z, w, d, 0, false, base + RECUO_OBSTACULO, h, false)
    obstaculo(40, 0, 28, 2.1, 0.3, piso - 0.3)
    for (const z of [-1.21, 1.21]) obstaculo(40, z, 28, 0.32, 2.4, piso)
    const rampa = obstaculo(43, 0, 4.123, 2.1, 0.2, piso + 0.3)
    const a = Math.atan(0.25) / 2
    rampa.setRotation({ x: 0, y: 0, z: Math.sin(a), w: Math.cos(a) })
    obstaculo(46, 0, 2, 2.1, 1, piso)
    obstaculo(47, 0, 0.32, 2.1, 2.4, piso + 1)
    obstaculo(38, 0, 1.2, 1.45, 0.634, piso)
    mundo.sincronizar()
    Object.assign(c.user, { x: 29, z: 0, y: piso })
    c.ambiente.correr = () => true
    c.ambiente.joy = [1, 0]
    for (let n = 0; n < 35; n++) c.simular()
    expect(c.mov.velocity.x).toBeCloseTo(5.712)
    let apice = 0
    c.mov.tapJump = true
    for (let n = 0; n < 60; n++) {
      c.simular()
      apice = Math.max(apice, c.user.y - piso)
    }
    expect(apice).toBeCloseTo(0.934, 1)
    for (let n = 0; n < 30; n++) c.simular()
    expect(c.user.x).toBeLessThan(37.3)
    c.mov.tapJump = true
    for (let n = 0; n < 145; n++) c.simular()
    expect(c.user.x).toBeGreaterThan(46)
    expect(c.user.x).toBeLessThan(47)
    expect(c.user.y - piso).toBeCloseTo(1, 1)
    const cam = new PerspectiveCamera()
    cam.position.set(c.user.x, c.user.y + 1, 6)
    const braco = bracoCamera(R, mundo, avatar.body)
    braco.ajustar(cam, c.user, 1, 1 / 60)
    expect(cam.position.z).toBeLessThan(1)
    expect(cam.position.z).toBeGreaterThan(0.2)
  } finally {
    mundo.free()
  }
})
test('pisar, pousar e tentar empurrar no ar não abrem a grade', () => {
  for (const i of [3, 7]) {
    const r = patio.salas[i]!
    for (const t of r.travas) {
      const c = controlador(r, () => {})
      try {
        Object.assign(c.user, centro(r, t.placa))
        for (let n = 0; n < 90; n++) {
          c.mov.tapJump = n === 8
          c.simular(true)
        }
        expect(c.sala.grades.every((g) => g.col.isEnabled())).toBe(true)
        expect(c.estado).toEqual({ ...r.caixas, p: r.inicio, memoria: false })
      } finally {
        c.sala.mundo.free()
      }
    }
  }
})

test('a interação não substitui um pulo nem transporta quem entra no caminho', () => {
  const c = controlador(patio.salas[7]!, () => {})
  try {
    c.ambiente.joy = [1, 0]
    for (let n = 0; n < 65; n++) c.simular()
    c.ambiente.joy = [0, 0]
    for (let n = 0; n < 18; n++) c.simular()
    c.mov.tapJump = true
    c.simular(true)
    expect(c.ocupado).toBe(false)
    expect(c.user.vy).toBeGreaterThan(0)
    for (let n = 0; n < 120; n++) c.simular()
    c.simular(true)
    expect(c.ocupado).toBe(true)
    c.mov.tapJump = true
    c.simular()
    expect(c.user.vy).toBeGreaterThan(0)
    Object.assign(c.user, { x: 4.2, y: piso, vy: 0 })
    for (let n = 0; n < 100; n++) c.simular(true)
    expect(c.ocupado).toBe(true)
    expect(c.user.x).toBeCloseTo(4.2, 2)
    expect(c.estado.a).toBe(8)
    expect(c.desfazer()).toBe(true)
    expect(c.sala.blocos.get('a')!.translation().x).toBeCloseTo(2.1)
    expect(c.ocupado).toBe(false)
  } finally {
    c.sala.mundo.free()
  }
})
test('15, 30, 60 e 120 Hz • paridade dos passos antes, durante e depois da soleira', () => {
  for (const hz of [15, 30, 60, 120]) {
    const c = controlador(patio.salas[3]!, () => {})
    try {
      const livre = controlador(c.r, () => {})
      try {
        livre.sala.mundo.criarObstaculo(
          42,
          3.15,
          10.5,
          12.6,
          0,
          false,
          piso + RECUO_OBSTACULO - 1,
          1,
          false,
        )
        livre.sala.mundo.sincronizar()
        // Partida da soleira sul para dentro da sala, longe do bloco.
        const x = c.user.x,
          z = c.user.z + 1.5
        Object.assign(c.user, { x, z })
        Object.assign(livre.user, { x: 42, z })
        const tempo = relogio()
        for (const jogo of [c, livre]) jogo.ambiente.joy = [0, -1]
        for (let i = 0; i < hz; i++)
          tempo.avancar(1 / hz, () => {
            for (const jogo of [c, livre]) {
              jogo.mov.tapJump = tempo.tick === 2 || tempo.tick === 52
              jogo.simular()
            }
            expect(c.user.z).toBeCloseTo(livre.user.z, 3)
            expect(Math.abs(c.user.y - livre.user.y)).toBeLessThan(0.002)
            expect(c.mov.onGround).toBe(livre.mov.onGround)
          })
        expect(tempo.tick).toBe(60)
      } finally {
        livre.sala.mundo.free()
      }
    } finally {
      c.sala.mundo.free()
    }
  }
})
