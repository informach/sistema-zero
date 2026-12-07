import {
  type BandCelebrationView,
  TRACK_REWARD_CELEBRATION_DAYS,
  type TrackRewardView,
} from '@sistemazero/core/age-bands'
import { isParentsCourse } from '@sistemazero/core/course/learner'
import { isTeamRole } from '@sistemazero/core/identity'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { and, desc, eq, gte, inArray, sql } from 'drizzle-orm'
import type { AccessShadowService } from '../../../application/access-rights/access-shadow.service'
import { AdultJourneyService } from '../../../application/adult-journey/adult-journey.service'
import { RealizadorToolGate } from '../../../application/creator-tools/adult-tool-gate'
import { claimAssignedMissionReward } from '../../../application/gamification/claim-mission-reward'
import { GetGamificationService } from '../../../application/gamification/get-gamification.service'
import { readMissionShelf } from '../../../application/gamification/mission-shelf'
import type { NativeOwnGamificationStore } from '../../../application/gamification/native-own-gamification.service'
import { SetVacationService } from '../../../application/gamification/set-vacation.service'
import { KidsJourneyQueryService } from '../../../application/kids-journey/kids-journey-query.service'
import type { AuthorizedLearningCourse } from '../../../application/learning/learning-course-authorization'
import { toGamificationDeltaView } from '../../../application/mappers/views'
import { ContentNotFoundError } from '../../../domain/course/course.errors'
import type { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import { localDateSaoPaulo } from '../../../domain/gamification/gamification'
import {
  MissionNotFoundError,
  UnitNotCompletedError,
} from '../../../domain/gamification/gamification.errors'
import { unitChestEvents } from '../../../domain/gamification/learning-awards'
import { MISSIONS_BY_SLUG } from '../../../domain/gamification/missions'
import { NativeOwnGamificationUnavailableError } from '../../../domain/gamification/native-own-gamification.errors'
import {
  bandCelebrationDecision,
  bandCelebrationView,
  bandGiftSourceId,
} from '../../../domain/learner-band/band-celebration'
import { courseEnrollments } from '../../../domain/learning/course-enrollment'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import { DrizzleAdultJourneyRepository } from './adult-journey.repository'
import { DrizzleCourseRepository } from './course.repository'
import { qualifyCreationSubjectGeneration } from './creation-subject-generation'
import type { Database } from './db'
import { readActiveEntitlementsForReservation } from './entitlement.repository'
import {
  claimMissionInTransaction,
  DrizzleGamificationRepository,
  grantBandGiftOn,
  setVacationOn,
} from './gamification.repository'
import { readKidsJourneySnapshot } from './kids-journey.repository'
import { learnerBandSnapshots } from './learner-band.schema'
import { awardLearningEvents } from './learning-award'
import { readQualifiedLearningCourseProgress } from './learning-course-progress.reader'
import {
  type LearningStorageSqlBudget,
  withLearningStorageRead,
  withLearningStorageWrite,
} from './learning-storage-context'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
import { readMasteryJourneyFacts } from './mastery-journey-facts'
import {
  assertNativeLiveCourseRewardOn,
  assertNativeRecordedCourseRewardOn,
} from './native-own-course-reward-license'
import { readNativeOwnMissionFacts } from './native-own-mission-facts'
import { readParentControls } from './parent-controls.repository'
import { withPrivateLearningStorage } from './private-learning-storage'
import { courses, xpEvents } from './schema'
import { requireSubjectDomainOriginOn } from './subject-domain-origin'
import { DrizzleToolAccessRepository } from './tool-access.repository'
import { trackCompletionReconcile } from './track-rewards.reader'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Trilhas por faixa (G2): os prêmios de trilha dos últimos dias (o ledger), do mais novo. */
async function recentTrackRewards(
  tx: Tx,
  userId: string,
  audience: 'kids' | 'adult',
  context: LearningCreationContext,
  budget: LearningStorageSqlBudget,
): Promise<TrackRewardView[]> {
  const since = new Date(context.assertCurrent() - TRACK_REWARD_CELEBRATION_DAYS * 86_400_000)
  await budget()
  const rows = await tx
    .select({
      sourceType: xpEvents.sourceType,
      sourceId: xpEvents.sourceId,
      amount: xpEvents.amount,
      createdAt: xpEvents.createdAt,
    })
    .from(xpEvents)
    .where(
      and(
        eq(xpEvents.userId, userId),
        eq(xpEvents.audience, audience),
        inArray(xpEvents.sourceType, ['track_complete', 'challenge_bonus']),
        gte(xpEvents.createdAt, since),
      ),
    )
    .orderBy(desc(xpEvents.createdAt))
    .limit(20)
  return rows.map((row) => ({
    kind:
      row.sourceType === 'track_complete' ? ('track_complete' as const) : ('challenge' as const),
    id: row.sourceId,
    xp: row.amount,
    at: row.createdAt.toISOString(),
  }))
}

/** A faixa do retrato e a última celebração (G2): o que decide se há faixa nova. */
function readBandCelebration(db: Pick<Database, 'select'>, profileId: string) {
  return db
    .select({
      band: learnerBandSnapshots.band,
      source: learnerBandSnapshots.source,
      celebrated: learnerBandSnapshots.celebratedBand,
      celebratedBand: learnerBandSnapshots.celebratedBand,
      celebratedSource: learnerBandSnapshots.celebratedSource,
      celebratedAt: learnerBandSnapshots.celebratedAt,
    })
    .from(learnerBandSnapshots)
    .where(eq(learnerBandSnapshots.profileId, profileId))
    .limit(1)
}

/** Mesmos ledgers, regras e Jornada. O contexto factual protege cada operação, sem conta substituta. */
export class DrizzleNativeOwnGamificationRepository implements NativeOwnGamificationStore {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    private readonly shadow: Pick<AccessShadowService, 'observeTools' | 'observeRecordedCourse'>,
  ) {}

  private async qualify(
    tx: Tx,
    context: LearningCreationContext,
    write: boolean,
    budget: LearningStorageSqlBudget,
  ) {
    const owner = learningSubjectCoordinates(context.identity),
      audience = learningAudience(context.identity.kind)
    await budget()
    const [row] = await tx.execute<{
      historical: boolean
      divergent: boolean
      anchored: boolean
      orphaned: boolean
    }>(sql`
      with own_profile as (select account_id from members.gamification_profiles where user_id=${owner.userId}::uuid and audience=${audience}),
      own_events as (select 1 from members.xp_events where user_id=${owner.userId}::uuid and audience=${audience}
        union all select 1 from members.coin_events where user_id=${owner.userId}::uuid and audience=${audience}
        union all select 1 from members.mission_claims where user_id=${owner.userId}::uuid and audience=${audience}
        union all select 1 from members.user_badges where user_id=${owner.userId}::uuid and audience=${audience}),
      pedagogical as (select account_id from members.creator_journey_course_grants where user_id=${owner.userId}::uuid and audience=${audience}
        union all select account_id from members.mastery_submissions where user_id=${owner.userId}::uuid and audience=${audience}
        union all select account_id from members.mastery_awards where user_id=${owner.userId}::uuid and audience=${audience})
      select (exists(select 1 from own_profile) or exists(select 1 from own_events)
        or exists(select 1 from pedagogical)
        or (${audience}='kids' and exists(select 1 from members.kids_journey_earned where user_id=${owner.userId}::uuid))
        or (${audience}='adult' and (exists(select 1 from members.adult_journey_grants where user_id=${owner.userId}::uuid)
          or exists(select 1 from members.adult_journey_reached where user_id=${owner.userId}::uuid)))) as historical,
        (exists(select 1 from own_profile where account_id is distinct from ${owner.accountId}::uuid)
          or exists(select 1 from pedagogical where account_id is distinct from ${owner.accountId}::uuid)
          or (${audience}='kids' and exists(select 1 from members.kids_journey_earned where user_id=${owner.userId}::uuid and account_id is distinct from ${owner.accountId}::uuid))) as divergent,
        exists(select 1 from members.creation_subject_generations where subject_kind=${context.identity.kind} and subject_id=${owner.userId}::uuid) as anchored,
        (exists(select 1 from own_events) and not exists(select 1 from own_profile)) as orphaned`)
    if (!row || row.divergent || row.orphaned || (row.historical && !row.anchored))
      throw new LearningSubjectClassificationRequiredError()
    const reviewed = await qualifyCreationSubjectGeneration(
      tx,
      context,
      write,
      budget,
      'gamification',
    )
    if (reviewed) await requireSubjectDomainOriginOn(tx, context, 'curriculum', budget)
  }
  private async run<T>(
    context: LearningCreationContext,
    write: boolean,
    action: (tx: Tx, budget: LearningStorageSqlBudget) => Promise<T>,
  ): Promise<T> {
    context.assertCurrent()
    const work = async (tx: Tx, budget: LearningStorageSqlBudget) => {
      const beforeSql = async () => {
        context.assertCurrent()
        await budget(context.validUntil)
        context.assertCurrent()
      }
      if (write) {
        await beforeSql()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`gamification:${learningSubjectCoordinates(context.identity).userId}`},0))`,
        )
        // Mesma ordem da publicação: fonte XP antes de qualquer row lock da política.
        await beforeSql()
        await tx.execute(sql`lock table members.xp_events in row exclusive mode`)
      }
      await this.qualify(tx, context, write, beforeSql)
      const result = await action(tx, beforeSql)
      context.assertCurrent()
      return result
    }
    const result = await withPrivateLearningStorage(() =>
      write
        ? withLearningStorageWrite(
            this.db,
            context.storage,
            this.clock,
            (tx, _identity, _at, budget) => work(tx, budget),
          )
        : withLearningStorageRead(this.db, context.storage, this.clock, (tx, _identity, budget) =>
            work(tx, budget),
          ),
    )
    context.assertCurrent()
    return result
  }
  private journeys(tx: Tx, context: LearningCreationContext, budget: LearningStorageSqlBudget) {
    const clock = () => new Date(context.assertCurrent()),
      catalogue = new DrizzleCourseRepository(tx, budget)
    return {
      kids: new KidsJourneyQueryService({
        readSnapshot: (owners) => readKidsJourneySnapshot(tx, owners, budget),
      }),
      adult: new AdultJourneyService(
        new DrizzleAdultJourneyRepository(tx, budget),
        catalogue,
        clock,
        new RealizadorToolGate(new DrizzleToolAccessRepository(tx)),
        async (owner) => {
          const facts = (await readMasteryJourneyFacts(tx, [owner], budget)).get(owner.userId)
          if (!facts) throw new NativeOwnGamificationUnavailableError()
          return facts
        },
      ),
    }
  }
  me(context: LearningCreationContext, presentation?: 'kids' | 'adult') {
    // A leitura adulta já congela conquistas/piso; conserva essa operação na mesma TX qualificada.
    return this.run(context, context.identity.kind === 'adult_account', async (tx, budget) => {
      const owner = learningSubjectCoordinates(context.identity),
        audience = learningAudience(context.identity.kind),
        repo = new DrizzleGamificationRepository(tx, this.clock, budget),
        journeys = this.journeys(tx, context, budget),
        revision =
          audience === 'kids' ? await repo.getStudioUnlockRevision(owner.userId, audience) : null,
        reader = new GetGamificationService(
          {
            getProfile: repo.getProfile.bind(repo),
            listBadges: repo.listBadges.bind(repo),
            listQualifyingJourneySlots: repo.listQualifyingJourneySlots.bind(repo),
            getStudioUnlockRevision: async () => revision ?? '',
            getRanking: async () => {
              throw new NativeOwnGamificationUnavailableError()
            },
            hasActiveAudienceAccess: async () => {
              throw new NativeOwnGamificationUnavailableError()
            },
          },
          () => new Date(context.assertCurrent()),
          journeys.kids,
          undefined,
          journeys.adult,
          {
            forChild: async (id) => {
              if (context.identity.kind !== 'learner_profile' || id !== owner.userId)
                throw new NativeOwnGamificationUnavailableError()
              await budget()
              return (await readParentControls(tx, id)) ?? DEFAULT_PARENT_CONTROLS
            },
          },
        )
      const result = {
        ...(await reader.execute(owner.userId, owner.accountId, {
          audience,
          privileged: context.identity.kind === 'adult_account' && isTeamRole(context.currentRole),
        })),
        trackRewards: await recentTrackRewards(tx, owner.userId, audience, context, budget),
      }
      if (
        presentation === 'kids' &&
        context.identity.kind === 'adult_account' &&
        isTeamRole(context.currentRole)
      )
        return { ...result, kidsPreview: await journeys.kids.staffPreview() }
      return result
    })
  }
  /**
   * Trilhas por faixa (G2): a faixa nova. Lê o retrato sem transação; só quando a faixa passou da
   * última celebrada abre a escrita qualificada (o lock do award e o retrato travado), decide de
   * novo, grava a celebração e dá o presente (aniversário). Duas leituras ao mesmo tempo dão um
   * presente só (o retrato travado e o ledger).
   */
  async celebrateBand(
    context: LearningCreationContext,
  ): Promise<{ view: BandCelebrationView | null; coinsGranted: number }> {
    if (context.identity.kind !== 'learner_profile') return { view: null, coinsGranted: 0 }
    const owner = learningSubjectCoordinates(context.identity)
    context.assertCurrent()
    const [current] = await readBandCelebration(this.db, owner.userId)
    if (!current) return { view: null, coinsGranted: 0 }
    if (bandCelebrationDecision(current).kind === 'none')
      return { view: bandCelebrationView(current), coinsGranted: 0 }
    // A celebração é enriquecimento do `/me` e idempotente (o retrato travado e o ledger): se a
    // escrita falhar (lock ocupado, janela curta), a leitura segue com a celebração anterior e a
    // próxima leitura tenta de novo. A identidade vencida continua derrubando o `/me` depois.
    return this.recordCelebration(context, owner).catch(() => ({
      view: bandCelebrationView(current),
      coinsGranted: 0,
    }))
  }

  private recordCelebration(
    context: LearningCreationContext,
    owner: ReturnType<typeof learningSubjectCoordinates>,
  ): Promise<{ view: BandCelebrationView | null; coinsGranted: number }> {
    return this.run(context, true, async (tx, budget) => {
      await budget()
      const [locked] = await readBandCelebration(tx, owner.userId).for('update')
      if (!locked) return { view: null, coinsGranted: 0 }
      const decision = bandCelebrationDecision(locked)
      if (decision.kind === 'none') return { view: bandCelebrationView(locked), coinsGranted: 0 }
      const at = new Date(context.assertCurrent())
      await budget()
      await tx
        .update(learnerBandSnapshots)
        .set({
          celebratedBand: decision.band,
          celebratedSource: decision.source,
          celebratedAt: at,
        })
        .where(eq(learnerBandSnapshots.profileId, owner.userId))
      const coinsGranted =
        decision.coins > 0 && owner.accountId
          ? await grantBandGiftOn(
              tx,
              {
                userId: owner.userId,
                accountId: owner.accountId,
                sourceId: bandGiftSourceId(decision.band),
                amount: decision.coins,
                now: at,
              },
              budget,
            )
          : 0
      // A trilha que já estava completa e passa a contar na faixa nova (a trilha desafio feita
      // inteira antes do aniversário vira a oficial) é premiada agora; o ledger deduplica.
      const reconcile = await trackCompletionReconcile(tx, {
        userId: owner.userId,
        audience: 'kids',
        beforeSql: budget,
      })
      const award = await awardLearningEvents(tx, context.identity, reconcile, at, budget)
      return {
        view: bandCelebrationView({
          celebratedBand: decision.band,
          celebratedSource: decision.source,
          celebratedAt: at,
        }),
        coinsGranted: coinsGranted + (award?.coinsAwarded ?? 0),
      }
    })
  }
  vacation(context: LearningCreationContext, from: string | null, to: string | null) {
    return this.run(context, true, async (tx, budget) => {
      const owner = learningSubjectCoordinates(context.identity),
        audience = learningAudience(context.identity.kind)
      return new SetVacationService(
        {
          setVacation: (id, origin, target, start, end, at) => {
            if (id !== owner.userId || origin !== owner.accountId || target !== audience)
              throw new NativeOwnGamificationUnavailableError()
            return setVacationOn(tx, id, origin, target, start, end, at, budget)
          },
        },
        () => new Date(context.assertCurrent()),
      ).execute(owner.userId, owner.accountId, audience, from, to)
    })
  }
  private async missionShelf(
    tx: Tx,
    context: LearningCreationContext,
    write: boolean,
    communityAvailable: boolean,
    budget: LearningStorageSqlBudget,
  ) {
    const owner = learningSubjectCoordinates(context.identity),
      audience = learningAudience(context.identity.kind),
      privileged = context.identity.kind === 'adult_account' && isTeamRole(context.currentRole),
      facts = await readNativeOwnMissionFacts(tx, context, write, budget, privileged),
      repo = new DrizzleGamificationRepository(tx, this.clock, budget),
      today = localDateSaoPaulo(new Date(context.assertCurrent())),
      shelf = await readMissionShelf({
        userId: owner.userId,
        audience,
        today,
        repo,
        hasAccess: facts.hasAccess,
        freeCreation: facts.freeCreation,
        communityAvailable: communityAvailable && facts.clubAvailable,
        courseSlugs: facts.courseSlugs,
      })
    return { owner, audience, facts, repo, today, shelf }
  }
  async missions(context: LearningCreationContext, communityAvailable: boolean) {
    const result = await this.run(
      context,
      context.identity.kind === 'adult_account',
      async (tx, budget) => {
        const result = await this.missionShelf(tx, context, false, communityAvailable, budget)
        return { view: result.shelf, studio: result.facts.studioOwned }
      },
    )
    this.observeStudio(context, result.studio)
    return result.view
  }
  private observeStudio(context: LearningCreationContext, allowed: boolean) {
    if (context.identity.kind === 'learner_profile')
      this.shadow.observeTools(context.identity.profileId, { 'estudio-completo': allowed })
  }
  async claimMission(context: LearningCreationContext, communityAvailable: boolean, slug: string) {
    const mission = MISSIONS_BY_SLUG.get(slug)
    if (!mission) throw new MissionNotFoundError()
    const result = await this.run(context, true, async (tx, budget) => {
      const { owner, audience, facts, repo, today, shelf } = await this.missionShelf(
        tx,
        context,
        true,
        communityAvailable,
        budget,
      )
      if (
        audience === 'adult' &&
        ![...shelf.daily, ...shelf.weekly, ...shelf.monthly].some((view) => view.slug === slug)
      )
        throw new MissionNotFoundError()
      const view = await claimAssignedMissionReward({
        userId: owner.userId,
        audience,
        mission,
        today,
        hasAccess: facts.hasAccess,
        now: () => new Date(context.assertCurrent()),
        repo: {
          countEventsInPeriod: repo.countEventsInPeriod.bind(repo),
          claimMission: (input) => claimMissionInTransaction(tx, input, budget),
        },
      })
      return { view, studio: facts.studioOwned }
    })
    this.observeStudio(context, result.studio)
    return result.view
  }
  unitChest(
    context: LearningCreationContext,
    authorized: AuthorizedLearningCourse,
    moduleId: string,
  ) {
    if (authorized.mode !== 'study') throw new AccessDeniedError()
    return this.run(context, true, async (tx, budget) => {
      authorized.assertCurrent()
      const owner = learningSubjectCoordinates(context.identity),
        audience = learningAudience(context.identity.kind),
        payer = context.financialOrigin.accountId
      await budget()
      const [current] = await tx
        .select({ version: courses.version, status: courses.status })
        .from(courses)
        .where(eq(courses.id, authorized.course.id))
        .for('share')
      if (
        !current ||
        current.version !== authorized.course.version ||
        !['published', 'archived'].includes(current.status)
      )
        throw new NativeOwnGamificationUnavailableError()
      const outline = await new DrizzleCourseRepository(tx, budget).findOutlinesByCourseIds(
          [authorized.course.id],
          { publishedOnly: true },
        ),
        module = outline.get(authorized.course.id)?.find((entry) => entry.id === moduleId)
      if (!module) throw new ContentNotFoundError('Unidade não encontrada neste curso')
      if (authorized.course.modality === 'live') {
        if (authorized.liveLessonIds === null) throw new AccessDeniedError()
        await assertNativeLiveCourseRewardOn(
          tx,
          context,
          authorized.course.id,
          module.lessons.map((lesson) => lesson.id),
          budget,
        )
      } else if (context.requiresProfileAllocation) {
        await assertNativeRecordedCourseRewardOn(tx, context, authorized.course, budget)
      } else {
        if (!authorized.commerceAccessSource || payer === null)
          throw new AccessDeniedError('O baú exige a autorização atual do curso.')
        await budget()
        const active = await readActiveEntitlementsForReservation(
          tx,
          payer,
          new Date(context.assertCurrent()),
        )
        const selected = courseEnrollments(active, audience).forCourse(authorized.course.slug),
          state = selected?.toSnapshot()
        if (
          !selected ||
          !state ||
          state.id !== authorized.commerceAccessSource.entitlementId ||
          state.userId !== payer ||
          state.sourceKind !== authorized.commerceAccessSource.sourceKind ||
          state.sourceId !== authorized.commerceAccessSource.sourceId ||
          state.subscriptionId !== authorized.commerceAccessSource.subscriptionId
        )
          throw new AccessDeniedError()
        if (state.expiresAt) context.restrictUntil(state.expiresAt.toISOString())
      }
      const progress = await readQualifiedLearningCourseProgress(
        tx,
        context.identity,
        authorized.course.id,
        budget,
      )
      if (
        !module.lessons.length ||
        !module.lessons.every((lesson) => progress.completedLessonIds.includes(lesson.id))
      )
        throw new UnitNotCompletedError()
      if (isParentsCourse(progress.course)) return null
      // Trilhas por faixa (T7): o acesso ao curso já foi conferido (`authorized` e a fonte comercial
      // acima); a posição na Jornada não trava mais o baú.
      const now = new Date(context.assertCurrent()),
        result = await new DrizzleGamificationRepository(
          this.db,
          this.clock,
        ).awardForSubjectInTransaction(
          tx,
          context.identity,
          {
            userId: owner.userId,
            accountId: owner.accountId,
            audience,
            events: unitChestEvents(moduleId),
            now,
            today: localDateSaoPaulo(now),
            privileged: false,
          },
          budget,
        )
      authorized.assertCurrent()
      return toGamificationDeltaView(result)
    })
  }
}
