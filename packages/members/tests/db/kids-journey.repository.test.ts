import { afterAll, beforeAll, beforeEach, test as bunTest, describe, expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { initialKidsJourneyPolicy, type KidsJourneyPolicy } from '@sistemazero/core/journey'
import { KidsJourneyUnavailableError } from '../../src/domain/kids-journey/kids-journey.errors'
import type {
  KidsJourneyOwner,
  KidsJourneyPreparation,
} from '../../src/domain/ports/kids-journey-repository.port'
import { DrizzleGamificationRepository } from '../../src/infrastructure/persistence/drizzle/gamification.repository'
import { DrizzleKidsJourneyRepository } from '../../src/infrastructure/persistence/drizzle/kids-journey.repository'
import {
  kidsJourneyPolicy,
  kidsJourneyPreparations,
  kidsJourneyRevisions,
} from '../../src/infrastructure/persistence/drizzle/schema'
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

describe.skipIf(!target)('Kids journey repository / real migrations', () => {
  let conn: Awaited<ReturnType<typeof openOwnedKidsJourneyTestDatabase>>
  let repo: DrizzleKidsJourneyRepository
  let seedFixture: {
    policy: typeof kidsJourneyPolicy.$inferSelect
    preparation: typeof kidsJourneyPreparations.$inferSelect
    revision: typeof kidsJourneyRevisions.$inferSelect
  }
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
        // Capture a genuine empty-cohort bootstrap once; dedicated tests exercise populated bootstrap.
        await repo.initializeSeed()
        const preparation = await repo.createSeedPreparation()
        if (!preparation) throw new Error('Seed preparation missing')
        await repo.startSeedOwnerCapture(preparation.id, null)
        const sealed = await repo.sealSeedOwners(preparation.id, null)
        if (!sealed) throw new Error('Seed capture missing')
        const ready = await capture(sealed)
        if (!(await publish(ready))) throw new Error('Seed publication failed')
        seedFixture = {
          policy: (await conn.db.select().from(kidsJourneyPolicy))[0]!,
          preparation: (await conn.db.select().from(kidsJourneyPreparations))[0]!,
          revision: (await conn.db.select().from(kidsJourneyRevisions))[0]!,
        }
      }),
    60_000,
  )
  afterAll(async () => {
    await ownedWork.drain()
    await conn?.close()
  })
  beforeEach(() =>
    ownedWork.track(async () => {
      const traced = process.env.KIDS_JOURNEY_QA_TIMINGS === '1'
      const timing: { step: string; ms: number }[] = []
      const monitoring: Promise<unknown>[] = []
      let stage = 'fixture-rows',
        started = performance.now()
      const timer = traced
        ? setTimeout(() => {
            monitoring.push(
              Promise.resolve(
                conn.sql`select pid,state,wait_event_type,wait_event,pg_blocking_pids(pid) as blockers,left(query,160) as query from pg_stat_activity where datname=current_database() and state <> 'idle'`,
              ).then(
                (activity) =>
                  console.warn(
                    '[kids-harness-slow]',
                    JSON.stringify({ stage, elapsed: performance.now() - started, activity }),
                  ),
                (error: unknown) => console.warn('[kids-harness-monitor-error]', error),
              ),
            )
          }, 4_000)
        : undefined
      async function measure(name: string, work: () => Promise<unknown>) {
        stage = name
        started = performance.now()
        await work()
        timing.push({ step: name, ms: Math.round(performance.now() - started) })
      }
      try {
        await measure('fixture-rows', resetFixtureRows)
        await measure('policy', async () =>
          conn.db.insert(kidsJourneyPolicy).values(seedFixture.policy),
        )
        await measure('preparation', async () =>
          conn.db.insert(kidsJourneyPreparations).values(seedFixture.preparation),
        )
        await measure('revision', async () =>
          conn.db.insert(kidsJourneyRevisions).values(seedFixture.revision),
        )
      } finally {
        if (timer !== undefined) clearTimeout(timer)
        await Promise.allSettled(monitoring)
        if (traced) console.warn('[kids-harness-reset]', JSON.stringify(timing))
      }
    }),
  )
  /** No relation-file recreation/fsync per case. Reset every reused singleton/cohort/catalog/award state. */
  async function resetFixtureRows() {
    await conn.sql.begin(async (tx) => {
      await tx`delete from members.kids_journey_revisions`
      await tx`delete from members.kids_journey_preparations` // owners cascade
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
      await tx`delete from members.kids_journey_policy`
    })
  }

  async function profile(subject: KidsJourneyOwner, admit = true) {
    await conn.sql`insert into members.gamification_profiles(id,user_id,account_id,audience,created_at,updated_at)
      values (${randomUUID()},${subject.userId},${subject.accountId},'kids',now(),now())`
    if (admit) await repo.initializeProfile(subject)
  }
  async function capture(initial: KidsJourneyPreparation) {
    let current = initial
    while (current.status === 'capturing') {
      const next = await repo.advanceCapture(
        current.id,
        current.captureStage,
        current.captureCursor,
      )
      if (!next) throw new Error('Capture unexpectedly conflicted')
      current = next
    }
    return current
  }
  async function milestone(
    subject: KidsJourneyOwner,
    courseId: string,
    type: 'course_complete' | 'course_showcased',
    audience = 'kids',
  ) {
    await conn.sql`insert into members.xp_events(id,user_id,audience,source_type,source_id,amount,source_level,source_track,source_career_slot,created_at)
      values (${randomUUID()},${subject.userId},${audience},${type},${courseId},0,'primeiros-passos','2d',1,now())`
  }
  async function baseline(initial: KidsJourneyPreparation) {
    let current = initial
    while (current.status === 'preparing') {
      const next = await repo.advancePreparation(current.id, current.cursor)
      if (next.status !== 'advanced') throw new Error(`Baseline unexpectedly ${next.status}`)
      current = next.preparation
    }
    return current
  }
  const publish = (ready: KidsJourneyPreparation) =>
    repo.publishPrepared({
      preparationId: ready.id,
      expectedVersion: ready.expectedVersion,
      draftHash: ready.draftHash,
      catalogHash: ready.catalogHash,
      cohortHash: ready.cohortHash!,
      actor: { kind: 'system' as const },
    })
  async function refusal(operation: () => Promise<unknown>) {
    let caught: unknown
    try {
      await operation()
    } catch (error) {
      caught = error
    }
    expect(caught).toBeInstanceOf(Error)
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
  test('lifetime: freeze captures owner A before awaits even when the caller changes it to B', async () => {
    const first = owner(),
      second = owner()
    await profile(first)
    await profile(second)
    const input = { ...first }
    await withHeldLock(`members-account:${first.accountId}`, async (release) => {
      const pending = repo.freezeEarned(input, 1, {
        level: 'coder',
        capabilities: ['studio'],
        courseAccess: { entry: [], expanded: [], reward: [] },
      })
      await waitForBlockedAdvisory()
      Object.assign(input, second)
      release()
      expect(await pending).toBe('frozen')
    })
    const snapshot = await repo.readSnapshot([first, second])
    expect(snapshot.profiles.get(first.userId)!.earned.level).toBe('coder')
    expect(snapshot.profiles.get(second.userId)!.earned.level).toBe('noob')
  })

  test('lifetime: empty earned state is independent between profiles', async () => {
    const first = owner(),
      second = owner()
    const snapshot = await repo.readSnapshot([first, second])
    const earned = snapshot.profiles.get(first.userId)!.earned
    try {
      earned.level = 'god'
      earned.capabilities = ['pro']
      expect(snapshot.profiles.get(second.userId)!.earned).toEqual({
        level: 'noob',
        capabilities: [],
        courseAccess: { entry: [], expanded: [], reward: [] },
      })
    } finally {
      earned.level = 'noob'
      earned.capabilities = []
    }
  })

  test('lifetime: published policy record is independent between reads', async () => {
    const first = await repo.readSnapshot([])
    try {
      first.policy.version = 99
      expect((await repo.readSnapshot([])).policy.version).toBe(1)
    } finally {
      first.policy.version = 1
    }
  })

  test('published seed snapshot is read-only and never materializes grants', async () => {
    const subject = owner()
    await profile(subject, false)
    const courseId = randomUUID()
    await milestone(subject, courseId, 'course_complete')
    const first = await repo.readSnapshot([subject])
    await repo.readSnapshot([subject])
    expect(first.policy).toMatchObject({
      phase: 'published',
      version: 1,
      policy: initialKidsJourneyPolicy(),
    })
    expect(first.profiles.get(subject.userId)!.earned).toEqual({
      level: 'noob',
      capabilities: [],
      courseAccess: { entry: [], expanded: [], reward: [] },
    })
    const [counts] =
      await conn.sql`select (select count(*)::int from members.kids_journey_earned) as earned,
      (select count(*)::int from members.kids_journey_policy) as policy,
      (select count(*)::int from members.xp_events) as xp`
    expect(counts).toMatchObject({ earned: 0, policy: 1, xp: 1 })
  })

  test('batch ledger reads isolate siblings/audience and retain a deleted course snapshot', async () => {
    const first = owner(),
      second = { userId: randomUUID(), accountId: first.accountId }
    await profile(first)
    await profile(second)
    const courseId = randomUUID()
    await milestone(first, courseId, 'course_complete')
    await milestone(second, courseId, 'course_showcased')
    await milestone(first, randomUUID(), 'course_showcased', 'adult')
    const snapshot = await repo.readSnapshot([first, second, first])
    expect(snapshot.profiles.size).toBe(2)
    expect(snapshot.profiles.get(first.userId)!.milestones).toEqual([
      {
        courseId,
        completed: true,
        showcased: false,
        qualifiedTier: 'primeiros-passos-2d',
        qualifiedSlot: 1,
      },
    ])
    expect(snapshot.profiles.get(second.userId)!.milestones[0]).toMatchObject({
      completed: false,
      showcased: true,
    })
    await refusal(() => repo.readSnapshot([{ ...first, accountId: randomUUID() }]))
    await refusal(() => repo.readSnapshot([first, { ...first, accountId: randomUUID() }]))
  })

  test('catalog derives formatura identity and published reachable showcase, excluding coming-soon/archived blocks', async () => {
    const courseId = randomUUID(),
      moduleId = randomUUID(),
      lessonId = randomUUID(),
      blockId = randomUUID()
    await conn.sql`insert into members.courses(id,slug,title,audience,level,created_at,updated_at)
      values (${courseId},${courseId},'Formatura','kids','lenda',now(),now())`
    await conn.sql`insert into members.modules(id,course_id,title,created_at,updated_at) values (${moduleId},${courseId},'Parte',now(),now())`
    await conn.sql`insert into members.lessons(id,course_id,module_id,slug,title,created_at,updated_at)
      values (${lessonId},${courseId},${moduleId},${lessonId},'Aula',now(),now())`
    await conn.sql`insert into members.lesson_blocks(id,lesson_id,kind,sort_order,content)
      values (${blockId},${lessonId},'studio',0,'{"kind":"studio","showcase":{"enabled":true}}'::jsonb)`
    expect((await repo.readSnapshot([])).catalog[0]).toMatchObject({
      graduationOnly: true,
      tier: null,
      hasShowcaseBlock: true,
    })
    const pendingId = randomUUID()
    await conn.sql`insert into members.lesson_blocks(id,lesson_id,kind,sort_order,content)
      values (${pendingId},${lessonId},'coming_soon',1,'{"kind":"coming_soon"}'::jsonb)`
    expect((await repo.readSnapshot([])).catalog[0]!.hasShowcaseBlock).toBe(false)
    await conn.sql`update members.lesson_blocks set archived_at=now() where id=${pendingId}`
    expect((await repo.readSnapshot([])).catalog[0]!.hasShowcaseBlock).toBe(true)
    await conn.sql`update members.lessons set is_published=false where id=${lessonId}`
    expect((await repo.readSnapshot([])).catalog[0]!.hasShowcaseBlock).toBe(false)
  })

  test('concurrent stale writers preserve the maximum rank and union capabilities; owner never moves', async () => {
    const subject = owner()
    await profile(subject)
    expect(
      await Promise.all([
        repo.freezeEarned(subject, 1, {
          level: 'elite',
          capabilities: ['studio'],
          courseAccess: { entry: [], expanded: [], reward: [] },
        }),
        repo.freezeEarned(subject, 1, {
          level: 'coder',
          capabilities: ['pinta'],
          courseAccess: { entry: [], expanded: [], reward: [] },
        }),
      ]),
    ).toEqual(['frozen', 'frozen'])
    await repo.freezeEarned(subject, 1, {
      level: 'noob',
      capabilities: [],
      courseAccess: { entry: [], expanded: [], reward: [] },
    })
    const saved = (await repo.readSnapshot([subject])).profiles.get(subject.userId)!.earned
    expect(saved.level).toBe('elite')
    expect([...saved.capabilities].sort()).toEqual(['pinta', 'studio'])
    await refusal(() =>
      repo.freezeEarned({ ...subject, accountId: randomUUID() }, 1, {
        level: 'god',
        capabilities: ['pro'],
        courseAccess: { entry: [], expanded: [], reward: [] },
      }),
    )
    expect((await repo.readSnapshot([subject])).profiles.get(subject.userId)!.earned).toEqual(saved)
  })

  test('unowned historical milestones stop bootstrap capture instead of silently skipping a veteran', async () => {
    await conn.sql`truncate members.kids_journey_policy, members.kids_journey_preparations, members.kids_journey_revisions cascade`
    await milestone(owner(), randomUUID(), 'course_complete')
    await repo.initializeSeed()
    const initial = (await repo.createSeedPreparation())!
    await repo.startSeedOwnerCapture(initial.id, null)
    const sealed = (await repo.sealSeedOwners(
      initial.id,
      (await repo.getPreparation(initial.id))!.authCapture!.cursor,
    ))!
    await refusal(() => repo.advanceCapture(sealed.id, sealed.captureStage, sealed.captureCursor))
    expect((await repo.getPreparation(initial.id))!.processed).toBe(0)
    expect(await publish(initial)).toBeNull()
  })

  test('purge removes grants by account even for an omitted profile; fence prevents resurrection on retries', async () => {
    const subject = owner(),
      omitted = { userId: randomUUID(), accountId: subject.accountId }
    await profile(subject)
    await profile(omitted)
    await repo.freezeEarned(omitted, 1, {
      level: 'elite',
      capabilities: ['studio'],
      courseAccess: { entry: [], expanded: [], reward: [] },
    })
    await milestone(subject, randomUUID(), 'course_complete')
    await purge(subject)
    const [count] = await conn.sql`select count(*)::int as value from members.kids_journey_earned`
    expect(count!.value).toBe(0)
    expect(
      await repo.freezeEarned(omitted, 1, {
        level: 'god',
        capabilities: ['pro'],
        courseAccess: { entry: [], expanded: [], reward: [] },
      }),
    ).toBe('deleted')
    const [after] = await conn.sql`select count(*)::int as value from members.kids_journey_earned`
    expect(after!.value).toBe(0)
  })

  test('corrupt persisted policy fails closed rather than falling back to permissive legacy', async () => {
    await conn.sql`update members.kids_journey_policy set policy='{"schemaVersion":1,"mode":"active","steps":[],"tierAccess":[]}'::jsonb where id='kids'`
    await refusal(() => repo.readSnapshot([]))
  })

  test('missing policy after seed is unavailable and cannot silently reseed history', async () => {
    await conn.sql`delete from members.kids_journey_policy`
    await refusal(() => repo.readSnapshot([]))
    await refusal(() => repo.initializeSeed())
    const [history] =
      await conn.sql`select count(*)::int as value from members.kids_journey_revisions`
    expect(history!.value).toBe(1)
  })

  test('missing initializing policy with a preparation is not mistaken for a new database', async () => {
    await conn.sql`truncate members.kids_journey_policy, members.kids_journey_preparations, members.kids_journey_revisions cascade`
    await repo.initializeSeed()
    const prep = (await repo.createSeedPreparation())!
    await conn.sql`delete from members.kids_journey_policy`
    await refusal(() => repo.initializeSeed())
    expect((await repo.getPreparation(prep.id))!.status).toBe('capturing')
  })

  test('bootstrap captures Auth children without XP, resumes bounded phases, and audits system V1', async () => {
    await conn.sql`truncate members.kids_journey_policy, members.kids_journey_preparations, members.kids_journey_revisions cascade`
    const first = owner(),
      second = owner()
    const initial = await repo.initializeSeed()
    expect(initial).toMatchObject({
      phase: 'initializing',
      version: 0,
      policy: initialKidsJourneyPolicy(),
    })
    await refusal(() => repo.readSnapshot([]))
    expect(await repo.initializeProfile(first)).toBeNull()
    const prep = (await repo.createSeedPreparation())!
    expect((await repo.createSeedPreparation())!.id).toBe(prep.id)
    const ordered = [first, second].sort((a, b) => a.userId.localeCompare(b.userId))
    const [a, b] = ordered
    expect((await repo.startSeedOwnerCapture(prep.id, b!.userId))!.authCapture).toEqual({
      upperBound: b!.userId,
      cursor: null,
    })
    expect(
      await repo.appendSeedOwner({ preparationId: prep.id, expectedCursor: null, owner: a! }),
    ).not.toBeNull()
    // A replay with the previous cursor must conflict, never move it twice.
    expect(
      await repo.appendSeedOwner({ preparationId: prep.id, expectedCursor: null, owner: a! }),
    ).toBeNull()
    expect(
      await repo.appendSeedOwner({ preparationId: prep.id, expectedCursor: a!.userId, owner: b! }),
    ).not.toBeNull()
    expect((await repo.getPreparation(prep.id))!.authCapture!.cursor).toBe(b!.userId)
    expect(await repo.sealSeedOwners(prep.id, a!.userId)).toBeNull()
    const sealed = (await repo.sealSeedOwners(prep.id, b!.userId))!
    expect(
      await repo.appendSeedOwner({
        preparationId: prep.id,
        expectedCursor: b!.userId,
        owner: owner(),
      }),
    ).toBeNull()
    let current = await capture(sealed)
    expect(current.status).toBe('preparing')
    expect(current.cohortHash).toMatch(/^[a-f0-9]{64}$/)
    const firstProgress = await repo.advancePreparation(current.id, null)
    if (firstProgress.status !== 'advanced') throw new Error('Expected one profile baseline')
    current = firstProgress.preparation
    expect(current).toMatchObject({ processed: 1, status: 'preparing' })
    const secondProgress = await repo.advancePreparation(current.id, current.cursor)
    if (secondProgress.status !== 'advanced') throw new Error('Expected second profile baseline')
    current = secondProgress.preparation
    expect(current).toMatchObject({ processed: 2, status: 'ready' })
    expect((await publish(current))!.version).toBe(1)
    const snapshot = await repo.readSnapshot([first, second])
    expect(snapshot.profiles.get(first.userId)!.earned.level).toBe('noob')
    expect(snapshot.profiles.get(second.userId)!.earned.courseAccess.entry).toEqual([
      'primeiros-passos-2d',
    ])
    const [revision] =
      await conn.sql`select actor_kind, actor_id, version, previous_version, cohort_hash from members.kids_journey_revisions order by version desc limit 1`
    expect(revision).toMatchObject({
      actor_kind: 'system',
      actor_id: null,
      version: 1,
      previous_version: 0,
      cohort_hash: current.cohortHash,
    })
    expect((await repo.initializeSeed()).version).toBe(1)
    expect(await repo.createSeedPreparation()).toBeNull()
    const [count] = await conn.sql`select count(*)::int as value from members.kids_journey_earned`
    expect(count!.value).toBe(2)
  })

  test('admission always materializes a no-XP child once', async () => {
    const subject = owner()
    expect((await repo.initializeProfile(subject))!.version).toBe(1)
    expect((await repo.initializeProfile(subject))!.version).toBe(1)
    const [count] =
      await conn.sql`select count(*)::int as value from members.kids_journey_earned where user_id=${subject.userId}`
    expect(count!.value).toBe(1)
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
      expect((await pending)!.version).toBe(1)
    })
    const [count] =
      await conn.sql`select count(*)::int as value from members.kids_journey_earned where user_id=${second.userId}`
    expect(count!.value).toBe(0)
    await purge(first)
    expect(await repo.initializeProfile(first)).toBeNull()
  })

  test('bootstrap owner conflict and stale cursor fail without advancing Auth capture', async () => {
    await conn.sql`truncate members.kids_journey_policy, members.kids_journey_preparations, members.kids_journey_revisions cascade`
    await repo.initializeSeed()
    const prep = (await repo.createSeedPreparation())!
    const subject = owner()
    await profile(subject, false)
    await repo.startSeedOwnerCapture(prep.id, subject.userId)
    await refusal(() =>
      repo.appendSeedOwner({
        preparationId: prep.id,
        expectedCursor: null,
        owner: { ...subject, accountId: randomUUID() },
      }),
    )
    expect(
      await repo.appendSeedOwner({
        preparationId: prep.id,
        expectedCursor: randomUUID(),
        owner: subject,
      }),
    ).toBeNull()
    expect((await repo.getPreparation(prep.id))!.authCapture!.cursor).toBeNull()
  })

  test('bootstrap Auth owner qualifies historical XP without a gamification or earned row', async () => {
    await conn.sql`truncate members.kids_journey_policy, members.kids_journey_preparations, members.kids_journey_revisions cascade`
    await repo.initializeSeed()
    const initial = (await repo.createSeedPreparation())!
    const subject = owner(),
      courseId = randomUUID()
    await repo.startSeedOwnerCapture(initial.id, subject.userId)
    expect(
      await repo.appendSeedOwner({
        preparationId: initial.id,
        expectedCursor: null,
        owner: subject,
      }),
    ).not.toBeNull()
    await milestone(subject, courseId, 'course_complete')
    await milestone(subject, courseId, 'course_showcased')
    const sealed = (await repo.sealSeedOwners(
      initial.id,
      (await repo.getPreparation(initial.id))!.authCapture!.cursor,
    ))!
    const captured = await capture(sealed)
    const ready = await baseline(captured)
    expect(ready).toMatchObject({ status: 'ready', processed: 1 })
    expect((await publish(ready))!.version).toBe(1)
    expect((await repo.readSnapshot([subject])).profiles.get(subject.userId)!.earned).toMatchObject(
      { level: 'coder', capabilities: ['studio', 'pinta'] },
    )
    const [profiles] =
      await conn.sql`select count(*)::int as value from members.gamification_profiles`
    expect(profiles!.value).toBe(0)
  })

  test('bootstrap rejects late Gamma or earned owner conflicts without advancing capture', async () => {
    await conn.sql`truncate members.kids_journey_policy, members.kids_journey_preparations, members.kids_journey_revisions cascade`
    await repo.initializeSeed()
    const initial = (await repo.createSeedPreparation())!
    const subject = owner(),
      wrongAccount = randomUUID()
    await repo.startSeedOwnerCapture(initial.id, subject.userId)
    await repo.appendSeedOwner({ preparationId: initial.id, expectedCursor: null, owner: subject })
    await profile({ ...subject, accountId: wrongAccount }, false)
    const sealed = (await repo.sealSeedOwners(
      initial.id,
      (await repo.getPreparation(initial.id))!.authCapture!.cursor,
    ))!
    await refusal(() => repo.advanceCapture(sealed.id, sealed.captureStage, sealed.captureCursor))
    expect((await repo.getPreparation(initial.id))!.captureCursor).toBeNull()
    await conn.sql`delete from members.gamification_profiles where user_id=${subject.userId}`
    await conn.sql`insert into members.kids_journey_earned(user_id,account_id,level,capabilities,policy_version,updated_at)
      values (${subject.userId},${wrongAccount},'noob','[]'::jsonb,0,now())`
    await refusal(() => repo.advanceCapture(sealed.id, sealed.captureStage, sealed.captureCursor))
    expect((await repo.getPreparation(initial.id))!.captureCursor).toBeNull()
  })

  test('course-access union is monotonic across stale writers and rejects expanded without entry', async () => {
    const subject = owner()
    const first = {
      level: 'noob' as const,
      capabilities: [],
      courseAccess: {
        entry: ['iniciante-2d'] as const,
        expanded: ['iniciante-2d'] as const,
        reward: [],
      },
    }
    const second = {
      level: 'noob' as const,
      capabilities: [],
      courseAccess: { entry: [], expanded: [], reward: ['avancado-3d'] as const },
    }
    expect(
      await Promise.all([
        repo.freezeEarned(subject, 1, first),
        repo.freezeEarned(subject, 1, second),
      ]),
    ).toEqual(['frozen', 'frozen'])
    const earned = (await repo.readSnapshot([subject])).profiles.get(subject.userId)!.earned
    expect(earned.courseAccess).toEqual({
      entry: ['iniciante-2d'],
      expanded: ['iniciante-2d'],
      reward: ['avancado-3d'],
    })
    await refusal(() =>
      repo.freezeEarned(subject, 1, {
        ...first,
        courseAccess: { ...first.courseAccess, entry: [] },
      }),
    )
  })

  test('the QA harness refuses reuse while a client is connected', async () => {
    await refusal(() => openKidsJourneyTestDatabase(conn.url))
    expect((await conn.sql`select 1 as alive`)[0]!.alive).toBe(1)
  })

  test('a corrupt published policy is unavailable and never repaired or returned as an empty child journey', async () => {
    await conn.sql`update members.kids_journey_policy set policy='{}'::jsonb where id='kids'`
    await expect(repo.readSnapshot([])).rejects.toBeInstanceOf(KidsJourneyUnavailableError)
    await expect(repo.initializeSeed()).rejects.toBeInstanceOf(KidsJourneyUnavailableError)
    const [row] =
      await conn.sql`select version,policy from members.kids_journey_policy where id='kids'`
    expect(row).toEqual({ version: 1, policy: {} })
  })

  async function milestonePolicy() {
    const ids = Array.from({ length: 14 }, () => randomUUID())
    for (const id of ids)
      await conn.sql`insert into members.courses(id,slug,title,audience,level,track,journey_role,status,created_at,updated_at)
      values (${id},${id},'Extra de marco','kids','primeiros-passos','2d','extra','published',now(),now())`
    const seed = initialKidsJourneyPolicy()
    const outgoing: KidsJourneyPolicy = {
      ...seed,
      steps: seed.steps.map((step, index) => ({
        ...step,
        requirements: [{ kind: 'course', courseId: ids[index]!, milestone: 'complete' }],
      })),
    }
    // Lote FK: a publicação pela equipe saiu; a política com os cursos entra direto no banco.
    await conn.sql`update members.kids_journey_policy set policy=${JSON.stringify(outgoing)}::jsonb, version=2 where id='kids'`
    return { ids }
  }
  function awardMilestone(
    subject: KidsJourneyOwner,
    courseId: string,
    audience: 'kids' | 'adult' = 'kids',
  ) {
    return new DrizzleGamificationRepository(conn.db).award({
      ...subject,
      audience,
      events: [{ sourceType: 'course_complete', sourceId: courseId, amount: 0 }],
      today: '2026-10-18',
      now: new Date('2026-10-18T12:00:00Z'),
      privileged: false,
    })
  }

  test('trilhas por faixa (T7b): o marco do curso grava o XP e não mexe mais na Jornada', async () => {
    const { ids } = await milestonePolicy()
    const subject = owner()
    await profile(subject)
    const before = (await repo.readSnapshot([subject])).profiles.get(subject.userId)!.earned
    const [row] =
      await conn.sql`select level, capabilities, updated_at from members.kids_journey_earned where user_id=${subject.userId}`
    expect((await awardMilestone(subject, ids[0]!)).newEvents).toHaveLength(1)
    // O posto e as capacidades ganhos ficam como estavam (histórico), sem nova gravação, e nenhum
    // curso é concedido pela Jornada.
    const after = (await repo.readSnapshot([subject])).profiles.get(subject.userId)!.earned
    expect(after.level).toBe('noob')
    expect([after.level, after.capabilities]).toEqual([before.level, before.capabilities])
    const [rowAfter] =
      await conn.sql`select level, capabilities, updated_at from members.kids_journey_earned where user_id=${subject.userId}`
    expect(rowAfter).toEqual(row)
    const [grants] =
      await conn.sql`select count(*)::int as count from members.creator_journey_course_grants where user_id=${subject.userId}`
    expect(grants!.count).toBe(0)
    const [event] =
      await conn.sql`select source_career_slot from members.xp_events where user_id=${subject.userId}`
    expect(event!.source_career_slot).toBeNull()
  })

  test('award hook: Adult and filtered live course milestones do not require or recreate Kids policy', async () => {
    const adultId = randomUUID(),
      liveId = randomUUID()
    await conn.sql`insert into members.courses(id,slug,title,audience,modality,created_at,updated_at)
      values (${adultId},${adultId},'Adulto','adult','recorded',now(),now()),
      (${liveId},${liveId},'Oficina','kids','live',now(),now())`
    await conn.sql`delete from members.kids_journey_policy`
    const adult = owner(),
      child = owner()
    expect((await awardMilestone(adult, adultId, 'adult')).newEvents).toHaveLength(1)
    expect((await awardMilestone(child, liveId)).newEvents).toHaveLength(0)
    const [remaining] =
      await conn.sql`select count(*)::int as count from members.kids_journey_policy`
    expect(remaining!.count).toBe(0)
    const [earned] =
      await conn.sql`select count(*)::int as count from members.kids_journey_earned where user_id in (${adult.userId},${child.userId})`
    expect(earned!.count).toBe(0)
  })
})
