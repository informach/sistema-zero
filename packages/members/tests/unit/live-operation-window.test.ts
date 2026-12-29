import { expect, test } from 'bun:test'
import { LiveOperationWindow } from '../../src/domain/live/live-operation-window'

const base = Date.parse('2027-01-01T00:00:00Z')
const iso = (offset: number) => new Date(base + offset).toISOString()

test('workshop source clock cannot lengthen the factual remaining JWT lease', () => {
  let wall = base,
    mono = 0
  const window = new LiveOperationWindow(
    () => new Date(wall),
    iso(1100),
    () => mono,
  )
  wall += 1050
  mono = 1050
  expect(() => window.narrow({ checkedAt: iso(1000), validUntil: iso(3000) })).toThrow()
})

test('a rejected source observation closes the original workshop operation', () => {
  const window = new LiveOperationWindow(
    () => new Date(base),
    iso(60000),
    () => 0,
  )
  expect(() => window.narrow({ checkedAt: iso(10), validUntil: iso(2010) })).toThrow()
  expect(() => window.narrow({ checkedAt: iso(0), validUntil: iso(2000) })).toThrow()
})

test('UTC moving ahead beyond the projected short budget fails closed even with little monotonic time', () => {
  let wall = base,
    mono = 0
  const window = new LiveOperationWindow(
    () => new Date(wall),
    iso(60000),
    () => mono,
  )
  wall += 1050
  mono = 50
  expect(() => window.narrow({ checkedAt: iso(1000), validUntil: iso(1100) })).toThrow()
})

test('later factual sources do not renew a short workshop lease', () => {
  let wall = base,
    mono = 0
  const window = new LiveOperationWindow(
    () => new Date(wall),
    iso(60000),
    () => mono,
  )
  window.narrow({ checkedAt: iso(0), validUntil: iso(100) })
  wall += 50
  mono = 50
  window.narrow({ checkedAt: iso(50), validUntil: iso(2050) })
  expect(window.validUntil).toBe(iso(100))
  expect(window.remainingMs).toBe(50)
  mono = 100
  expect(() => window.assertCurrent()).toThrow()
})
