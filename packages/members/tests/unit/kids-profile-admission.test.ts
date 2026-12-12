import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type InstitutionalProfileAdmissionCommand,
  institutionalProfileAdmissionRequestHash,
} from '@sistemazero/core/profile-admission/institutional-admission'
import type { LearnerMaterializationV2Command } from '@sistemazero/core/profile-admission/materialization-v2'
import { Elysia } from 'elysia'
import { KidsProfileAdmissionService } from '../../src/application/kids-journey/kids-profile-admission.service'
import { ProfileAdmissionInstitutionalOriginError } from '../../src/domain/kids-journey/kids-journey.errors'
import type { KidsJourneyOwner } from '../../src/domain/ports/kids-journey-repository.port'
import type { SchoolProvisionalWorkBatchReader } from '../../src/domain/ports/school-provisional-work.port'
import { loadEnv } from '../../src/infrastructure/config/env'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { kidsProfileAdmissionRoutes } from '../../src/interfaces/http/routes/kids-profile-admission.routes'
import { silentLogger } from '../fakes/in-memory'
import { learnerMaterializationV2Fixture } from '../support/learner-materialization-v2-fixture'

const token = 'profile-admission-test-credential'
const owner = { userId: randomUUID(), accountId: randomUUID() }
function app(
  expected: string | undefined = token,
  published = true,
  institutional: 'mounted' | 'absent' = 'mounted',
  accountRoute: 'family' | 'school_origin' = 'family',
  schoolProvisionalWork?: SchoolProvisionalWorkBatchReader,
) {
  const calls: KidsJourneyOwner[] = []
  const v2Calls: LearnerMaterializationV2Command[] = []
  const institutionalCalls: InstitutionalProfileAdmissionCommand[] = []
  const service = new KidsProfileAdmissionService(
    {
      async initializeLearnerV2(input) {
        v2Calls.push(input)
        return { policyVersion: 1 }
      },
      async initializeLearner() {
        throw new Error('Fixture dedicada ao contrato legado.')
      },
      async initializeProfile(input) {
        calls.push({ ...input })
        if (accountRoute === 'school_origin') throw new ProfileAdmissionInstitutionalOriginError()
        return published ? { version: 1 } : null
      },
    },
    institutional === 'mounted'
      ? {
          async initialize(command) {
            institutionalCalls.push(command)
            return published ? { policyVersion: 2 } : null
          },
        }
      : undefined,
  )
  const server = new Elysia()
    .onError(({ code, error, set }) => {
      const response = buildErrorResponse({ code, error, logger: silentLogger })
      set.status = response.status
      return response.body
    })
    .use(kidsProfileAdmissionRoutes({ service, admissionToken: expected, schoolProvisionalWork }))
  return {
    calls,
    v2Calls,
    institutionalCalls,
    request(body: unknown = owner, headers: Record<string, string> = {}, path = '/admission') {
      return server.handle(
        new Request(`http://localhost/members/internal/kids-journey${path}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...headers },
          body: JSON.stringify(body),
        }),
      )
    },
  }
}

test('V2 exige produtor Auth e credencial dedicada antes de interpretar o comando', async () => {
  const f = app(),
    tokenHeaders = { 'x-internal-token': token, 'x-consumer-id': 'auth-family-admission' }
  const attempts: Record<string, string>[] = [
    {},
    { 'x-internal-token': token },
    { ...tokenHeaders, 'x-consumer-id': 'other' },
    { ...tokenHeaders, authorization: 'Bearer fixture' },
    { ...tokenHeaders, 'x-auth-user-id': owner.userId },
  ]
  for (const headers of attempts) {
    expect((await f.request({}, headers, '/materializations/v2')).status).toBe(401)
  }
  expect(f.v2Calls).toHaveLength(0)
  const command = learnerMaterializationV2Fixture(),
    response = await f.request(command, tokenHeaders, '/materializations/v2')
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(await response.json()).toMatchObject({
    sourceHash: command.sourceHash,
    authProfileCreatedAtUTC6: command.authProfileCreatedAtUTC6,
  })
  expect(f.v2Calls).toEqual([command])
})

test('V1 canônico permanece legível sem produzir efeitos nem fallback de geração', async () => {
  const f = app(),
    command = learnerMaterializationV2Fixture(),
    response = await f.request(
      {
        operationId: command.operationId,
        creatorAccountSnapshotId: command.creatorAccountSnapshotId,
        learner: command.learner,
      },
      { 'x-internal-token': token },
      '/materializations',
    )
  expect(response.status).toBe(202)
  expect(await response.json()).toEqual({ status: 'not_ready' })
  expect(f.calls).toHaveLength(0)
  expect(f.v2Calls).toHaveLength(0)
})

test('admission denies absent, incorrect and general internal credentials before initialization', async () => {
  const f = app()
  for (const provided of [undefined, 'wrong-credential', 'general-members-token']) {
    const response = await f.request(owner, provided ? { 'x-internal-token': provided } : {})
    expect(response.status).toBe(401)
  }
  expect(f.calls).toEqual([])
  const unconfigured = app('')
  expect((await unconfigured.request(owner, { 'x-internal-token': token })).status).toBe(401)
  expect(unconfigured.calls).toEqual([])
})

test('initializer accepts only canonical ownership and returns the materialized version', async () => {
  const f = app()
  const response = await f.request(owner, { 'x-internal-token': token })
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(await response.json()).toEqual({ ...owner, policyVersion: 1 })
  expect(f.calls).toEqual([owner])
})

test('human context is denied and caller-authored conquests are removed from the owner-only input', async () => {
  const f = app()
  expect(
    (await f.request(owner, { 'x-internal-token': token, 'x-auth-user-id': randomUUID() })).status,
  ).toBe(401)
  expect(f.calls).toEqual([])
  expect(
    (
      await f.request(
        { ...owner, capabilities: ['pro'], actorId: randomUUID() },
        { 'x-internal-token': token },
      )
    ).status,
  ).toBe(200)
  expect(f.calls).toEqual([owner])
})

test('initializing or fenced owner receives no admission ACK', async () => {
  const f = app(token, false)
  const response = await f.request(owner, { 'x-internal-token': token })
  expect(response.status).toBe(202)
  expect(await response.json()).toEqual({ status: 'not_ready' })
})

test('revisão do C3: a rota da conta recusa o perfil de origem da escola com 409 tipado, nunca com recibo', async () => {
  const f = app(token, true, 'mounted', 'school_origin')
  const response = await f.request(owner, { 'x-internal-token': token })
  expect(response.status).toBe(409)
  const body = (await response.json()) as { error: { code: string } }
  expect(body.error.code).toBe('PROFILE_ADMISSION_INSTITUTIONAL_ORIGIN')
  expect(f.institutionalCalls).toEqual([])
})

test('Members production boot requires the separate admission binding', () => {
  const base = {
    NODE_ENV: 'production',
    DATABASE_URL: 'unused-local-contract',
    INTERNAL_API_TOKEN: 'internal-members-test-token',
    GATEWAY_HMAC_SECRET: 'gateway-hmac-secret-for-tests',
    CATALOG_INTERNAL_TOKEN: 'internal-catalog-test-token',
    CATALOG_BASE_URL: 'http://catalog.railway.internal:3003',
    AVATAR_PHOTO_URL_PREFIXES: 'https://cdn.example.test/avatars/',
  }
  expect(() => loadEnv(base)).toThrow(/MEMBERS_PROFILE_ADMISSION_TOKEN/)
  expect(() => loadEnv({ ...base, MEMBERS_PROFILE_ADMISSION_TOKEN: token })).not.toThrow()
})

describe('C3: admissão do perfil assumido da escola', () => {
  const command: InstitutionalProfileAdmissionCommand = {
    purpose: 'institutional_profile_admission_v1',
    profileId: owner.userId,
    accountUserId: owner.accountId,
    institutionId: randomUUID(),
    registrationId: randomUUID(),
    authProfileCreatedAtUTC6: '2026-11-02T10:00:00.123456Z',
  }
  const path = '/admission/institutional'

  test('só a credencial dedicada do Auth, sem contexto humano, e nunca pela materialização da conta', async () => {
    const f = app()
    const attempts: Record<string, string>[] = [
      {},
      { 'x-internal-token': 'general-members-token' },
      { 'x-internal-token': token, authorization: 'Bearer fixture' },
      { 'x-internal-token': token, 'x-auth-user-id': owner.userId },
    ]
    for (const headers of attempts)
      expect((await f.request(command, headers, path)).status).toBe(401)
    expect(f.institutionalCalls).toEqual([])
    const response = await f.request(command, { 'x-internal-token': token }, path)
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual({
      ...command,
      requestHash: institutionalProfileAdmissionRequestHash(command),
      policyVersion: 2,
      status: 'materialized',
    })
    expect(f.institutionalCalls).toEqual([command])
    expect(f.calls).toEqual([])
  })

  test('pedido torto não chega ao armazenamento', async () => {
    const f = app()
    for (const body of [
      { ...command, purpose: 'other' },
      { ...command, authProfileCreatedAtUTC6: '2026-11-02T10:00:00Z' },
      { ...command, accountUserId: command.profileId },
      { ...command, creatorAccountSnapshotId: owner.accountId },
    ])
      expect((await f.request(body, { 'x-internal-token': token }, path)).status).toBe(400)
    expect(f.institutionalCalls).toEqual([])
  })

  test('política em preparação ou porta ausente: 202, o perfil continua pendente no Auth', async () => {
    const preparing = app(token, false)
    const pending = await preparing.request(command, { 'x-internal-token': token }, path)
    expect(pending.status).toBe(202)
    expect(await pending.json()).toEqual({ status: 'not_ready' })
    const absent = app(token, true, 'absent')
    expect((await absent.request(command, { 'x-internal-token': token }, path)).status).toBe(202)
    expect(absent.calls).toEqual([])
  })
})

describe('revisão final da Escola: o trabalho do perfil provisório', () => {
  const path = '/school-provisional-work'
  const profileId = randomUUID()
  const body = { purpose: 'school_provisional_work_v1', profileId }

  function withWork(hasWork: boolean) {
    const asked: string[] = []
    const reader: SchoolProvisionalWorkBatchReader = {
      async hasWork(id) {
        asked.push(id)
        return hasWork
      },
      async hasWorkBatch(ids) {
        asked.push(...ids)
        return new Map(ids.map((id) => [id, hasWork]))
      },
    }
    return { asked, f: app(token, true, 'mounted', 'family', reader) }
  }

  test('só a credencial dedicada do Auth, sem contexto humano', async () => {
    const { asked, f } = withWork(true)
    const attempts: Record<string, string>[] = [
      {},
      { 'x-internal-token': 'outra-credencial-qualquer' },
      { 'x-internal-token': token, authorization: 'Bearer fixture' },
      { 'x-internal-token': token, 'x-auth-user-id': profileId },
    ]
    for (const headers of attempts) expect((await f.request(body, headers, path)).status).toBe(401)
    expect(asked).toEqual([])
  })

  test('pedido torto não chega ao leitor', async () => {
    const { asked, f } = withWork(true)
    for (const wrong of [
      { profileId },
      { ...body, purpose: 'institutional_profile_admission_v1' },
      { ...body, profileId: 'nao-e-uuid' },
      { ...body, extra: true },
    ])
      expect((await f.request(wrong, { 'x-internal-token': token }, path)).status).toBe(400)
    expect(asked).toEqual([])
  })

  test('responde o perfil perguntado e se ele tem trabalho da escola', async () => {
    for (const hasWork of [true, false]) {
      const { asked, f } = withWork(hasWork)
      const response = await f.request(body, { 'x-internal-token': token }, path)
      expect(response.status).toBe(200)
      expect(response.headers.get('cache-control')).toBe('private, no-store')
      expect(await response.json()).toEqual({ ...body, hasWork })
      expect(asked).toEqual([profileId])
    }
  })

  test('sem o leitor, 503: o Auth nunca liga o perfil sem a resposta', async () => {
    const response = await app().request(body, { 'x-internal-token': token }, path)
    expect(response.status).toBe(503)
    expect(((await response.json()) as { error?: { code?: string } }).error?.code).toBe(
      'SCHOOL_ACCESS_UNAVAILABLE',
    )
  })

  test('o lote tem a mesma credencial privada e recusa ids repetidos ou fora do limite', async () => {
    const { asked, f } = withWork(true)
    const batchPath = `${path}/batch`
    const ids = [profileId, randomUUID()]
    const input = { purpose: 'school_provisional_work_batch_v1', profileIds: ids }
    expect((await f.request(input, {}, batchPath)).status).toBe(401)
    expect(
      (
        await f.request(
          { ...input, profileIds: [profileId, profileId] },
          { 'x-internal-token': token },
          batchPath,
        )
      ).status,
    ).toBe(400)
    expect(
      (
        await f.request(
          { ...input, profileIds: Array.from({ length: 51 }, () => randomUUID()) },
          { 'x-internal-token': token },
          batchPath,
        )
      ).status,
    ).toBe(400)
    expect(asked.length).toBe(0)
    const result = await f.request(input, { 'x-internal-token': token }, batchPath)
    expect(result.status).toBe(200)
    expect(result.headers.get('cache-control')).toBe('private, no-store')
    expect(await result.json()).toEqual({
      purpose: input.purpose,
      items: ids.map((id) => ({ profileId: id, hasWork: true })),
    })
    expect(asked).toEqual(ids)
  })
})
