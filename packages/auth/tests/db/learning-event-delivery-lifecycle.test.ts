import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import {
  canonicalLearningEventDeliveryLifecycle,
  LearningEventDeliveryLifecycleSchema,
} from '@sistemazero/core/learning-identity'
import { createLogger } from '@sistemazero/core/logging'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import postgres from 'postgres'
import { ReadLearningEventDeliveryLifecycleService } from '../../src/application/internal/read-learning-event-delivery-lifecycle.service'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleLearningEventDeliveryLifecycleRepository } from '../../src/infrastructure/persistence/drizzle/learning-event-delivery-lifecycle.repository'
import {
  accountDeletionPreparations,
  familyAccounts,
  guardianAuthorities,
  profileGuardians,
  profiles,
  userDeletionReceipts,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { learningEventDeliveryLifecycleRoutes } from '../../src/interfaces/http/routes/learning-event-delivery-lifecycle.routes'

const configured = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !configured)
  throw new Error('URL familiar obrigatória.')
describe.skipIf(!configured)(
  'fonte factual própria dos eventos de aprendizagem — SQL e HTTP reais',
  () => {
    const name = `learning_event_auth_${randomUUID().replaceAll('-', '')}`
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
        !/^learning_event_auth_[0-9a-f]{32}$/.test(name)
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
      new DrizzleLearningEventDeliveryLifecycleRepository(current().db, clock)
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
          lastName: 'Sintética',
          status: 'active',
          createdAt: at,
          updatedAt: at,
        })
      return id
    }
    async function preserved() {
      const creator = await account(),
        guardian = await account(),
        familyId = randomUUID()
      await current().db.insert(familyAccounts).values({
        id: familyId,
        state: 'active',
        principalUserId: guardian,
        legacyOwnerUserId: creator,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      await current().db.insert(profiles).values({
        id: creator,
        accountUserId: creator,
        name: 'Nome privado que não deve sair',
        familyId,
        custodyKind: 'family_account',
        status: 'active',
        admissionState: 'ready',
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      await current().db.execute(
        sql`update ${profiles} set created_at='2026-12-02T12:00:00.123456Z'::timestamptz where id=${creator}::uuid`,
      )
      await current().db.delete(users).where(eq(users.id, creator))
      return { creator, guardian, familyId }
    }
    test('mesmo UUID adulto ausente/criança preservada tem origem e geração exatas; recriação muda o fato', async () => {
      const f = await preserved(),
        missing = randomUUID(),
        request = {
          purpose: 'learning_event_delivery_lifecycle' as const,
          operationId: randomUUID(),
          subjects: [
            { kind: 'adult_account' as const, accountId: f.creator },
            { kind: 'learner_profile' as const, profileId: f.creator },
            { kind: 'adult_account' as const, accountId: f.guardian },
            { kind: 'learner_profile' as const, profileId: missing },
          ],
        },
        result = await repo().read(request)
      expect(result.records).toMatchObject([
        { kind: 'adult_account', account: null },
        {
          kind: 'learner_profile',
          profile: {
            profileId: f.creator,
            creatorAccountSnapshotId: f.creator,
            status: 'active',
            admissionState: 'ready',
            createdAt: '2026-12-02T12:00:00.123456Z',
            custody: { kind: 'family_account', familyId: f.familyId },
          },
        },
        { kind: 'adult_account', account: { active: true } },
        { kind: 'learner_profile', profile: null },
      ])
      expect(result.snapshotHash).toBe(sha256Hex(canonicalLearningEventDeliveryLifecycle(result)))
      const text = JSON.stringify(result)
      for (const field of ['Nome privado', 'password', 'email', 'sessionId', 'actor', 'name'])
        expect(text).not.toContain(field)
      await current().db.delete(profiles).where(eq(profiles.id, f.creator))
      expect((await repo().read(request)).records[1]).toMatchObject({ profile: null })
      await current().db.insert(profiles).values({
        id: f.creator,
        accountUserId: f.creator,
        name: 'Outra geração',
        familyId: f.familyId,
        custodyKind: 'family_account',
        status: 'active',
        admissionState: 'ready',
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      const changed = await repo().read(request)
      expect(changed.snapshotHash).not.toBe(result.snapshotHash)
      const record = changed.records[1]
      if (record?.kind !== 'learner_profile' || !record.profile)
        throw new Error('Fato da nova geração ausente.')
      expect(record.profile.createdAt).not.toBe('2026-12-02T12:00:00.123456Z')
    })
    test('fronteira S2S exige token e propósito próprios; conta terminal não volta por reset de status', async () => {
      const target = await account(),
        request = {
          purpose: 'learning_event_delivery_lifecycle' as const,
          operationId: randomUUID(),
          subjects: [{ kind: 'adult_account' as const, accountId: target }],
        }
      await current()
        .db.insert(userDeletionReceipts)
        .values({ userId: target, profileIds: [], completedAt: new Date() })
      const service = new ReadLearningEventDeliveryLifecycleService(repo()),
        create = (internalToken: string | undefined) =>
          new Elysia()
            .onError(({ code, error, set }) => {
              const failure = buildErrorResponse({
                code,
                error,
                logger: createLogger({ level: 'error' }),
              })
              set.status = failure.status
              return failure.body
            })
            .use(learningEventDeliveryLifecycleRoutes({ service, internalToken })),
        app = create('learning-event-test-token'),
        url = 'http://localhost/auth/internal/learning-event-delivery-lifecycle',
        headers = {
          'content-type': 'application/json',
          'x-internal-token': 'learning-event-test-token',
        }
      const send = (body: unknown, extra: Record<string, string> = {}, server = app) =>
        server.handle(
          new Request(url, {
            method: 'POST',
            headers: { ...headers, ...extra },
            body: JSON.stringify(body),
          }),
        )
      const result = await send(request)
      expect(result.status).toBe(200)
      expect(result.headers.get('cache-control')).toBe('private, no-store')
      expect(LearningEventDeliveryLifecycleSchema.parse(await result.json()).records).toMatchObject(
        [{ kind: 'adult_account', account: { active: false } }],
      )
      const forbiddenHeaders: Record<string, string>[] = [
        { 'x-internal-token': '' },
        { authorization: 'Bearer proibido' },
        { 'x-auth-user-id': target },
      ]
      for (const extra of forbiddenHeaders) expect((await send(request, extra)).status).toBe(401)
      expect((await send(request, {}, create(undefined))).status).toBe(401)
      expect((await send({ ...request, purpose: 'conversation_delivery' })).status).toBe(400)
      expect(
        (await send({ ...request, actor: { userId: target, sessionId: randomUUID() } })).status,
      ).toBe(400)
    })
    test('registro legado exige conta criadora atual, nenhuma guarda histórica e perfil pronto', async () => {
      const owner = await account(),
        removed = await account(),
        pendingOwner = await account(),
        legacy = randomUUID(),
        orphan = randomUUID(),
        historical = randomUUID(),
        pendingId = randomUUID(),
        canonical = await preserved(),
        at = new Date()
      await current()
        .db.insert(profiles)
        .values([
          {
            id: legacy,
            accountUserId: owner,
            name: 'Privado ativo',
            status: 'active',
            admissionState: 'ready',
            createdAt: at,
            updatedAt: at,
          },
          {
            id: orphan,
            accountUserId: removed,
            name: 'Criador ausente',
            status: 'active',
            admissionState: 'ready',
            createdAt: at,
            updatedAt: at,
          },
          {
            id: historical,
            accountUserId: owner,
            name: 'Guarda antiga',
            status: 'active',
            admissionState: 'ready',
            createdAt: at,
            updatedAt: at,
          },
          {
            id: pendingId,
            accountUserId: pendingOwner,
            name: 'Pendente',
            status: 'active',
            admissionState: 'pending',
            createdAt: at,
            updatedAt: at,
          },
        ])
      const authorityId = randomUUID()
      await current().db.insert(guardianAuthorities).values({
        id: authorityId,
        profileId: historical,
        userId: owner,
        method: 'legacy_owner_record',
        purpose: 'preserve_existing_profile_administration',
        state: 'confirmed',
        policyVersion: 'fixture-history-v1',
        evidenceRef: historical,
        assessedAt: at,
      })
      await current()
        .db.insert(profileGuardians)
        .values({
          profileId: historical,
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
      await current().db.delete(users).where(eq(users.id, removed))
      const request = {
          purpose: 'learning_event_delivery_lifecycle' as const,
          operationId: randomUUID(),
          subjects: [legacy, orphan, historical, canonical.creator, pendingId].map((profileId) => ({
            kind: 'learner_profile' as const,
            profileId,
          })),
        },
        result = await repo().read(request)
      expect(
        result.records.map((record) =>
          record.kind === 'learner_profile' ? record.profile?.registrationKind : null,
        ),
      ).toEqual(['legacy_private', 'unproven', 'unproven', 'custody', 'unproven'])
      // A cerca real da conta continua valendo mesmo que o status ativo seja restaurado.
      await current()
        .db.insert(accountDeletionPreparations)
        .values({ userId: owner, profileIds: [] })
      const blocked = await repo().read(request)
      expect(blocked.records[0]).toMatchObject({ profile: { registrationKind: 'unproven' } })
    })

    test('timeout SQL real e relógio inválido não viram ausência factual nem lease nova', async () => {
      const f = await preserved(),
        request = {
          purpose: 'learning_event_delivery_lifecycle' as const,
          operationId: randomUUID(),
          subjects: [{ kind: 'learner_profile' as const, profileId: f.creator }],
        },
        locked = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>(),
        holder = current().db.transaction(async (tx) => {
          await tx.execute(sql`lock table auth.profiles in access exclusive mode`)
          locked.resolve()
          await release.promise
        })
      await locked.promise
      const pending = repo()
        .read(request)
        .then(
          (value) => value,
          (error: unknown) => error,
        )
      try {
        let witnessed = false
        const deadline = Date.now() + 1500
        while (Date.now() < deadline) {
          const rows = await current().db.execute(
            sql`select 1 from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and wait_event='relation'`,
          )
          if (rows.length) {
            witnessed = true
            break
          }
          await new Promise((resolve) => setTimeout(resolve, 5))
        }
        expect(witnessed).toBe(true)
        expect(await pending).toMatchObject({
          code: 'LEARNING_EVENT_DELIVERY_LIFECYCLE_UNAVAILABLE',
        })
      } finally {
        release.resolve()
        await holder
        await pending
      }
      expect(
        await repo(() => new Date(Number.NaN))
          .read(request)
          .then(
            () => null,
            (error: unknown) => error,
          ),
      ).toMatchObject({ code: 'LEARNING_EVENT_DELIVERY_LIFECYCLE_UNAVAILABLE' })
      expect((await repo().read(request)).records[0]).toMatchObject({
        kind: 'learner_profile',
        profile: { profileId: f.creator },
      })
    })
  },
)
