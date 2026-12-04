import { expect, test } from 'bun:test'
import { MULTIPLAYER_LIMITS_V1 as limits, validateRules } from '@sistemazero/core/multiplayer'
import raw from '../../multiplayer-sim/tests/fixtures/2d-race.json'
import { coalesceConfirmedSnapshots } from '../src/bridge/confirmed'
import { fixture } from './support/bridge-fixture'

const checked = validateRules(raw)
if (!checked.ok) throw new Error('Regras reais inválidas')
const rules = checked.value
const coalesce = (previous: unknown, next: unknown) =>
  coalesceConfirmedSnapshots(previous, next, rules)

test('a pose mais nova conserva os efeitos e resultados reais que ainda precisam ser entregues', async () => {
  const data = await fixture(),
    previous = data.states[1]!,
    next = data.states[2]!
  const first = structuredClone(previous),
    second = structuredClone(next)
  expect(coalesce(null, previous)).toEqual(previous)
  const merged = coalesce(previous, next)
  expect(merged.publicState).toEqual(next.publicState)
  expect(merged.privateState).toEqual(next.privateState)
  expect(merged.effects.map((effect) => effect.effectId)).toEqual([
    ...new Set([...previous.effects, ...next.effects].map((effect) => effect.effectId)),
  ])
  expect(merged.outcomes).toEqual([...previous.outcomes, ...next.outcomes])
  expect(previous).toEqual(first)
  expect(next).toEqual(second)
  Reflect.set(merged.publicState.players, 'length', 0)
  expect(next.publicState.players).toEqual([1, 2, 3, 4])
})

test('reenvio não duplica efeitos ou outcomes e conflito recusa o lote inteiro', async () => {
  const data = await fixture(),
    snapshot = data.states[1]!
  expect(coalesce(snapshot, snapshot)).toEqual(snapshot)
  const original = snapshot.effects[0]
  if (!original) throw new Error('Efeito real ausente')
  expect(() => coalesce(snapshot, { ...snapshot, effects: [{ ...original, value: 900 }] })).toThrow(
    'PROTOCOL_MISMATCH',
  )
})

test('simulação, geração, destinatário, época, hash e relógio não podem ser misturados', async () => {
  const data = await fixture(),
    next = data.states[2]!
  for (const bad of [
    data.two,
    { ...next, simulationId: 'a0000000-0000-4000-8000-000000000022' },
    { ...next, processGeneration: 2 },
    { ...next, rulesHash: 'a'.repeat(64) },
    { ...next, kernelHash: 'b'.repeat(64) },
    { ...next, privateState: { ...next.privateState, seatEpoch: 2 } },
    data.one,
  ])
    expect(() => coalesce(data.states[1]!, bad)).toThrow('PROTOCOL_MISMATCH')
})

test('a união não ultrapassa o orçamento de efeitos nem o tamanho do corpo', async () => {
  const { one } = await fixture(),
    example = one.effects[0]!
  const full = {
    ...one,
    effects: Array.from({ length: limits.maxEffectsPerTick }, (_, index) => ({
      ...example,
      effectId: `0:public:${index + 1}`,
    })),
  }
  expect(() =>
    coalesce(full, {
      ...one,
      effects: [{ ...example, effectId: `0:public:${limits.maxEffectsPerTick + 1}` }],
    }),
  ).toThrow('PROTOCOL_MISMATCH')
  const batch = (offset: number) => ({
    ...one,
    effects: Array.from({ length: 5000 }, (_, index) => ({
      ...example,
      effectId: `0:public:${offset + index + 1}`,
      subjectId: 'a'.repeat(64),
      value: { kind: 'entity-ref' as const, entityId: 4294967295, generation: 4294967295 },
    })),
  })
  const left = batch(0),
    right = batch(5000)
  expect(new TextEncoder().encode(JSON.stringify(left)).byteLength).toBeLessThan(
    limits.maxCheckpointBytes,
  )
  expect(new TextEncoder().encode(JSON.stringify(right)).byteLength).toBeLessThan(
    limits.maxCheckpointBytes,
  )
  expect(() => coalesce(left, right)).toThrow('PROTOCOL_MISMATCH')
})
