/** Fonte Hub preparada: Auth/Study/guarda reais por HTTP; nenhuma DI/escrita do Hub é ativada. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import { and, eq, sql } from 'drizzle-orm'
import {
  HubActorIdentityDeniedError,
  HubActorIdentityUnavailableError,
} from '../../../hub/src/domain/identity/hub-actor-identity'
import { createHubActorIdentityHttpGateway } from '../../../hub/src/infrastructure/gateways/hub-actor-identity-http.gateway'
import {
  familyAccounts,
  profileGuardians,
  profiles,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl()
describe.skipIf(!configured)('P1-02: fonte atual de identidade do Hub com Auth real', () => {
  let stack: P102Stack | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Banco local ausente')
    stack = await startP102Stack(configured)
  }, 240_000)
  afterAll(async () => {
    await stack?.stop()
  }, 60_000)
  const context = () => {
    if (!stack) throw new Error('Stack real ausente')
    return stack
  }
  const gateway = () => {
    const observations: {
      path: string
      status: number
      state: string | null
      elapsedMs: number
      failure: string | null
    }[] = []
    const source = createHubActorIdentityHttpGateway({
      baseUrl: context().authUrl,
      internalToken: 'p102-auth-internal-token-0123456789abcdef',
      clock: () => new Date(),
      fetchImpl: async (url, init) => {
        const began = performance.now()
        try {
          const response = await fetch(url, init),
            body: unknown = await response.clone().json()
          observations.push({
            path: url.pathname,
            status: response.status,
            state: body && typeof body === 'object' && 'state' in body ? String(body.state) : null,
            elapsedMs: Math.round(performance.now() - began),
            failure: null,
          })
          return response
        } catch (error) {
          observations.push({
            path: url.pathname,
            status: 0,
            state: null,
            elapsedMs: Math.round(performance.now() - began),
            failure: error instanceof Error ? error.name : 'unknown',
          })
          throw error
        }
      },
    })
    return { ...source, observations }
  }
  const expires = () => new Date(Date.now() + 60_000).toISOString()

  test('papel adulto é o atual da sessão própria, SID falso é negado', async () => {
    const s = context(),
      actor = await s.superadmin('staff'),
      source = gateway(),
      input = LearningDeliveryActorSchema.parse({
        kind: 'adult_account',
        accountId: actor.userId,
        sessionId: actor.sessionId,
        sessionExpiresAt: expires(),
      })
    const first = await source.resolve(input)
    expect(first.currentRole).toBe('staff')
    expect(first.identity).toEqual({ kind: 'adult_account', accountId: actor.userId })
    await s.db
      .update(users)
      .set({ role: 'customer', version: sql`${users.version}+1` })
      .where(eq(users.id, actor.userId))
    await expect(first.recapture()).rejects.toBeInstanceOf(HubActorIdentityUnavailableError)
    expect((await source.resolve(input)).currentRole).toBe('customer')
    await expect(
      source.resolve(LearningDeliveryActorSchema.parse({ ...input, sessionId: randomUUID() })),
    ).rejects.toBeInstanceOf(HubActorIdentityDeniedError)
  })
  test('Study B preserva criança/origem A após remoção A; C financeiro factual continua distinto', async () => {
    const s = context(),
      home = await s.household(),
      source = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 1),
      profileId = await s.prepareChild(home, source)
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const guest = await s.inviteGuardian(home, profileId, ['read_progress', 'organize_activities']),
      study = await s.studySession(guest.guestId, profileId),
      financial = await s.user()
    // Mapeamento histórico sintético explícito, lido pelo produtor factual real; não inferido pelo consumidor.
    await s.db
      .update(familyAccounts)
      .set({ legacyOwnerUserId: financial, state: 'recovery_pending', principalUserId: null })
      .where(eq(familyAccounts.id, home.familyId))
    await s.db.execute(
      sql`update ${profiles} set created_at='2020-01-01T00:00:00.123456Z'::timestamptz where id=${profileId}`,
    )
    await s.db.delete(users).where(eq(users.id, home.principalId))
    const sourceIdentity = gateway(),
      actor = LearningDeliveryActorSchema.parse({
        kind: 'learner_profile',
        actor: study,
        sessionExpiresAt: expires(),
      }),
      current = await sourceIdentity.resolve(actor)
    expect(new Set([home.principalId, profileId, guest.guestId, financial]).size).toBe(4)
    expect(current.identity).toEqual({
      kind: 'learner_profile',
      profileId,
      creatorAccountSnapshotId: home.principalId,
    })
    expect(current.authorizerAccountId).toBe(guest.guestId)
    expect(current.currentRole).toBe('aluno')
    expect(current.generationCreatedAt).toBe('2020-01-01T00:00:00.123456Z')
    expect(current.financialOrigin).toEqual({
      state: 'known',
      accountId: financial,
      familyId: home.familyId,
    })
    await s.db
      .update(profileGuardians)
      .set({
        state: 'revoked',
        endsAt: new Date(),
        authorizationVersion: sql`${profileGuardians.authorizationVersion}+1`,
      })
      .where(
        and(eq(profileGuardians.profileId, profileId), eq(profileGuardians.userId, guest.guestId)),
      )
    sourceIdentity.observations.length = 0
    const denied = await sourceIdentity.resolve(actor).then(
      () => null,
      (error) => error,
    )
    expect({
      denied: denied instanceof HubActorIdentityDeniedError,
      observations: sourceIdentity.observations,
    }).toMatchObject({ denied: true })
  })
  test('perfil privado real exige criador atual e recebe origem C=A explicitamente atestada pelo V2', async () => {
    const s = context(),
      creator = await s.user(),
      profileId = randomUUID(),
      now = new Date(),
      birth = new Date()
    birth.setUTCFullYear(birth.getUTCFullYear() - 9)
    // Estado histórico V1 explícito; Study e qualificação registrationKind passam pelos repositórios/rotas reais.
    await s.db.insert(profiles).values({
      id: profileId,
      accountUserId: creator,
      name: 'Criador privado sintético',
      birthDate: birth.toISOString().slice(0, 10),
      status: 'active',
      admissionState: 'ready',
      createdAt: now,
      updatedAt: now,
    })
    const study = await s.studySession(creator, profileId),
      source = gateway(),
      actor = LearningDeliveryActorSchema.parse({
        kind: 'learner_profile',
        actor: study,
        sessionExpiresAt: expires(),
      }),
      current = await source.resolve(actor)
    expect(current.registrationKind).toBe('legacy_private')
    expect(current.custody).toBeNull()
    expect(current.financialOrigin).toEqual({ state: 'known', accountId: creator, familyId: null })
    await s.db.delete(users).where(eq(users.id, creator))
    // Diagnóstico só de status/estado/código: nunca imprimir SID, corpo privado ou SQL.
    const protocols = await Promise.all(
      [
        { path: '/auth/internal/learner-storage', body: study },
        {
          path: '/auth/internal/learner-legacy-access-origin-v2',
          body: { purpose: 'learner_legacy_access_origin_v2', actor: study },
        },
        {
          path: '/auth/internal/learning-event-delivery-lifecycle',
          body: {
            purpose: 'learning_event_delivery_lifecycle',
            operationId: randomUUID(),
            subjects: [{ kind: 'learner_profile', profileId }],
          },
        },
      ].map(async (input) => {
        const response = await s.authPost(input.path, input.body),
          body: unknown = await response.json()
        const state =
          body && typeof body === 'object' && 'state' in body ? String(body.state) : null
        const code =
          body &&
          typeof body === 'object' &&
          'error' in body &&
          body.error &&
          typeof body.error === 'object' &&
          'code' in body.error
            ? String(body.error.code)
            : null
        return { path: input.path, status: response.status, state, code }
      }),
    )
    expect(protocols).toEqual([
      { path: '/auth/internal/learner-storage', status: 200, state: 'denied', code: null },
      {
        path: '/auth/internal/learner-legacy-access-origin-v2',
        status: 200,
        state: 'denied',
        code: null,
      },
      {
        path: '/auth/internal/learning-event-delivery-lifecycle',
        status: 200,
        state: null,
        code: null,
      },
    ])
    await expect(source.resolve(actor)).rejects.toBeInstanceOf(HubActorIdentityDeniedError)
  })
  test('Auth indisponível não se torna identidade ou financeiro nulo conhecido', async () => {
    const s = context(),
      team = await s.superadmin(),
      source = gateway(),
      actor = LearningDeliveryActorSchema.parse({
        kind: 'adult_account',
        accountId: team.userId,
        sessionId: team.sessionId,
        sessionExpiresAt: expires(),
      })
    s.stopAuthority()
    await expect(source.resolve(actor)).rejects.toBeInstanceOf(HubActorIdentityUnavailableError)
  })
})
