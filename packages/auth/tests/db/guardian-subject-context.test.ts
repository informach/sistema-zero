import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import {
  canonicalGuardianSubjectContext,
  GUARDIAN_SUBJECT_CONTEXT_PATH,
  type GuardianSubjectContextRequest,
  GuardianSubjectContextRequestSchema,
  GuardianSubjectContextSchema,
} from '@sistemazero/core/guardian-subject-context'
import { createLogger } from '@sistemazero/core/logging'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import postgres from 'postgres'
import { ReadGuardianSubjectContextService } from '../../src/application/internal/read-guardian-subject-context.service'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleGuardianSubjectContextRepository } from '../../src/infrastructure/persistence/drizzle/guardian-subject-context.repository'
import {
  familyAccounts,
  guardianAuthorities,
  profileGuardians,
  profiles,
  refreshTokenFamilies,
  refreshTokens,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { guardianSubjectContextRoutes } from '../../src/interfaces/http/routes/guardian-subject-context.routes'

const configured = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !configured)
  throw new Error('URL familiar obrigatória.')
const generation = '2026-01-01T00:00:00.123456Z'
describe.skipIf(!configured)('guarda e geração para controles pending — SQL/HTTP reais', () => {
  const name = `guardian_subject_${randomUUID().replaceAll('-', '')}`
  let connection: DbConnection | undefined,
    admin: ReturnType<typeof postgres> | undefined,
    created = false
  const current = () => {
    if (!connection) throw new Error('Banco GUID não aberto.')
    return connection
  }
  beforeAll(async () => {
    if (!configured) throw new Error('URL ausente.')
    const url = new URL(configured)
    if (
      !['postgres:', 'postgresql:'].includes(url.protocol) ||
      !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
      !url.port ||
      !/^guardian_subject_[0-9a-f]{32}$/.test(name)
    )
      throw new Error('Exige GUID local próprio.')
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
    new DrizzleGuardianSubjectContextRepository(current().db, clock)
  const failure = (promise: Promise<unknown>) =>
    promise.then(
      () => null,
      (error: unknown) => error,
    )
  async function user() {
    const id = randomUUID()
    await current()
      .db.insert(users)
      .values({
        id,
        email: `${id}@example.invalid`,
        passwordHash: 'fixture-sem-credencial',
        firstName: 'Pessoa',
        lastName: 'QA',
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
      })
    return id
  }
  async function fixture(legacy = false) {
    const b = await user(),
      a = legacy ? b : await user(),
      c = await user(),
      operator = await user(),
      p = randomUUID(),
      sid = randomUUID(),
      family = randomUUID(),
      authority = randomUUID(),
      now = new Date()
    await current().db.update(users).set({ role: 'admin' }).where(eq(users.id, operator))
    await current()
      .db.insert(refreshTokenFamilies)
      .values({
        id: sid,
        userId: b,
        expiresAt: new Date(now.getTime() + 60000),
        createdAt: now,
        updatedAt: now,
        authenticatedAt: now,
      })
    // Sessão regular própria do responsável: a família só vale com um refresh vivo.
    await current()
      .db.insert(refreshTokens)
      .values({
        id: randomUUID(),
        userId: b,
        familyId: sid,
        tokenHash: sha256Hex(randomUUID()),
        expiresAt: new Date(now.getTime() + 60000),
        createdAt: now,
      })
    if (!legacy)
      await current().db.insert(familyAccounts).values({
        id: family,
        state: 'active',
        principalUserId: b,
        legacyOwnerUserId: c,
        createdAt: now,
        updatedAt: now,
      })
    await current()
      .db.insert(profiles)
      .values({
        id: p,
        accountUserId: a,
        name: 'Nome privado restrito',
        status: 'active',
        admissionState: legacy ? 'ready' : 'pending',
        familyId: legacy ? null : family,
        custodyKind: legacy ? null : 'family_account',
        createdAt: now,
        updatedAt: now,
      })
    await current().db.execute(
      sql`update ${profiles} set created_at=${generation}::timestamptz where id=${p}::uuid`,
    )
    if (!legacy) {
      await current().db.insert(guardianAuthorities).values({
        id: authority,
        profileId: p,
        userId: b,
        method: 'manual_review',
        purpose: 'profile_guardianship',
        state: 'confirmed',
        policyVersion: 'qa-v1',
        verifiedBy: operator,
        evidenceRef: randomUUID(),
        assessedAt: now,
      })
      await current()
        .db.insert(profileGuardians)
        .values({
          profileId: p,
          userId: b,
          role: 'companion',
          state: 'active',
          permissions: ['manage_consents'],
          authorityDecisionRef: authority,
          activationBasis: 'verified_transfer',
          startsAt: now,
        })
    }
    const request = (ttl = 2000): GuardianSubjectContextRequest => {
      const start = Date.now()
      return GuardianSubjectContextRequestSchema.parse({
        purpose: 'guardian_subject_context_v1',
        operationId: randomUUID(),
        actor: { userId: b, sessionId: sid },
        profileId: p,
        action: 'write_controls',
        checkedAt: new Date(start).toISOString(),
        validUntil: new Date(start + ttl).toISOString(),
        sessionExpiresAt: new Date(start + 60000).toISOString(),
      })
    }
    return { a, b, c, p, sid, authority, request }
  }
  test('B configura pending com A/C removidos, sem Study/licença ou dados privados', async () => {
    const f = await fixture()
    await current().db.delete(users).where(eq(users.id, f.a))
    await current().db.delete(users).where(eq(users.id, f.c))
    const input = f.request(),
      frame = await repo().read(input),
      { snapshotHash, ...payload } = frame
    expect(frame.decision).toMatchObject({
      state: 'resolved',
      profile: { admissionState: 'pending', createdAt: generation, creatorAccountSnapshotId: f.a },
      authority: { kind: 'guardianship', role: 'companion', permission: 'manage_consents' },
    })
    expect(frame.request).toEqual(input)
    expect(snapshotHash).toBe(sha256Hex(canonicalGuardianSubjectContext(payload)))
    expect(JSON.stringify(frame)).not.toMatch(/Nome privado|email|financial|Study|license/)
  })
  test('revogar SID, retirar consentimento ou vencer a prova não emite contexto', async () => {
    const f = await fixture()
    await current()
      .db.update(profileGuardians)
      .set({ permissions: ['read_progress'] })
      .where(eq(profileGuardians.profileId, f.p))
    expect((await repo().read(f.request())).decision.state).toBe('denied')
    await current()
      .db.update(profileGuardians)
      .set({ permissions: ['manage_consents'] })
      .where(eq(profileGuardians.profileId, f.p))
    await current()
      .db.update(guardianAuthorities)
      .set({ assessedAt: new Date(0), expiresAt: new Date(1) })
      .where(eq(guardianAuthorities.id, f.authority))
    expect((await repo().read(f.request())).decision.state).toBe('denied')
    await current()
      .db.update(guardianAuthorities)
      .set({ expiresAt: null })
      .where(eq(guardianAuthorities.id, f.authority))
    await current()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokenFamilies.id, f.sid))
    expect((await repo().read(f.request())).decision.state).toBe('denied')
  })
  test('legado privado genuíno preservado; guarda histórica revogada impede inferência por custódia NULL', async () => {
    const f = await fixture(true)
    expect((await repo().read(f.request())).decision).toMatchObject({
      state: 'resolved',
      authority: { kind: 'legacy_private' },
    })
    const authority = randomUUID(),
      at = new Date()
    await current().db.insert(guardianAuthorities).values({
      id: authority,
      profileId: f.p,
      userId: f.b,
      method: 'legacy_owner_record',
      purpose: 'preserve_existing_profile_administration',
      state: 'confirmed',
      policyVersion: 'qa-v1',
      evidenceRef: randomUUID(),
      assessedAt: at,
    })
    await current()
      .db.insert(profileGuardians)
      .values({
        profileId: f.p,
        userId: f.b,
        role: 'principal',
        state: 'revoked',
        permissions: ['manage_consents'],
        authorityDecisionRef: authority,
        activationBasis: 'preserved_legacy_owner',
        startsAt: at,
        endsAt: at,
      })
    expect((await repo().read(f.request())).decision.state).toBe('denied')
  })
  test('interseção guarda/RF/JWT e relógio regressivo conservam janela original', async () => {
    const f = await fixture(),
      input = f.request(),
      until = Date.parse(input.checkedAt) + 1000
    await current()
      .db.update(profileGuardians)
      .set({ endsAt: new Date(until) })
      .where(eq(profileGuardians.profileId, f.p))
    const frame = await repo().read(input)
    expect(frame.validUntil).toBe(new Date(until).toISOString())
    let calls = 0
    expect(
      await failure(
        repo(() => new Date(Date.parse(input.checkedAt) + (++calls > 3 ? -1 : 0))).read(input),
      ),
    ).toMatchObject({ code: 'GUARDIAN_SUBJECT_CONTEXT_UNAVAILABLE' })
    expect(await failure(repo(() => new Date(Number.NaN)).read(f.request()))).toMatchObject({
      code: 'GUARDIAN_SUBJECT_CONTEXT_UNAVAILABLE',
    })
  })
  test('HTTP Members-only recusa humanos/query/aliases e marca no-store antes do parse', async () => {
    const f = await fixture(),
      logger = createLogger({ level: 'error' })
    const app = new Elysia()
      .onError(({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger })
        set.status = result.status
        return result.body
      })
      .use(
        guardianSubjectContextRoutes({
          service: new ReadGuardianSubjectContextService(repo()),
          internalToken: 'qa-guardian-token',
        }),
      )
    const headers = {
      'content-type': 'application/json',
      'x-internal-token': 'qa-guardian-token',
      'x-consumer-id': 'members',
    }
    const call = (
      extra: Record<string, string> = {},
      suffix = '',
      body = JSON.stringify(f.request()),
    ) =>
      app.handle(
        new Request(`http://localhost${GUARDIAN_SUBJECT_CONTEXT_PATH}${suffix}`, {
          method: 'POST',
          headers: { ...headers, ...extra },
          body,
        }),
      )
    const response = await call()
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toContain('no-store')
    expect(GuardianSubjectContextSchema.parse(await response.json()).decision.state).toBe(
      'resolved',
    )
    const refused: Record<string, string>[] = [
      { 'x-consumer-id': 'hub' },
      { authorization: 'Bearer qa' },
      { 'x-auth-user-id': f.b },
      { cookie: 'session=qa' },
    ]
    for (const extra of refused) expect((await call(extra)).status).toBe(401)
    expect((await call({}, '?profileId=alias')).status).toBe(401)
    const invalid = await call({}, '', '{')
    expect(invalid.status).toBe(400)
    expect(invalid.headers.get('cache-control')).toContain('no-store')
    expect(
      (await call({}, '', JSON.stringify({ ...f.request(), regularSessionId: f.sid }))).status,
    ).toBe(400)
  })
  test('bloqueio SQL observado respeita 2s e publica erro503 sem SQL/cause', async () => {
    const f = await fixture(),
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`lock table auth.profiles in access exclusive mode`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = failure(repo().read(f.request()))
    try {
      const end = Date.now() + 1000
      let witnessed = false
      while (Date.now() < end) {
        const rows = await current().db.execute(
          sql`select 1 from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and wait_event='relation'`,
        )
        if (rows.length) {
          witnessed = true
          break
        }
        await Bun.sleep(5)
      }
      expect(witnessed).toBe(true)
      const error = await pending
      expect(error).toMatchObject({ code: 'GUARDIAN_SUBJECT_CONTEXT_UNAVAILABLE' })
      expect(error).not.toHaveProperty('cause')
      expect(JSON.stringify(error)).not.toMatch(/select|params|query/)
    } finally {
      release.resolve()
      await holder
      await pending
    }
    expect((await repo().read(f.request())).decision.state).toBe('resolved')
  }, 10_000)
})
