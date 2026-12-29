import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { createLogger } from '@sistemazero/core/logging'
import {
  canonicalParentReportAuthorization,
  type ParentReportAuthorizationRequest,
} from '@sistemazero/core/parent-report-delivery'
import {
  ParentReportGamesAuthorityRequestSchema,
  ParentReportGamesAuthorizationSchema,
} from '@sistemazero/core/parent-report-delivery/games'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import postgres from 'postgres'
import { ParentReportDeliveryService } from '../../src/application/internal/parent-report-delivery.service'
import { ParentReportGamesService } from '../../src/application/internal/parent-report-games.service'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleParentReportDeliveryRepository } from '../../src/infrastructure/persistence/drizzle/parent-report-delivery.repository'
import {
  accountDeletionPreparations,
  familyAccounts,
  guardianAuthorities,
  profileGuardians,
  profiles,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { parentReportDeliveryRoutes } from '../../src/interfaces/http/routes/parent-report-delivery.routes'
import { parentReportGamesRoutes } from '../../src/interfaces/http/routes/parent-report-games.routes'

const configured = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !configured)
  throw new Error('URL familiar obrigatória.')
const generation = '2026-01-01T00:00:00.123456Z'
const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )

describe.skipIf(!configured)('destinatário semanal — Auth SQL e fronteira HTTP reais', () => {
  const name = `parent_report_auth_${randomUUID().replaceAll('-', '')}`
  let connection: DbConnection | undefined,
    admin: ReturnType<typeof postgres> | undefined,
    created = false
  const current = () => {
    if (!connection) throw new Error('Banco próprio ausente.')
    return connection
  }
  beforeAll(async () => {
    if (!configured) throw new Error('URL ausente.')
    const url = new URL(configured)
    if (
      !['postgres:', 'postgresql:'].includes(url.protocol) ||
      !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
      !url.port ||
      !/^parent_report_auth_[0-9a-f]{32}$/.test(name)
    )
      throw new Error('Exige banco GUID local próprio.')
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, onnotice() {} })
    await admin.unsafe(`create database "${name}"`)
    created = true
    url.pathname = `/${name}`
    connection = createDbConnection(url.toString(), { max: 4 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsSchema: 'drizzle',
      migrationsTable: 'auth_migrations',
    })
  }, 60_000)
  afterAll(async () => {
    await connection?.close()
    if (admin)
      try {
        if (created) await admin.unsafe(`drop database "${name}"`)
      } finally {
        await admin.end({ timeout: 2 })
      }
  })
  const repo = (clock = () => new Date()) =>
    new DrizzleParentReportDeliveryRepository(current().db, clock)
  const request = (
    guardianId: string,
    profileIds: string[],
    at = Date.now(),
    ttl = 2000,
  ): ParentReportAuthorizationRequest => ({
    purpose: 'weekly_parent_report_v1',
    operationId: randomUUID(),
    guardianId,
    profileIds,
    window: { checkedAt: new Date(at).toISOString(), validUntil: new Date(at + ttl).toISOString() },
  })
  async function account() {
    const id = randomUUID(),
      at = new Date()
    await current()
      .db.insert(users)
      .values({
        id,
        email: `${id}@example.invalid`,
        passwordHash: 'fixture-sem-credencial',
        firstName: 'Responsável atual',
        lastName: 'QA',
        status: 'active',
        createdAt: at,
        updatedAt: at,
      })
    await current().db.execute(
      sql`update ${users} set created_at=${generation}::timestamptz where id=${id}::uuid`,
    )
    return id
  }
  async function household(sharedUuid = false, existing?: { guardian: string; familyId: string }) {
    const creator = await account(),
      guardian = existing?.guardian ?? (await account()),
      payer = await account(),
      profileId = sharedUuid ? guardian : randomUUID(),
      familyId = existing?.familyId ?? randomUUID(),
      authority = randomUUID(),
      at = new Date(Date.now() - 1000)
    if (!existing)
      await current().db.insert(familyAccounts).values({
        id: familyId,
        principalUserId: guardian,
        legacyOwnerUserId: payer,
        state: 'active',
        createdAt: at,
        updatedAt: at,
      })
    await current().db.insert(profiles).values({
      id: profileId,
      accountUserId: creator,
      familyId,
      custodyKind: 'family_account',
      name: 'Perfil com guarda atual',
      status: 'active',
      admissionState: 'ready',
      createdAt: at,
      updatedAt: at,
    })
    await current().db.execute(
      sql`update ${profiles} set created_at=${generation}::timestamptz where id=${profileId}::uuid`,
    )
    // Deliberate DB fixture of an already reviewed transfer; no live authority is created.
    await current().db.insert(guardianAuthorities).values({
      id: authority,
      profileId,
      userId: guardian,
      method: 'manual_review',
      purpose: 'profile_guardianship',
      state: 'confirmed',
      verifiedBy: creator,
      policyVersion: 'fixture-reviewed',
      evidenceRef: randomUUID(),
      assessedAt: at,
    })
    await current()
      .db.insert(profileGuardians)
      .values({
        profileId,
        userId: guardian,
        role: 'principal',
        state: 'active',
        permissions: ['read_progress'],
        authorityDecisionRef: authority,
        activationBasis: 'verified_transfer',
        acceptedAt: at,
        startsAt: at,
        authorizationVersion: 3,
      })
    return { creator, guardian, payer, profileId, familyId, authority }
  }
  test('A/C ausentes, B atual e UUID B=P: destinatário vem da guarda, geração UTC6 e identidade da criança', async () => {
    const f = await household(true)
    await current()
      .db.delete(users)
      .where(inArray(users.id, [f.creator, f.payer]))
    const input = request(f.guardian, [f.profileId]),
      frame = await repo().authorize(input)
    expect(frame.result).toMatchObject({
      state: 'authorized',
      recipient: {
        accountId: f.guardian,
        email: `${f.guardian}@example.invalid`,
        generationCreatedAt: generation,
      },
      children: [
        {
          identity: {
            kind: 'learner_profile',
            profileId: f.profileId,
            creatorAccountSnapshotId: f.creator,
          },
          generationCreatedAt: generation,
          authorizationVersion: 3,
          basis: 'guardian',
        },
      ],
    })
    expect(frame.snapshotHash).toBe(sha256Hex(canonicalParentReportAuthorization(frame)))
    expect(frame.request).toEqual(input)
    expect((await repo().authorize(request(f.creator, [f.profileId]))).result).toEqual({
      state: 'denied',
    })
    expect((await repo().authorize(request(f.payer, [f.profileId]))).result).toEqual({
      state: 'denied',
    })
    const listed = await repo().candidates({
      purpose: 'weekly_parent_report_candidates_v1',
      after: null,
      limit: 100,
    })
    expect(listed.candidates).toContainEqual({ guardianId: f.guardian, profileId: f.profileId })
    expect(JSON.stringify(frame)).not.toMatch(/sessionId|sessionExpiresAt|payer|Study/)
  })
  test('filho elegível acrescentado após enumeração impede resumo parcial; conjunto exato preserva ordem', async () => {
    const first = await household()
    expect((await repo().authorize(request(first.guardian, [first.profileId]))).result.state).toBe(
      'authorized',
    )
    const second = await household(false, first)
    expect((await repo().authorize(request(first.guardian, [first.profileId]))).result).toEqual({
      state: 'denied',
    })
    expect(
      (await repo().authorize(request(first.guardian, [first.profileId, randomUUID()]))).result,
    ).toEqual({ state: 'denied' })
    const ids = [second.profileId, first.profileId],
      complete = await repo().authorize(request(first.guardian, ids))
    expect(complete.result.state).toBe('authorized')
    if (complete.result.state !== 'authorized')
      throw new Error('Conjunto factual completo recusado.')
    expect(complete.result.children.map((child) => child.identity.profileId)).toEqual(ids)
  })
  test('revogação, permissão restrita e lote parcialmente autorizado nunca retornam endereço ou filhos parciais', async () => {
    const f = await household()
    expect(
      (await repo().authorize(request(f.guardian, [f.profileId, randomUUID()]))).result,
    ).toEqual({ state: 'denied' })
    await current()
      .db.update(profileGuardians)
      .set({ permissions: ['communicate'] })
      .where(
        and(eq(profileGuardians.profileId, f.profileId), eq(profileGuardians.userId, f.guardian)),
      )
    expect((await repo().authorize(request(f.guardian, [f.profileId]))).result).toEqual({
      state: 'denied',
    })
    await current()
      .db.update(profileGuardians)
      .set({ permissions: ['read_progress'], state: 'revoked', endsAt: new Date() })
      .where(eq(profileGuardians.profileId, f.profileId))
    await current()
      .db.update(profiles)
      .set({ custodyKind: null, familyId: null })
      .where(eq(profiles.id, f.profileId))
    expect((await repo().authorize(request(f.guardian, [f.profileId]))).result).toEqual({
      state: 'denied',
    })
    expect((await repo().authorize(request(f.creator, [f.profileId]))).result).toEqual({
      state: 'denied',
    })
  })
  test('legado só sem custódia/histórico; conta em remoção e perfil pendente não entregam', async () => {
    const owner = await account(),
      profileId = randomUUID(),
      at = new Date()
    await current().db.insert(profiles).values({
      id: profileId,
      accountUserId: owner,
      name: 'Legado',
      status: 'active',
      admissionState: 'ready',
      createdAt: at,
      updatedAt: at,
    })
    expect((await repo().authorize(request(owner, [profileId]))).result).toMatchObject({
      state: 'authorized',
      children: [{ basis: 'legacy_private' }],
    })
    await current()
      .db.update(profiles)
      .set({ admissionState: 'pending' })
      .where(eq(profiles.id, profileId))
    expect((await repo().authorize(request(owner, [profileId]))).result).toEqual({
      state: 'denied',
    })
    await current()
      .db.update(profiles)
      .set({ admissionState: 'ready' })
      .where(eq(profiles.id, profileId))
    await current()
      .db.insert(accountDeletionPreparations)
      .values({ userId: owner, profileIds: [profileId] })
    expect((await repo().authorize(request(owner, [profileId]))).result).toEqual({
      state: 'denied',
    })
  })
  test('paginação completa sem repetição; endereço e geração são relidos em cada autorização', async () => {
    const f = await household(),
      other = await household()
    const keys: string[] = []
    let after: { guardianId: string; profileId: string } | null = null
    do {
      const page = await repo().candidates({
        purpose: 'weekly_parent_report_candidates_v1',
        after,
        limit: 1,
      })
      keys.push(...page.candidates.map((value) => `${value.guardianId}:${value.profileId}`))
      after = page.nextCursor
      if (keys.length > 50) throw new Error('Paginação não termina.')
    } while (after)
    expect(new Set(keys).size).toBe(keys.length)
    expect(keys).toContain(`${f.guardian}:${f.profileId}`)
    expect(keys).toContain(`${other.guardian}:${other.profileId}`)
    await current()
      .db.update(users)
      .set({ email: `${f.guardian}-changed@example.invalid` })
      .where(eq(users.id, f.guardian))
    await current().db.execute(
      sql`update ${profiles} set created_at='2026-01-01T00:00:00.123457Z'::timestamptz where id=${f.profileId}::uuid`,
    )
    expect((await repo().authorize(request(f.guardian, [f.profileId]))).result).toMatchObject({
      state: 'authorized',
      recipient: { email: `${f.guardian}-changed@example.invalid` },
      children: [{ generationCreatedAt: '2026-01-01T00:00:00.123457Z' }],
    })
  })
  test('prazo original e expiração da guarda estreitam a resposta; relógio regressivo fica fechado', async () => {
    const f = await household(),
      at = Date.now(),
      input = request(f.guardian, [f.profileId], at, 600)
    expect((await repo().authorize(input)).validUntil).toBe(input.window.validUntil)
    const endsAt = new Date(Date.now() + 800)
    await current()
      .db.update(profileGuardians)
      .set({ endsAt })
      .where(eq(profileGuardians.profileId, f.profileId))
    expect((await repo().authorize(request(f.guardian, [f.profileId]))).validUntil).toBe(
      endsAt.toISOString(),
    )
    let reads = 0
    expect(
      await failure(
        repo(() => new Date(at + (++reads > 3 ? -1 : 0))).authorize(
          request(f.guardian, [f.profileId], at),
        ),
      ),
    ).toMatchObject({ code: 'PARENT_REPORT_DELIVERY_UNAVAILABLE' })
    expect(await failure(repo(() => new Date(NaN)).authorize(input))).toMatchObject({
      code: 'PARENT_REPORT_DELIVERY_UNAVAILABLE',
    })
  })
  test('validade da guarda vencida após a projeção ainda bloqueia o retorno', async () => {
    const f = await household(),
      at = Date.now(),
      endsAt = new Date(at + 500)
    await current()
      .db.update(profileGuardians)
      .set({ endsAt })
      .where(eq(profileGuardians.profileId, f.profileId))
    let reads = 0
    // The source reads the guard inside RR; only the final boundary advances past it.
    const clock = () => new Date(at + (++reads >= 6 ? 1000 : 0))
    expect(
      await failure(repo(clock).authorize(request(f.guardian, [f.profileId], at))),
    ).toMatchObject({
      code: 'PARENT_REPORT_DELIVERY_UNAVAILABLE',
    })
  })
  test('lock real respeita a janela; falha não vaza SQL nem vira conjunto vazio', async () => {
    const f = await household(),
      entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`lock table auth.profiles in access exclusive mode`)
      entered.resolve()
      await release.promise
    })
    await entered.promise
    const pending = failure(repo().authorize(request(f.guardian, [f.profileId], Date.now(), 350)))
    try {
      const error = await pending
      expect(error).toMatchObject({ code: 'PARENT_REPORT_DELIVERY_UNAVAILABLE' })
      expect(error).not.toHaveProperty('cause')
      expect(JSON.stringify(error)).not.toMatch(/select|params|query/)
    } finally {
      release.resolve()
      await holder
      await pending
    }
    expect((await repo().authorize(request(f.guardian, [f.profileId]))).result.state).toBe(
      'authorized',
    )
  })
  test('fronteira exclusiva de Members, sem sessão/papel do chamador, falha privada503', async () => {
    const f = await household(),
      service = new ParentReportDeliveryService(repo()),
      token = 'private-parent-report-test-token'
    const app = new Elysia()
      .onError(({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = result.status
        return result.body
      })
      .use(parentReportDeliveryRoutes({ service, internalToken: token }))
    const headers = {
        'content-type': 'application/json',
        'x-internal-token': token,
        'x-consumer-id': 'members',
      },
      input = request(f.guardian, [f.profileId])
    const send = (body: unknown, extra: Record<string, string> = {}) =>
      app.handle(
        new Request('http://auth.test/auth/internal/parent-report-authorization', {
          method: 'POST',
          headers: { ...headers, ...extra },
          body: JSON.stringify(body),
        }),
      )
    const ok = await send(input)
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    const rejectedHeaders: Array<Record<string, string>> = [
      { authorization: 'Bearer caller' },
      { 'x-auth-user-id': f.guardian },
      { 'x-consumer-id': 'member-shell' },
      { 'x-internal-token': '' },
    ]
    for (const extra of rejectedHeaders) expect((await send(input, extra)).status).toBe(401)
    expect((await send({ ...input, sessionId: randomUUID() })).status).toBe(400)
    expect((await send(request(f.guardian, [f.profileId], Date.now() - 3000))).status).toBe(503)
  })
  function gamesRequest(
    frame: Awaited<ReturnType<DrizzleParentReportDeliveryRepository['authorize']>>,
  ) {
    if (frame.result.state !== 'authorized') throw new Error('Fonte SQL não autorizada.')
    const observed = Date.parse(frame.request.window.checkedAt),
      day = new Date(observed - 3 * 3600000),
      from = new Date(
        Date.UTC(
          day.getUTCFullYear(),
          day.getUTCMonth(),
          day.getUTCDate() - ((day.getUTCDay() + 6) % 7),
          3,
        ),
      )
    return ParentReportGamesAuthorityRequestSchema.parse({
      purpose: 'weekly_parent_report_games_authorization_v1',
      operationId: frame.request.operationId,
      scope: {
        guardian: {
          accountId: frame.result.recipient.accountId,
          generationCreatedAt: frame.result.recipient.generationCreatedAt,
        },
        children: frame.result.children.map(({ name: _name, ...child }) => child),
        weekKey: `w:${from.toISOString().slice(0, 10)}`,
        report: { from: from.toISOString(), observedAt: frame.request.window.checkedAt },
      },
      window: frame.request.window,
    })
  }
  test('jogos semanais: façade e HTTP reais usam B atual/P=B após A/C removidos, sem contato no recibo', async () => {
    const f = await household(true)
    await current()
      .db.delete(users)
      .where(inArray(users.id, [f.creator, f.payer]))
    const at = Date.now(),
      clock = () => new Date(at),
      repository = repo(clock),
      frame = await repository.authorize(request(f.guardian, [f.profileId], at)),
      input = gamesRequest(frame),
      service = new ParentReportGamesService(repository, clock),
      app = new Elysia().use(
        parentReportGamesRoutes({ service, internalToken: 'private-games-token' }),
      )
    const response = await app.handle(
      new Request('http://auth.test/auth/internal/parent-report-games-authorization', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': 'private-games-token',
          'x-consumer-id': 'hub-parent-report',
        },
        body: JSON.stringify(input),
      }),
    )
    expect(response.status).toBe(200)
    const body = ParentReportGamesAuthorizationSchema.parse(await response.json())
    expect(body.result).toEqual({
      state: 'authorized',
      scope: { guardian: input.scope.guardian, children: input.scope.children },
    })
    expect(JSON.stringify(body)).not.toContain('@example.invalid')
    expect(JSON.stringify(body)).not.toContain('Responsável atual')
    expect(JSON.stringify(body)).not.toContain('Perfil com guarda atual')
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  })
  test('jogos semanais: coorte SQL incompleta, birth divergente e guarda revogada recusam sem ausência inventada', async () => {
    const a = await household(),
      b = await household(false, { guardian: a.guardian, familyId: a.familyId }),
      ids = [a.profileId, b.profileId].sort(),
      at = Date.now(),
      clock = () => new Date(at),
      repository = repo(clock),
      input = gamesRequest(await repository.authorize(request(a.guardian, ids, at))),
      service = new ParentReportGamesService(repository, clock)
    expect((await service.authorize(input)).result.state).toBe('authorized')
    expect(
      (
        await service.authorize({
          ...input,
          scope: { ...input.scope, children: input.scope.children.slice(0, 1) },
        })
      ).result,
    ).toEqual({ state: 'denied' })
    expect(
      (
        await service.authorize({
          ...input,
          scope: {
            ...input.scope,
            guardian: {
              ...input.scope.guardian,
              generationCreatedAt: '2026-01-02T00:00:00.123456Z',
            },
          },
        })
      ).result,
    ).toEqual({ state: 'denied' })
    await current()
      .db.update(profileGuardians)
      .set({ state: 'revoked', authorizationVersion: 4, endsAt: new Date(at) })
      .where(
        and(eq(profileGuardians.profileId, a.profileId), eq(profileGuardians.userId, a.guardian)),
      )
    expect((await service.authorize(input)).result).toEqual({ state: 'denied' })
  })
})
