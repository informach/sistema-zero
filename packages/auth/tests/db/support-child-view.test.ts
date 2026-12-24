import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import type { CurrentConsentState } from '@sistemazero/core/consents'
import { eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { DrizzleConsentRepository } from '../../src/infrastructure/persistence/drizzle/consent.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleLearnerLegacyAccessOriginRepository } from '../../src/infrastructure/persistence/drizzle/learner-legacy-access-origin.repository'
import { DrizzleLearnerLegacyAccessOriginV2Repository } from '../../src/infrastructure/persistence/drizzle/learner-legacy-access-origin-v2.repository'
import { DrizzleLearnerStorageRepository } from '../../src/infrastructure/persistence/drizzle/learner-storage.repository'
import {
  familyAccounts,
  guardianAuthorities,
  profileGuardians,
  profiles,
  refreshTokenFamilies,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSupportChildViewRepository } from '../../src/infrastructure/persistence/drizzle/support-child-view.repository'

const configured = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !configured)
  throw new Error('URL familiar obrigatória.')

describe.skipIf(!configured)('suporte na área da criança — SQL real', () => {
  const name = `support_child_${randomUUID().replaceAll('-', '')}`
  let connection: DbConnection | undefined,
    admin: ReturnType<typeof postgres> | undefined,
    created = false
  const db = () => {
    if (!connection) throw new Error('Banco não aberto.')
    return connection.db
  }
  beforeAll(async () => {
    if (!configured) throw new Error('URL ausente.')
    const url = new URL(configured)
    if (
      !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
      !/^support_child_[0-9a-f]{32}$/.test(name)
    )
      throw new Error('Exige banco local próprio.')
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, onnotice() {} })
    await admin.unsafe(`create database "${name}"`)
    created = true
    url.pathname = `/${name}`
    // Com uma conexão, qualquer leitura fora da transação fica esperando a si mesma.
    connection = createDbConnection(url.toString(), { max: 1, idleInTransactionTimeoutMs: 1500 })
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

  let consent: CurrentConsentState['state'] = 'allowed'
  const repo = () =>
    new DrizzleSupportChildViewRepository(db(), {
      current: async () => ({ state: consent }) as CurrentConsentState,
    })

  async function user(role: 'customer' | 'admin' = 'customer') {
    const id = randomUUID()
    await db()
      .insert(users)
      .values({
        id,
        email: `${id}@example.invalid`,
        passwordHash: 'fixture-sem-credencial',
        firstName: 'Pessoa',
        lastName: 'QA',
        role,
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
      })
    return id
  }

  async function fixture(
    options: { permissions?: string[]; custody?: 'family_account' | null } = {},
  ) {
    const guardian = await user(),
      operator = await user('admin'),
      profileId = randomUUID(),
      family = randomUUID(),
      authority = randomUUID(),
      sessionId = randomUUID(),
      now = new Date()
    const custody = options.custody === undefined ? 'family_account' : options.custody
    await db().insert(familyAccounts).values({
      id: family,
      state: 'active',
      principalUserId: guardian,
      legacyOwnerUserId: guardian,
      createdAt: now,
      updatedAt: now,
    })
    await db()
      .insert(profiles)
      .values({
        id: profileId,
        accountUserId: guardian,
        name: 'Bia',
        status: 'active',
        admissionState: 'ready',
        familyId: custody ? family : null,
        custodyKind: custody,
        createdAt: now,
        updatedAt: now,
      })
    if (custody) {
      await db().insert(guardianAuthorities).values({
        id: authority,
        profileId,
        userId: guardian,
        method: 'manual_review',
        purpose: 'profile_guardianship',
        state: 'confirmed',
        policyVersion: 'qa-v1',
        verifiedBy: operator,
        evidenceRef: randomUUID(),
        assessedAt: now,
      })
      await db()
        .insert(profileGuardians)
        .values({
          profileId,
          userId: guardian,
          role: 'companion',
          state: 'active',
          permissions: (options.permissions ?? ['read_progress']) as never,
          authorityDecisionRef: authority,
          activationBasis: 'verified_transfer',
          startsAt: new Date(now.getTime() - 1000),
        })
    }
    await db()
      .insert(refreshTokenFamilies)
      .values({
        id: sessionId,
        userId: guardian,
        kidsContext: { kind: 'support', sessionId },
        impersonatorUserId: operator,
        impersonationWritable: false,
        expiresAt: new Date(now.getTime() + 30 * 60_000),
        createdAt: now,
        updatedAt: now,
      })
    return { guardian, operator, profileId, sessionId }
  }
  const claim = (sessionId: string) => ({ kind: 'support' as const, sessionId })

  test('guarda read_progress, criança convertida e autorização vigente: entra e a sessão vale', async () => {
    consent = 'allowed'
    const f = await fixture()
    const now = new Date()
    expect(
      await repo().allowed({ accountUserId: f.guardian, profileId: f.profileId, now }),
    ).toEqual({
      ok: true,
    })
    expect(await repo().guardedChildren(f.guardian, now)).toEqual([
      { id: f.profileId, name: 'Bia' },
    ])
    expect(
      await repo().validateSession(claim(f.sessionId), f.guardian, f.profileId, f.operator, now),
    ).toBe(true)
  })

  test('sem autorização, sem read_progress ou criança antiga: recusa', async () => {
    consent = 'denied'
    const denied = await fixture()
    expect(
      await repo().allowed({
        accountUserId: denied.guardian,
        profileId: denied.profileId,
        now: new Date(),
      }),
    ).toEqual({ ok: false, reason: 'consent_missing' })
    expect(
      await repo().validateSession(
        claim(denied.sessionId),
        denied.guardian,
        denied.profileId,
        denied.operator,
        new Date(),
      ),
    ).toBe(false)
    consent = 'allowed'
    const noRead = await fixture({ permissions: ['manage_consents'] })
    expect(
      await repo().allowed({
        accountUserId: noRead.guardian,
        profileId: noRead.profileId,
        now: new Date(),
      }),
    ).toEqual({ ok: false, reason: 'not_guardian' })
    const legacy = await fixture({ custody: null })
    expect(
      await repo().allowed({
        accountUserId: legacy.guardian,
        profileId: legacy.profileId,
        now: new Date(),
      }),
    ).toEqual({ ok: false, reason: 'profile_unavailable' })
  })

  test('outro operador, família revogada, vencida ou em escrita: a sessão cai', async () => {
    consent = 'allowed'
    const f = await fixture()
    const otherOperator = await user('admin')
    expect(
      await repo().validateSession(
        claim(f.sessionId),
        f.guardian,
        f.profileId,
        otherOperator,
        new Date(),
      ),
    ).toBe(false)
    expect(
      await repo().validateSession(
        claim(f.sessionId),
        f.guardian,
        f.profileId,
        f.operator,
        new Date(Date.now() + 31 * 60_000),
      ),
    ).toBe(false)
    await db()
      .update(refreshTokenFamilies)
      .set({ impersonationWritable: true })
      .where(eq(refreshTokenFamilies.id, f.sessionId))
    expect(
      await repo().validateSession(
        claim(f.sessionId),
        f.guardian,
        f.profileId,
        f.operator,
        new Date(),
      ),
    ).toBe(false)
    await db()
      .update(refreshTokenFamilies)
      .set({ impersonationWritable: false, revokedAt: new Date() })
      .where(eq(refreshTokenFamilies.id, f.sessionId))
    expect(
      await repo().validateSession(
        claim(f.sessionId),
        f.guardian,
        f.profileId,
        f.operator,
        new Date(),
      ),
    ).toBe(false)
  })

  test('operador rebaixado deixa de poder entrar como a conta', async () => {
    consent = 'allowed'
    const f = await fixture()
    await db().update(users).set({ role: 'customer' }).where(eq(users.id, f.operator))
    expect(
      await repo().validateSession(
        claim(f.sessionId),
        f.guardian,
        f.profileId,
        f.operator,
        new Date(),
      ),
    ).toBe(false)
  })

  test('aulas e armazenamento em paralelo usam a mesma conexão e respeitam a revogação', async () => {
    consent = 'allowed'
    const f = await fixture()
    const request = {
      purpose: 'learner_legacy_access_origin_v2' as const,
      actor: { userId: f.guardian, profileId: f.profileId, sessionId: f.sessionId },
      includeTeamAccess: true as const,
    }
    const origin = (support?: DrizzleSupportChildViewRepository) =>
      new DrizzleLearnerLegacyAccessOriginV2Repository(db(), () => new Date(), support).read(
        request,
      )
    // Abertura das telas em paralelo, mesmo num pool mínimo.
    const reads = (validator: DrizzleSupportChildViewRepository) =>
      Promise.all([
        origin(validator),
        new DrizzleLearnerLegacyAccessOriginRepository(db(), () => new Date(), validator).read({
          purpose: 'learner_legacy_access_origin',
          actor: request.actor,
        }),
        new DrizzleLearnerStorageRepository(db(), () => new Date(), validator).read(request.actor),
      ])
    const [resolved, legacy, storage] = await reads(repo())
    expect(resolved.state).toBe('resolved')
    if (resolved.state === 'resolved') expect(resolved.identity.profileId).toBe(f.profileId)
    expect(legacy.state).toBe('resolved')
    expect(storage.state).toBe('resolved')
    if (storage.state === 'resolved') expect(storage.verifiedActor.supportCaseId).toBe(f.sessionId)
    // A régua real de consentimentos também precisa ler na mesma transação.
    // Não há política publicada neste banco, então deve negar, sem timeout.
    const real = new DrizzleSupportChildViewRepository(
      db(),
      new DrizzleConsentRepository(
        db(),
        () => new Date(),
        () => randomUUID(),
      ),
    )
    expect((await origin(real)).state).toBe('denied')
    // Sem a régua do suporte (o leitor de antes), a sessão de suporte não é sessão de estudo.
    expect((await origin()).state).toBe('denied')
    // A autorização desligada derruba a leitura na hora.
    consent = 'denied'
    expect((await reads(repo())).map((r) => r.state)).toEqual(['denied', 'denied', 'denied'])
    consent = 'allowed'
  })
})
