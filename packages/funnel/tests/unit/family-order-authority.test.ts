import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createGatewayClient } from '../../src/lib/gateway-client'
import {
  gatewayFamilyAuthority,
  gatewayFamilyBillingRecipientSource,
} from '../../src/server/family-order/family-authority.adapter'
import {
  FamilyOrderConflictError,
  OrderDependencyUnavailableError,
} from '../../src/server/family-order/ports'

const at = '2026-12-02T12:00:00.000Z',
  until = '2026-12-02T12:00:02.000Z'
function fixture(body: unknown, status = 200) {
  const calls: { path: string; body: unknown; signature: string | null }[] = []
  let now = new Date(at)
  const fetchImpl: typeof fetch = Object.assign(
    async (url: RequestInfo | URL, input?: RequestInit) => {
      calls.push({
        path: new URL(String(url)).pathname,
        body: JSON.parse(String(input?.body)),
        signature: new Headers(input?.headers).get('x-signature'),
      })
      return Response.json(body, { status })
    },
    { preconnect() {} },
  )
  const client = createGatewayClient({
    baseUrl: 'http://gateway.test',
    consumerId: 'funnel',
    hmacSecret: 'test-only-authority-secret',
    fetchImpl,
  })
  const port = gatewayFamilyAuthority(client, () => now)
  return {
    client,
    clock: () => now,
    port,
    calls,
    advance: () => {
      now = new Date(Date.parse(until))
    },
  }
}
const failure = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  )

test('destinatários usam finalidade/família/janela exatas e não fabricam um participante para quem consulta', async () => {
  const familyId = randomUUID(),
    accountId = randomUUID()
  const body = {
    op: 'billing_recipients',
    familyId,
    adultAccountIds: [accountId],
    checkedAt: at,
    validUntil: until,
  }
  const f = fixture(body)
  const proof = await gatewayFamilyBillingRecipientSource(f.client, f.clock).capture(familyId)
  expect(proof.adultAccountIds).toEqual([accountId])
  expect(f.calls[0]?.body).toEqual({ op: 'billing_recipients', familyId })
  f.advance()
  expect(() => proof.assertCurrent()).toThrow()
  for (const invalid of [
    { ...body, familyId: randomUUID() },
    { ...body, allowed: true },
  ]) {
    const wrong = fixture(invalid)
    expect(
      await failure(
        gatewayFamilyBillingRecipientSource(wrong.client, wrong.clock).capture(familyId),
      ),
    ).toBeInstanceOf(OrderDependencyUnavailableError)
  }
})

test('compra usa escopo factual do Auth; ausência de família é recusa, não fonte fabricada', async () => {
  const accountId = randomUUID(),
    familyId = randomUUID()
  const f = fixture({
    op: 'checkout_scope',
    accountId,
    checkedAt: at,
    validUntil: until,
    family: { familyId, familyVersion: 2, legacyAccountIds: [accountId], profileIds: [] },
  })
  expect((await f.port.buyerFamily(accountId)).familyId).toBe(familyId)
  expect(f.calls[0]?.body).toEqual({ op: 'checkout_scope', accountId })
  expect(f.calls[0]?.signature).toBeString()
  const denied = fixture({
    op: 'checkout_scope',
    accountId,
    checkedAt: at,
    validUntil: until,
    family: null,
  })
  expect(await failure(denied.port.buyerFamily(accountId))).toBeInstanceOf(FamilyOrderConflictError)
})

test('seleção correlaciona a lista inteira; resposta de outro perfil não vale', async () => {
  const accountId = randomUUID(),
    familyId = randomUUID(),
    profileId = randomUUID()
  const source = {
    op: 'selection_scope',
    accountId,
    familyId,
    profileIds: [profileId],
    checkedAt: at,
    validUntil: until,
    allowed: true,
  }
  expect(await fixture(source).port.canSelectProfiles(accountId, familyId, [profileId])).toBe(true)
  expect(
    await fixture({ ...source, allowed: false }).port.canSelectProfiles(accountId, familyId, [
      profileId,
    ]),
  ).toBe(false)
  expect(
    await failure(
      fixture({ ...source, profileIds: [randomUUID()] }).port.canSelectProfiles(
        accountId,
        familyId,
        [profileId],
      ),
    ),
  ).toBeInstanceOf(OrderDependencyUnavailableError)
})

test('cobertura mantém plano sem perfil alocado e não transforma erro ou outro sujeito em zero', async () => {
  const accountId = randomUUID(),
    familyId = randomUUID()
  const coverage = {
    asOf: at,
    activeFamilyPlan: { includesGame: true, includesFreeTools: true, includesDigitalCatalog: true },
    admittedProfiles: 0,
    gameCoveredProfiles: 0,
    freeToolsCoveredProfiles: 0,
    libraries: [],
  }
  const source = { accountId, familyId, libraries: [], checkedAt: at, validUntil: until, coverage }
  const f = fixture(source)
  expect(await f.port.coverage({ accountId, familyId, libraries: [] })).toEqual(coverage)
  expect(f.calls[0]?.path).toBe('/members/internal/commerce/coverage')
  for (const invalid of [
    null,
    {},
    { ...source, familyId: randomUUID() },
    { ...source, accountId: randomUUID() },
    { ...source, coverage: { ...coverage, admittedProfiles: 1, gameCoveredProfiles: 2 } },
  ])
    expect(
      await failure(fixture(invalid).port.coverage({ accountId, familyId, libraries: [] })),
    ).toBeInstanceOf(OrderDependencyUnavailableError)
  for (const status of [401, 403, 404, 409, 503])
    expect(
      await failure(fixture(source, status).port.coverage({ accountId, familyId, libraries: [] })),
    ).toBeInstanceOf(OrderDependencyUnavailableError)
})

test('janela vencida na recepção não é reiniciada pelo consumidor', async () => {
  const accountId = randomUUID(),
    familyId = randomUUID()
  const f = fixture({
    op: 'checkout_scope',
    accountId,
    checkedAt: at,
    validUntil: until,
    family: { familyId, familyVersion: 2, legacyAccountIds: [accountId], profileIds: [] },
  })
  f.advance()
  expect(await failure(f.port.buyerFamily(accountId))).toBeInstanceOf(
    OrderDependencyUnavailableError,
  )
})

test('prova de biblioteca faltante, extra ou de outra seleção não é cobertura zero', async () => {
  const accountId = randomUUID(),
    familyId = randomUUID(),
    coverage = {
      asOf: at,
      activeFamilyPlan: null,
      admittedProfiles: 1,
      gameCoveredProfiles: 0,
      freeToolsCoveredProfiles: 0,
      libraries: [{ library: 'matematica', coveredProfiles: 1 }],
    },
    source = {
      accountId,
      familyId,
      libraries: ['matematica'],
      checkedAt: at,
      validUntil: until,
      coverage,
    }
  expect(
    await fixture(source).port.coverage({ accountId, familyId, libraries: ['matematica'] }),
  ).toEqual(coverage)
  for (const invalid of [
    { ...source, libraries: [] },
    { ...source, coverage: { ...coverage, libraries: [] } },
    {
      ...source,
      libraries: ['portugues'],
      coverage: { ...coverage, libraries: [{ library: 'portugues', coveredProfiles: 0 }] },
    },
  ])
    expect(
      await failure(
        fixture(invalid).port.coverage({ accountId, familyId, libraries: ['matematica'] }),
      ),
    ).toBeInstanceOf(OrderDependencyUnavailableError)
})

test('FAM43: orçamento SQL usa validUntil mais curto, sem renovar a fonte Auth', async () => {
  const accountId = randomUUID(),
    familyId = randomUUID()
  const f = fixture({
    op: 'checkout_scope',
    accountId,
    checkedAt: at,
    validUntil: '2026-12-02T12:00:00.200Z',
    family: { familyId, familyVersion: 2, legacyAccountIds: [accountId], profileIds: [] },
  })
  const scope = await f.port.buyerFamily(accountId, familyId)
  expect(scope.remainingMs()).toBe(200)
  f.advance()
  expect(() => scope.remainingMs()).toThrow(OrderDependencyUnavailableError)
})
