import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { CreatorToolPreference } from '@sistemazero/core/creator-tools'
import type {
  LearningStorageContext,
  SchoolLearningScopeRequest,
} from '@sistemazero/core/learning-identity'
import { Elysia } from 'elysia'
import { LearningPreferencesService } from '../../src/application/profile-preferences/learning-preferences.service'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { learningPreferencesRoutes } from '../../src/interfaces/http/routes/learning-preferences.routes'
import { createSchoolLearningExecutionRequest } from '../../src/interfaces/http/school-learning-execution-request'
import { InMemoryLearningPreferencesRepository } from '../fakes/learning-preferences-in-memory'
import { schoolExecutionRequestFixture } from '../support/school-execution-request-fixture'

const preference: CreatorToolPreference = {
  presetRef: { id: 'studio-cena-viva-entry', version: 1 },
  detail: 'initial',
  supports: { words: false, largeControls: true },
}
const paint: CreatorToolPreference = {
  presetRef: { id: 'pinta-safe-entry', version: 1 },
  detail: 'expanded',
}
const empty = { version: 1 as const, tools: {} }
/** A conta adulta sem escolha não aparece no ranking (16/12/2026): a vista traz o valor efetivo. */
const adultDefault = {
  platform: { version: 1, leagueSelfOnly: true },
  leagueVisibility: { selfOnly: true, chosen: false },
} as const

function appFor(deps: Parameters<typeof learningPreferencesRoutes>[0]) {
  return new Elysia({ prefix: '/members' })
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({
        code,
        error,
        logger: { debug() {}, info() {}, warn() {}, error() {} },
      })
      set.status = result.status
      return result.body
    })
    .use(learningPreferencesRoutes(deps))
}

function harness() {
  const repository = new InMemoryLearningPreferencesRepository(),
    service = new LearningPreferencesService(repository),
    accountId = randomUUID(),
    context: LearningStorageContext = { kind: 'adult_account', accountId }
  const app = appFor({
    preferences: service,
    learner: {
      resolve: async () => {
        throw new Error('Adulto não resolve perfil infantil.')
      },
    },
    internalToken: 'preferences-private',
  })
  const request = (method: 'GET' | 'PUT', body?: unknown, extra: Record<string, string> = {}) =>
    app.handle(
      new Request('http://members.test/members/preferences', {
        method,
        headers: {
          'x-internal-token': 'preferences-private',
          'x-auth-user-id': accountId,
          'x-auth-user-status': 'active',
          'content-type': 'application/json',
          ...extra,
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    )
  return { repository, service, context, request }
}

describe('preferências por ferramenta no mesmo perfil', () => {
  test('PUT antigo da cor e troca de uma ferramenta conservam as demais escolhas', async () => {
    const h = harness()
    expect(await h.service.read(h.context)).toEqual({
      ...adultDefault,
      palette: null,
      creatorTools: empty,
    })
    await h.service.saveCreatorTool(h.context, { tool: 'studio', preference })
    await h.service.saveCreatorTool(h.context, { tool: 'pinta', preference: paint })
    expect(await h.service.save(h.context, 'pink')).toEqual({
      ...adultDefault,
      palette: 'pink',
      creatorTools: { version: 1, tools: { studio: preference, pinta: paint } },
    })
    expect(
      await h.service.saveCreatorTool(h.context, { tool: 'studio', preference: null }),
    ).toEqual({
      ...adultDefault,
      palette: 'pink',
      creatorTools: { version: 1, tools: { pinta: paint } },
    })
    expect(await h.service.save(h.context, null)).toEqual({
      ...adultDefault,
      palette: null,
      creatorTools: { version: 1, tools: { pinta: paint } },
    })
  })

  test('sujeito escolar permanece perfil; UUID adulto igual e outro aluno ficam isolados', async () => {
    const h = harness(),
      school = schoolExecutionRequestFixture(),
      storage = await createSchoolLearningExecutionRequest(school.options).storage.resolve(),
      adult: LearningStorageContext = { kind: 'adult_account', accountId: school.profileId },
      other = await createSchoolLearningExecutionRequest(
        schoolExecutionRequestFixture().options,
      ).storage.resolve()
    await h.service.saveCreatorTool(storage, { tool: 'studio', preference })
    await h.service.saveCreatorTool(adult, { tool: 'pinta', preference: paint })
    expect(await h.service.read(storage)).toEqual({
      palette: null,
      creatorTools: { version: 1, tools: { studio: preference } },
    })
    expect(await h.service.read(adult)).toEqual({
      ...adultDefault,
      palette: null,
      creatorTools: { version: 1, tools: { pinta: paint } },
    })
    expect(await h.service.read(other)).toEqual({ palette: null, creatorTools: empty })
  })

  test('HTTP devolve snapshot completo e conserva o PUT legado, sem gravar defaults no GET', async () => {
    const h = harness()
    const first = await h.request('GET')
    expect(first.status).toBe(200)
    expect(await first.json()).toEqual({ ...adultDefault, palette: null, creatorTools: empty })
    expect(first.headers.get('cache-control')).toBe('private, no-store')
    const saved = await h.request('PUT', { tool: 'studio', preference })
    expect(saved.status).toBe(200)
    expect(await saved.json()).toEqual({
      ...adultDefault,
      palette: null,
      creatorTools: { version: 1, tools: { studio: preference } },
    })
    const palette = await h.request('PUT', { palette: 'green' })
    expect(palette.status).toBe(200)
    expect(await palette.json()).toEqual({
      ...adultDefault,
      palette: 'green',
      creatorTools: { version: 1, tools: { studio: preference } },
    })
    expect((await h.request('PUT', { tool: 'studio', preference: null })).status).toBe(200)
    expect(await (await h.request('GET')).json()).toEqual({
      ...adultDefault,
      palette: 'green',
      creatorTools: empty,
    })
  })

  test('HTTP aceita somente uma alteração e recusa dono, poderes e formato inválido', async () => {
    const h = harness()
    for (const body of [
      { tool: 'studio', preference, palette: 'pink' },
      { tool: 'studio', preference, accountId: randomUUID() },
      { tool: 'studio', preference, profileId: randomUUID() },
      { tool: 'unknown', preference },
      { tool: 'studio' },
      { tool: 'studio', preference: { ...preference, ageBand: '14+' } },
      { tool: 'studio', preference: { ...preference, capabilities: ['studio.ai'] } },
      { tool: 'studio', preference: { ...preference, supports: { narration: 'yes' } } },
      {
        tool: 'studio',
        preference: { ...preference, presetRef: { id: 'studio-safe-entry', version: 0 } },
      },
      { creatorTools: empty },
      null,
    ]) {
      const response = await h.request('PUT', body)
      expect({ body, status: response.status }).toEqual({ body, status: 400 })
    }
    expect(await h.service.read(h.context)).toEqual({
      ...adultDefault,
      palette: null,
      creatorTools: empty,
    })
  })

  test('token interno, status e sessão somente-leitura continuam obrigatórios para o patch', async () => {
    const h = harness(),
      body = { tool: 'studio', preference }
    expect((await h.request('PUT', body, { 'x-internal-token': 'wrong' })).status).toBe(401)
    expect((await h.request('PUT', body, { 'x-auth-user-status': 'suspended' })).status).toBe(403)
    expect(
      (
        await h.request('PUT', body, {
          'x-auth-impersonator-id': randomUUID(),
          'x-auth-impersonation-mode': 'readonly',
        })
      ).status,
    ).toBe(403)
    expect(await h.service.read(h.context)).toEqual({
      ...adultDefault,
      palette: null,
      creatorTools: empty,
    })
  })
})

function schoolHarness(
  mode: 'valid' | 'denied' | 'expired' | 'foreign' | 'unconfigured' = 'valid',
) {
  const fixture = schoolExecutionRequestFixture(),
    repository = new InMemoryLearningPreferencesRepository(),
    preferences = new LearningPreferencesService(repository)
  let accountCalls = 0,
    schoolCalls = 0
  const authority = {
    async read(input: SchoolLearningScopeRequest) {
      schoolCalls++
      if (mode === 'denied') return { state: 'denied' as const, request: input }
      const source = await fixture.options.authority.read(input)
      if (mode === 'expired')
        return {
          ...source,
          checkedAt: new Date(fixture.base - 3000).toISOString(),
          validUntil: new Date(fixture.base - 1000).toISOString(),
        }
      if (mode === 'foreign')
        return {
          ...source,
          request: { ...source.request, sessionId: randomUUID() },
        }
      return source
    },
  }
  const app = appFor({
    preferences,
    internalToken: fixture.options.internalToken,
    clock: fixture.options.clock,
    learner: {
      resolve: async () => {
        accountCalls++
        throw new Error('Conta não seleciona crachá.')
      },
    },
    ...(mode === 'unconfigured'
      ? {}
      : {
          schoolLearningRequest: (headers: Record<string, string | undefined>) =>
            createSchoolLearningExecutionRequest({ ...fixture.options, headers, authority }),
        }),
  })
  const request = (method: 'GET' | 'PUT', body?: unknown, extra: Record<string, string> = {}) =>
    app.handle(
      new Request('http://members.test/members/preferences', {
        method,
        headers: { ...fixture.options.headers, 'content-type': 'application/json', ...extra },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    )
  return {
    fixture,
    repository,
    request,
    accountCalls: () => accountCalls,
    schoolCalls: () => schoolCalls,
  }
}

describe('entrada escolar das preferências', () => {
  test('GET e PUT resolvem o crachá atual, sem leitor de conta nem dono escolhido pelo corpo', async () => {
    const h = schoolHarness()
    expect(await (await h.request('GET')).json()).toEqual({ palette: null, creatorTools: empty })
    const saved = await h.request('PUT', { tool: 'studio', preference })
    expect(saved.status).toBe(200)
    expect(await saved.json()).toEqual({
      palette: null,
      creatorTools: { version: 1, tools: { studio: preference } },
    })
    expect((await h.request('PUT', { palette: 'pink' })).status).toBe(200)
    expect(await (await h.request('GET')).json()).toEqual({
      palette: 'pink',
      creatorTools: { version: 1, tools: { studio: preference } },
    })
    expect(h.schoolCalls()).toBe(4)
    expect(h.accountCalls()).toBe(0)
    expect(
      await h.repository.getPreferences({ kind: 'adult_account', accountId: h.fixture.profileId }),
    ).toEqual({ palette: null, creatorTools: empty })
    const other = await createSchoolLearningExecutionRequest(
      schoolExecutionRequestFixture().options,
    ).storage.resolve()
    expect(await h.repository.getPreferences(other)).toEqual({ palette: null, creatorTools: empty })
  })

  test('sessão negada, fonte vencida ou SID divergente não persistem nem caem na conta', async () => {
    for (const [mode, status] of [
      ['denied', 403],
      ['expired', 503],
      ['foreign', 503],
    ] as const) {
      const h = schoolHarness(mode)
      for (const method of ['GET', 'PUT'] as const) {
        const response = await h.request(
          method,
          method === 'PUT' ? { tool: 'studio', preference } : undefined,
        )
        expect({ mode, method, status: response.status }).toEqual({ mode, method, status })
      }
      expect(h.accountCalls()).toBe(0)
      const context = await createSchoolLearningExecutionRequest(
        h.fixture.options,
      ).storage.resolve()
      expect(await h.repository.getPreferences(context)).toEqual({
        palette: null,
        creatorTools: empty,
      })
    }
  })

  test('fonte escolar não configurada falha fechada e nunca tenta resolver conta familiar', async () => {
    const h = schoolHarness('unconfigured')
    expect((await h.request('PUT', { tool: 'studio', preference })).status).toBe(503)
    expect(h.accountCalls()).toBe(0)
    expect(h.schoolCalls()).toBe(0)
  })

  test('headers de conta, readonly, instituição ou SID inválidos continuam recusados', async () => {
    const invalidHeaders: Record<string, string>[] = [
      { 'x-auth-account-id': randomUUID() },
      { 'x-auth-regular-session-id': randomUUID() },
      { 'x-auth-impersonator-id': randomUUID(), 'x-auth-impersonation-mode': 'readonly' },
      { 'x-auth-kids-institution-id': 'invalid' },
      { 'x-auth-kids-session-id': 'invalid' },
      { 'x-auth-user-status': 'suspended' },
    ]
    for (const extra of invalidHeaders) {
      const h = schoolHarness(),
        response = await h.request('PUT', { tool: 'studio', preference }, extra)
      expect([400, 401, 403]).toContain(response.status)
      expect(h.accountCalls()).toBe(0)
      expect(h.schoolCalls()).toBe(0)
    }
  })
})

describe('preferências da plataforma no mesmo sujeito', () => {
  test('cor, editor e plataforma conservam seus namespaces', async () => {
    const h = harness()
    await h.service.saveCreatorTool(h.context, { tool: 'studio', preference })
    const saved = await h.request('PUT', {
      platform: { version: 1, trackView: 'list', largeControls: true },
    })
    expect(saved.status).toBe(200)
    expect(await saved.json()).toMatchObject({
      platform: { version: 1, trackView: 'list', largeControls: true },
      creatorTools: { tools: { studio: preference } },
    })
    await h.service.save(h.context, 'pink')
    expect(await h.service.read(h.context)).toMatchObject({
      palette: 'pink',
      platform: { trackView: 'list' },
    })
    await h.service.saveCreatorTool(h.context, { tool: 'studio', preference: paint })
    expect(await h.service.read(h.context)).toMatchObject({ platform: { trackView: 'list' } })
    await h.service.savePlatform(h.context, { platform: null })
    expect((await h.service.read(h.context)).platform).toEqual(adultDefault.platform)
    expect((await h.service.read(h.context)).creatorTools.tools.studio).toEqual(paint)
  })
  test('escolhas do aluno não escolhem outro sujeito ou a faixa', async () => {
    const h = harness()
    for (const input of [
      { platform: { version: 1, profileId: randomUUID() } },
      { platform: { version: 1, ageBand: 'realizador' } },
      { platform: { version: 1 }, palette: 'pink' },
      { platform: { version: 2 } },
    ])
      expect((await h.request('PUT', input)).status).toBe(400)
    const other: LearningStorageContext = { kind: 'adult_account', accountId: randomUUID() }
    await h.service.savePlatform(h.context, { platform: { version: 1, ranking: true } })
    expect((await h.service.read(other)).platform).toEqual(adultDefault.platform)
  })
})

describe('ranking do adulto desligado por padrão (16/12/2026)', () => {
  test('nunca escolheu: não aparece, sem gravar nada', async () => {
    const h = harness()
    const response = await h.request('GET')
    expect(await response.json()).toMatchObject({
      platform: { version: 1, leagueSelfOnly: true },
      leagueVisibility: { selfOnly: true, chosen: false },
    })
    expect((await h.repository.getPreferences(h.context)).platform).toBeUndefined()
    // Outra escolha da plataforma não vira escolha do ranking.
    await h.service.savePlatform(h.context, { platform: { version: 1, listen: false } })
    expect(await h.service.read(h.context)).toMatchObject({
      platform: { listen: false, leagueSelfOnly: true },
      leagueVisibility: { selfOnly: true, chosen: false },
    })
  })

  test('escolheu aparecer ou não aparecer: fica como escolheu', async () => {
    const h = harness()
    const shown = await h.request('PUT', { platform: { version: 1, leagueSelfOnly: false } })
    expect(await shown.json()).toMatchObject({
      platform: { leagueSelfOnly: false },
      leagueVisibility: { selfOnly: false, chosen: true },
    })
    expect(await h.service.read(h.context)).toMatchObject({
      leagueVisibility: { selfOnly: false, chosen: true },
    })
    await h.service.savePlatform(h.context, { platform: { version: 1, leagueSelfOnly: true } })
    expect(await h.service.read(h.context)).toMatchObject({
      platform: { leagueSelfOnly: true },
      leagueVisibility: { selfOnly: true, chosen: true },
    })
  })

  test('criança: o que está guardado, sem padrão novo nem leagueVisibility', async () => {
    const h = harness(),
      child = await createSchoolLearningExecutionRequest(
        schoolExecutionRequestFixture().options,
      ).storage.resolve()
    expect(await h.service.read(child)).toEqual({ palette: null, creatorTools: empty })
    await h.service.savePlatform(child, { platform: { version: 1, trackView: 'list' } })
    const read = await h.service.read(child)
    expect(read.platform).toEqual({ version: 1, trackView: 'list' })
    expect(read).not.toHaveProperty('leagueVisibility')
  })
})
