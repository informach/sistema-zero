import { expect, test } from 'bun:test'
import { type KernelEffect, MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import { effectSerial, planConfirmedEffects } from '../src/prediction/effects'

const own = { playerSlot: 1 as const, seatEpoch: 2 }
const cursor = { public: 100_000, own: 70_000 }
function effect(serial: number, privateValue = false): KernelEffect {
  return {
    effectId: `10:${privateValue ? 'p1.2' : 'public'}:${serial}`,
    tick: 10,
    recipient: privateValue ? 1 : null,
    seatEpoch: privateValue ? 2 : null,
    kind: 'shared-value',
    subjectId: 'score',
    entityId: null,
    entityGeneration: null,
    value: 3,
  }
}

test('cursores independentes preservam a ordem e não esquecem efeitos antigos', () => {
  const batch = [effect(70_001, true), effect(100_002), effect(100_001), effect(1), effect(100_002)]
  const plan = planConfirmedEffects(batch, own, cursor, 10)
  expect(plan.pending.map((entry) => entry.effect.effectId)).toEqual([
    '10:public:100001',
    '10:public:100002',
    '10:p1.2:70001',
  ])
  expect(plan.next).toEqual({ public: 100_002, own: 70_001 })
  expect(cursor).toEqual({ public: 100_000, own: 70_000 })
  expect(
    planConfirmedEffects([effect(1), effect(70_000, true)], own, plan.next, 10).pending,
  ).toEqual([])
})

test('um efeito conflitante ou de outra época não avança nenhum cursor', () => {
  for (const bad of [
    { ...effect(100_002), recipient: 2 as const, seatEpoch: 2, effectId: '10:p2.2:1' },
    { ...effect(70_001, true), seatEpoch: 1, effectId: '10:p1.1:70001' },
    { ...effect(100_002), seatEpoch: 1 },
    { ...effect(100_002), tick: 11 },
  ]) {
    expect(() => planConfirmedEffects([effect(100_001), bad], own, cursor, 10)).toThrow(
      'PROTOCOL_MISMATCH',
    )
    expect(cursor).toEqual({ public: 100_000, own: 70_000 })
  }
  expect(() =>
    planConfirmedEffects([effect(100_001), { ...effect(100_001), value: 4 }], own, cursor, 10),
  ).toThrow('PROTOCOL_MISMATCH')
})

test('lotes grandes e seriais inválidos são recusados antes da apresentação', () => {
  expect(() =>
    planConfirmedEffects(Array(limits.maxEffectsPerTick + 1).fill(effect(1)), own, cursor, 10),
  ).toThrow('RUNTIME_BUDGET_EXCEEDED')
  for (const effectId of ['10:public:0', '10:public:4294967296', '11:public:1', '10:p1.2:1-extra'])
    expect(() => effectSerial({ ...effect(1), effectId }, 1, 2)).toThrow('PROTOCOL_MISMATCH')
})
