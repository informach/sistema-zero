import {
  type AgeBand,
  type BandCelebrationView,
  rankingVisibleByDefault,
} from '@sistemazero/core/age-bands'
import { isTeamRole } from '@sistemazero/core/identity'
import type { KidsPlatformContext } from '@sistemazero/core/kids-platform'
import {
  type LearningDeliveryActor,
  LearningDeliveryActorSchema,
} from '@sistemazero/core/learning-identity'
import type { CurrentLearningActorRequirements } from '@sistemazero/core/learning-identity/current-actor'
import type { CourseAudience } from '../../domain/course/course'
import { ContentNotFoundError } from '../../domain/course/course.errors'
import type { CourseSession } from '../../domain/course/course-distribution'
import { LearningCreationContext } from '../../domain/creations/learning-creation-context'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { currentRankingSubjectKey } from '../../domain/gamification/current-ranking'
import { UnitNotCompletedError } from '../../domain/gamification/gamification.errors'
import { NativeOwnGamificationUnavailableError } from '../../domain/gamification/native-own-gamification.errors'
import type { StudioBandPack } from '../../domain/gamification/studio-unlock-plan'
import { captureLearningStorageWindow } from '../../domain/learning/learning-storage-window'
import type { CurrentLearningActorAuthority } from '../../domain/ports/current-learning-actor-authority.port'
import type { HubGateway } from '../../domain/ports/hub-gateway.port'
import type { LearnerTracksService } from '../band-tracks/learner-tracks.service'
import type { ToolAccessService } from '../creator-tools/tool-access.service'
import type { LearnerBandService } from '../learner-band/learner-band.service'
import type {
  AuthorizedLearningCourse,
  LearningCourseAuthorization,
  LearningCourseRequest,
} from '../learning/learning-course-authorization'
import type {
  GamificationDeltaView,
  GamificationMeView,
  MissionClaimView,
  MissionsMeView,
} from '../mappers/views'
import type { StudioUnlocksView } from '../studio-unlocks/get-studio-unlocks.service'
import type { CurrentRankingService } from './current-ranking.service'

export interface NativeOwnGamificationStore {
  courseUnlocks(context: LearningCreationContext): Promise<StudioUnlocksView>
  studioUnlocks(
    context: LearningCreationContext,
    input: { pack: StudioBandPack | null; reconcile: boolean },
  ): Promise<StudioUnlocksView>
  me(context: LearningCreationContext): Promise<GamificationMeView>
  vacation(
    context: LearningCreationContext,
    from: string | null,
    to: string | null,
  ): Promise<{ vacationFrom: string | null; vacationTo: string | null }>
  missions(context: LearningCreationContext, communityAvailable: boolean): Promise<MissionsMeView>
  claimMission(
    context: LearningCreationContext,
    communityAvailable: boolean,
    slug: string,
  ): Promise<MissionClaimView>
  unitChest(
    context: LearningCreationContext,
    authorized: AuthorizedLearningCourse,
    moduleId: string,
  ): Promise<GamificationDeltaView | null>
  /** Marco B (B5): os baús dos módulos terminados do curso, de uma vez (no baú da unidade). */
  courseChest(
    context: LearningCreationContext,
    authorized: AuthorizedLearningCourse,
  ): Promise<GamificationDeltaView | null>
  /** Marco B (B5): o `track_chest` da unidade da trilha (um por unidade e perfil, pelo ledger). */
  trackChest(
    context: LearningCreationContext,
    trackId: string,
    prize: { xp: number; coins: number },
  ): Promise<GamificationDeltaView>
  /**
   * Trilhas por faixa (G2): reconhece a faixa nova do retrato (com o presente de aniversário) e
   * devolve a última celebração, com as moedas que entraram agora. Só a criança.
   */
  celebrateBand(
    context: LearningCreationContext,
  ): Promise<{ view: BandCelebrationView | null; coinsGranted: number }>
}

/** A folga entre o fim da leitura da faixa e o fim da janela da sessão. */
const BAND_WINDOW_MARGIN_MS = 300

/** Sessão atual autoriza o próprio sujeito; A, B e C conservam funções distintas. */
export class NativeOwnGamificationService {
  constructor(
    private readonly deps: {
      actors: CurrentLearningActorAuthority
      store: NativeOwnGamificationStore
      courses: Pick<LearningCourseAuthorization, 'course'>
      community: Pick<HubGateway, 'canUseAdultShowcase'>
      /** Trilhas por faixa (T4): a faixa de quem está na sessão (com a faixa pela idade). */
      bands: Pick<LearnerBandService, 'readingOf'>
      /** Trilhas por faixa (T8): as ferramentas de quem está na sessão. */
      tools: Pick<ToolAccessService, 'forSession'>
      essentialPackage: (band: AgeBand | null) => StudioBandPack | null
      ranking?: Pick<CurrentRankingService, 'monthly'>
      /** Marco B (B5): a trilha como a criança vê, para o baú de cada unidade. */
      tracks?: Pick<LearnerTracksService, 'unitChest'>
      clock: () => Date
    },
  ) {}

  async courseUnlocks(actor: LearningDeliveryActor, presentation?: CourseAudience) {
    const context = await this.current(actor, presentation)
    const result = await this.deps.store.courseUnlocks(context)
    context.assertCurrent()
    return result
  }

  async studioUnlocks(actor: LearningDeliveryActor, presentation?: CourseAudience) {
    const { context, supportView } = await this.currentView(actor, presentation)
    const band = supportView
      ? null
      : context.presentationAudience === 'adult'
        ? 'realizador'
        : (await this.deps.bands.readingOf(context.identity)).ageBand
    context.assertCurrent()
    const pack = supportView ? null : this.deps.essentialPackage(band)
    const result = await this.deps.store.studioUnlocks(context, { pack, reconcile: !supportView })
    context.assertCurrent()
    return result
  }

  private async current(
    input: LearningDeliveryActor,
    presentation?: CourseAudience,
    requirements?: CurrentLearningActorRequirements,
  ) {
    return (await this.currentView(input, presentation, requirements)).context
  }
  /**
   * O contexto e se a sessão é o suporte na área da criança (09/12/2026), pelo caso de suporte
   * que o Auth atesta (`verifiedActor.supportCaseId`), nunca por cabeçalho.
   */
  private async currentView(
    input: LearningDeliveryActor,
    presentation?: CourseAudience,
    requirements?: CurrentLearningActorRequirements,
  ) {
    const actor = LearningDeliveryActorSchema.parse(input),
      source = await this.deps.actors.resolve(actor, undefined, requirements)
    source.assertCurrent()
    if (JSON.stringify(source.actor) !== JSON.stringify(actor))
      throw new NativeOwnGamificationUnavailableError()
    if (source.kind === 'learner_profile' && presentation === 'adult')
      throw new AccessDeniedError('Use a gamificação do seu perfil de estudo.')
    return {
      context: LearningCreationContext.capture(source, this.deps.clock),
      supportView:
        source.frames.kind === 'learner_profile' &&
        source.frames.study.verifiedActor.supportCaseId !== null,
    }
  }
  /** Apenas contexto de apresentação: não lê XP, não concede ferramentas nem celebra faixa. */
  async platformContext(actor: LearningDeliveryActor): Promise<KidsPlatformContext> {
    const { context } = await this.currentView(actor, 'kids')
    const remaining = Math.floor(Date.parse(context.validUntil) - context.assertCurrent())
    const deadline = new AbortController()
    const timer = setTimeout(() => deadline.abort(), Math.max(1, remaining - BAND_WINDOW_MARGIN_MS))
    try {
      const reading = await this.deps.bands.readingOf(context.identity, deadline.signal)
      context.assertCurrent()
      return {
        presentationBand: reading.ageBand,
        state: reading.ageBand === null ? 'unavailable' : reading.view.stale ? 'stale' : 'ready',
      }
    } finally {
      clearTimeout(timer)
    }
  }
  async me(actor: LearningDeliveryActor, presentation?: CourseAudience, withRanking = false) {
    const { context, supportView } = await this.currentView(actor, presentation)
    // A faixa não pode passar da janela da sessão: com as fontes lentas, vale o retrato guardado.
    // AbortController + clearTimeout (o `AbortSignal.timeout` de fábrica pendura o `bun test`).
    const remaining = Math.floor(Date.parse(context.validUntil) - context.assertCurrent())
    const deadline = new AbortController()
    const timer = setTimeout(() => deadline.abort(), Math.max(1, remaining - BAND_WINDOW_MARGIN_MS))
    const staff = context.identity.kind === 'adult_account' && isTeamRole(context.currentRole)
    // A faixa é lida uma vez: as ferramentas saem da mesma faixa (nunca divergem na resposta).
    const [stored, reading] = await Promise.all([
      this.deps.store.me(context),
      this.deps.bands.readingOf(context.identity, deadline.signal),
    ]).finally(() => clearTimeout(timer))
    const tools = await this.deps.tools.forSession(context.identity, reading, staff)
    // A faixa nova sai do retrato que a leitura acima acabou de gravar. O suporte só olha: a
    // comemoração e o presente da faixa nova ficam para a própria criança.
    const celebration =
      context.identity.kind === 'learner_profile' && !supportView
        ? await this.deps.store.celebrateBand(context)
        : { view: null, coinsGranted: 0 }
    context.assertCurrent()
    const view: GamificationMeView = {
      ...stored,
      ...(celebration.coinsGranted > 0
        ? { coins: { ...stored.coins, balance: stored.coins.balance + celebration.coinsGranted } }
        : {}),
      platform: {
        presentationBand: reading.ageBand,
        state: reading.ageBand === null ? 'unavailable' : reading.view.stale ? 'stale' : 'ready',
      },
      ageBand: reading.view,
      tools,
      ...(context.identity.kind === 'learner_profile'
        ? {
            bandCelebration: celebration.view,
            // O padrão do ranking (os pais sem escolha) pela faixa da IDADE, pronto: a faixa da
            // idade não sai na resposta (decisão de 07/12/2026, proteção do menor).
            rankingDefault: rankingVisibleByDefault(reading.ageBand),
          }
        : {}),
    }
    // A coorte pendente não invalida a identidade, o histórico ou a Jornada já qualificados.
    // Nenhuma posição é inventada e nenhum leitor de ranking antigo é acionado.
    if (!withRanking) return view
    if (!this.deps.ranking) return { ...view, rankingUnavailable: true as const }
    const rankingDeadline = Date.parse(context.validUntil) - BAND_WINDOW_MARGIN_MS
    const rankingRemainingMs = rankingDeadline - context.assertCurrent()
    if (rankingRemainingMs <= 0) return { ...view, rankingUnavailable: true as const }
    const abortRanking = new AbortController()
    let rankingTimer: ReturnType<typeof setTimeout> | undefined
    const timeout = new Promise<never>((_, reject) => {
      rankingTimer = setTimeout(() => {
        abortRanking.abort()
        reject(new NativeOwnGamificationUnavailableError())
      }, rankingRemainingMs)
    })
    try {
      const ranking = await Promise.race([
        this.deps.ranking.monthly(actor, {
          audience: presentation,
          limit: 1,
          expectedSubjectKey: currentRankingSubjectKey(context.identity, context.authCreatedAtUTC6),
          validUntil: new Date(rankingDeadline).toISOString(),
          signal: abortRanking.signal,
        }),
        timeout,
      ])
      context.assertCurrent()
      return {
        ...view,
        ...(ranking.me
          ? { ranking: { position: ranking.me.position, totalStudents: ranking.total } }
          : {}),
      }
    } catch (error) {
      context.assertCurrent()
      const code = (error as { code?: string }).code
      if (code === 'RANKING_HIDDEN_BY_PARENT' || code === 'ACCESS_DENIED') return view
      if (code === 'RANKING_NOT_IN_PLAN') return { ...view, rankingNotInPlan: true as const }
      return { ...view, rankingUnavailable: true as const }
    } finally {
      clearTimeout(rankingTimer)
      abortRanking.abort()
    }
  }
  async vacation(
    actor: LearningDeliveryActor,
    presentation: CourseAudience | undefined,
    input: { from: string | null; to: string | null },
  ) {
    return this.deps.store.vacation(await this.current(actor, presentation), input.from, input.to)
  }
  private async community(context: LearningCreationContext, actor: LearningDeliveryActor) {
    if (context.identity.kind === 'learner_profile' || isTeamRole(context.currentRole)) return true
    const origin = context.financialOrigin.accountId,
      accountId = context.identity.accountId
    if (origin !== accountId || !this.deps.community.canUseAdultShowcase)
      throw new NativeOwnGamificationUnavailableError()
    const remaining = Math.max(
      1,
      Math.floor(Date.parse(context.validUntil) - context.assertCurrent()),
    )
    let available: boolean | null
    try {
      // A sessão da conta vai junto: sem ela, a Mostra adulta fechada sempre responde não.
      available = await this.deps.community.canUseAdultShowcase(
        accountId,
        origin,
        { signal: AbortSignal.timeout(remaining) },
        actor,
      )
    } catch {
      context.assertCurrent()
      throw new NativeOwnGamificationUnavailableError()
    }
    context.assertCurrent()
    if (available === null) throw new NativeOwnGamificationUnavailableError()
    return available
  }
  async missions(actor: LearningDeliveryActor, presentation?: CourseAudience) {
    const context = await this.current(actor, presentation),
      community = await this.community(context, actor)
    return this.deps.store.missions(context, community)
  }
  async claimMission(
    actor: LearningDeliveryActor,
    presentation: CourseAudience | undefined,
    slug: string,
  ) {
    const context = await this.current(actor, presentation),
      community = await this.community(context, actor)
    return this.deps.store.claimMission(context, community, slug)
  }
  async unitChest(input: LearningDeliveryActor, courseSlug: string, moduleId: string) {
    const { context, authorized } = await this.chestCourse(input, courseSlug)
    return this.deps.store.unitChest(context, authorized, moduleId)
  }

  /**
   * Marco B (B5): o baú no fim de uma unidade da trilha. Só a criança; a unidade precisa estar na
   * trilha que ela vê, com todos os itens feitos (a leitura das trilhas, a mesma da tela). Abre de
   * uma vez os baús dos módulos dos cursos da unidade (o mesmo caminho do baú do módulo, com as
   * conferências de acesso de cada curso; idempotente pelo ledger) e grava o `track_chest` da
   * unidade (um por unidade e perfil) com o prêmio a mais (o da equipe ou, na unidade sem curso, o
   * padrão da faixa). Os módulos vão antes: se um falhar, o baú da unidade continua por abrir.
   */
  async trackUnitChest(
    input: LearningDeliveryActor,
    session: CourseSession,
    trackId: string,
    unitId: string,
  ): Promise<GamificationDeltaView> {
    const actor = LearningDeliveryActorSchema.parse(input),
      context = await this.current(actor, 'kids')
    if (context.identity.kind !== 'learner_profile' || !this.deps.tracks)
      throw new AccessDeniedError('Só a criança abre o baú da trilha.')
    const { unit, plan } = await this.deps.tracks.unitChest(actor, session, trackId, unitId)
    context.assertCurrent()
    if (unit.chest.state === 'fechado') throw new UnitNotCompletedError()
    let xp = 0
    let coins = 0
    for (const slug of plan.courseSlugs) {
      try {
        const course = await this.chestCourse(actor, slug)
        const delta = await this.deps.store.courseChest(course.context, course.authorized)
        xp += delta?.xpAwarded ?? 0
        coins += delta?.coinsAwarded ?? 0
      } catch (error) {
        // O curso sem módulo terminado a pagar, fora do acesso ou sem unidade no ar não segura o
        // baú da unidade: o que ele daria já não está na conta da criança.
        if (
          error instanceof UnitNotCompletedError ||
          error instanceof AccessDeniedError ||
          error instanceof ContentNotFoundError
        )
          continue
        throw error
      }
    }
    const delta = await this.deps.store.trackChest(
      context,
      unit.id,
      plan.extra ?? { xp: 0, coins: 0 },
    )
    return {
      ...delta,
      xpAwarded: delta.xpAwarded + xp,
      coinsAwarded: delta.coinsAwarded + coins,
    }
  }

  private async chestCourse(input: LearningDeliveryActor, courseSlug: string) {
    const actor = LearningDeliveryActorSchema.parse(input),
      context = await this.current(
        actor,
        undefined,
        actor.kind === 'learner_profile' ? undefined : { includeFamilyMembership: true },
      ),
      request: LearningCourseRequest = {
        actor:
          actor.kind === 'learner_profile'
            ? {
                userId: actor.actor.profileId,
                accountId: actor.actor.userId,
                privileged: false,
                sessionExpiresAt: actor.sessionExpiresAt,
              }
            : {
                userId:
                  context.identity.kind === 'learner_profile'
                    ? context.identity.profileId
                    : actor.accountId,
                accountId: actor.accountId,
                regularSessionId: actor.sessionId,
                sessionExpiresAt: actor.sessionExpiresAt,
                privileged: isTeamRole(context.currentRole),
              },
        storage: {
          capture: async () => context.captureAccountSession(),
          resolve: async () => {
            context.assertCurrent()
            return context.accountSessionStorage
          },
        },
      },
      authorized = await this.deps.courses.course(request, { kind: 'slug', slug: courseSlug })
    context.restrictBy({
      validUntil: authorized.window.validUntil,
      assertCurrent: authorized.assertCurrent,
    })
    if (authorized.mode === 'content_preview')
      throw new AccessDeniedError('A prévia de conteúdo não abre baús de aluno.')
    const accepted = captureLearningStorageWindow(authorized.context, this.deps.clock)
    if (JSON.stringify(accepted.identity) !== JSON.stringify(context.identity))
      throw new NativeOwnGamificationUnavailableError()
    return { context, authorized }
  }
}
