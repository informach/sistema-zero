import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { institutionalProfileAdmissionRequestHash } from '@sistemazero/core/profile-admission/institutional-admission'
import { createMembersProfileJourneyGateway } from '../../src/infrastructure/gateways/members-profile-journey.gateway'

const owner = { profileId: randomUUID(), accountUserId: randomUUID() }
function gateway(admissionToken: string | undefined, fetchImpl: typeof fetch) {
  return createMembersProfileJourneyGateway({
    baseUrl: 'http://members.test',
    admissionToken,
    timeoutMs: 1_000,
    fetchImpl,
  })
}

test('missing dedicated credential never falls back to an unauthenticated request', async () => {
  let called = false
  const client = gateway(
    undefined,
    Object.assign(
      async () => {
        called = true
        return new Response('{}')
      },
      { preconnect() {} },
    ),
  )
  await expect(client.initialize(owner)).rejects.toThrow('credential')
  expect(called).toBe(false)
})

test('admission sends ownership only and validates that the receipt belongs to that owner', async () => {
  const captured: unknown[] = []
  const client = gateway(
    'test-admission-token',
    Object.assign(
      async (url: string | URL | Request, init?: RequestInit) => {
        expect(String(url)).toBe('http://members.test/members/internal/kids-journey/admission')
        captured.push(JSON.parse(String(init?.body)))
        return Response.json({
          userId: owner.profileId,
          accountId: owner.accountUserId,
          policyVersion: 3,
        })
      },
      { preconnect() {} },
    ),
  )
  expect(await client.initialize(owner)).toBe('admitted')
  expect(captured).toEqual([{ userId: owner.profileId, accountId: owner.accountUserId }])
  const wrong = gateway(
    'test-admission-token',
    Object.assign(
      async () =>
        Response.json({
          userId: randomUUID(),
          accountId: owner.accountUserId,
          policyVersion: 3,
        }),
      { preconnect() {} },
    ),
  )
  await expect(wrong.initialize(owner)).rejects.toThrow('another owner')
})

test('an initializing response stays pending and invalid/error receipts are not ACKs', async () => {
  const pending = gateway(
    'test-admission-token',
    Object.assign(async () => Response.json({ status: 'not_ready' }, { status: 202 }), {
      preconnect() {},
    }),
  )
  expect(await pending.initialize(owner)).toBe('not_ready')
  const invalid = gateway(
    'test-admission-token',
    Object.assign(
      async () =>
        Response.json({
          userId: owner.profileId,
          accountId: owner.accountUserId,
          policyVersion: 0,
        }),
      { preconnect() {} },
    ),
  )
  await expect(invalid.initialize(owner)).rejects.toThrow()
})

test('revisão do C3: a recusa tipada da rota da conta vira "use a rota institucional", nunca recibo', async () => {
  const refusal = (code: string) =>
    gateway(
      'test-admission-token',
      Object.assign(async () => Response.json({ error: { code, message: 'x' } }, { status: 409 }), {
        preconnect() {},
      }),
    )
  expect(await refusal('PROFILE_ADMISSION_INSTITUTIONAL_ORIGIN').initialize(owner)).toBe(
    'institutional_origin',
  )
  // Outro 409 continua falha (o worker reagenda), nunca pronto nem rota trocada.
  await expect(refusal('LEARNER_PROFILE_CONFLICT').initialize(owner)).rejects.toThrow('409')
})

describe('C3: admissão do perfil assumido da escola', () => {
  const institution = {
    institutionId: randomUUID(),
    registrationId: randomUUID(),
    authCreatedAtUTC6: '2026-11-02T10:00:00.123456Z',
  }
  const command = {
    purpose: 'institutional_profile_admission_v1' as const,
    profileId: owner.profileId,
    accountUserId: owner.accountUserId,
    institutionId: institution.institutionId,
    registrationId: institution.registrationId,
    authProfileCreatedAtUTC6: institution.authCreatedAtUTC6,
  }
  const receipt = (overrides: Record<string, unknown> = {}) => ({
    ...command,
    requestHash: institutionalProfileAdmissionRequestHash(command),
    policyVersion: 4,
    status: 'materialized',
    ...overrides,
  })

  test('vai à rota institucional com a origem da matrícula e aceita só o recibo do mesmo pedido', async () => {
    const calls: { url: string; body: unknown }[] = []
    const client = gateway(
      'test-admission-token',
      Object.assign(
        async (url: string | URL | Request, init?: RequestInit) => {
          calls.push({ url: String(url), body: JSON.parse(String(init?.body)) })
          return Response.json(receipt())
        },
        { preconnect() {} },
      ),
    )
    expect(await client.initialize({ ...owner, institution })).toBe('admitted')
    expect(calls).toEqual([
      {
        url: 'http://members.test/members/internal/kids-journey/admission/institutional',
        body: command,
      },
    ])
  })

  test('recibo de outra matrícula, outro nascimento ou outro hash não marca pronto', async () => {
    for (const overrides of [
      { registrationId: randomUUID() },
      { authProfileCreatedAtUTC6: '2026-11-02T10:00:00.000000Z' },
      { requestHash: 'a'.repeat(64) },
      { accountUserId: randomUUID() },
    ]) {
      const client = gateway(
        'test-admission-token',
        Object.assign(async () => Response.json(receipt(overrides)), { preconnect() {} }),
      )
      await expect(client.initialize({ ...owner, institution })).rejects.toThrow('another owner')
    }
  })

  test('202 continua pendente e o recibo da conta não serve para o perfil da escola', async () => {
    const pending = gateway(
      'test-admission-token',
      Object.assign(async () => Response.json({ status: 'not_ready' }, { status: 202 }), {
        preconnect() {},
      }),
    )
    expect(await pending.initialize({ ...owner, institution })).toBe('not_ready')
    const accountReceipt = gateway(
      'test-admission-token',
      Object.assign(
        async () =>
          Response.json({
            userId: owner.profileId,
            accountId: owner.accountUserId,
            policyVersion: 3,
          }),
        { preconnect() {} },
      ),
    )
    await expect(accountReceipt.initialize({ ...owner, institution })).rejects.toThrow()
  })
})

test('admissão da conta exige a mesma geração do perfil no recibo', async () => {
  const authCreatedAtUTC6 = '2026-11-02T10:00:00.123456Z'
  for (const reported of [undefined, '2026-11-02T10:00:00.123457Z', authCreatedAtUTC6]) {
    const client = gateway(
      'test-admission-token',
      Object.assign(
        async (_url: string | URL | Request, init?: RequestInit) => {
          const body = JSON.parse(String(init?.body))
          expect(body).toEqual({
            userId: owner.profileId,
            accountId: owner.accountUserId,
            authCreatedAtUTC6,
          })
          return Response.json({ ...body, policyVersion: 1, authCreatedAtUTC6: reported })
        },
        { preconnect() {} },
      ),
    )
    const attempt = client.initialize({ ...owner, authCreatedAtUTC6 })
    if (reported === authCreatedAtUTC6) expect(await attempt).toBe('admitted')
    else await expect(attempt).rejects.toThrow()
  }
})
