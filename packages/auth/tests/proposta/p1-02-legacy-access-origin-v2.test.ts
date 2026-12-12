/** Produtores Auth reais, SQL/HTTP e Study genuíno; nenhuma matrícula/fonte financeira é inferida no consumidor. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LearnerLegacyAccessOriginScopeSchema } from '@sistemazero/core/learning-identity/legacy-access-origin'
import {
  LearnerLegacyAccessOriginV2RequestSchema,
  LearnerLegacyAccessOriginV2ScopeSchema,
} from '@sistemazero/core/learning-identity/legacy-access-origin-v2'
import { createLogger } from '@sistemazero/core/logging'
import { eq, inArray } from 'drizzle-orm'
import { Elysia } from 'elysia'
import { ReadLearnerLegacyAccessOriginV2Service } from '../../src/application/internal/read-learner-legacy-access-origin-v2.service'
import { StudyAuthorityUnavailableError } from '../../src/domain/study-access/errors'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleLearnerLegacyAccessOriginV2Repository } from '../../src/infrastructure/persistence/drizzle/learner-legacy-access-origin-v2.repository'
import {
  accountDeletionPreparations,
  familyAccounts,
  guardianAuthorities,
  profileGuardians,
  profiles,
  studyGrants,
  userDeletionReceipts,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { learnerLegacyAccessOriginV2Routes } from '../../src/interfaces/http/routes/learner-legacy-access-origin-v2.routes'
import { type P102Stack, p102DatabaseUrl, startP102Stack } from './support/p102-stack'

const configured = p102DatabaseUrl(),
  path = '/auth/internal/learner-legacy-access-origin-v2',
  secret = 'p102-auth-internal-token-0123456789abcdef'
describe.skipIf(!configured)('D3: origem financeira V2 aditiva, Auth/SQL/HTTP reais', () => {
  let stack: P102Stack | undefined
  beforeAll(async () => {
    if (!configured) throw new Error('Banco local ausente')
    stack = await startP102Stack(configured)
  }, 240_000)
  afterAll(async () => {
    await stack?.stop()
  }, 60_000)
  const current = () => {
    if (!stack) throw new Error('Stack real ausente')
    return stack
  }
  const request = (actor: { userId: string; profileId: string; sessionId: string }) =>
    LearnerLegacyAccessOriginV2RequestSchema.parse({
      purpose: 'learner_legacy_access_origin_v2',
      actor,
    })
  const read = async (
    actor: { userId: string; profileId: string; sessionId: string },
    includeTeamAccess = false,
  ) => {
    const response = await current().authPost(path, {
      ...request(actor),
      ...(includeTeamAccess ? { includeTeamAccess: true } : {}),
    })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    return LearnerLegacyAccessOriginV2ScopeSchema.parse(await response.json())
  }
  async function privateProfile(sameUuid = false) {
    const s = current(),
      creator = await s.user(),
      profileId = sameUuid ? creator : randomUUID(),
      at = new Date(),
      birth = new Date()
    birth.setUTCFullYear(birth.getUTCFullYear() - 9)
    await s.db.insert(profiles).values({
      id: profileId,
      accountUserId: creator,
      name: 'Perfil privado QA',
      birthDate: birth.toISOString().slice(0, 10),
      status: 'active',
      admissionState: 'ready',
      createdAt: at,
      updatedAt: at,
    })
    const study = await s.studySession(creator, profileId)
    return { creator, profileId, study }
  }
  test('papel atual da equipe acompanha a Study sem matrícula e desaparece ao revogar o papel', async () => {
    const f = await privateProfile()
    const s = current()
    await s.db.update(users).set({ role: 'admin' }).where(eq(users.id, f.creator))
    expect(await read(f.study, true)).toMatchObject({
      state: 'resolved',
      identity: { kind: 'learner_profile', profileId: f.profileId },
      teamAccess: { accountId: f.creator, role: 'admin' },
    })
    expect(await read(f.study)).not.toHaveProperty('teamAccess')
    await s.db.update(users).set({ role: 'customer' }).where(eq(users.id, f.creator))
    expect(await read(f.study, true)).not.toHaveProperty('teamAccess')
    await s.db.update(users).set({ role: 'admin' }).where(eq(users.id, f.creator))
    const other = await privateProfile()
    expect(await read(other.study, true)).not.toHaveProperty('teamAccess')
    expect((await read({ ...other.study, userId: f.creator }, true)).state).toBe('denied')
  })

  test('privado atual produz C=A explicitamente, inclusive UUIDigual; V1 fica literal familyNULL', async () => {
    const f = await privateProfile(true),
      s = current(),
      result = await read(f.study)
    expect(result).toMatchObject({
      state: 'resolved',
      identity: {
        kind: 'learner_profile',
        profileId: f.profileId,
        creatorAccountSnapshotId: f.creator,
      },
      family: null,
      financialOrigin: { kind: 'legacy_private', accountId: f.creator },
    })
    const response = await s.authPost('/auth/internal/learner-legacy-access-origin', {
        purpose: 'learner_legacy_access_origin',
        actor: f.study,
      }),
      raw: unknown = await response.json(),
      v1 = LearnerLegacyAccessOriginScopeSchema.parse(raw)
    expect(response.status).toBe(200)
    expect(v1).toMatchObject({ state: 'resolved', family: null })
    expect(JSON.stringify(v1)).toBe(JSON.stringify(raw))
    expect(Object.keys(v1)).toEqual([
      'state',
      'request',
      'identity',
      'authorizationVersion',
      'family',
      'checkedAt',
      'validUntil',
    ])
    expect(v1).not.toHaveProperty('financialOrigin')
    const forged = { ...f.study, userId: await s.user('admin') }
    expect((await read(forged)).state).toBe('denied')
    const parent = await s.parentSession(f.creator)
    expect((await read({ ...f.study, sessionId: parent.sessionId })).state).toBe('denied')
    const regular = await s.superadmin('admin')
    expect(
      (await read({ ...f.study, userId: regular.userId, sessionId: regular.sessionId })).state,
    ).toBe('denied')
  })
  test('perfil familiar novo conserva A e usa sua alocação mesmo quando a família guarda C legado', async () => {
    const s = current(),
      home = await s.household(),
      source = await s.familySource(home.familyId, [{ kind: 'journey', audience: 'kids' }], 1),
      profileId = await s.prepareChild(home, source),
      financial = await s.user()
    expect((await s.settleAdmission(profileId)).profile).toBe('ready')
    const study = await s.studySession(home.principalId, profileId)
    await s.db
      .update(familyAccounts)
      .set({ legacyOwnerUserId: financial })
      .where(eq(familyAccounts.id, home.familyId))
    expect(await read(study)).toMatchObject({
      state: 'resolved',
      identity: { profileId, creatorAccountSnapshotId: home.principalId },
      family: { familyId: home.familyId, legacyAccountId: financial },
      financialOrigin: { kind: 'profile_allocation', accountId: null, familyId: home.familyId },
    })
    const old = await s.authPost('/auth/internal/learner-legacy-access-origin', {
      purpose: 'learner_legacy_access_origin',
      actor: study,
    })
    expect(old.status).toBe(200)
    expect(LearnerLegacyAccessOriginScopeSchema.parse(await old.json()).state).toBe('denied')
  })

  test('família mantém A/P/B/C distintos após A e C removidos; financeiro familiar NULL é conhecido', async () => {
    const s = current(),
      home = await s.household(),
      profileId = await s.prepareHistoricalChild(home)
    expect((await s.admissionState(profileId)).profile).toBe('ready')
    const guest = await s.inviteGuardian(home, profileId, ['read_progress', 'organize_activities']),
      study = await s.studySession(guest.guestId, profileId),
      financial = await s.user()
    await s.db
      .update(familyAccounts)
      .set({ legacyOwnerUserId: financial, state: 'recovery_pending', principalUserId: null })
      .where(eq(familyAccounts.id, home.familyId))
    await s.db.delete(users).where(inArray(users.id, [home.principalId, financial]))
    expect(new Set([home.principalId, profileId, guest.guestId, financial]).size).toBe(4)
    expect(await read(study)).toMatchObject({
      state: 'resolved',
      identity: { profileId, creatorAccountSnapshotId: home.principalId },
      family: { familyId: home.familyId, legacyAccountId: financial },
      financialOrigin: { kind: 'family_legacy', accountId: financial, familyId: home.familyId },
    })
    await s.db
      .update(familyAccounts)
      .set({ legacyOwnerUserId: null })
      .where(eq(familyAccounts.id, home.familyId))
    expect(await read(study)).toMatchObject({
      state: 'resolved',
      financialOrigin: { kind: 'family_legacy', accountId: null, familyId: home.familyId },
    })
    const old = await s.authPost('/auth/internal/learner-legacy-access-origin', {
      purpose: 'learner_legacy_access_origin',
      actor: study,
    })
    expect(LearnerLegacyAccessOriginScopeSchema.parse(await old.json())).toMatchObject({
      state: 'resolved',
      family: { familyId: home.familyId, legacyAccountId: null },
    })
  })
  test('histórico de guarda e custódia provisória não voltam a ser privados pelo criador/role', async () => {
    const s = current(),
      historical = await privateProfile(),
      at = new Date(Date.now() - 1000),
      authorityId = randomUUID()
    await s.db.insert(guardianAuthorities).values({
      id: authorityId,
      profileId: historical.profileId,
      userId: historical.creator,
      method: 'legacy_owner_record',
      purpose: 'preserve_existing_profile_administration',
      state: 'confirmed',
      policyVersion: 'qa-history',
      evidenceRef: historical.profileId,
      assessedAt: at,
    })
    await s.db.insert(profileGuardians).values({
      profileId: historical.profileId,
      userId: historical.creator,
      role: 'principal',
      state: 'revoked',
      permissions: ['read_progress'],
      authorityDecisionRef: authorityId,
      activationBasis: 'preserved_legacy_owner',
      acceptedAt: at,
      startsAt: at,
      endsAt: new Date(at.getTime() + 1),
    })
    expect((await read(historical.study)).state).toBe('denied')
    const provisional = await privateProfile()
    await s.db
      .update(profiles)
      .set({
        custodyKind: 'institutional_provisional',
        custodyInstitutionId: randomUUID(),
        custodyRegistrationId: randomUUID(),
      })
      .where(eq(profiles.id, provisional.profileId))
    expect((await read(provisional.study)).state).toBe('denied')
  })
  test('fences globais Auth e revogação Study impedem financeiro privado, sem usar cerca adultlearning', async () => {
    const s = current()
    for (const fence of ['preparation', 'receipt', 'session'] as const) {
      const f = await privateProfile()
      if (fence === 'preparation')
        await s.db.insert(accountDeletionPreparations).values({ userId: f.creator, profileIds: [] })
      else if (fence === 'receipt')
        await s.db.insert(userDeletionReceipts).values({ userId: f.creator, profileIds: [] })
      else
        await s.db
          .update(studyGrants)
          .set({ revokedAt: new Date() })
          .where(eq(studyGrants.profileId, f.profileId))
      expect((await read(f.study)).state).toBe('denied')
    }
  })
  test('endpoint privado não aceita Bearer/claims/fonte do corpo nem troca silenciosamente V1/V2', async () => {
    const f = await privateProfile(),
      s = current(),
      invalid: Record<string, string>[] = [
        {},
        { 'x-internal-token': 'wrong' },
        { 'x-internal-token': secret, authorization: 'Bearer synthetic' },
        { 'x-internal-token': secret, 'x-auth-user-id': f.creator },
      ]
    for (const headers of invalid) {
      const response = await fetch(`${s.authUrl}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(request(f.study)),
      })
      expect(response.status).toBe(401)
    }
    expect(
      (
        await s.authPost(path, {
          ...request(f.study),
          financialOrigin: { kind: 'legacy_private', accountId: f.creator },
        })
      ).status,
    ).toBe(400)
    expect(
      (await s.authPost(path, { purpose: 'learner_legacy_access_origin', actor: f.study })).status,
    ).toBe(400)
    expect(
      (await s.authPost('/auth/internal/learner-legacy-access-origin', request(f.study))).status,
    ).toBe(400)
  })
  test('prazo original começa antes do pool: aguardar conexão não renova a prova', async () => {
    const s = current(),
      f = await privateProfile(),
      [database] = await s.sql<{ name: string }[]>`select current_database() as name`
    if (!configured || !database || !/^p102_auth_[0-9a-f]{32}$/.test(database.name))
      throw new Error('Banco próprio esperado')
    const url = new URL(configured)
    url.pathname = `/${database.name}`
    const isolated = createDbConnection(url.toString(), { max: 1 }),
      entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    let time = Date.now()
    const blocker = isolated.sql.begin(async (tx) => {
      await tx`select 1`
      entered.resolve()
      await release.promise
    })
    try {
      await entered.promise
      const repo = new DrizzleLearnerLegacyAccessOriginV2Repository(
          isolated.db,
          () => new Date(time),
        ),
        result = repo.read(request(f.study)).then(
          (body) => ({ body, error: null }),
          (error: unknown) => ({ body: null, error }),
        )
      time += 2001
      release.resolve()
      await blocker
      expect((await result).error).toBeInstanceOf(StudyAuthorityUnavailableError)
    } finally {
      release.resolve()
      await blocker
      await isolated.close()
    }
  })
  test('relógio que avança e volta não reabre o prazo V2 durante consultas reais', async () => {
    const s = current(),
      f = await privateProfile(),
      started = Date.now(),
      times = [started, started, started + 100, started + 50]
    const repository = new DrizzleLearnerLegacyAccessOriginV2Repository(s.db, () => {
      const at = times.shift() ?? started + 50
      return new Date(at)
    })
    const error = await repository.read(request(f.study)).then(
      () => null,
      (cause: unknown) => cause,
    )
    expect(error).toBeInstanceOf(StudyAuthorityUnavailableError)
  })
  test('lease curta vence sob lock SQL real:503 sem financeiro/SQL e sem recomeçar a janela', async () => {
    const s = current(),
      f = await privateProfile(),
      started = Date.now(),
      entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    let time = started
    await s.db
      .update(studyGrants)
      .set({ expiresAt: new Date(started + 500) })
      .where(eq(studyGrants.profileId, f.profileId))
    const blocker = s.sql.begin(async (tx) => {
      await tx`lock table auth.profile_creation_intents in access exclusive mode`
      entered.resolve()
      await release.promise
    })
    await entered.promise
    const app = new Elysia()
      .onError(({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = result.status
        return result.body
      })
      .use(
        learnerLegacyAccessOriginV2Routes({
          service: new ReadLearnerLegacyAccessOriginV2Service(
            new DrizzleLearnerLegacyAccessOriginV2Repository(s.db, () => new Date(time)),
          ),
          internalToken: secret,
        }),
      )
    const response = app.handle(
      new Request(`http://auth.local${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-internal-token': secret },
        body: JSON.stringify(request(f.study)),
      }),
    )
    let observed = false
    try {
      for (let attempt = 0; attempt < 100; attempt++) {
        const [waiting] = await s.sql<
          { present: boolean }[]
        >`select exists(select 1 from pg_stat_activity where datname=current_database() and pid<>pg_backend_pid() and cardinality(pg_blocking_pids(pid))>0 and query like '%profile_creation_intents%') as present`
        if (waiting?.present) {
          observed = true
          break
        }
      }
      expect(observed).toBe(true)
      time = started + 501
    } finally {
      release.resolve()
      await blocker
    }
    const result = await response,
      body: unknown = await result.json()
    expect(result.status).toBe(503)
    expect(body).toMatchObject({ error: { code: 'STUDY_AUTHORITY_UNAVAILABLE' } })
    expect(JSON.stringify(body)).not.toContain('financialOrigin')
    expect(JSON.stringify(body)).not.toContain('profile_creation_intents')
  })
})
