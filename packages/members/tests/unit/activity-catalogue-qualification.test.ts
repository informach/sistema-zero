import { expect, test } from 'bun:test'
import { qualifyCataloguePage } from '../../src/application/activity-attempts/catalogue-page'

test('candidate qualification is bounded to four in flight and preserves input order', async () => {
  const firstBatch = Promise.withResolvers<void>()
  let started = 0,
    inFlight = 0,
    max = 0
  const input = Array.from({ length: 20 }, (_, index) => index)
  const pending = qualifyCataloguePage(input, async (index) => {
    started++
    inFlight++
    max = Math.max(max, inFlight)
    if (index < 4) await firstBatch.promise
    inFlight--
    return index
  })
  await Promise.resolve()
  expect(started).toBe(4)
  firstBatch.resolve()
  expect(await pending).toEqual(input)
  expect(max).toBe(4)
})
