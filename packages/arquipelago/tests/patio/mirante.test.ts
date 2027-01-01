import { beforeAll, expect, test } from 'bun:test'
import R from '@dimforge/rapier3d-compat'
import { percorrerEscorregador, pista, rampa } from '../../src/aventura/escorregador'
import { apoioMovel } from '../../src/aventura/fisica/apoio'
import { RECUO_OBSTACULO } from '../../src/aventura/fisica/corpo'
import type { Ambiente } from '../../src/aventura/fisica/estado'
import { criarMovimento, locomover } from '../../src/aventura/fisica/locomocao'
import { MundoDasIlhas } from '../../src/aventura/fisica/mundo'
import {
  construir,
  curva,
  descida,
  naEstrutura,
  pe,
  pouso,
  topo,
  x,
  z,
} from '../../src/aventura/patio/mirante'
import { piso } from '../../src/aventura/patio/terreno'
import { passo } from '../../src/aventura/simulacao'

beforeAll(async () => {
  await R.init()
})
test('a curva preserva o parque, a tangente e o sentido de descida', () => {
  expect(percorrerEscorregador(0)).toEqual([93, 0.025, 19.4, 0])
  expect(percorrerEscorregador(0.42)[1]).toBe(4.125)
  expect(pista(0, 0, -Math.PI / 2, 3, 2, 7)(1)[0]).toBe(-7)
  for (let i = 0; i <= 100; i++) {
    const t = i / 100
    const [a, h, b] = rampa(t)
    expect(a).toBe(93)
    expect(h).toBeCloseTo(2.16 + 1.96 * Math.cos(Math.PI * t), 10)
    expect(b).toBeCloseTo(23 + 9 * t, 10)
    const [u, y, v, ang, tangente] = curva(t)
    expect(v).toBe(z)
    expect(u).toBeCloseTo(x + 3.5 + 9 * t, 10)
    expect(y).toBeCloseTo(topo - 1.5 + 1.5 * Math.cos(Math.PI * t), 10)
    expect(ang).toBe(Math.PI / 2)
    expect(tangente).toBeCloseTo(Math.atan2(1.5 * Math.PI * Math.sin(Math.PI * t), 9), 10)
  }
})
function teste() {
  const mov = criarMovimento()
  const user = { x: x + 2.4, y: topo + 0.03, z, vy: 0, angle: 0 }
  const estado = { pausa: false, neutro: true, livre: true, curta: false }
  const passeio = descida({
    user,
    mov,
    place(a, b) {
      user.x = a
      user.z = b
      user.y = piso + 0.12
    },
    livre: () => !estado.pausa,
    neutro: () => estado.neutro,
    reduzir: () => estado.curta,
    destinoLivre: () => estado.livre,
  })
  function avancar(n: number) {
    for (let i = 0; i < n; i++) passeio.passo(passo)
  }
  return { estado, user, mov, passeio, avancar }
}
test('não iniciar no chão, saltando, longe, sem pouso ou antes do comando', () => {
  const { estado, mov, user, passeio, avancar } = teste()
  avancar(3600)
  expect(passeio.ativa).toBeFalse()
  user.y = piso
  expect(passeio.iniciar()).toBeFalse()
  user.y = topo
  user.x = x
  expect(passeio.iniciar()).toBeFalse()
  user.x = x + 2.4
  mov.onGround = false
  expect(passeio.iniciar()).toBeFalse()
  mov.onGround = true
  estado.livre = false
  expect(passeio.iniciar()).toBeFalse()
})
test('pausa, repetição, interrupção, mapa, bloqueio tardio e retirada do perfil', () => {
  const { user, passeio, estado, avancar } = teste()
  expect(passeio.iniciar()).toBeTrue()
  avancar(44)
  expect(passeio.sentada).toBeTrue()
  const meio = { ...user }
  estado.pausa = true
  avancar(120)
  expect(user).toEqual(meio)
  expect(passeio.iniciar()).toBeFalse()
  estado.pausa = false
  passeio.interromper()
  expect(user.y).toBeGreaterThanOrEqual(topo)
  expect(user.x).toBe(x)
  avancar(1)
  user.x = x + 2.4
  user.z = z
  expect(passeio.iniciar()).toBeTrue()
  avancar(44)
  estado.livre = false
  avancar(100)
  expect(user.x).toBe(x)
  estado.livre = true
  user.x = x + 2.4
  user.z = z
  expect(passeio.iniciar()).toBeTrue()
  user.x = 93
  avancar(10)
  expect(user.x).toBe(93)
  expect(passeio.ativa).toBeFalse()
  passeio.voltar()
  passeio.cancelar()
  expect(passeio.bloqueada).toBeFalse()
})
for (const curta of [true, false])
  test('frear, aguardar o controle neutro e sair na trilha • reduzido ' + curta, () => {
    const { estado, passeio, mov, user, avancar } = teste()
    estado.curta = curta
    expect(passeio.iniciar()).toBeTrue()
    estado.neutro = false
    avancar(10)
    expect(passeio.ativa).toBe(!curta)
    avancar(135)
    expect(user.x).toBe(pouso.x)
    expect(naEstrutura(user.x, user.z)).toBeFalse()
    expect(passeio.bloqueada).toBeTrue()
    mov.tapJump = true
    estado.neutro = true
    avancar(1)
    expect(passeio.bloqueada).toBeFalse()
    expect(mov.tapJump).toBeFalse()
  })
test('Rapier • entrada bloqueada pelos dois lados, subida, descida e saída lateral sem salto', () => {
  const world = new MundoDasIlhas()
  try {
    const avatar = world.criarAvatar()
    const escada = construir((a, b, w, d, ang = 0, casa = false, y = piso, h = 1, c = false) =>
      world.criarObstaculo(a, b, w, d, ang, casa, y, h, c),
    )
    world.criarObstaculo(x, z, 42, 42, 0, false, piso - 1 + RECUO_OBSTACULO, 1, false)
    const user = { x, y: piso + 0.04, z: pe + 1, vy: 0, angle: 0 }
    const ambiente: Ambiente = {
      ...avatar,
      user,
      io: {},
      joy: [0, 0],
      controle: { x: 0, z: 0, giro: 0 },
      toast: () => {},
      correr: () => true,
      naTorre: false,
      parque: { piso },
      apoio: apoioMovel(),
      aberta: false,
      bz: 0,
      ez: 0,
      permitido: () => true,
      time: 0,
      visitandoObra: false,
      lotX: 0,
      lotZ: () => 0,
      editI: 0,
      terrain: () => piso,
      opts: { reduce: false },
      onDeck: () => false,
    }
    const mov = criarMovimento()
    mov.yaw = 0
    function simular(dx: number, dz: number, n: number, salto = false) {
      ambiente.joy = [dx, dz]
      for (let i = 0; i < n; i++) {
        if (salto && i % 55 === 5) mov.tapJump = true
        ambiente.time += passo
        locomover(mov, passo, ambiente)
      }
    }
    world.sincronizar()
    simular(0, -1, 180, true)
    expect(user.z).toBeGreaterThan(pe)
    Object.assign(mov, criarMovimento(), { yaw: 0 })
    Object.assign(user, { x: pouso.x, y: piso + 0.04, z, vy: 0 })
    simular(-1, 0, 200, true)
    expect(user.x).toBeGreaterThan(x + 8)
    Object.assign(user, { x, y: piso + 0.04, z: pe + 1, vy: 0 })
    Object.assign(mov, criarMovimento(), { yaw: 0 })
    escada.trancar(false)
    world.sincronizar()
    simular(0, -1, 130)
    expect(user.y).toBeCloseTo(topo, 1)
    expect(user.z).toBeLessThan(z + 3.5)
    simular(0, 1, 128)
    expect(user.y).toBeCloseTo(piso, 1)
    expect(user.z).toBeGreaterThan(pe)
    simular(1, 0, 55)
    expect(user.x).toBeGreaterThan(x + 3)
  } finally {
    world.free()
  }
})
