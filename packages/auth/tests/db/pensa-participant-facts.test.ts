import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { createLogger } from '@sistemazero/core/logging'
import type { PensaSubjectSnapshot } from '@sistemazero/core/pensa-execution'
import {
  canonicalPensaParticipantFacts,
  type PensaParticipantFactsRequest,
  PensaParticipantFactsRequestSchema,
  PensaParticipantFactsSchema,
} from '@sistemazero/core/pensa-participant-facts'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, inArray, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import postgres from 'postgres'
import { ReadPensaParticipantFactsService } from '../../src/application/internal/read-pensa-participant-facts.service'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzlePensaParticipantFactsRepository } from '../../src/infrastructure/persistence/drizzle/pensa-participant-facts.repository'
import {
  accountDeletionPreparations,
  familyAccounts,
  guardianAuthorities,
  profileGuardians,
  profiles,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { pensaParticipantFactsRoutes } from '../../src/interfaces/http/routes/pensa-participant-facts.routes'

const configured = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !configured)
  throw new Error('URL familiar obrigatória.')
const generation = '2026-01-01T00:00:00.123456Z'
describe.skipIf(!configured)('fonte factual Pensa — SQL e HTTP reais', () => {
  const name = `pensa_facts_auth_${randomUUID().replaceAll('-', '')}`
  let connection: DbConnection | undefined,
    admin: ReturnType<typeof postgres> | undefined,
    created = false
  const current = () => {
    if (!connection) throw new Error('Banco próprio não aberto.')
    return connection
  }
  beforeAll(async () => {
    if (!configured) throw new Error('URL ausente.')
    const url = new URL(configured)
    if (
      !['postgres:', 'postgresql:'].includes(url.protocol) ||
      !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
      !url.port ||
      !/^pensa_facts_auth_[0-9a-f]{32}$/.test(name)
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
    new DrizzlePensaParticipantFactsRepository(current().db, clock)
  const request = (
    target: PensaSubjectSnapshot,
    at = Date.now(),
    ttl = 2000,
  ): PensaParticipantFactsRequest =>
    PensaParticipantFactsRequestSchema.parse({
      purpose: 'pensa_participant_facts_v1',
      operationId: randomUUID(),
      target,
      window: {
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + ttl).toISOString(),
      },
    })
  const failure = (work: Promise<unknown>) =>
    work.then(
      () => null,
      (error: unknown) => error,
    )
  async function account() {
    const id = randomUUID(),
      at = new Date()
    await current()
      .db.insert(users)
      .values({
        id,
        email: `${id}@example.invalid`,
        passwordHash: 'fixture-sem-credencial',
        firstName: 'Pessoa',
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
  async function child(shared = false) {
    const creator = await account(),
      guardian = await account(),
      payer = await account(),
      profileId = shared ? creator : randomUUID(),
      familyId = randomUUID()
    await current().db.insert(familyAccounts).values({
      id: familyId,
      state: 'active',
      principalUserId: guardian,
      legacyOwnerUserId: payer,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    await current().db.insert(profiles).values({
      id: profileId,
      accountUserId: creator,
      name: 'Nome privado',
      familyId,
      custodyKind: 'family_account',
      status: 'active',
      admissionState: 'ready',
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    await current().db.execute(
      sql`update ${profiles} set created_at=${generation}::timestamptz where id=${profileId}::uuid`,
    )
    const target: PensaSubjectSnapshot = {
      identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
      generationCreatedAt: generation,
    }
    return { creator, guardian, payer, profileId, familyId, target }
  }
  test('A/P/B/C distintos e C sem login: fatos não emitem guarda, licença ou identidade de colega', async () => {
    const f = await child()
    expect(new Set([f.creator, f.profileId, f.guardian, f.payer]).size).toBe(4)
    await current()
      .db.delete(users)
      .where(inArray(users.id, [f.creator, f.payer]))
    const input = request(f.target),
      result = await repo().read(input)
    expect(result.result).toMatchObject({
      state: 'observed',
      lifecycle: {
        kind: 'learner_profile',
        profile: { creatorAccountSnapshotId: f.creator, registrationKind: 'custody' },
      },
      financialOrigin: {
        state: 'known',
        kind: 'family_legacy',
        accountId: f.payer,
        familyId: f.familyId,
        familyState: 'active',
      },
    })
    expect(result.snapshotHash).toBe(sha256Hex(canonicalPensaParticipantFacts(result)))
    expect(result.request).toEqual(input)
    for (const field of ['Nome privado', 'email', 'sessionId', 'role', 'capabilities', 'Study'])
      expect(JSON.stringify(result)).not.toContain(field)
    await current()
      .db.update(familyAccounts)
      .set({ legacyOwnerUserId: null, state: 'recovery_pending', principalUserId: null })
      .where(eq(familyAccounts.id, f.familyId))
    expect((await repo().read(request(f.target))).result).toMatchObject({
      financialOrigin: { state: 'known', accountId: null, familyState: 'recovery_pending' },
    })
    await current()
      .db.update(familyAccounts)
      .set({ state: 'closed' })
      .where(eq(familyAccounts.id, f.familyId))
    expect((await repo().read(request(f.target))).result).toMatchObject({
      financialOrigin: { state: 'known', accountId: null, familyState: 'closed' },
    })
  })
  test('UUID igual não mistura namespaces; geração UTC6 e origem esperadas não são readotadas', async () => {
    const f = await child(true),
      adult: PensaSubjectSnapshot = {
        identity: { kind: 'adult_account', accountId: f.creator },
        generationCreatedAt: generation,
      }
    expect((await repo().read(request(adult))).result).toMatchObject({
      financialOrigin: { kind: 'adult_self', accountId: f.creator },
    })
    await current().db.delete(users).where(eq(users.id, f.creator))
    expect((await repo().read(request(adult))).result).toEqual({
      state: 'not_current',
      reason: 'absent',
    })
    expect((await repo().read(request(f.target))).result.state).toBe('observed')
    expect(
      (
        await repo().read(
          request({ ...f.target, generationCreatedAt: '2026-01-01T00:00:00.123457Z' }),
        )
      ).result,
    ).toEqual({ state: 'not_current', reason: 'generation_changed' })
    expect(
      (
        await repo().read(
          request({
            ...f.target,
            identity: {
              kind: 'learner_profile',
              profileId: f.profileId,
              creatorAccountSnapshotId: f.guardian,
            },
          }),
        )
      ).result,
    ).toEqual({ state: 'not_current', reason: 'origin_changed' })
  })
  test('genuine legacy_private exige inscrição A7 atual; histórico de guarda não vira Cnull', async () => {
    const owner = await account(),
      id = randomUUID(),
      at = new Date()
    await current().db.insert(profiles).values({
      id,
      accountUserId: owner,
      name: 'Privado',
      status: 'active',
      admissionState: 'ready',
      createdAt: at,
      updatedAt: at,
    })
    await current().db.execute(
      sql`update ${profiles} set created_at=${generation}::timestamptz where id=${id}::uuid`,
    )
    const target: PensaSubjectSnapshot = {
      identity: { kind: 'learner_profile', profileId: id, creatorAccountSnapshotId: owner },
      generationCreatedAt: generation,
    }
    expect((await repo().read(request(target))).result).toMatchObject({
      financialOrigin: { state: 'known', kind: 'legacy_private', accountId: owner },
    })
    const authorityId = randomUUID()
    await current().db.insert(guardianAuthorities).values({
      id: authorityId,
      profileId: id,
      userId: owner,
      method: 'legacy_owner_record',
      purpose: 'preserve_existing_profile_administration',
      state: 'confirmed',
      policyVersion: 'fixture',
      evidenceRef: id,
      assessedAt: at,
    })
    await current()
      .db.insert(profileGuardians)
      .values({
        profileId: id,
        userId: owner,
        role: 'principal',
        state: 'revoked',
        permissions: ['read_progress'],
        authorityDecisionRef: authorityId,
        activationBasis: 'preserved_legacy_owner',
        acceptedAt: at,
        startsAt: at,
        endsAt: new Date(at.getTime() + 1),
      })
    const value = await repo().read(request(target))
    expect(value.result).toMatchObject({
      lifecycle: { profile: { registrationKind: 'unproven' } },
      financialOrigin: { state: 'unqualified', reason: 'registration_unproven' },
    })
    expect(JSON.stringify(value.result)).not.toContain('accountId')
    await current().db.insert(accountDeletionPreparations).values({ userId: owner, profileIds: [] })
    expect((await repo().read(request(target))).result).toMatchObject({
      financialOrigin: { state: 'unqualified' },
    })
  })
  test('fronteira HTTP privada é exclusiva de Members, com schema/eco/hash e sem bearer/identidade', async () => {
    const id = await account(),
      target: PensaSubjectSnapshot = {
        identity: { kind: 'adult_account', accountId: id },
        generationCreatedAt: generation,
      },
      input = request(target)
    const app = new Elysia()
      .onError(({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = result.status
        return result.body
      })
      .use(
        pensaParticipantFactsRoutes({
          service: new ReadPensaParticipantFactsService(repo()),
          internalToken: 'fixture-pensa-private-token',
        }),
      )
    const headers = {
      'content-type': 'application/json',
      'x-internal-token': 'fixture-pensa-private-token',
      'x-consumer-id': 'members',
    }
    const response = await app.handle(
      new Request('http://localhost/auth/internal/pensa-participant-facts', {
        method: 'POST',
        headers,
        body: JSON.stringify(input),
      }),
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toContain('no-store')
    expect(PensaParticipantFactsSchema.parse(await response.json()).request).toEqual(input)
    const attempts: Record<string, string>[] = [
      { ...headers, 'x-consumer-id': 'hub' },
      { ...headers, 'x-internal-token': 'wrong' },
      { ...headers, authorization: 'Bearer fixture' },
      { ...headers, 'x-auth-user-id': id },
    ]
    for (const candidate of attempts)
      expect(
        (
          await app.handle(
            new Request('http://localhost/auth/internal/pensa-participant-facts', {
              method: 'POST',
              headers: candidate,
              body: JSON.stringify(input),
            }),
          )
        ).status,
      ).toBe(401)
    expect(
      (
        await app.handle(
          new Request('http://localhost/auth/internal/pensa-participant-facts', {
            method: 'POST',
            headers,
            body: JSON.stringify({ ...input, sessionId: randomUUID() }),
          }),
        )
      ).status,
    ).toBe(400)
  })
  test('janela original curta/relógio regressivo e NaN não renovam nem retornam Cnull', async () => {
    const f = await child(),
      at = Date.now(),
      input = request(f.target, at, 120)
    expect((await repo().read(input)).validUntil).toBe(input.window.validUntil)
    let reads = 0
    const back = () => new Date(at + (++reads > 3 ? -1 : 0))
    expect(await failure(repo(back).read(request(f.target, at)))).toMatchObject({
      code: 'PENSA_PARTICIPANT_FACTS_UNAVAILABLE',
    })
    expect(
      await failure(repo(() => new Date(Number.NaN)).read(request(f.target, at))),
    ).toMatchObject({ code: 'PENSA_PARTICIPANT_FACTS_UNAVAILABLE' })
    expect(
      await failure(repo(() => new Date(at + 2000)).read(request(f.target, at))),
    ).toMatchObject({ code: 'PENSA_PARTICIPANT_FACTS_UNAVAILABLE' })
  })
  test('lock SQL real termina na janela original e erro próprio503 não divulga SQL', async () => {
    const f = await child(),
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>(),
      holder = current().db.transaction(async (tx) => {
        await tx.execute(sql`lock table auth.profiles in access exclusive mode`)
        locked.resolve()
        await release.promise
      })
    await locked.promise
    const pending = failure(repo().read(request(f.target)))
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
      expect(error).toMatchObject({ code: 'PENSA_PARTICIPANT_FACTS_UNAVAILABLE' })
      expect(error).not.toHaveProperty('cause')
      expect(JSON.stringify(error)).not.toMatch(/select|params|query/)
    } finally {
      release.resolve()
      await holder
      await pending
    }
    expect((await repo().read(request(f.target))).result.state).toBe('observed')
  }, 10_000)
})
