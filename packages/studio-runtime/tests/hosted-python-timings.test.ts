import { expect, test } from 'bun:test'
import { hostedPythonTimings } from '../scripts/hosted-python-timings'

test('hosted timings isolate outcomes, count overlap once and never include request data', async () => {
  let now = 0
  const pending = [Promise.withResolvers<Response>(), Promise.withResolvers<Response>()]
  let next = 0
  const request = Object.assign(() => pending[next++]!.promise, { preconnect: fetch.preconnect })
  const probe = hostedPythonTimings(request, () => now)
  const url = 'https://example.invalid/private/sdk-curations/curate'
  const first = probe.fetchImpl(url)
  now = 5
  const second = probe.fetchImpl(new Request(url))
  now = 10
  pending[0]!.resolve(new Response('secret'))
  await first
  now = 15
  pending[1]!.reject(new Error('private'))
  await expect(second).rejects.toThrow('private')
  expect(probe.report()).toEqual({ sdkCuration: { calls: 2, wallMs: 15 } })
  probe.reset()
  expect(probe.report()).toEqual({})
})
