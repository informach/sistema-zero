import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  FAMILY_PAUSE_RETURN_PATH,
  type FamilyPauseReturnRequest,
} from '@sistemazero/core/family-commerce/pause-return'
import { FamilyPauseReturnUnavailableError } from '../../src/domain/subscription-pause/family-return.port'
import { createFamilyPauseReturnSource } from '../../src/infrastructure/gateways/family-return.gateway'

const at = Date.parse('2026-12-04T12:00:00.000Z')
const input = (): FamilyPauseReturnRequest => ({
  purpose: 'family_pause_return_v1',
  operationId: randomUUID(),
  consumerId: 'financial-owner',
  familyId: randomUUID(),
  sourceOrderId: randomUUID(),
  sourceSubscriptionId: randomUUID(),
})
const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )

test('cliente de retorno: caller payments, owner factual distinto, eco e orçamento originais', async () => {
  const request = input(),
    calls: { url: string; init?: RequestInit }[] = []
  let now = at
  const fetchImpl: typeof fetch = Object.assign(
    async (url: Parameters<typeof fetch>[0], init?: RequestInit) => {
      calls.push({ url: String(url), init })
      return Response.json({
        request,
        complete: true,
        hasFundedBase: false,
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + 1000).toISOString(),
      })
    },
    { preconnect() {} },
  )
  const result = await createFamilyPauseReturnSource({
    gatewayUrl: 'https://gateway.test',
    hmacSecret: 'fam24-payments-secret',
    fetchImpl,
    clock: () => new Date(now),
  }).read(request)
  expect(result.hasFundedBase).toBe(false)
  expect(calls[0]?.url).toBe(`https://gateway.test${FAMILY_PAUSE_RETURN_PATH}`)
  expect(calls[0]?.init?.body).toBe(JSON.stringify(request))
  expect(new Headers(calls[0]?.init?.headers).get('x-consumer-id')).toBe('payments')
  expect(calls[0]?.init?.redirect).toBe('error')
  expect(calls[0]?.init?.cache).toBe('no-store')
  now += 1000
  expect(() => result.assertCurrent()).toThrow(FamilyPauseReturnUnavailableError)
  now = at
  expect(() => result.assertCurrent()).toThrow(FamilyPauseReturnUnavailableError)
})

test('cliente de retorno recusa eco divergente, legado parcial, futuro, erro e resposta tardia', async () => {
  const request = input(),
    correct = {
      request,
      complete: true,
      hasFundedBase: false,
      checkedAt: new Date(at).toISOString(),
      validUntil: new Date(at + 2000).toISOString(),
    }
  for (const [body, status, elapsed] of [
    [{ ...correct, request: { ...request, familyId: randomUUID() } }, 200, 0],
    [{ ...correct, request: { ...request, consumerId: 'other-owner' } }, 200, 0],
    [{ ...correct, complete: false }, 200, 0],
    [{ hasFundedBase: false }, 200, 0],
    [{ ...correct, checkedAt: new Date(at + 1).toISOString() }, 200, 0],
    [correct, 503, 0],
    [correct, 200, 2000],
  ] as const) {
    let now = at
    const fetchImpl: typeof fetch = Object.assign(
      async () => {
        now += elapsed
        return Response.json(body, { status })
      },
      { preconnect() {} },
    )
    const source = createFamilyPauseReturnSource({
      gatewayUrl: 'https://gateway.test',
      hmacSecret: 'fam24-payments-secret',
      fetchImpl,
      clock: () => new Date(now),
    })
    expect(await failure(source.read(request))).toBeInstanceOf(FamilyPauseReturnUnavailableError)
  }
})
