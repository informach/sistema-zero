import { expect, mock, test } from 'bun:test'

mock.module('server-only', () => ({}))
const { captureCurrentOwnedLessonRead } = await import('../../src/server/current-owned-lesson-read')
const base = Date.parse('2027-01-01T00:00:00Z')
const iso = (offset: number) => new Date(base + offset).toISOString()

test('a factual 100ms lease is not extended by a source clock ahead by a second', () => {
  expect(() =>
    captureCurrentOwnedLessonRead({
      receipt: { checkedAt: iso(1000), validUntil: iso(1100) },
      started: base,
      monotonicStarted: 0,
      jwtExpiresAt: iso(60000),
      clock: () => base + 1050,
      monotonic: () => 1050,
      assertSession: () => {},
    }),
  ).toThrow()
})

test('signing retains the original elapsed budget and closes permanently at expiry', () => {
  let wall = base + 10,
    elapsed = 10
  const read = captureCurrentOwnedLessonRead({
    receipt: { checkedAt: iso(0), validUntil: iso(100) },
    started: base,
    monotonicStarted: 0,
    jwtExpiresAt: iso(60000),
    clock: () => wall,
    monotonic: () => elapsed,
    assertSession: () => {},
  })
  expect(read.deadline).toBe(base + 100)
  elapsed = 99
  expect(() => read.assertCurrent()).not.toThrow()
  elapsed = 100
  expect(() => read.assertCurrent()).toThrow()
  wall++
  elapsed = 101
  expect(() => read.assertCurrent()).toThrow()
})

test('a session failure cannot be recovered inside an old signing operation', () => {
  let active = true
  const read = captureCurrentOwnedLessonRead({
    receipt: { checkedAt: iso(0), validUntil: iso(2000) },
    started: base,
    monotonicStarted: 0,
    jwtExpiresAt: iso(60000),
    clock: () => base + 10,
    monotonic: () => 10,
    assertSession: () => {
      if (!active) throw new Error('document closed')
    },
  })
  active = false
  expect(() => read.assertCurrent()).toThrow('document closed')
  active = true
  expect(() => read.assertCurrent()).toThrow()
})
