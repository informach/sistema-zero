import { expect, test } from 'bun:test'
import type {
  FamilyRenewalExecution,
  FamilyRenewalFactsRequest,
} from '@sistemazero/core/commerce/family-renewal'
import { createGatewayClient } from '../../src/lib/gateway-client'
import { gatewayFamilyRenewalPayments } from '../../src/server/family-order/renewal.gateway'
import { syntheticFamilyAccountAuthority } from '../fixtures/family-account-authority'

const familyId = '11111111-1111-4111-8111-111111111111'
const target = {
  orderId: '22222222-2222-4222-8222-222222222222',
  chargeId: '33333333-3333-4333-8333-333333333333',
  subscriptionId: '44444444-4444-4444-8444-444444444444',
}
const command: FamilyRenewalExecution = {
  purpose: 'family_renewal_cancel_v1',
  operationId: '55555555-5555-4555-8555-555555555555',
  actorId: '66666666-6666-4666-8666-666666666666',
  familyId,
  target,
}
const at = new Date('2026-12-11T12:00:00.000Z')
function gateway(body: unknown, status = 200) {
  const calls: { path: string; signal: boolean; redirect: string | undefined }[] = []
  const fetchImpl: typeof fetch = Object.assign(
    async (url: RequestInfo | URL, input?: RequestInit) => {
      calls.push({
        path: new URL(String(url)).pathname,
        signal: input?.signal instanceof AbortSignal,
        redirect: input?.redirect,
      })
      return Response.json(body, { status })
    },
    { preconnect() {} },
  )
  return {
    port: gatewayFamilyRenewalPayments(
      createGatewayClient({
        baseUrl: 'https://gateway.test',
        consumerId: 'funnel',
        hmacSecret: 'test-only-family-renewal',
        fetchImpl,
      }),
      () => at,
    ),
    calls,
  }
}
test('fatos usam a janela original e coordenadas sem depender da ordem das chaves JSON', async () => {
  const input: FamilyRenewalFactsRequest = {
    targets: [target],
    familyId,
    purpose: 'family_renewal_facts_v1',
  }
  const f = gateway({
    request: { purpose: input.purpose, familyId, targets: [target] },
    facts: [{ target, resolution: 'found', status: 'renewing' }],
    window: { checkedAt: at.toISOString(), validUntil: new Date(+at + 700).toISOString() },
  })
  const session = await syntheticFamilyAccountAuthority(
    'renewal-contracts',
    command.actorId,
    { familyId },
    () => at,
  )
  expect((await f.port.read(input, session)).facts[0]?.status).toBe('renewing')
  expect(session.remainingMs() <= 700).toBe(true)
  expect(f.calls[0]).toMatchObject({ signal: true, redirect: 'error' })
})

test('contratos de várias famílias viajam num único RPC e a resposta não troca a família do alvo', async () => {
  const input: FamilyRenewalFactsRequest = {
    purpose: 'family_renewal_multi_family_facts_v1',
    contracts: [
      { familyId, target },
      { familyId: crypto.randomUUID(), target: { ...target, subscriptionId: crypto.randomUUID() } },
    ],
  }
  const response = {
    request: input,
    facts: input.contracts.map(({ target }) => ({
      target,
      resolution: 'found',
      status: 'renewing',
    })),
    window: { checkedAt: at.toISOString(), validUntil: new Date(+at + 1000).toISOString() },
  }
  const f = gateway(response)
  const account = () =>
    syntheticFamilyAccountAuthority('renewal-contracts', command.actorId, { familyId }, () => at)
  expect((await f.port.read(input, await account())).facts.length).toBe(2)
  expect(f.calls.length).toBe(1)
  const wrong = gateway({
    ...response,
    request: {
      ...input,
      contracts: input.contracts.map((contract) => ({
        ...contract,
        familyId: crypto.randomUUID(),
      })),
    },
  })
  const refused = await wrong.port.read(input, await account()).then(
    () => null,
    (error: unknown) => error,
  )
  expect(refused instanceof Error).toBe(true)
})
test('404 genérico de implantação não prova recusa; somente o erro canônico do Payments a prova', async () => {
  expect(await gateway({ error: { code: 'NOT_FOUND' } }, 404).port.cancel(command, 1000)).toBe(
    'pending',
  )
  expect(
    await gateway({ error: { code: 'SUBSCRIPTION_NOT_FOUND' } }, 404).port.cancel(command, 1000),
  ).toBe('needs_review')
  expect(
    await gateway({ error: { code: 'SUBSCRIPTION_CANCELLATION_PENDING' } }, 409).port.cancel(
      command,
      1000,
    ),
  ).toBe('pending')
  expect(
    await gateway({ error: { code: 'FAMILY_RENEWAL_MANAGEMENT_UNAVAILABLE' } }, 503).port.cancel(
      command,
      1000,
    ),
  ).toBe('pending')
  expect(
    await gateway({ error: { code: 'SUBSCRIPTION_PAUSE_UNAVAILABLE' } }, 409).port.cancel(
      { ...command, reminderDays: 30 },
      1000,
    ),
  ).toBe('needs_review')
})
test('confirmação exige operação e alvo exatos, com recibo mínimo e sem dados financeiros extras', async () => {
  const body = { operationId: command.operationId, target, status: 'canceled' }
  expect(await gateway(body).port.cancel(command, 1000)).toBe('completed')
  for (const result of [
    { ...body, operationId: familyId },
    { ...body, target: { ...target, chargeId: familyId } },
    { ...body, card: { brand: 'visa', last4: '1234' } },
  ]) {
    const error = await gateway(result)
      .port.cancel(command, 1000)
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(error instanceof Error).toBe(true)
  }
})
