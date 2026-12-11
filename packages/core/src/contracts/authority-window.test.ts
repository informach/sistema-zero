import { expect, test } from 'bun:test'
import { createAuthorityWindow } from '.'

const start = Date.parse('2026-12-10T12:00:00.000Z')
class Unavailable extends Error {}
function fixture(parent?: { checkedAt: string; validUntil: string }) {
  const time = { wall: start, monotonic: 100 }
  const window = createAuthorityWindow({
    clock: () => new Date(time.wall),
    monotonic: () => time.monotonic,
    unavailable: () => new Unavailable(),
    ...(parent ? { parent } : {}),
  })
  return { time, window }
}

test('orçamento usa o menor prazo restante e não renova a janela', () => {
  const { time, window } = fixture()
  const initial = window.snapshot()
  expect(window.remainingMs()).toBe(2000)
  time.wall += 200
  time.monotonic += 700
  expect(window.remainingMs()).toBe(1300)
  expect(window.snapshot()).toEqual(initial)
  time.wall += 900
  expect(window.remainingMs()).toBe(900)
})

test('lease factual também limita tempo decorrido original quando os relógios divergem', () => {
  const { time, window } = fixture()
  time.wall += 10
  time.monotonic += 90
  window.narrowFrame({
    checkedAt: new Date(start + 10).toISOString(),
    validUntil: new Date(start + 110).toISOString(),
  })
  expect(window.remainingMs()).toBe(10)
  window.narrowFrame({
    checkedAt: new Date(start + 10).toISOString(),
    validUntil: new Date(start + 2010).toISOString(),
  })
  expect(window.remainingMs()).toBe(10)
  time.monotonic += 10
  expect(() => window.current()).toThrow(Unavailable)
})

test('lease factual curta consumida durante o RPC não fica válida pela época do outro host', () => {
  const { time, window } = fixture()
  time.wall += 1050
  time.monotonic += 150
  expect(() =>
    window.narrowFrame({
      checkedAt: new Date(start + 1050).toISOString(),
      validUntil: new Date(start + 1150).toISOString(),
    }),
  ).toThrow(Unavailable)
})

test('frame futuro encerra a janela e não pode ser substituído por outro válido', () => {
  const { window } = fixture()
  expect(() =>
    window.narrowFrame({
      checkedAt: new Date(start + 1).toISOString(),
      validUntil: new Date(start + 100).toISOString(),
    }),
  ).toThrow(Unavailable)
  expect(() =>
    window.narrowFrame({
      checkedAt: new Date(start).toISOString(),
      validUntil: new Date(start + 2000).toISOString(),
    }),
  ).toThrow(Unavailable)
})

test.each([
  'wall',
  'monotonic',
] as const)('o limite é exclusivo mesmo se apenas %s avançar', (kind) => {
  const { time, window } = fixture()
  time[kind] += 2000
  expect(() => window.current()).toThrow(Unavailable)
  time.wall = start
  time.monotonic = 100
  expect(() => window.current()).toThrow(Unavailable)
})

test.each([
  'wall',
  'monotonic',
] as const)('recuo de %s encerra a janela sem ressuscitar no retry', (kind) => {
  const { time, window } = fixture()
  time[kind] += 50
  window.current()
  time[kind]--
  expect(() => window.current()).toThrow(Unavailable)
  time[kind] += 2
  expect(() => window.remainingMs()).toThrow(Unavailable)
})

test('a janela herdada limita transporte e SQL, sem começar novos2s', () => {
  const parent = {
    checkedAt: new Date(start - 1500).toISOString(),
    validUntil: new Date(start + 500).toISOString(),
  }
  const { time, window } = fixture(parent)
  expect(window.snapshot()).toEqual(parent)
  expect(window.openedAt).toBe(new Date(start).toISOString())
  expect(window.remainingMs()).toBe(500)
  time.monotonic += 500
  expect(() => window.current()).toThrow(Unavailable)
})

test('estreitar é irreversível e não aceita data inválida', () => {
  const { window } = fixture()
  window.narrow(new Date(start + 800))
  window.narrow(new Date(start + 1500))
  expect(window.remainingMs()).toBe(800)
  window.narrow(null)
  const before = window.snapshot()
  expect(() => window.narrow('data inválida')).toThrow(Unavailable)
  expect(() => window.current()).toThrow(Unavailable)
  expect(() => window.narrow(new Date(start + 700))).toThrow(Unavailable)
  expect(window.snapshot()).toEqual(before)
})

test('a captura recusa relógio inválido, janela futura ou já vencida', () => {
  expect(() =>
    createAuthorityWindow({
      clock: () => new Date(Number.NaN),
      unavailable: () => new Unavailable(),
    }),
  ).toThrow(Unavailable)
  expect(() =>
    fixture({
      checkedAt: new Date(start + 1).toISOString(),
      validUntil: new Date(start + 500).toISOString(),
    }),
  ).toThrow(Unavailable)
  expect(() =>
    fixture({
      checkedAt: new Date(start - 2000).toISOString(),
      validUntil: new Date(start).toISOString(),
    }),
  ).toThrow(Unavailable)
})
