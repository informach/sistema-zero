import { expect, spyOn, test } from 'bun:test'
import {
  approachObject3d,
  NavigationBlocked,
  planApproach3d,
} from '../runtime/check-approach-3d.mjs'

const floor = [
  { minX: -11, maxX: 0.6, minZ: -5, maxZ: 5 },
  { minX: 0.6, maxX: 4, minZ: 0.4, maxZ: 1.1 },
  { minX: 4, maxX: 6.1, minZ: -0.5, maxZ: 1.7 },
]
const actor = { x: -6.5, y: 0.8, z: 0.75, hw: 0.4, hh: 0.8, hd: 0.35 }

test('short navigation pulses survive a 250 ms render frame without extending the route budget', async () => {
  let now = 0,
    nextFrame = 250,
    frame = 0,
    x = 0,
    held = null,
    paints = 0
  const clock = spyOn(Date, 'now').mockImplementation(() => now)
  const advance = (ms) => {
    const until = now + ms
    while (nextFrame <= until) {
      now = nextFrame
      frame++
      if (held === 'ArrowRight') x += 0.2
      if (held === 'ArrowLeft') x -= 0.2
      nextFrame += 250
    }
    now = until
  }
  const page = {
    keyboard: {
      down: async (key) => {
        held = key
      },
      up: async () => {
        held = null
      },
    },
    waitForTimeout: async (ms) => advance(ms),
  }
  const read = async (paths) => {
    // The observation arrives just after a frame. An 80 ms pulse followed by
    // key-up fits entirely before the next frame and is lost by the old driver.
    advance(nextFrame - now)
    const values = {
      'personagem.position.x': x,
      'personagem.position.y': 0,
      'personagem.position.z': 0,
      'personagem.userData.sz.hw': 0.25,
      'personagem.userData.sz.hh': 0.5,
      'personagem.userData.sz.hd': 0.25,
      'personagem._szWorld._frameNo': frame,
      'alvo.position.x': 3,
      'alvo.position.y': 0,
      'alvo.position.z': 0,
      'alvo.userData.sz.hw': 0.25,
      'alvo.userData.sz.hh': 0.5,
      'alvo.userData.sz.hd': 0.25,
    }
    return paths.map((path) => ({
      found: Object.hasOwn(values, path),
      value: { format: 'sz-observed-v1', value: [0, values[path]] },
    }))
  }
  try {
    await approachObject3d(
      page,
      {
        actorPath: 'personagem',
        targetPath: 'alvo',
        walkable: [{ minX: -1, maxX: 4, minZ: -1, maxZ: 1 }],
        timeoutMs: 5000,
      },
      read,
      async (budget) => {
        expect(budget).toBeGreaterThan(0)
        expect(budget).toBeLessThanOrEqual(1000)
        paints++
        advance(nextFrame - now)
      },
    )
    expect(paints).toBeGreaterThan(0)
    expect(Math.abs(x - 3)).toBeLessThanOrEqual(0.4)
    expect(held).toBeNull()
    expect(now).toBeLessThanOrEqual(750 + 5000)
  } finally {
    clock.mockRestore()
  }
})
test('contato real encerra a última perna sem oscilar até o prazo com leituras lentas', async () => {
  let now = 0,
    x = -7,
    held = null,
    downs = 0
  const clock = spyOn(Date, 'now').mockImplementation(() => now)
  const advance = (ms) => {
    if (held === 'ArrowRight') x += (4 * ms) / 1000
    if (held === 'ArrowLeft') x -= (4 * ms) / 1000
    now += ms
  }
  const page = {
    keyboard: {
      down: async (key) => {
        advance(250)
        held = key
        downs++
      },
      up: async () => {
        advance(250)
        held = null
      },
    },
    waitForTimeout: async (ms) => advance(ms),
  }
  const boxes = {
    personagem: { x: -7, y: 0.8, z: 1 },
    flor: { x: 5, y: 0.8, z: 1 },
    regador: { x: -2, y: 0.8, z: -2 },
  }
  const values = Object.fromEntries(
    Object.entries(boxes).flatMap(([path, position]) => [
      ...Object.entries(position).map(([axis, value]) => [`${path}.position.${axis}`, value]),
      ...['hw', 'hh', 'hd'].map((axis) => [`${path}.userData.sz.${axis}`, 0.5]),
    ]),
  )
  const read = async (paths) => {
    const snapshot = {
      ...values,
      'personagem.position.x': x,
      'personagem._szWorld._frameNo': Math.floor(now / 250),
    }
    const result = paths.map((path) => ({
      found: Object.hasOwn(snapshot, path),
      value: { format: 'sz-observed-v1', value: [0, snapshot[path]] },
    }))
    // A observação é de um quadro anterior; o jogo continua andando até soltar a seta.
    advance(250)
    return result
  }
  try {
    await approachObject3d(
      page,
      {
        actorPath: 'personagem',
        targetPath: 'flor',
        avoidPaths: ['regador'],
        walkable: [{ minX: -9, maxX: 9, minZ: -4, maxZ: 4 }],
        timeoutMs: 5500,
      },
      read,
      async () => {},
    )
    expect(1 - Math.abs(x - 5)).toBeGreaterThanOrEqual(0.1)
    expect(x).toBeLessThan(5)
    expect(held).toBeNull()
    expect(downs).toBeLessThanOrEqual(3)
    // Quatro leituras iniciais precedem o orçamento de navegação original.
    expect(now).toBeLessThan(1000 + 5500)
  } finally {
    clock.mockRestore()
  }
})
test('3D route follows the bridge and the actual position; height cannot be faked by the image', () => {
  const farol = { x: 5.2, y: 2, z: 0.1, hw: 0.6, hh: 2, hd: 0.6 }
  const key = { x: -3, y: 1, z: -2, hw: 0.5, hh: 0.5, hd: 0.3 }
  for (const target of [farol, key, { ...key, x: -7, z: 3 }]) {
    const route = planApproach3d(actor, target, floor)
    expect(route.length).toBeGreaterThan(1)
    for (const p of route)
      expect(
        floor.some((r) => p.x >= r.minX && p.x <= r.maxX && p.z >= r.minZ && p.z <= r.maxZ),
      ).toBe(true)
  }
  expect(() => planApproach3d(actor, { ...key, y: 4 }, floor)).toThrow('altura')
  expect(() => planApproach3d(actor, { ...key, x: 50 }, floor)).toThrow('caminho')
  expect(planApproach3d(actor, farol, floor, [key]).length).toBeGreaterThan(1)
})

test('3D route around a solid obstacle takes one detour, not a staircase of short legs', () => {
  // The floor cut around a rock (as the Ilha's walk areas minus its solid pieces): every corner
  // costs a precise stop, so the planner trades a little distance for fewer turns.
  const cut = [
    { minX: -8, maxX: -3.5, minZ: -3, maxZ: 3 },
    { minX: -3.5, maxX: -1, minZ: 1, maxZ: 3 },
    { minX: -1, maxX: 1.5, minZ: 1.5, maxZ: 3 },
    { minX: 1.5, maxX: 8, minZ: -3, maxZ: 3 },
  ]
  const route = planApproach3d(
    { x: -6, y: 0.8, z: 0, hw: 0.3, hh: 0.8, hd: 0.3 },
    { x: 6, y: 0.8, z: 0, hw: 0.5, hh: 1, hd: 0.5 },
    cut,
  )
  // Start, the way down, along, back up, end: at most three turns.
  expect(route.length).toBeLessThanOrEqual(5)
  for (const p of route)
    expect(cut.some((r) => p.x >= r.minX && p.x <= r.maxX && p.z >= r.minZ && p.z <= r.maxZ)).toBe(
      true,
    )
})

test.each([
  [true, false],
  [false, false],
  [true, true],
  [false, true],
])('objeto parado: quadros=%s, leitura lenta=%s', async (framesAdvance, slowRead) => {
  let now = 0,
    held = null
  const clock = spyOn(Date, 'now').mockImplementation(() => now)
  const page = {
    keyboard: {
      down: async (key) => {
        held = key
      },
      up: async () => {
        held = null
      },
    },
    waitForTimeout: async (ms) => {
      now += ms + (slowRead ? 1000 : 0)
    },
  }
  const values = {
    'personagem.position.x': 0,
    'personagem.position.y': 0,
    'personagem.position.z': 0,
    'personagem.userData.sz.hw': 0.5,
    'personagem.userData.sz.hh': 0.5,
    'personagem.userData.sz.hd': 0.5,
    'alvo.position.x': 10,
    'alvo.position.y': 0,
    'alvo.position.z': 0,
    'alvo.userData.sz.hw': 0.5,
    'alvo.userData.sz.hh': 0.5,
    'alvo.userData.sz.hd': 0.5,
  }
  const read = async (paths) =>
    paths.map((path) => ({
      found: true,
      value: {
        format: 'sz-observed-v1',
        value: [
          0,
          path.endsWith('._szWorld._frameNo')
            ? framesAdvance
              ? Math.floor(now / 40)
              : 0
            : values[path],
        ],
      },
    }))
  try {
    const pending = approachObject3d(
      page,
      {
        actorPath: 'personagem',
        targetPath: 'alvo',
        walkable: [{ minX: -1, maxX: 11, minZ: -1, maxZ: 1 }],
        timeoutMs: slowRead ? 7000 : 20000,
      },
      read,
      async () => {},
    )
    if (framesAdvance) await expect(pending).rejects.toBeInstanceOf(NavigationBlocked)
    else await expect(pending).rejects.toThrow(slowRead ? 'tempo do teste' : 'quadros suficientes')
    expect(held).toBeNull()
  } finally {
    clock.mockRestore()
  }
})

test('route from the key crosses the narrow bridge away from its edges', () => {
  const farol = { x: 5.2, y: 2, z: 0.1, hw: 0.6, hh: 2, hd: 0.6 }
  const route = planApproach3d({ ...actor, x: -3.75, z: -1.5 }, farol, floor)
  // Sample segments, not just turns: the union must keep its junctions connected.
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1],
      b = route[i]
    for (let t = 0; t <= 1; t += 0.05) {
      const x = a.x + (b.x - a.x) * t,
        z = a.z + (b.z - a.z) * t
      for (const dx of [-0.22, 0.22])
        for (const dz of [-0.22, 0.22])
          expect(
            floor.some(
              (r) => x + dx >= r.minX && x + dx <= r.maxX && z + dz >= r.minZ && z + dz <= r.maxZ,
            ),
          ).toBe(true)
    }
  }
})

test.each([
  1, 4, 8,
])('pulsos adaptativos respeitam a distância com velocidade %i', async (speed) => {
  let now = 0,
    x = 0,
    held = null
  const clock = spyOn(Date, 'now').mockImplementation(() => now)
  const durations = []
  let downs = 0
  const page = {
    keyboard: {
      down: async (key) => {
        held = key
        downs++
      },
      up: async () => {
        held = null
      },
    },
    waitForTimeout: async (ms) => {
      now += ms
      if (held) {
        durations.push(ms)
        x += ((held === 'ArrowRight' ? 1 : -1) * speed * ms) / 1000
      }
    },
  }
  const values = {
    'personagem.position.y': 0,
    'personagem.position.z': 0,
    'personagem.userData.sz.hw': 0.5,
    'personagem.userData.sz.hh': 0.5,
    'personagem.userData.sz.hd': 0.5,
    'alvo.position.x': 10,
    'alvo.position.y': 0,
    'alvo.position.z': 0,
    'alvo.userData.sz.hw': 0.5,
    'alvo.userData.sz.hh': 0.5,
    'alvo.userData.sz.hd': 0.5,
  }
  const read = async (paths) =>
    paths.map((path) => ({
      found: true,
      value: {
        format: 'sz-observed-v1',
        value: [0, path === 'personagem.position.x' ? x : values[path]],
      },
    }))
  try {
    await approachObject3d(
      page,
      {
        actorPath: 'personagem',
        targetPath: 'alvo',
        walkable: [{ minX: -1, maxX: 11, minZ: -1, maxZ: 1 }],
        timeoutMs: 20000,
      },
      read,
      async () => {},
    )
    expect(x).toBeGreaterThan(9)
    expect(x).toBeLessThan(10)
    expect(held).toBeNull()
    expect(durations.every((ms) => ms >= 16 && ms <= 600)).toBe(true)
    // Longe do alvo a seta fica apertada enquanto o teste acompanha a posição: poucas
    // apertadas no trecho inteiro (cada uma custa idas e voltas ao navegador).
    expect(downs).toBeLessThanOrEqual(6)
  } finally {
    clock.mockRestore()
  }
})

test('com a seta apertada e a leitura lenta (um quadro por leitura), chega sem passar do ponto', async () => {
  let now = 0,
    x = 0,
    held = null,
    maxX = 0,
    downs = 0
  const clock = spyOn(Date, 'now').mockImplementation(() => now)
  // O personagem anda enquanto o tempo passa com a seta apertada, inclusive durante a leitura.
  const advance = (ms) => {
    if (held) x += ((held === 'ArrowRight' ? 1 : -1) * 3 * ms) / 1000
    maxX = Math.max(maxX, x)
    now += ms
  }
  const page = {
    keyboard: {
      down: async (key) => {
        advance(170)
        held = key
        downs++
      },
      up: async () => {
        advance(170)
        held = null
      },
    },
    waitForTimeout: async (ms) => advance(ms),
  }
  const values = {
    'personagem.position.y': 0,
    'personagem.position.z': 0,
    'personagem.userData.sz.hw': 0.5,
    'personagem.userData.sz.hh': 0.5,
    'personagem.userData.sz.hd': 0.5,
    'alvo.position.x': 10,
    'alvo.position.y': 0,
    'alvo.position.z': 0,
    'alvo.userData.sz.hw': 0.5,
    'alvo.userData.sz.hh': 0.5,
    'alvo.userData.sz.hd': 0.5,
  }
  const read = async (paths) => {
    const out = paths.map((path) => ({
      found: true,
      value: {
        format: 'sz-observed-v1',
        value: [0, path === 'personagem.position.x' ? x : values[path]],
      },
    }))
    advance(170)
    return out
  }
  try {
    await approachObject3d(
      page,
      {
        actorPath: 'personagem',
        targetPath: 'alvo',
        walkable: [{ minX: -1, maxX: 11, minZ: -1, maxZ: 1 }],
        timeoutMs: 8000,
      },
      read,
      async () => {},
    )
    expect(x).toBeGreaterThan(9)
    expect(maxX).toBeLessThan(10)
    expect(held).toBeNull()
    expect(downs).toBeLessThanOrEqual(5)
    // Dez unidades a 3 por segundo: bem dentro do prazo mesmo pagando um quadro por comando.
    expect(now).toBeLessThan(7000)
  } finally {
    clock.mockRestore()
  }
})

test('chegar pela tolerância da rota não basta: o teste encosta de verdade no alvo (Jardim, 26/11/2026)', async () => {
  // Personagem parado a 0,21 do fim da rota: a rota já o dá por "chegou", mas as caixas só se
  // sobrepõem 0,04 no x e o encontro do jogo às vezes não começava.
  let now = 0,
    x = 9.04,
    held = null,
    frame = 0
  const clock = spyOn(Date, 'now').mockImplementation(() => now)
  const presses = []
  const page = {
    keyboard: {
      down: async (key) => {
        held = key
        presses.push(key)
      },
      up: async () => {
        held = null
      },
    },
    waitForTimeout: async (ms) => {
      now += ms
      frame += ms / 40
      if (held) x += ((held === 'ArrowRight' ? 1 : -1) * 3 * ms) / 1000
    },
  }
  const values = {
    'personagem.position.y': 0,
    'personagem.position.z': 0,
    'personagem.userData.sz.hw': 0.5,
    'personagem.userData.sz.hh': 0.5,
    'personagem.userData.sz.hd': 0.5,
    'alvo.position.x': 10,
    'alvo.position.y': 0,
    'alvo.position.z': 0,
    'alvo.userData.sz.hw': 0.5,
    'alvo.userData.sz.hh': 0.5,
    'alvo.userData.sz.hd': 0.5,
  }
  const read = async (paths) =>
    paths.map((path) => ({
      found: true,
      value: {
        format: 'sz-observed-v1',
        value: [
          0,
          path === 'personagem.position.x'
            ? x
            : path.endsWith('._szWorld._frameNo')
              ? Math.floor(frame)
              : values[path],
        ],
      },
    }))
  try {
    await approachObject3d(
      page,
      {
        actorPath: 'personagem',
        targetPath: 'alvo',
        walkable: [{ minX: -1, maxX: 11, minZ: -1, maxZ: 1 }],
        timeoutMs: 5000,
      },
      read,
      async () => {},
    )
    // As caixas se sobrepõem com folga (1 − |x − 10| ≥ 0,1) e nenhuma seta fica apertada.
    expect(1 - Math.abs(x - 10)).toBeGreaterThanOrEqual(0.1)
    expect(presses.every((k) => k === 'ArrowRight')).toBe(true)
    expect(held).toBeNull()
  } finally {
    clock.mockRestore()
  }
})
