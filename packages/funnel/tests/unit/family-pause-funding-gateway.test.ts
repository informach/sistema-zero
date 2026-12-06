import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  FAMILY_PAUSE_FUNDING_PATH,
  type FamilyPauseFundingRequest,
  type FamilyPauseFundingResponse,
} from '@sistemazero/core/family-commerce/pause-return'
import { createPauseFundingSource } from '../../src/server/family-order/pause-funding.gateway'
import {
  FamilyPauseReturnUnavailableError,
  pauseReturnWindow,
} from '../../src/server/family-order/pause-return-window'

const at = '2026-12-04T12:00:00.000Z',
  until = '2026-12-04T12:00:02.000Z'
function input(): FamilyPauseFundingRequest {
  return {
    purpose: 'family_pause_funding_v1',
    operationId: randomUUID(),
    consumerId: 'funnel',
    familyId: randomUUID(),
    targets: [
      {
        kind: 'payment',
        paymentId: randomUUID(),
        orderId: randomUUID(),
        chargeId: randomUUID(),
        subscriptionId: null,
      },
    ],
  }
}
function answer(request: FamilyPauseFundingRequest): FamilyPauseFundingResponse {
  return {
    request,
    facts: request.targets.map((target) => ({
      target,
      resolution: 'absent',
      paymentStatus: null,
      paymentAmountCents: null,
      refundState: null,
      paidAt: null,
      period: null,
      creditState: null,
      creditAppliedAt: null,
      subscriptionStatus: null,
    })),
    checkedAt: at,
    validUntil: until,
  }
}
const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
function fixture(response: unknown, status = 200, after?: () => void) {
  const calls: { url: string; init: RequestInit | undefined }[] = []
  const fetchImpl: typeof fetch = Object.assign(
    async (url: Parameters<typeof fetch>[0], init?: RequestInit) => {
      calls.push({ url: String(url), init })
      after?.()
      return Response.json(response, { status })
    },
    { preconnect() {} },
  )
  return {
    calls,
    source: createPauseFundingSource({
      gatewayUrl: 'https://gateway.test',
      hmacSecret: 'test-only-funding-secret',
      fetchImpl,
    }),
  }
}
test('janela estreitada vencida permanece fechada mesmo se o relógio recuar', () => {
  let now = Date.parse(at)
  const window = pauseReturnWindow(() => new Date(now))
  window.clipUntil(new Date(now + 100).toISOString())
  now += 100
  expect(() => window.assertCurrent()).toThrow(FamilyPauseReturnUnavailableError)
  now -= 100
  expect(() => window.assertCurrent()).toThrow(FamilyPauseReturnUnavailableError)
})
test('fonte funding assina path/body e recusa cache/redirect, com eco integral', async () => {
  const request = input(),
    f = fixture(answer(request)),
    window = pauseReturnWindow(() => new Date(at))
  expect(await f.source.read(request, window)).toEqual(answer(request))
  const call = f.calls[0]
  expect(call?.url).toBe(`https://gateway.test${FAMILY_PAUSE_FUNDING_PATH}`)
  expect(call?.init?.body).toBe(JSON.stringify(request))
  expect(call?.init?.redirect).toBe('error')
  expect(call?.init?.cache).toBe('no-store')
  const headers = new Headers(call?.init?.headers)
  expect(headers.get('x-consumer-id')).toBe('funnel')
  expect(headers.get('x-signature')).toStartWith('t=')
  expect(headers.has('authorization')).toBe(false)
})
test('outra operação/família/alvo e resposta parcial não são prova de ausência', async () => {
  const request = input(),
    response = answer(request)
  for (const body of [
    { ...response, request: { ...request, operationId: randomUUID() } },
    { ...response, request: { ...request, familyId: randomUUID() } },
    { ...response, facts: [] },
    { ...response, facts: [{ ...response.facts[0], target: input().targets[0] }] },
    { ...response, validUntil: '2026-12-04T12:00:02.000001Z' },
  ])
    expect(
      await failure(
        fixture(body).source.read(
          request,
          pauseReturnWindow(() => new Date(at)),
        ),
      ),
    ).toBeInstanceOf(FamilyPauseReturnUnavailableError)
  for (const status of [401, 403, 404, 503])
    expect(
      await failure(
        fixture({}, status).source.read(
          request,
          pauseReturnWindow(() => new Date(at)),
        ),
      ),
    ).toBeInstanceOf(FamilyPauseReturnUnavailableError)
})
test('janela original vencida e relógio recuado não são renovados pela resposta', async () => {
  const request = input()
  for (const next of [until, '2026-12-04T11:59:59.999Z']) {
    let now = at
    const window = pauseReturnWindow(() => new Date(now))
    const f = fixture(answer(request), 200, () => {
      now = next
    })
    expect(await failure(f.source.read(request, window))).toBeInstanceOf(
      FamilyPauseReturnUnavailableError,
    )
  }
})
