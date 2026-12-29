import { expect, test } from 'bun:test'
import { beginCurrentLearningActor } from '../src/learning-identity/current-actor'

const base = Date.parse('2027-01-01T00:00:00Z')
const accountId = '11111111-1111-4111-8111-111111111111'
const sessionId = '22222222-2222-4222-8222-222222222222'
const operationId = '33333333-3333-4333-8333-333333333333'
const iso = (offset: number) => new Date(base + offset).toISOString()

function operation(jwtDuration = 60000) {
  let wall = 0,
    elapsed = 0
  const op = beginCurrentLearningActor(
    { kind: 'adult_account', accountId, sessionId, sessionExpiresAt: iso(jwtDuration) },
    () => new Date(base + wall),
    operationId,
    undefined,
    () => elapsed,
  )
  return {
    op,
    advance(wallTime: number, monotonicTime = wallTime) {
      wall = wallTime
      elapsed = monotonicTime
    },
    observe(checked: number, until: number) {
      return op.observe('session', {
        state: 'resolved',
        request: { purpose: 'own_regular_session', actor: { userId: accountId, sessionId } },
        accountId,
        role: 'customer',
        userVersion: 0,
        checkedAt: iso(checked),
        validUntil: iso(until),
      })
    },
  }
}

test('a short factual source lease cannot grow with host clock skew', () => {
  const run = operation()
  run.advance(1050)
  expect(() => run.observe(1000, 1100)).toThrow()
})

test('monotonic expiry is terminal even while UTC barely advances', () => {
  const run = operation()
  run.observe(0, 2000)
  run.advance(50, 1999)
  expect(run.op.remainingMs).toBe(1)
  run.advance(50, 2000)
  expect(() => run.op.assertCurrent()).toThrow()
  run.advance(51, 2001)
  expect(() => run.observe(0, 2000)).toThrow()
})

test('later source reads do not renew the earliest short source lease', () => {
  const run = operation()
  run.observe(0, 100)
  run.advance(50)
  run.observe(50, 2050)
  expect(run.op.remainingMs).toBe(50)
  run.advance(100)
  expect(() => run.op.assertCurrent()).toThrow()
})

test('the JWT also limits elapsed admission relative to the source clock', () => {
  const run = operation(1100)
  run.advance(1050)
  expect(() => run.observe(1000, 3000)).toThrow()
})

test('UTC or monotonic rollback closes the operation', () => {
  for (const [wall, elapsed] of [
    [9, 11],
    [11, 9],
  ] as const) {
    const run = operation()
    run.advance(10)
    run.op.assertCurrent()
    run.advance(wall, elapsed)
    expect(() => run.op.assertCurrent()).toThrow()
    run.advance(20)
    expect(() => run.op.assertCurrent()).toThrow()
  }
})
