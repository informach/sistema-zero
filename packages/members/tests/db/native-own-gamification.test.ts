/** PostgreSQL real; os frames Auth deste arquivo são fixtures declaradas, não aceite do transporte. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import { AccountSessionLearningStorageContextSchema } from '@sistemazero/core/learning-identity'
import { CurrentLearningActorUnavailableError } from '@sistemazero/core/learning-identity/current-actor'
import { and, eq, sql } from 'drizzle-orm'
import type { AuthorizedLearningCourse } from '../../src/application/learning/learning-course-authorization'
import { CreationSubjectGenerationConflictError } from '../../src/domain/creations/creation-subject-generation.errors'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { localDateSaoPaulo } from '../../src/domain/gamification/gamification'
import {
  UnitNotCompletedError,
  VacationInvalidError,
} from '../../src/domain/gamification/gamification.errors'
import {
  assignDailyMissions,
  CLUBE_ACCESS_REF,
  MISSIONS_BY_SLUG,
  missionSourceTypes,
} from '../../src/domain/gamification/missions'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { LearningStorageUnavailableError } from '../../src/domain/learning/learning-storage.errors'
import { LearningSubjectClassificationRequiredError } from '../../src/domain/learning/learning-subject.errors'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import { DrizzleGamificationRepository } from '../../src/infrastructure/persistence/drizzle/gamification.repository'
import { DrizzleKidsJourneyRepository } from '../../src/infrastructure/persistence/drizzle/kids-journey.repository'
import {
  withLearningStorageRead,
  withLearningStorageWrite,
} from '../../src/infrastructure/persistence/drizzle/learning-storage-context'
import { assertNativeLiveCourseRewardOn } from '../../src/infrastructure/persistence/drizzle/native-own-course-reward-license'
import { DrizzleNativeOwnGamificationRepository } from '../../src/infrastructure/persistence/drizzle/native-own-gamification.repository'
import {
  accountDeletionFences,
  coinEvents,
  courses,
  entitlements,
  gamificationProfiles,
  learningLessonSubjects,
  lessonCompletions,
  lessons,
  missionClaims,
  modules,
  xpEvents,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { learnerMaterializationV2Fixture } from '../support/learner-materialization-v2-fixture'
import { learningCreationContextFixture } from '../support/learning-creation-context-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const base = Date.parse('2027-01-10T15:00:00.000Z'),
  clock = () => new Date(base),
  birth = '2026-11-01T12:00:00.123456Z'
const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
describe.skipIf(!accessRightsDatabaseUrl)(
  'G3 próprio: namespace, claim e férias em SQL real',
  () => {
    const courseId = randomUUID(),
      moduleId = randomUUID(),
      lessonId = randomUUID(),
      courseSlug = 'desafio-primeiro-jogo'
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>,
      journey: DrizzleKidsJourneyRepository
    const db = () => database.connection.db,
      repo = (time = clock) =>
        new DrizzleNativeOwnGamificationRepository(db(), time, {
          observeTools() {},
          observeRecordedCourse() {},
        })
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
      journey = new DrizzleKidsJourneyRepository(db())
      await db().insert(courses).values({
        id: courseId,
        slug: courseSlug,
        title: 'Baú QA',
        audience: 'kids',
        status: 'published',
        version: 1,
        createdAt: clock(),
        updatedAt: clock(),
      })
      await db().insert(modules).values({
        id: moduleId,
        courseId,
        title: 'Unidade QA',
        createdAt: clock(),
        updatedAt: clock(),
      })
      await db().insert(lessons).values({
        id: lessonId,
        moduleId,
        courseId,
        slug: 'aula',
        title: 'Aula QA',
        isPublished: true,
        createdAt: clock(),
        updatedAt: clock(),
      })
    }, 60000)
    afterAll(async () => {
      await database?.close()
    }, 20000)
    async function child(
      options: { profileId?: string; creator?: string; payer?: string | null } = {},
    ) {
      const profileId = options.profileId ?? randomUUID(),
        creator = options.creator ?? randomUUID(),
        authorizer = randomUUID(),
        familyId = randomUUID(),
        payer = options.payer ?? null
      await journey.initializeLearnerV2(
        learnerMaterializationV2Fixture({
          creatorAccountSnapshotId: creator,
          learner: {
            profileId,
            admission: 'pending',
            custody: { kind: 'family_account', familyId },
          },
          authProfileCreatedAtUTC6: birth,
          creation: {
            requestId: randomUUID(),
            requestHash: 'a'.repeat(64),
            authorityRef: randomUUID(),
            createdAtUTC6: birth,
          },
        }),
      )
      const context = (time = clock, authBirth = birth) =>
        learningCreationContextFixture({
          kind: 'learner_profile',
          profileId,
          creatorAccountSnapshotId: creator,
          authorizerAccountId: authorizer,
          familyId,
          financialOriginAccountId: payer,
          clock: time,
          authCreatedAtUTC6: authBirth,
        })
      return { profileId, creator, authorizer, payer, context }
    }
    async function mark(
      s: Awaited<ReturnType<typeof child>>,
      sourceType: Parameters<
        DrizzleGamificationRepository['award']
      >[0]['events'][number]['sourceType'] = 'lesson_complete',
    ) {
      await new DrizzleGamificationRepository(db(), clock).awardForSubject(s.context().storage, {
        userId: s.profileId,
        accountId: s.creator,
        audience: 'kids',
        events: [{ sourceType, sourceId: randomUUID(), amount: 10 }],
        now: clock(),
        today: localDateSaoPaulo(clock()),
        privileged: false,
      })
    }
    async function grant(
      owner: string,
      ref: string,
      accessType: 'community' | 'course' = 'community',
    ) {
      const id = randomUUID(),
        productId = randomUUID()
      await db()
        .insert(entitlements)
        .values({
          id,
          userId: owner,
          productId,
          productKind: 'content',
          accessType,
          courseRef: ref,
          sourceKind: 'manual',
          sourceId: `fixture:${id}`,
          idempotencyKey: id,
          grantedAt: clock(),
          expiresAt: null,
          createdAt: clock(),
          updatedAt: clock(),
          snapshot: {
            offerId: id,
            offerSlug: 'fixture',
            productId,
            sku: ref,
            name: 'QA',
            kind: 'content',
            accessType,
            courseRef: ref,
            fulfillment: null,
            resolvedAt: clock().toISOString(),
          },
        })
      return id
    }
    async function chest() {
      const payer = randomUUID(),
        s = await child({ payer }),
        entitlementId = await grant(payer, courseSlug, 'course'),
        course = await new DrizzleCourseRepository(db()).findCourseById(courseId)
      if (!course) throw new Error('Curso QA ausente.')
      await db().insert(learningLessonSubjects).values({
        subjectKind: 'learner_profile',
        subjectId: s.profileId,
        creatorAccountSnapshotId: s.creator,
        lessonId,
        createdAt: clock(),
      })
      const authorized = (context: ReturnType<typeof s.context>): AuthorizedLearningCourse => {
        const storage = AccountSessionLearningStorageContextSchema.parse(context.storage)
        const window = storage.executionWindow
        if (!window) throw new Error('Janela da fixture ausente.')
        // Dublê explícito do port de autorização de curso; licença/consumo/recompensa abaixo são SQL reais.
        return {
          mode: 'study',
          context: storage,
          course,
          access: { accessType: 'course', expiresAt: null },
          period: null,
          commerceAccessSource: {
            entitlementId,
            sourceKind: 'manual',
            sourceId: `fixture:${entitlementId}`,
            subscriptionId: null,
          },
          liveLessonIds: null,
          readReceipt: null,
          window,
          assertCurrent: () => context.assertCurrent(),
        }
      }
      const complete = () =>
        db().insert(lessonCompletions).values({
          id: randomUUID(),
          userId: s.profileId,
          subjectKind: 'learner_profile',
          courseId,
          lessonId,
          completedAt: clock(),
        })
      return { ...s, entitlementId, authorized, complete }
    }
    async function blockedBy(pid: number) {
      const deadline = performance.now() + 1200
      while (performance.now() < deadline) {
        const [row] = await database.connection
          .sql`select pid from pg_stat_activity where datname=current_database() and ${pid}=any(pg_blocking_pids(pid)) limit 1`
        if (row) return Number(row.pid)
        await Bun.sleep(2)
      }
      throw new Error('A espera SQL não foi observada.')
    }
    test('B atual/Cnull lê o XP de A; adulto de UUID igual não atravessa o namespace', async () => {
      const id = randomUUID(),
        s = await child({ profileId: id, creator: id })
      await mark(s)
      await db().insert(gamificationProfiles).values({
        id: randomUUID(),
        userId: id,
        accountId: id,
        audience: 'adult',
        xp: 900,
        coinBalance: 200,
        createdAt: clock(),
        updatedAt: clock(),
      })
      await db().insert(accountDeletionFences).values({ accountId: id, createdAt: clock() })
      const me = await repo().me(s.context())
      expect(me).toMatchObject({ xp: 10, coins: { balance: 0 } })
      // Lote FK: sem o posto da Jornada.
      expect(me).not.toHaveProperty('kidsJourney')
      expect(me).not.toHaveProperty('level')
      const adult = learningCreationContextFixture({
        kind: 'adult_account',
        accountId: id,
        role: 'customer',
        clock,
        authCreatedAtUTC6: birth,
      })
      expect(await failure(repo().me(adult))).toBeInstanceOf(ForbiddenError)
    })
    test('novo admitido tem zero factual sem materializar carteira; legado/geração divergente recusam', async () => {
      const s = await child()
      expect(await repo().me(s.context())).toMatchObject({ xp: 0, coins: { balance: 0 } })
      expect(
        await db()
          .select()
          .from(gamificationProfiles)
          .where(eq(gamificationProfiles.userId, s.profileId)),
      ).toHaveLength(0)
      expect(
        await failure(repo().me(s.context(clock, '2026-11-01T12:00:00.123457Z'))),
      ).toBeInstanceOf(CreationSubjectGenerationConflictError)
      const id = randomUUID(),
        old = learningCreationContextFixture({
          kind: 'adult_account',
          accountId: id,
          role: 'customer',
          clock,
          authCreatedAtUTC6: birth,
        })
      await db().insert(gamificationProfiles).values({
        id: randomUUID(),
        userId: id,
        accountId: id,
        audience: 'adult',
        xp: 12,
        createdAt: clock(),
        updatedAt: clock(),
      })
      expect(await failure(repo().me(old))).toBeInstanceOf(
        LearningSubjectClassificationRequiredError,
      )
    })
    test('férias mantêm validação e origem A; não compram acesso nem trocam a carteira', async () => {
      const s = await child()
      expect(await repo().vacation(s.context(), '2027-01-10', '2027-01-15')).toEqual({
        vacationFrom: '2027-01-10',
        vacationTo: '2027-01-15',
      })
      const [row] = await db()
        .select()
        .from(gamificationProfiles)
        .where(eq(gamificationProfiles.userId, s.profileId))
      expect(row).toMatchObject({ accountId: s.creator, xp: 0, coinBalance: 0 })
      expect(
        await failure(repo().vacation(s.context(), '2027-02-30', '2027-03-01')),
      ).toBeInstanceOf(VacationInvalidError)
      expect(await repo().vacation(s.context(), null, null)).toEqual({
        vacationFrom: null,
        vacationTo: null,
      })
    })
    test('somente licença real de C altera missões gated; A/B e Cnull não substituem origem financeira', async () => {
      const today = localDateSaoPaulo(clock()),
        payer = randomUUID()
      let id = randomUUID(),
        selected = assignDailyMissions(id, today, (ref) => ref === CLUBE_ACCESS_REF).find(
          (item) => item.requiresAccess === CLUBE_ACCESS_REF,
        )
      for (let i = 0; !selected && i < 100; i++) {
        id = randomUUID()
        selected = assignDailyMissions(id, today, (ref) => ref === CLUBE_ACCESS_REF).find(
          (item) => item.requiresAccess === CLUBE_ACCESS_REF,
        )
      }
      if (!selected) throw new Error('Não encontrou atribuição gated para fixture.')
      const s = await child({ profileId: id, payer })
      await grant(s.creator, CLUBE_ACCESS_REF)
      await grant(s.authorizer, CLUBE_ACCESS_REF)
      expect(
        (await repo().missions(s.context(), true)).daily.some(
          (item) => item.slug === selected.slug,
        ),
      ).toBe(false)
      await grant(payer, CLUBE_ACCESS_REF)
      expect(
        (await repo().missions(s.context(), true)).daily.some(
          (item) => item.slug === selected.slug,
        ),
      ).toBe(true)
      const none = await child({ profileId: randomUUID(), payer: null })
      await grant(none.creator, CLUBE_ACCESS_REF)
      await grant(none.authorizer, CLUBE_ACCESS_REF)
      const view = await repo().missions(none.context(), true)
      expect(
        [...view.daily, ...view.weekly, ...view.monthly].every(
          (item) => MISSIONS_BY_SLUG.get(item.slug)?.requiresAccess !== CLUBE_ACCESS_REF,
        ),
      ).toBe(true)
    })
    test('claim concorrente paga XP/moedas uma vez e conserva o prêmio com mesmo período', async () => {
      const s = await child(),
        today = localDateSaoPaulo(clock()),
        mission = assignDailyMissions(s.profileId, today, () => false).find(
          (item) => !item.requiresAccess && item.target === 1,
        )
      if (!mission) throw new Error('Missão universal esperada.')
      await mark(s, missionSourceTypes(mission.goalType)[0])
      const result = await Promise.all([
        repo().claimMission(s.context(), true, mission.slug),
        repo().claimMission(s.context(), true, mission.slug),
      ])
      expect(result.filter((item) => item.claimed)).toHaveLength(1)
      const [profile] = await db()
        .select()
        .from(gamificationProfiles)
        .where(
          and(
            eq(gamificationProfiles.userId, s.profileId),
            eq(gamificationProfiles.audience, 'kids'),
          ),
        )
      expect(profile).toMatchObject({
        accountId: s.creator,
        xp: 10 + mission.rewardXp,
        coinBalance: mission.rewardCoins,
      })
      expect(
        await db().select().from(missionClaims).where(eq(missionClaims.userId, s.profileId)),
      ).toHaveLength(1)
      expect((await repo().claimMission(s.context(), true, mission.slug)).claimed).toBe(false)
    })
    test('falha entre claim e prêmio reverte claim, XP, moedas e carteira; retry posterior paga uma vez', async () => {
      const s = await child(),
        today = localDateSaoPaulo(clock()),
        mission = assignDailyMissions(s.profileId, today, () => false).find(
          (item) => !item.requiresAccess && item.target === 1,
        )
      if (!mission) throw new Error('Missão universal esperada.')
      await mark(s, missionSourceTypes(mission.goalType)[0])
      await database.connection
        .sql`create function members.reject_g3_reward() returns trigger language plpgsql as $$ begin if new.source_type='mission_reward' then raise exception 'g3_reward_fault'; end if; return new; end $$`
      await database.connection
        .sql`create trigger reject_g3_reward before insert on members.xp_events for each row execute function members.reject_g3_reward()`
      try {
        expect(await failure(repo().claimMission(s.context(), true, mission.slug))).toBeInstanceOf(
          LearningStorageUnavailableError,
        )
        expect(
          await db().select().from(missionClaims).where(eq(missionClaims.userId, s.profileId)),
        ).toHaveLength(0)
        expect(
          await db().select().from(coinEvents).where(eq(coinEvents.userId, s.profileId)),
        ).toHaveLength(0)
        expect(
          (
            await db()
              .select()
              .from(gamificationProfiles)
              .where(eq(gamificationProfiles.userId, s.profileId))
          )[0]?.xp,
        ).toBe(10)
      } finally {
        await database.connection.sql`drop trigger reject_g3_reward on members.xp_events`
        await database.connection.sql`drop function members.reject_g3_reward()`
      }
      expect((await repo().claimMission(s.context(), true, mission.slug)).claimed).toBe(true)
    })
    test('baú usa progresso qualificado e curso real de C; duas abas pagam uma única vez', async () => {
      const s = await chest(),
        ctx = s.context()
      expect(await failure(repo().unitChest(ctx, s.authorized(ctx), moduleId))).toBeInstanceOf(
        UnitNotCompletedError,
      )
      await s.complete()
      const a = s.context(),
        b = s.context(),
        result = await Promise.all([
          repo().unitChest(a, s.authorized(a), moduleId),
          repo().unitChest(b, s.authorized(b), moduleId),
        ])
      expect(result.filter((value) => (value?.xpAwarded ?? 0) > 0)).toHaveLength(1)
      const [profile] = await db()
        .select()
        .from(gamificationProfiles)
        .where(
          and(
            eq(gamificationProfiles.userId, s.profileId),
            eq(gamificationProfiles.audience, 'kids'),
          ),
        )
      expect(profile?.accountId).toBe(s.creator)
      expect(
        await db()
          .select()
          .from(xpEvents)
          .where(and(eq(xpEvents.userId, s.profileId), eq(xpEvents.sourceType, 'unit_complete'))),
      ).toHaveLength(1)
      const replay = s.context()
      expect((await repo().unitChest(replay, s.authorized(replay), moduleId))?.xpAwarded).toBe(0)
    })
    test('baú da trilha: reabrir depois dos módulos não duplica XP ou moedas, mesmo em duas abas', async () => {
      const s = await chest()
      await s.complete()
      const current = s.context()
      const paid = await repo().courseChest(current, s.authorized(current))
      expect(paid?.xpAwarded).toBeGreaterThan(0)
      const again = s.context()
      expect((await repo().courseChest(again, s.authorized(again)))?.xpAwarded).toBe(0)
      for (const prize of [
        { xp: 0, coins: 0 },
        { xp: 60, coins: 35 },
      ]) {
        const unit = randomUUID()
        const open = () => repo().trackChest(s.context(), unit, prize)
        const rewards = await Promise.all([open(), open()])
        expect(rewards.reduce((sum, r) => sum + r.xpAwarded, 0)).toBe(prize.xp)
        expect(rewards.reduce((sum, r) => sum + r.coinsAwarded, 0)).toBe(prize.coins)
        expect((await open()).xpAwarded).toBe(0)
        expect(
          await db()
            .select()
            .from(xpEvents)
            .where(
              and(
                eq(xpEvents.userId, s.profileId),
                eq(xpEvents.sourceType, 'track_chest'),
                eq(xpEvents.sourceId, unit),
              ),
            ),
        ).toHaveLength(1)
      }
    })
    test('falha no prêmio do baú reverte ledger/carteira; retry não perde nem duplica recompensa', async () => {
      const s = await chest()
      await s.complete()
      await database.connection
        .sql`create function members.reject_g3_chest() returns trigger language plpgsql as $$ begin if new.source_type='unit_complete' then raise exception 'g3_chest_fault'; end if; return new; end $$`
      await database.connection
        .sql`create trigger reject_g3_chest before insert on members.xp_events for each row execute function members.reject_g3_chest()`
      try {
        const context = s.context()
        expect(
          await failure(repo().unitChest(context, s.authorized(context), moduleId)),
        ).toBeInstanceOf(LearningStorageUnavailableError)
        expect(
          await db().select().from(xpEvents).where(eq(xpEvents.userId, s.profileId)),
        ).toHaveLength(0)
        expect(
          await db()
            .select()
            .from(gamificationProfiles)
            .where(eq(gamificationProfiles.userId, s.profileId)),
        ).toHaveLength(0)
      } finally {
        await database.connection.sql`drop trigger reject_g3_chest on members.xp_events`
        await database.connection.sql`drop function members.reject_g3_chest()`
      }
      const context = s.context()
      expect(
        (await repo().unitChest(context, s.authorized(context), moduleId))?.xpAwarded,
      ).toBeGreaterThan(0)
    })
    test('licença revogada primeiro impede baú mesmo após fonte anterior permitir o curso', async () => {
      const s = await chest()
      await s.complete()
      const ready = Promise.withResolvers<number>(),
        release = Promise.withResolvers<void>(),
        holder = db().transaction(async (tx) => {
          const [pid] = await tx.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`)
          await tx
            .update(entitlements)
            .set({ status: 'revoked', revokedAt: clock(), version: 2, updatedAt: clock() })
            .where(eq(entitlements.id, s.entitlementId))
          if (!pid) throw new Error('PID ausente.')
          ready.resolve(pid.pid)
          await release.promise
        })
      let action: Promise<unknown> | undefined
      try {
        const pid = await ready.promise,
          context = s.context()
        action = failure(repo().unitChest(context, s.authorized(context), moduleId))
        await blockedBy(pid)
        release.resolve()
        await holder
        expect(await action).toBeInstanceOf(AccessDeniedError)
        expect(
          await db().select().from(xpEvents).where(eq(xpEvents.userId, s.profileId)),
        ).toHaveLength(0)
      } finally {
        release.resolve()
        await Promise.allSettled([holder, ...(action ? [action] : [])])
      }
    })
    test('baú primeiro conserva SHARE da matrícula até commit; revogação espera sem prêmio extra', async () => {
      const s = await chest()
      await s.complete()
      const key = `g3-chest:${s.profileId}`,
        ready = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>()
      await database.connection.sql.unsafe(
        `create function members.wait_g3_chest() returns trigger language plpgsql as $$ begin if new.user_id='${s.profileId}'::uuid and new.source_type='unit_complete' then perform pg_advisory_xact_lock(hashtextextended('${key}',0)); end if; return new; end $$`,
      )
      await database.connection
        .sql`create trigger wait_g3_chest after insert on members.xp_events for each row execute function members.wait_g3_chest()`
      let blocker = 0,
        action: Promise<unknown> | undefined,
        revoke: Promise<unknown> | undefined
      const holder = db().transaction(async (tx) => {
        const [pid] = await tx.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`)
        if (!pid) throw new Error('PID ausente.')
        blocker = pid.pid
        await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${key},0))`)
        ready.resolve()
        await release.promise
      })
      try {
        await ready.promise
        const context = s.context()
        action = repo().unitChest(context, s.authorized(context), moduleId)
        const writer = await blockedBy(blocker)
        revoke = db().transaction(async (tx) => {
          await tx
            .update(entitlements)
            .set({ status: 'revoked', revokedAt: clock(), version: 2, updatedAt: clock() })
            .where(eq(entitlements.id, s.entitlementId))
        })
        await blockedBy(writer)
        release.resolve()
        await holder
        await action
        await revoke
        expect(
          await db()
            .select()
            .from(xpEvents)
            .where(and(eq(xpEvents.userId, s.profileId), eq(xpEvents.sourceType, 'unit_complete'))),
        ).toHaveLength(1)
        const fresh = s.context()
        expect(
          await failure(repo().unitChest(fresh, s.authorized(fresh), moduleId)),
        ).toBeInstanceOf(AccessDeniedError)
      } finally {
        release.resolve()
        await Promise.allSettled([holder, ...(action ? [action] : []), ...(revoke ? [revoke] : [])])
        await database.connection.sql`drop trigger wait_g3_chest on members.xp_events`
        await database.connection.sql`drop function members.wait_g3_chest()`
      }
    })
    test('SQL do prêmio recebe o prazo comprado de C, menor que os dois segundos Auth', async () => {
      const s = await chest()
      await s.complete()
      await db()
        .update(entitlements)
        .set({ expiresAt: new Date(base + 1000) })
        .where(eq(entitlements.id, s.entitlementId))
      await database.connection
        .sql`create function members.assert_g3_commercial_budget() returns trigger language plpgsql as $$ begin
        if new.source_type='unit_complete' and extract(epoch from current_setting('statement_timeout')::interval)*1000 > 1000 then
          raise exception 'g3_commercial_budget_not_clipped'; end if; return new; end $$`
      await database.connection
        .sql`create trigger assert_g3_commercial_budget before insert on members.xp_events for each row execute function members.assert_g3_commercial_budget()`
      try {
        const context = s.context()
        expect((await repo().unitChest(context, s.authorized(context), moduleId))?.xpAwarded).toBe(
          25,
        )
      } finally {
        await database.connection.sql`drop trigger assert_g3_commercial_budget on members.xp_events`
        await database.connection.sql`drop function members.assert_g3_commercial_budget()`
      }
    })
    test('budget reduzido não reabre em chamadas maiores/omitidas; leitura conserva o menor prazo', async () => {
      const s = await child()
      await withLearningStorageRead(
        db(),
        s.context().storage,
        clock,
        async (tx, _identity, budget) => {
          let previous = 1000
          for (const limit of [base + 1000, base + 1500, undefined]) {
            await budget(limit === undefined ? undefined : new Date(limit).toISOString())
            const [row] = await tx.execute<{ timeoutMs: number }>(
              sql`select (extract(epoch from current_setting('statement_timeout')::interval)*1000)::integer as "timeoutMs"`,
            )
            // O relógio físico já consumiu parte do prazo, mesmo com o civil parado.
            const remaining = row?.timeoutMs ?? 0
            expect(remaining).toBeGreaterThan(0)
            expect(remaining).toBeLessThanOrEqual(previous)
            previous = remaining
          }
        },
      )
    })
    test('finalguard da TX respeita prazo reduzido mesmo sem outra chamada budget e reverte INSERT', async () => {
      const s = await child(),
        time = { value: base },
        timed = () => new Date(time.value),
        context = s.context(timed)
      const error = await failure(
        withLearningStorageWrite(
          db(),
          context.storage,
          timed,
          async (tx, _identity, _at, budget) => {
            await budget(new Date(base + 500).toISOString())
            await tx.insert(gamificationProfiles).values({
              id: randomUUID(),
              userId: s.profileId,
              accountId: s.creator,
              audience: 'kids',
              xp: 0,
              createdAt: clock(),
              updatedAt: clock(),
            })
            time.value += 600
          },
        ),
      )
      expect(error).toBeInstanceOf(LearningIdentityUnavailableError)
      expect(
        await db()
          .select()
          .from(gamificationProfiles)
          .where(eq(gamificationProfiles.userId, s.profileId)),
      ).toHaveLength(0)
    })
    test('prazo inválido envenena budget e não é tratado como ausência de limite', async () => {
      const s = await child()
      const error = await failure(
        withLearningStorageRead(
          db(),
          s.context().storage,
          clock,
          async (_tx, _identity, budget) => {
            expect(await failure(budget('2027-99-90'))).toBeInstanceOf(
              LearningIdentityUnavailableError,
            )
            expect(await failure(budget())).toBeInstanceOf(LearningIdentityUnavailableError)
          },
        ),
      )
      expect(error).toBeInstanceOf(LearningIdentityUnavailableError)
    })
    test('licença live exige fonte positiva E vaga real de P; Cnull não substitui a vaga por A ou B', async () => {
      const s = await child(),
        liveCourse = randomUUID(),
        liveModule = randomUUID(),
        liveLesson = randomUUID(),
        cohort = randomUUID(),
        program = randomUUID(),
        session = randomUUID(),
        enrollment = randomUUID(),
        seat = randomUUID(),
        source = randomUUID(),
        grantId = randomUUID()
      await db()
        .insert(courses)
        .values({
          id: liveCourse,
          slug: `live-${liveCourse}`,
          title: 'Ao vivo QA',
          audience: 'kids',
          modality: 'live',
          journeyRole: 'reward',
          status: 'published',
          createdAt: clock(),
          updatedAt: clock(),
        })
      await db().insert(modules).values({
        id: liveModule,
        courseId: liveCourse,
        title: 'Unidade live',
        createdAt: clock(),
        updatedAt: clock(),
      })
      await db().insert(lessons).values({
        id: liveLesson,
        moduleId: liveModule,
        courseId: liveCourse,
        slug: 'encontro',
        title: 'Encontro',
        isPublished: true,
        createdAt: clock(),
        updatedAt: clock(),
      })
      // Linhas factuais SQL explícitas do ramo; não qualificam operação comercial/produção das oficinas.
      await database.connection
        .sql`insert into members.live_programs(id,document) values(${program},${JSON.stringify({ id: program })}::jsonb)`
      await database.connection
        .sql`insert into members.live_cohorts(id,program_id,document) values(${cohort},${program},${JSON.stringify({ id: cohort, courseId: liveCourse, status: 'open' })}::jsonb)`
      await database.connection
        .sql`insert into members.live_sessions(id,cohort_id,document) values(${session},${cohort},${JSON.stringify({ id: session, cohortId: cohort, lessonId: liveLesson })}::jsonb)`
      await database.connection
        .sql`insert into members.live_enrollments(id,cohort_id,account_id,learner_id,status,document) values(${enrollment},${cohort},${s.creator},${s.profileId},'active',${JSON.stringify({ id: enrollment })}::jsonb)`
      await database.connection
        .sql`insert into members.live_access_grants(id,enrollment_id,session_id,starts_at,ends_at) values(${seat},${enrollment},${session},${new Date(base - 1000).toISOString()},${new Date(base + 86400000).toISOString()})`
      const check = () =>
        db().transaction((tx) =>
          assertNativeLiveCourseRewardOn(tx, s.context(), liveCourse, [liveLesson], async () => {}),
        )
      expect(await failure(check())).toBeInstanceOf(AccessDeniedError)
      await database.connection
        .sql`insert into members.access_grant_sources(kind,id,version,state,beneficiary_kind,beneficiary_id,updated_at) values('manual',${source},1,'confirmed','profile',${s.profileId},${clock().toISOString()})`
      await database.connection
        .sql`insert into members.access_grants(id,source_kind,source_id,source_version,beneficiary_kind,beneficiary_id,resource,actions,starts_at,ends_at,policy_version,status) values(${grantId},'manual',${source},1,'profile',${s.profileId},${JSON.stringify({ kind: 'course', courseId: liveCourse })}::jsonb,'["read"]'::jsonb,${new Date(base - 1000).toISOString()},${new Date(base + 86400000).toISOString()},'qa','active')`
      expect(await check()).toBeUndefined()
      await database.connection
        .sql`update members.live_access_grants set revoked_at=${clock().toISOString()} where id=${seat}`
      expect(await failure(check())).toBeInstanceOf(AccessDeniedError)
    })
    test('férias adultas não ressuscitam após cerca terminal; criança de UUID igual conserva o próprio namespace', async () => {
      const id = randomUUID(),
        s = await child({ profileId: id, creator: id }),
        adult = () =>
          learningCreationContextFixture({
            kind: 'adult_account',
            accountId: id,
            role: 'customer',
            clock,
            authCreatedAtUTC6: birth,
          })
      await db().insert(accountDeletionFences).values({ accountId: id, createdAt: clock() })
      expect(await failure(repo().vacation(adult(), '2027-01-10', '2027-01-12'))).toBeInstanceOf(
        ForbiddenError,
      )
      await repo().vacation(s.context(), '2027-01-10', '2027-01-12')
      const rows = await db()
        .select()
        .from(gamificationProfiles)
        .where(eq(gamificationProfiles.userId, id))
      expect(rows).toHaveLength(1)
      expect(rows[0]?.audience).toBe('kids')
    })
    test('prazo original expira após INSERT observado de férias e reverte o upsert', async () => {
      const s = await child(),
        time = { value: base },
        timed = () => new Date(time.value),
        key = `g3-vacation:${s.profileId}`,
        ready = Promise.withResolvers<number>(),
        release = Promise.withResolvers<void>()
      await database.connection.sql.unsafe(
        `create function members.wait_g3_vacation() returns trigger language plpgsql as $$ begin if new.user_id='${s.profileId}'::uuid then perform pg_advisory_xact_lock(hashtextextended('${key}',0)); end if; return new; end $$`,
      )
      await database.connection
        .sql`create trigger wait_g3_vacation after insert on members.gamification_profiles for each row execute function members.wait_g3_vacation()`
      const holder = db().transaction(async (tx) => {
        const [pid] = await tx.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`)
        if (!pid) throw new Error('PID ausente.')
        await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${key},0))`)
        ready.resolve(pid.pid)
        await release.promise
      })
      let action: Promise<unknown> | undefined
      try {
        const pid = await ready.promise
        action = failure(repo(timed).vacation(s.context(timed), '2027-01-10', '2027-01-12'))
        await blockedBy(pid)
        time.value += 2100
        release.resolve()
        await holder
        expect(await action).toBeInstanceOf(CurrentLearningActorUnavailableError)
        expect(
          await db()
            .select()
            .from(gamificationProfiles)
            .where(eq(gamificationProfiles.userId, s.profileId)),
        ).toHaveLength(0)
      } finally {
        release.resolve()
        await Promise.allSettled([holder, ...(action ? [action] : [])])
        await database.connection
          .sql`drop trigger wait_g3_vacation on members.gamification_profiles`
        await database.connection.sql`drop function members.wait_g3_vacation()`
      }
    })
  },
)
