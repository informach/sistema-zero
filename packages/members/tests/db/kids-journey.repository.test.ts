import { afterAll, beforeAll, beforeEach, test as bunTest, describe, expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LearnerProfileConflictError } from '../../src/domain/learning/learner-profile.errors'
import type { KidsJourneyOwner } from '../../src/domain/ports/kids-journey-repository.port'
import { KIDS_PROFILE_REGISTRY_VERSION } from '../../src/domain/ports/kids-journey-repository.port'
import { DrizzleGamificationRepository } from '../../src/infrastructure/persistence/drizzle/gamification.repository'
import { DrizzleKidsJourneyRepository } from '../../src/infrastructure/persistence/drizzle/kids-journey.repository'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'
import {
  kidsJourneyTestTarget,
  OwnedKidsJourneyTestWork,
  openKidsJourneyTestDatabase,
} from './kids-journey-database'
import { openOwnedKidsJourneyTestDatabase } from './owned-kids-journey-database'

// Each suite owns its migrated database; the opt-in URL is only the guarded base.
const providedDatabaseUrl = process.env.KIDS_JOURNEY_TEST_DATABASE_URL
const databaseTarget =
  providedDatabaseUrl === undefined ? undefined : kidsJourneyTestTarget(providedDatabaseUrl)
if (databaseTarget) {
  databaseTarget.pathname += '_repository'
  if (databaseTarget.pathname.length > 64)
    throw new Error('Disposable database name exceeds PostgreSQL limit')
}
const target = databaseTarget?.toString()

/**
 * Lote FC2 (07/12/2026): a admissão do perfil Kids grava só o registro (a linha em
 * `kids_journey_earned`), sem a política da Jornada Kids. Este banco nunca tem a política: a
 * admissão funciona do mesmo jeito num banco novo, o que tirou o bootstrap da onda de deploy.
 */
describe.skipIf(!target)('Kids profile registry / real migrations', () => {
  let conn: Awaited<ReturnType<typeof openOwnedKidsJourneyTestDatabase>>
  let repo: DrizzleKidsJourneyRepository
  const ownedWork = new OwnedKidsJourneyTestWork()
  function test(name: string, operation: () => Promise<void>) {
    bunTest(name, () => ownedWork.track(operation))
  }
  const owner = (): KidsJourneyOwner => ({ userId: randomUUID(), accountId: randomUUID() })

  beforeAll(
    () =>
      ownedWork.track(async () => {
        conn = await openOwnedKidsJourneyTestDatabase(target!)
        repo = new DrizzleKidsJourneyRepository(conn.db)
      }),
    60_000,
  )
  afterAll(async () => {
    await ownedWork.drain()
    await conn?.close()
  })
  beforeEach(() =>
    ownedWork.track(async () => {
      await conn.sql.begin(async (tx) => {
        await tx`delete from members.kids_journey_earned`
        await tx`delete from members.creator_journey_course_grants`
        await tx`delete from members.xp_events`
        await tx`delete from members.gamification_profiles`
        await tx`delete from members.studio_block_grants`
        await tx`delete from members.coin_events`
        await tx`delete from members.user_badges`
        await tx`delete from members.room_inventory`
        await tx`delete from members.creation_cleanup_jobs`
        await tx`delete from members.account_deletion_fences`
        await tx`delete from members.courses` // modules, lessons, blocks cascade
      })
    }),
  )

  async function registered(subject: KidsJourneyOwner) {
    // Uma lista simples (o resultado do postgres-js traz metadados que a comparação não quer).
    return [
      ...(await conn.sql`select account_id, level, capabilities, entry_tiers, expanded_tiers,
      reward_tiers, policy_version from members.kids_journey_earned where user_id=${subject.userId}`),
    ]
  }
  async function refusal(operation: () => Promise<unknown>, message?: string) {
    let caught: unknown
    try {
      await operation()
    } catch (error) {
      caught = error
    }
    expect(caught).toBeInstanceOf(Error)
    if (message !== undefined) expect((caught as Error).message).toBe(message)
  }
  /** O perfil de outra conta: o 409 tipado que o Auth trata (`LEARNER_PROFILE_CONFLICT`), não um 500. */
  async function otherAccount(operation: () => Promise<unknown>) {
    let caught: unknown
    try {
      await operation()
    } catch (error) {
      caught = error
    }
    expect(caught instanceof LearnerProfileConflictError).toBe(true)
    expect((caught as LearnerProfileConflictError | undefined)?.code).toBe(
      'LEARNER_PROFILE_CONFLICT',
    )
  }
  async function purge(subject: KidsJourneyOwner) {
    if (subject.accountId === null)
      throw new Error('A prova de exclusão de conta exige conta real.')
    await new DrizzleUserDataPurgeRepository(conn.db).purgeForUser({
      userIds: [subject.accountId, subject.userId],
      accountId: subject.accountId,
      cleanup: {
        id: randomUUID(),
        prefixes: [`creations/${subject.userId}/`],
        createdAt: new Date(),
        notBefore: new Date(),
      },
    })
  }
  async function withHeldLock(key: string, operation: (release: () => void) => Promise<void>) {
    let signalLocked!: () => void
    let release!: () => void
    const locked = new Promise<void>((resolve) => {
      signalLocked = resolve
    })
    const released = new Promise<void>((resolve) => {
      release = resolve
    })
    const holder = conn.sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended(${key}, 0))`
      signalLocked()
      await released
    })
    await locked
    try {
      await operation(release)
    } finally {
      release()
      await holder
    }
  }
  async function waitForBlockedAdvisory() {
    const deadline = Date.now() + 2_000
    do {
      const [state] = await conn.sql`select exists (
        select 1 from pg_locks where locktype='advisory' and not granted
          and database=(select oid from pg_database where datname=current_database())
      ) as blocked`
      if (state!.blocked) return
    } while (Date.now() < deadline)
    throw new Error('Expected the repository operation to wait on the held advisory lock')
  }

  test('sem a política Kids publicada, a admissão grava o registro vazio uma vez só', async () => {
    const [policy] = await conn.sql`select count(*)::int as count from members.kids_journey_policy`
    expect(policy!.count).toBe(0)
    const subject = owner()
    expect(await repo.initializeProfile(subject)).toEqual({
      version: KIDS_PROFILE_REGISTRY_VERSION,
    })
    expect(await repo.initializeProfile(subject)).toEqual({
      version: KIDS_PROFILE_REGISTRY_VERSION,
    })
    expect(await registered(subject)).toEqual([
      {
        account_id: subject.accountId,
        level: 'noob',
        capabilities: [],
        entry_tiers: [],
        expanded_tiers: [],
        reward_tiers: [],
        policy_version: 1,
      },
    ])
    expect(await repo.listOwners([subject.userId])).toEqual([subject])
  })

  test('o registro que já existe (histórico da Jornada) não muda na admissão', async () => {
    const subject = owner()
    await conn.sql`insert into members.kids_journey_earned
      (user_id, account_id, level, capabilities, entry_tiers, policy_version, updated_at)
      values (${subject.userId}, ${subject.accountId}, 'hacker', '["pinta","studio"]'::jsonb,
        array['primeiros-passos-2d']::text[], 3, now())`
    const before = await registered(subject)
    expect(await repo.initializeProfile(subject)).toEqual({
      version: KIDS_PROFILE_REGISTRY_VERSION,
    })
    expect(await registered(subject)).toEqual(before)
  })

  test('perfil registrado ou com gamificação Kids de outra conta é recusado sem escrita', async () => {
    const taken = owner()
    await repo.initializeProfile(taken)
    await otherAccount(() => repo.initializeProfile({ ...taken, accountId: randomUUID() }))
    expect(await repo.listOwners([taken.userId])).toEqual([taken])

    const bound = owner()
    await conn.sql`insert into members.gamification_profiles(id,user_id,account_id,audience,created_at,updated_at)
      values (${randomUUID()},${bound.userId},${bound.accountId},'kids',now(),now())`
    await otherAccount(() => repo.initializeProfile({ ...bound, accountId: randomUUID() }))
    expect(await registered(bound)).toEqual([])
    expect(await repo.initializeProfile(bound)).toEqual({ version: KIDS_PROFILE_REGISTRY_VERSION })
    expect(await repo.listOwners([bound.userId])).toEqual([bound])
  })

  test('admission captures owner before lock wait and cannot resurrect after purge', async () => {
    const first = owner(),
      second = owner()
    const input = { ...first }
    await withHeldLock(`members-account:${first.accountId}`, async (release) => {
      const pending = repo.initializeProfile(input)
      await waitForBlockedAdvisory()
      Object.assign(input, second)
      release()
      expect(await pending).toEqual({ version: KIDS_PROFILE_REGISTRY_VERSION })
    })
    expect(await registered(second)).toEqual([])
    expect(await repo.listOwners([first.userId])).toEqual([first])
    await purge(first)
    expect(await repo.initializeProfile(first)).toBeNull()
    expect(await registered(first)).toEqual([])
  })

  test('o marco do curso grava o XP e não mexe no registro (T7b)', async () => {
    const courseId = randomUUID()
    await conn.sql`insert into members.courses(id,slug,title,audience,level,track,status,created_at,updated_at)
      values (${courseId},${courseId},'Curso','kids','primeiros-passos','2d','published',now(),now())`
    const subject = owner()
    await repo.initializeProfile(subject)
    const before = await registered(subject)
    const award = await new DrizzleGamificationRepository(conn.db).award({
      ...subject,
      audience: 'kids',
      events: [{ sourceType: 'course_complete', sourceId: courseId, amount: 0 }],
      today: '2026-10-18',
      now: new Date('2026-10-18T12:00:00Z'),
      privileged: false,
    })
    expect(award.newEvents).toHaveLength(1)
    expect(await registered(subject)).toEqual(before)
    const [grants] =
      await conn.sql`select count(*)::int as count from members.creator_journey_course_grants where user_id=${subject.userId}`
    expect(grants!.count).toBe(0)
  })

  test('the QA harness refuses reuse while a client is connected', async () => {
    await refusal(() => openKidsJourneyTestDatabase(conn.url))
    expect((await conn.sql`select 1 as alive`)[0]!.alive).toBe(1)
  })
})
