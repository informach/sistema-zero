import {
  type BandCelebrationView,
  TRACK_REWARD_CELEBRATION_DAYS,
} from '@sistemazero/core/age-bands'
import { isParentsCourse } from '@sistemazero/core/course/learner'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { eq, sql } from 'drizzle-orm'
import type { AccessShadowService } from '../../../application/access-rights/access-shadow.service'
import { claimAssignedMissionReward } from '../../../application/gamification/claim-mission-reward'
import { GetGamificationService } from '../../../application/gamification/get-gamification.service'
import { readMissionShelf } from '../../../application/gamification/mission-shelf'
import type { NativeOwnGamificationStore } from '../../../application/gamification/native-own-gamification.service'
import { SetVacationService } from '../../../application/gamification/set-vacation.service'
import type { AuthorizedLearningCourse } from '../../../application/learning/learning-course-authorization'
import { toGamificationDeltaView } from '../../../application/mappers/views'
import { readCourseStudioUnlocks } from '../../../application/studio-unlocks/get-studio-unlocks.service'
import { ContentNotFoundError } from '../../../domain/course/course.errors'
import type { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import { localDateSaoPaulo } from '../../../domain/gamification/gamification'
import {
  MissionNotFoundError,
  UnitNotCompletedError,
} from '../../../domain/gamification/gamification.errors'
import { trackChestEvents, unitChestEvents } from '../../../domain/gamification/learning-awards'
import { MISSIONS_BY_SLUG } from '../../../domain/gamification/missions'
import { NativeOwnGamificationUnavailableError } from '../../../domain/gamification/native-own-gamification.errors'
import {
  type StudioBandPack,
  studioBandUnlockPlan,
  studioCourseUnlockPlan,
} from '../../../domain/gamification/studio-unlock-plan'
import {
  bandCelebrationDecision,
  bandCelebrationView,
  bandGiftSourceId,
} from '../../../domain/learner-band/band-celebration'
import { courseEnrollments } from '../../../domain/learning/course-enrollment'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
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
import { hasGamificationValueSql } from './gamification-value'
import { readKidsRegistryOwners } from './kids-journey.repository'
import { learnerBandSnapshots } from './learner-band.schema'
import { awardLearningEvents } from './learning-award'
import { readQualifiedLearningCourseProgress } from './learning-course-progress.reader'
import {
  type LearningStorageSqlBudget,
  withLearningStorageRead,
  withLearningStorageWrite,
} from './learning-storage-context'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
import {
  assertNativeAdultRecordedCourseRewardOn,
  assertNativeLiveCourseRewardOn,
  assertNativeRecordedCourseRewardOn,
} from './native-own-course-reward-license'
import { readNativeOwnMissionFacts } from './native-own-mission-facts'
import { readParentControls } from './parent-controls.repository'
import { withPrivateLearningStorage } from './private-learning-storage'
import { courses } from './schema'
import { DrizzleStudioUnlockRepository } from './studio-unlock.repository'
import { requireSubjectDomainOriginOn } from './subject-domain-origin'
import { recentTrackRewards, trackCompletionReconcile } from './track-rewards.reader'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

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

/** Mesmos ledgers e regras. O contexto factual protege cada operação, sem conta substituta. */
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
    // Histórico conta todo evento; órfão é só valor sem o perfil (XP com valor, moeda ou missão
    // resgatada). O perfil nasce com o primeiro XP de valor ou a primeira moeda; o marco de XP zero
    // e a medalha são gravados sem ele. É a mesma regra do `orphan_ledger` da revisão da Jornada.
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
        (${hasGamificationValueSql(owner.userId, audience)} and not exists(select 1 from own_profile)) as orphaned`)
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
  async studioUnlocks(
    context: LearningCreationContext,
    input: { pack: StudioBandPack | null; reconcile: boolean },
  ) {
    const captured = structuredClone(input),
      owner = learningSubjectCoordinates(context.identity),
      audience = learningAudience(context.identity.kind)
    const read = async (tx: Tx, budget: LearningStorageSqlBudget) => {
      const gamification = new DrizzleGamificationRepository(tx, this.clock, budget),
        unlocks = new DrizzleStudioUnlockRepository(tx)
      const live = await gamification.listStudioUnlocksByCourse(owner.userId, audience)
      await budget()
      const frozen = await unlocks.listGrants(owner.userId, audience)
      await budget()
      const frozenBands = await unlocks.listBandGrants(owner.userId, audience)
      const courses = studioCourseUnlockPlan(live, frozen),
        bands = studioBandUnlockPlan(captured.pack, frozenBands)
      return {
        blocks: [...new Set([...bands.blocks, ...courses.blocks])],
        courses: courses.grants,
        bands: bands.grants,
      }
    }
    const observed = await this.run(context, false, read)
    if (!captured.reconcile || (!observed.courses.length && !observed.bands.length))
      return { blocks: observed.blocks }
    // Re-read after taking the native subject fences. No Auth/network call occurs under SQL locks.
    return this.run(context, true, async (tx, budget) => {
      const current = await read(tx, budget),
        unlocks = new DrizzleStudioUnlockRepository(tx)
      if (current.bands.length) {
        await budget()
        await unlocks.saveBandGrants(owner.userId, audience, current.bands)
      }
      if (current.courses.length) {
        await budget()
        await unlocks.saveGrants(owner.userId, audience, current.courses)
      }
      return { blocks: current.blocks }
    })
  }
  courseUnlocks(context: LearningCreationContext) {
    return this.run(context, false, async (tx, budget) => {
      const owner = learningSubjectCoordinates(context.identity),
        audience = learningAudience(context.identity.kind),
        unlocks = new DrizzleStudioUnlockRepository(tx)
      return readCourseStudioUnlocks(
        new DrizzleGamificationRepository(tx, this.clock, budget),
        {
          listGrants: async (userId, requestedAudience) => {
            await budget()
            return unlocks.listGrants(userId, requestedAudience)
          },
        },
        owner.userId,
        audience,
      )
    })
  }
  me(context: LearningCreationContext) {
    // Só leitura, sem posto da Jornada (lotes FA e FK); nada é gravado aqui.
    return this.run(context, false, async (tx, budget) => {
      const owner = learningSubjectCoordinates(context.identity),
        audience = learningAudience(context.identity.kind),
        repo = new DrizzleGamificationRepository(tx, this.clock, budget),
        revision =
          audience === 'kids' ? await repo.getStudioUnlockRevision(owner.userId, audience) : null,
        reader = new GetGamificationService(
          {
            getProfile: repo.getProfile.bind(repo),
            listBadges: repo.listBadges.bind(repo),
            listActivityDates: repo.listActivityDates.bind(repo),
            sumXpOnDate: repo.sumXpOnDate.bind(repo),
            getStudioUnlockRevision: async () => revision ?? '',
            getRanking: async () => {
              throw new NativeOwnGamificationUnavailableError()
            },
            hasActiveAudienceAccess: async () => {
              throw new NativeOwnGamificationUnavailableError()
            },
          },
          () => new Date(context.assertCurrent()),
          { owners: (ids) => readKidsRegistryOwners(tx, ids, budget) },
          {
            forChild: async (id) => {
              if (context.identity.kind !== 'learner_profile' || id !== owner.userId)
                throw new NativeOwnGamificationUnavailableError()
              await budget()
              return (await readParentControls(tx, id)) ?? DEFAULT_PARENT_CONTROLS
            },
          },
        )
      // Os prêmios de trilha dos últimos dias, para a tela celebrar uma vez cada.
      const recentRewards = async () => {
        await budget()
        const since = context.assertCurrent() - TRACK_REWARD_CELEBRATION_DAYS * 86_400_000
        return recentTrackRewards(tx, owner.userId, audience, new Date(since))
      }
      return {
        ...(await reader.execute(owner.userId, owner.accountId, {
          audience,
          privileged: false,
        })),
        trackRewards: await recentRewards(),
      }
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
      privileged = context.commercialExempt,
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
    return this.claimUnitChests(context, authorized, { moduleId })
  }

  /**
   * Marco B (B5): os baús dos módulos de um curso da unidade da trilha. Abre de uma vez os baús
   * dos módulos terminados que ainda não foram abertos (as mesmas conferências do baú do módulo; o
   * ledger é idempotente por módulo) e devolve a soma. Sem módulo terminado, 409.
   */
  courseChest(context: LearningCreationContext, authorized: AuthorizedLearningCourse) {
    return this.claimUnitChests(context, authorized, { moduleId: null })
  }

  /**
   * Marco B (B5): o baú da unidade da trilha (`track_chest`, sourceId = a unidade). Quem chama
   * já conferiu que a unidade aparece para a criança e está feita; o ledger garante um só.
   */
  trackChest(
    context: LearningCreationContext,
    unitId: string,
    prize: { xp: number; coins: number },
  ) {
    return this.run(context, true, async (tx, budget) => {
      const owner = learningSubjectCoordinates(context.identity),
        audience = learningAudience(context.identity.kind),
        now = new Date(context.assertCurrent())
      const result = await new DrizzleGamificationRepository(
        this.db,
        this.clock,
      ).awardForSubjectInTransaction(
        tx,
        context.identity,
        {
          userId: owner.userId,
          accountId: owner.accountId,
          audience,
          events: trackChestEvents(unitId, prize),
          now,
          today: localDateSaoPaulo(now),
          privileged: false,
        },
        budget,
      )
      return toGamificationDeltaView(result)
    })
  }

  private claimUnitChests(
    context: LearningCreationContext,
    authorized: AuthorizedLearningCourse,
    pick: { moduleId: string | null },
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
        modules = (outline.get(authorized.course.id) ?? []).filter(
          (entry) => pick.moduleId === null || entry.id === pick.moduleId,
        )
      if (!modules.length) throw new ContentNotFoundError('Unidade não encontrada neste curso')
      if (authorized.course.modality === 'live') {
        if (authorized.liveLessonIds === null) throw new AccessDeniedError()
        await assertNativeLiveCourseRewardOn(
          tx,
          context,
          authorized.course.id,
          modules.flatMap((module) => module.lessons.map((lesson) => lesson.id)),
          budget,
        )
      } else if (context.requiresProfileAllocation) {
        await assertNativeRecordedCourseRewardOn(tx, context, authorized.course, budget)
      } else if (authorized.commerceAccessSource === null) {
        await assertNativeAdultRecordedCourseRewardOn(tx, context, authorized.course, budget)
      } else {
        if (payer === null) throw new AccessDeniedError('O baú exige a autorização atual do curso.')
        await budget()
        const active = await readActiveEntitlementsForReservation(
          tx,
          payer,
          new Date(context.assertCurrent()),
        )
        const selected = courseEnrollments(active, context.presentationAudience).forCourse(
            authorized.course.slug,
          ),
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
        context.presentationAudience,
      )
      // A unidade terminada: com aula no ar e todas concluídas (unidade vazia nunca paga).
      const finished = modules.filter(
        (module) =>
          module.lessons.length > 0 &&
          module.lessons.every((lesson) => progress.completedLessonIds.includes(lesson.id)),
      )
      if (!finished.length || (pick.moduleId !== null && finished.length !== modules.length))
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
            events: finished.flatMap((module) => unitChestEvents(module.id)),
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
