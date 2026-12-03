/** PostgreSQL real; os frames Auth deste arquivo são fixtures declaradas, não aceite do transporte. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import { CurrentLearningActorUnavailableError } from '@sistemazero/core/learning-identity/current-actor'
import { and, eq, sql } from 'drizzle-orm'
import { CreationSubjectGenerationConflictError } from '../../src/domain/creations/creation-subject-generation.errors'
import { localDateSaoPaulo } from '../../src/domain/gamification/gamification'
import {
  MissionNotFoundError,
  VacationInvalidError,
} from '../../src/domain/gamification/gamification.errors'
import {
  assignDailyMissions,
  CLUBE_ACCESS_REF,
  MISSIONS_BY_SLUG,
} from '../../src/domain/gamification/missions'
import { LearningStorageUnavailableError } from '../../src/domain/learning/learning-storage.errors'
import { LearningSubjectClassificationRequiredError } from '../../src/domain/learning/learning-subject.errors'
import { DrizzleGamificationRepository } from '../../src/infrastructure/persistence/drizzle/gamification.repository'
import type { DrizzleKidsJourneyRepository } from '../../src/infrastructure/persistence/drizzle/kids-journey.repository'
import { DrizzleNativeOwnGamificationRepository } from '../../src/infrastructure/persistence/drizzle/native-own-gamification.repository'
import {
  accountDeletionFences,
  coinEvents,
  entitlements,
  gamificationProfiles,
  missionClaims,
  xpEvents,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { learnerMaterializationV2Fixture } from '../support/learner-materialization-v2-fixture'
import { learningCreationContextFixture } from '../support/learning-creation-context-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'
import { publishKidsSeedForTest } from './kids-journey-seed-fixture'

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
      journey = await publishKidsSeedForTest(db())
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
    async function grant(owner: string, ref: string) {
      const id = randomUUID(),
        productId = randomUUID()
      await db()
        .insert(entitlements)
        .values({
          id,
          userId: owner,
          productId,
          productKind: 'content',
          accessType: 'community',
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
            accessType: 'community',
            courseRef: ref,
            fulfillment: null,
            resolvedAt: clock().toISOString(),
          },
        })
      return id
    }
    test('B atual/Cnull lê a Jornada e XP de A; adulto de UUID igual não atravessa o namespace', async () => {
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
      expect(await repo().me(s.context())).toMatchObject({
        xp: 10,
        coins: { balance: 0 },
        kidsJourney: { earned: { level: 'noob' } },
      })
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
      await mark(s, mission.goalType)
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
      await mark(s, mission.goalType)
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
  },
)
