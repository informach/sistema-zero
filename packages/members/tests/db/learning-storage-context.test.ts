import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { eq, sql } from 'drizzle-orm'
import postgres from 'postgres'
import {
  CanonicalAccountRemovalRequiredError,
  LearnerProfileConflictError,
} from '../../src/domain/learning/learner-profile.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleLearningPreferencesRepository } from '../../src/infrastructure/persistence/drizzle/learning-preferences.repository'
import {
  accessGrants,
  accountDeletionFences,
  canonicalLearnerProfiles,
  learningPreferences,
  profilePreferences,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { openKidsJourneyTestDatabase } from './kids-journey-database'

const target = process.env.ACCESS_RIGHTS_TEST_DATABASE_URL
if (process.env.ACCESS_RIGHTS_TEST_REQUIRED === '1' && !target)
  throw new Error('URL SQL familiar obrigatória.')
if (target) {
  const value = new URL(target)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(value.hostname) ||
    !['/fase1_auth', '/sistemazero'].includes(value.pathname)
  )
    throw new Error('Exige PostgreSQL local descartável identificado.')
}
const name = `kids_journey_storage_${randomUUID().replaceAll('-', '')}`,
  base = Date.parse('2026-12-01T00:00:00Z')
let connection: DbConnection | null = null,
  admin: ReturnType<typeof postgres> | null = null,
  created = false
function current() {
  if (!connection) throw new Error('Banco ausente.')
  return connection
}
async function rejected(action: () => Promise<unknown>) {
  try {
    await action()
  } catch (e) {
    return e
  }
  throw new Error('Deveria recusar.')
}
function child(shared = false) {
  const creator = randomUUID(),
    profileId = shared ? creator : randomUUID()
  const scope: Extract<LearningStorageContext, { kind: 'learner_profile' }> = {
    kind: 'learner_profile',
    scope: {
      state: 'resolved',
      actor: { userId: randomUUID(), profileId, sessionId: randomUUID() },
      identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
      authorizationVersion: 1,
      checkedAt: new Date(base).toISOString(),
      validUntil: new Date(base + 2000).toISOString(),
    },
  }
  return { creator, profileId, scope }
}
const clock = () => new Date(base)
const preferences = () => new DrizzleLearningPreferencesRepository(current().db, clock)

describe.skipIf(!target)('namespace e janela de armazenamento no PostgreSQL real', () => {
  beforeAll(async () => {
    if (!target) throw new Error('URL ausente.')
    const url = new URL(target)
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, onnotice: () => {} })
    if (!/^kids_journey_storage_[0-9a-f]{32}$/.test(name)) throw new Error('Nome inválido.')
    await admin.unsafe(`create database "${name}"`)
    created = true
    url.pathname = `/${name}`
    connection = await openKidsJourneyTestDatabase(url.toString())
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

  test('adulto e criança com mesmo UUID conservam preferências independentes', async () => {
    const c = child(true),
      adult: LearningStorageContext = { kind: 'adult_account', accountId: c.profileId },
      repo = preferences()
    await repo.setPalette(adult, 'pink')
    await repo.setPalette(c.scope, 'green')
    expect(await repo.getPalette(adult)).toBe('pink')
    expect(await repo.getPalette(c.scope)).toBe('green')
    expect(
      await current()
        .db.select()
        .from(learningPreferences)
        .where(eq(learningPreferences.subjectId, c.profileId)),
    ).toHaveLength(2)
    await repo.setPalette(c.scope, null)
    expect(await repo.getPalette(c.scope)).toBeNull()
    expect(await repo.getPalette(adult)).toBe('pink')
  })

  test.each([
    false,
    true,
  ])('cerca do login não impede escrita infantil, UUID compartilhado=%s', async (shared) => {
    const c = child(shared),
      repo = preferences()
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    const adult: LearningStorageContext = { kind: 'adult_account', accountId: c.creator }
    expect(await rejected(() => repo.setPalette(adult, 'orange'))).toBeInstanceOf(ForbiddenError)
    expect(await rejected(() => repo.getPalette(adult))).toBeInstanceOf(ForbiddenError)
    await repo.setPalette(c.scope, 'teal')
    expect(await repo.getPalette(c.scope)).toBe('teal')
    expect(
      (
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, c.profileId))
      )[0]?.creatorAccountSnapshotId,
    ).toBe(c.creator)
    expect(await current().db.select().from(accessGrants)).toHaveLength(0)
  })

  test('cerca infantil terminal não fecha a identidade adulta com UUID igual', async () => {
    const c = child(true),
      repo = preferences(),
      adult: LearningStorageContext = { kind: 'adult_account', accountId: c.profileId }
    await repo.setPalette(c.scope, 'green')
    await repo.setPalette(adult, 'pink')
    await current()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: clock() })
      .where(eq(canonicalLearnerProfiles.profileId, c.profileId))
    expect(await rejected(() => repo.setPalette(c.scope, 'orange'))).toBeInstanceOf(
      LearnerProfileConflictError,
    )
    expect(await rejected(() => repo.getPalette(c.scope))).toBeInstanceOf(
      LearnerProfileConflictError,
    )
    await repo.setPalette(adult, 'purple')
    expect(await repo.getPalette(adult)).toBe('purple')
    expect(
      (
        await current()
          .db.select()
          .from(learningPreferences)
          .where(eq(learningPreferences.subjectId, c.profileId))
      ).find((r) => r.subjectKind === 'learner_profile')?.palette,
    ).toBe('green')
  })

  test('outro guardião conserva mesma proveniência e mudança do criador é recusada', async () => {
    const c = child(),
      repo = preferences()
    await repo.setPalette(c.scope, 'green')
    const next = {
      ...c.scope,
      scope: {
        ...c.scope.scope,
        actor: { ...c.scope.scope.actor, userId: randomUUID(), sessionId: randomUUID() },
        authorizationVersion: 2,
      },
    }
    await repo.setPalette(next, 'orange')
    expect(await repo.getPalette(c.scope)).toBe('orange')
    expect(
      await rejected(() =>
        repo.setPalette(
          {
            ...next,
            scope: {
              ...next.scope,
              identity: { ...next.scope.identity, creatorAccountSnapshotId: randomUUID() },
            },
          },
          'pink',
        ),
      ),
    ).toBeInstanceOf(LearnerProfileConflictError)
    expect(
      (
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, c.profileId))
      )[0]?.creatorAccountSnapshotId,
    ).toBe(c.creator)
  })

  test('janela vencida antes da gravação não classifica nem altera o perfil', async () => {
    const c = child(),
      repo = new DrizzleLearningPreferencesRepository(current().db, () => new Date(base + 2000))
    expect(await rejected(() => repo.setPalette(c.scope, 'pink'))).toBeInstanceOf(
      LearningIdentityUnavailableError,
    )
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningPreferences)
        .where(eq(learningPreferences.subjectId, c.profileId)),
    ).toHaveLength(0)
  })

  test('preferência antiga de teste não vira origem, namespace ou cópia implícita', async () => {
    const c = child(),
      repo = preferences()
    await current()
      .db.insert(profilePreferences)
      .values({ userId: c.profileId, accountId: c.creator, palette: 'orange', updatedAt: clock() })
    expect(await repo.getPalette(c.scope)).toBeNull()
    await repo.setPalette(c.scope, 'teal')
    expect(
      (
        await current()
          .db.select()
          .from(profilePreferences)
          .where(eq(profilePreferences.userId, c.profileId))
      )[0]?.palette,
    ).toBe('orange')
  })

  test('purga antiga recusa dados canônicos antes de instalar cerca do login', async () => {
    const c = child(),
      repo = preferences()
    await repo.setPalette(c.scope, 'green')
    expect(
      await rejected(() =>
        new DrizzleUserDataPurgeRepository(current().db).purgeForUser({
          accountId: c.creator,
          userIds: [c.creator, c.profileId],
          cleanup: {
            id: randomUUID(),
            prefixes: ['synthetic/'],
            createdAt: clock(),
            notBefore: clock(),
          },
        }),
      ),
    ).toBeInstanceOf(CanonicalAccountRemovalRequiredError)
    expect(await repo.getPalette(c.scope)).toBe('green')
    expect(
      await current()
        .db.select()
        .from(accountDeletionFences)
        .where(eq(accountDeletionFences.accountId, c.creator)),
    ).toHaveLength(0)
  })

  test('purga legada de adulto sem criança canônica remove somente suas novas preferências', async () => {
    const accountId = randomUUID(),
      c = child(),
      repo = preferences()
    await repo.setPalette({ kind: 'adult_account', accountId }, 'orange')
    await repo.setPalette(c.scope, 'green')
    await new DrizzleUserDataPurgeRepository(current().db).purgeForUser({
      accountId,
      userIds: [accountId],
      cleanup: {
        id: randomUUID(),
        prefixes: ['synthetic/'],
        createdAt: clock(),
        notBefore: clock(),
      },
    })
    expect(
      await current()
        .db.select()
        .from(learningPreferences)
        .where(eq(learningPreferences.subjectId, accountId)),
    ).toHaveLength(0)
    expect(await repo.getPalette(c.scope)).toBe('green')
  })

  async function waitForWrite() {
    for (let i = 0; i < 200; i++) {
      const rows = await current().db.execute(
        sql`select 1 from pg_stat_activity where datname = current_database() and wait_event = 'advisory'`,
      )
      if (rows.length) return
      await new Promise((resolve) => setTimeout(resolve, 5))
    }
    throw new Error('Escrita não esperou a trava real.')
  }

  test.each([
    'owner_lock',
    'insert',
  ] as const)('prazo vencido durante %s desfaz preferência e classificação', async (stage) => {
    const c = child(),
      context = {
        ...c.scope,
        scope: { ...c.scope.scope, validUntil: new Date(base + 1000).toISOString() },
      }
    let time = base
    const repo = new DrizzleLearningPreferencesRepository(current().db, () => new Date(time))
    const lock =
      stage === 'insert' ? 'storage-test:preference-insert' : `members-account:${c.creator}`
    if (stage === 'insert') {
      await current().db.execute(
        sql`create function members.test_block_preference_insert() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:preference-insert',0)); return NEW; end $$`,
      )
      await current().db.execute(
        sql`create trigger test_block_preference_insert before insert on members.learning_preferences for each row execute function members.test_block_preference_insert()`,
      )
    }
    const locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lock},0))`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = repo.setPalette(context, 'green').then(
      () => null,
      (e) => e,
    )
    try {
      await waitForWrite()
      // Caller mutation after the await must not extend the captured proof or replace origin.
      context.scope.validUntil = new Date(base + 2000).toISOString()
      context.scope.identity = { ...context.scope.identity, creatorAccountSnapshotId: randomUUID() }
      time = base + 1001
      release.resolve()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
      if (stage === 'insert') {
        await current().db.execute(
          sql`drop trigger test_block_preference_insert on members.learning_preferences`,
        )
        await current().db.execute(sql`drop function members.test_block_preference_insert()`)
      }
    }
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningPreferences)
        .where(eq(learningPreferences.subjectId, c.profileId)),
    ).toHaveLength(0)
  })

  test('timeout real segue o prazo restante e retorna indisponibilidade', async () => {
    const c = child(),
      release = Promise.withResolvers<void>(),
      locked = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${c.creator}`},0))`,
      )
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const start = Date.now(),
      context = {
        ...c.scope,
        scope: {
          ...c.scope.scope,
          checkedAt: new Date(start).toISOString(),
          validUntil: new Date(start + 800).toISOString(),
        },
      }
    const pending = new DrizzleLearningPreferencesRepository(current().db, () => new Date())
      .setPalette(context, 'green')
      .then(
        () => null,
        (e) => e,
      )
    try {
      await waitForWrite()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
    }
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
  })
})
