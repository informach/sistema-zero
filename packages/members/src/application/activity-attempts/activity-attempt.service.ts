import { randomUUID } from 'node:crypto'
import type {
  AccessAction,
  AccessDecision,
  LearnerAccessDecisionRequest,
} from '@sistemazero/core/access-rights'
import {
  type ActivityAttempt,
  type ActivityAttemptCard,
  type ActivityAttemptState,
  type ActivityCompletionPolicy,
  ActivityInteractionViewSchema,
  type ActivityPlayerView,
  ActivityPlayerViewSchema,
  type AttemptCompletionFacts,
  AttemptObjectPermitSchema,
  type AttemptProjectSource,
  AttemptVersionCommandSchema,
  attemptProjectKey,
  CommitAttemptProjectCommandSchema,
  decideAttemptCompletion,
  deriveCompletionPolicy,
  isOpenAttemptState,
  LearnerLibraryAccessSchema,
  type LearnerLibraryCard,
  type LearnerLibraryPage,
  LearnerLibraryPageSchema,
  OPEN_ATTEMPT_STATES,
  type RecordActivityInteractionCommand,
  RecordActivityInteractionCommandSchema,
  RecordParticipationCommandSchema,
  RestartAttemptCommandSchema,
  StartActivityAttemptCommandSchema,
  type SubmitActivityInteractionsCommand,
  SubmitActivityInteractionsCommandSchema,
  VariantSuccessorCommandSchema,
  VerifyAttemptCommandSchema,
} from '@sistemazero/core/activity-attempts'
import {
  examAnswerKeyBelongsTo,
  mergeActivityInteractionSupport,
  parseActivityInteractionState,
} from '@sistemazero/core/activity-interactions'
import {
  evaluateActivityInteraction,
  isActivityInteractionAnswered,
} from '@sistemazero/core/activity-interactions/evaluate'
import {
  toActivityAssessmentReview,
  toLearnerActivityContent,
} from '@sistemazero/core/activity-library'
import { ValidationError } from '@sistemazero/core/errors'
import type { SectionObjectiveRule } from '@sistemazero/core/learning'
import type { Logger } from '@sistemazero/core/logging'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import { CurrentActivityLearner } from '../../domain/activity-attempts/activity-operation-context'
import {
  attemptErrors,
  attemptIdFor,
  evidenceIdFor,
  requestHashOf,
  revisionRowIdFor,
  sha256Hex,
} from '../../domain/activity-attempts/attempt'
import {
  ACTIVITY_INTERACTION_EVALUATOR_RELEASE,
  type ActivityInteractionPayload,
  ActivityInteractionPayloadSchema,
  assertActivityInteractionPayloadSize,
} from '../../domain/activity-attempts/interactive-response'
import {
  citedLearnerMaterial,
  latestRevisionOf,
  projectStepOf,
  resolveProjectSource,
} from '../../domain/activity-attempts/project-source'
import {
  ActivityAccessDeniedError,
  ActivityAccessUnavailableError,
  ActivityRevisionWithdrawnError,
} from '../../domain/activity-library/errors'
import type { ActivityMeasurementView } from '../../domain/activity-measurements/measurements'
import { deterministicSourceId } from '../../domain/gamification/source-id'
import { captureLearningStorageWindow } from '../../domain/learning/learning-storage-window'
import type { AttemptObjectLicenses } from '../../domain/ports/activity-attempt-objects.port'
import type { ActivityCatalogueReader } from '../../domain/ports/activity-catalogue.port'
import type { LearnerLegacyAccessOriginAuthority } from '../../domain/ports/learner-legacy-access-origin-authority.port'
import type {
  AttemptRecord,
  DrizzleActivityAttemptRepository,
  EvidenceRecord,
  ProjectOwner,
  ProjectRevisionRecord,
} from '../../infrastructure/persistence/drizzle/activity-attempts.repository'
import { ownerIdOf } from '../../infrastructure/persistence/drizzle/activity-attempts.repository'
import type {
  DrizzleActivityLibraryRepository,
  PinnedActivityRevision,
} from '../../infrastructure/persistence/drizzle/activity-library.repository'
import type { WorkContinuityService } from '../access-rights/work-continuity.service'
import type { LearnerGateSubject } from '../learning/lesson-section-gate'
import { resolveRecordedLearningOrigin } from '../learning/recorded-learning-origin'
import {
  activityLibraryItemsQuery,
  learnerLibraryQuery,
  qualifyCataloguePage,
} from './catalogue-page'

type AccessReader = {
  decide(input: LearnerAccessDecisionRequest, dispatch?: 'map_read'): Promise<AccessDecision>
}
type Library = Pick<DrizzleActivityLibraryRepository, 'pinnedRevision' | 'revisionExecution'>
/** A transação da operação da criança (a mesma que `inLearnerOperation` entrega). */
type AttemptTx = Parameters<
  Parameters<DrizzleActivityAttemptRepository['inLearnerOperation']>[5]
>[0]
type Repository = Pick<
  DrizzleActivityAttemptRepository,
  | 'inLearnerOperation'
  | 'insertOriginalWorkStart'
  | 'workStartEvidence'
  | 'findAttempt'
  | 'findOpenSolo'
  | 'libraryProgress'
  | 'recentAttemptCards'
  | 'openForLearner'
  | 'historyForLearner'
  | 'insertAttempt'
  | 'casAttempt'
  | 'touchWorking'
  | 'revisions'
  | 'insertRevision'
  | 'evidence'
  | 'insertEvidence'
  | 'latestInteractions'
  | 'findSharedSession'
  | 'setOperator'
  | 'lockAttempt'
  | 'lockSession'
  | 'blockWithdrawnAttempt'
  | 'hasSuccessor'
  | 'awardCompletion'
>

export type ActivityRuleCheck = Readonly<{
  id: string
  rule: SectionObjectiveRule
  optional?: true
}>
/**
 * Regra executável de um critério `native_check` na variante da revisão fixada
 * (`studio-objective:<id>`, `PinnedRevisionActivityRules`). `null` = não há regra resolvível
 * (revisão antiga sem objetivo, convenção quebrada): a conferência fica "indisponível" e nunca
 * aprova.
 */
export interface ActivityRuleSource {
  resolve(
    input: Readonly<{
      revisionId: string
      variantId: string
      criteria: readonly Readonly<{ criterionId: string; ruleRef: string }>[]
    }>,
    signal: AbortSignal,
  ): Promise<Readonly<{
    criteria: readonly Readonly<{
      criterionId: string
      checks: readonly ActivityRuleCheck[] | null
    }>[]
    initialProject: unknown
    referenceProjects: readonly unknown[]
  }> | null>
}
/** Avaliador real do Estúdio (estrutura no Members, execução no studio-runtime). */
export interface ActivityObjectiveEvaluator {
  evaluateObjectives(input: {
    checks: readonly ActivityRuleCheck[]
    project: unknown
    initialProject?: unknown
    referenceProjects?: readonly unknown[]
    signal?: AbortSignal
    requester: string
    screenshots: boolean
  }): Promise<{ results: readonly { id: string; passed: boolean }[]; passed: boolean }>
}
/** Há quem possa confirmar regras com papel? Na F1 não há profissional (oficina e escola). */
export interface ActivityConfirmerDirectory {
  available(attempt: AttemptRecord): Promise<boolean>
}
export const NO_CONFIRMER_IN_F1: ActivityConfirmerDirectory = {
  available: async () => false,
}

export type ActivityLearnerInput = Readonly<{
  subject: LearnerGateSubject
  actor: Readonly<{ userId: string; sessionExpiresAt?: string; ownStudy?: boolean }>
}>
export type ActivityLearner = CurrentActivityLearner

export const ACTIVITY_EVALUATOR_RELEASE = 'members-semantic-section-objectives-v2'

const iso = (value: Date | null) => (value ? value.toISOString() : null)

/** O que a tentativa expõe pelo contrato do Core (sem política nem conta). */
export function toAttemptView(attempt: AttemptRecord): ActivityAttempt {
  return {
    id: attempt.id,
    profileId: attempt.profileId,
    activityId: attempt.activityId,
    libraryId: attempt.libraryId,
    revisionId: attempt.revisionId,
    variantId: attempt.variantId,
    origin: attempt.origin,
    state: attempt.state,
    version: attempt.version,
    startedAt: attempt.startedAt.toISOString(),
    completedAt: iso(attempt.completedAt),
    completionMode: attempt.completionMode,
    predecessorAttemptId: attempt.predecessorAttemptId,
    sharedSessionId: attempt.sharedSessionId,
    continuationEndsAt: null,
    exportEndsAt: null,
  }
}

function deniedMessage(decision: Extract<AccessDecision, { status: 'denied' }>) {
  if (decision.reason === 'expired' || decision.reason === 'revoked')
    return 'O acesso a esta biblioteca terminou. Seus projetos continuam guardados.'
  if (decision.reason === 'policy_blocked')
    return 'As atividades estão pausadas agora pelos combinados da família.'
  return 'Esta biblioteca não está disponível para você.'
}

/**
 * Tentativa de atividade de biblioteca (P1-11). Cada comando confere a sessão de estudo, a
 * licença atual (P1-03) e a revisão fixada (P1-10). A conclusão sai da política derivada da
 * variante e das evidências gravadas; o navegador nunca envia resultado. Biblioteca não chama a
 * gamificação: nenhum XP, moeda, posto ou ranking.
 */
/**
 * O commit com a licença emitida no pedido da chave (F2). Opcional no esquema para que a
 * tentativa de outra criança continue recebendo 404 (dono conferido antes); exigida logo depois.
 */
const CommitAttemptProjectWithPermitSchema = CommitAttemptProjectCommandSchema.unwrap()
  .extend({ permit: AttemptObjectPermitSchema.optional() })
  .readonly()

/** Uma resposta conferida com a etapa da revisão fixada, pronta para gravar. */
type PreparedInteraction = Readonly<{
  answer: SubmitActivityInteractionsCommand['items'][number]
  evaluation: ReturnType<typeof evaluateActivityInteraction> | null
  payload: ActivityInteractionPayload
}>

export class ActivityAttemptService {
  constructor(
    private readonly deps: {
      repository: Repository
      library: Library
      catalogue: ActivityCatalogueReader
      studyOrigin?: LearnerLegacyAccessOriginAuthority
      communityOffer?: (
        accountId: string,
        now: Date,
      ) => Promise<{ id: string; expiresAt: Date | null } | null>
      access: AccessReader & { forLibraryPage?(): AccessReader }
      continuity?: Pick<WorkContinuityService, 'prepareStart'>
      rules: ActivityRuleSource
      evaluator: ActivityObjectiveEvaluator | null
      confirmers: ActivityConfirmerDirectory
      clock: () => Date
      logger: Logger
      /**
       * P1-11 F2: as licenças dos arquivos. Sem ela (testes antigos, ambiente sem a migration),
       * vale a chave antiga derivada do conteúdo.
       */
      objects?: AttemptObjectLicenses<AttemptTx>
    },
  ) {}

  // ── Identidade e acesso ────────────────────────────────────────────────────────────────

  /** Só a sessão de estudo atestada pelo Auth trabalha numa atividade. */
  async learner(input: ActivityLearnerInput): Promise<ActivityLearner> {
    return CurrentActivityLearner.capture(
      input.subject.storage,
      input.actor.userId,
      input.actor.sessionExpiresAt,
      this.deps.clock,
      input.subject.preview && input.actor.ownStudy === true,
    )
  }

  // Somente após not_covered. A origem do Auth e a oferta são lidas uma vez por
  // operação, nunca reutilizadas em outra requisição (inclusive ao retomar).
  private readonly studyProofs = new WeakMap<
    ActivityLearner,
    Promise<{ kind: 'team' | 'family'; source: string } | null>
  >()

  private async resolveStudyProof(learner: ActivityLearner) {
    const authority = this.deps.studyOrigin
    if (!authority) return null
    const origin = await resolveRecordedLearningOrigin(
      captureLearningStorageWindow(learner.storage, this.deps.clock),
      authority,
    )
    learner.limitTo(origin.deadline)
    if (
      learner.teamCandidate &&
      learner.actor.userId === learner.accountId &&
      learner.context.scope.verifiedActor.supportCaseId === null &&
      origin.teamAccess?.accountId === learner.accountId
    )
      return { kind: 'team' as const, source: learner.accountId }
    // A família com alocação por perfil continua precisando do vínculo próprio.
    if (!origin.familyLegacy || !origin.accountId || !learner.familyId || !this.deps.communityOffer)
      return null
    const offer = await this.deps.communityOffer(origin.accountId, this.deps.clock())
    if (!offer) return null
    if (offer.expiresAt) learner.limitTo(offer.expiresAt.getTime())
    return { kind: 'family' as const, source: offer.id }
  }

  private async supplement(learner: ActivityLearner, libraryId: string, listed = false) {
    learner.assertCurrent()
    let pending = this.studyProofs.get(learner)
    if (!pending) {
      pending = this.resolveStudyProof(learner)
      this.studyProofs.set(learner, pending)
    }
    const proof = await pending
    if (!proof || (!listed && !(await this.deps.catalogue.library(learner, libraryId)))) return null
    learner.assertCurrent()
    // Chave de abertura, não um grant transferível. Não cria extensão de 30/90 dias.
    return {
      kind: proof.kind,
      key: deterministicSourceId(
        proof.kind === 'team'
          ? 'c2584458-d05b-43d5-bbdd-92b16e808c64'
          : 'f3e4dd67-1280-4426-a742-d824a8d828a7',
        [proof.source, learner.profileId, libraryId].join(':'),
      ),
    }
  }

  async supplementalLibraryKey(learner: ActivityLearner, libraryId: string) {
    return (await this.supplement(learner, libraryId))?.key ?? null
  }

  /**
   * Licença da biblioteca para a ação; fora dela, a continuidade 30/90 do trabalho iniciado
   * (P1-03). Indisponível nunca vira liberado nem negado.
   */
  // Duplas exigem sempre a licença da família.
  async allowed(
    learner: ActivityLearner,
    libraryId: string,
    action: AccessAction,
    attemptId: string | null,
  ) {
    const admission = await this.individualAccess(learner, libraryId, action, attemptId, false)
    if ('supplement' in admission) throw new ActivityAccessDeniedError()
    return admission
  }

  private attemptAccess(learner: ActivityLearner, attempt: AttemptRecord, action: AccessAction) {
    return this.individualAccess(
      learner,
      attempt.libraryId,
      action,
      attempt.id,
      !attempt.sharedSessionId,
    )
  }

  private async individualAccess(
    learner: ActivityLearner,
    libraryId: string,
    action: AccessAction,
    attemptId: string | null,
    solo = true,
    dispatch?: 'map_read',
  ) {
    const library = await this.deps.access.decide(
      {
        actor: learner.actor,
        resource: { kind: 'activity_library', libraryId, catalogAudience: 'family' },
        action,
      },
      dispatch,
    )
    if (library.status === 'allowed') {
      if (!library.actions.includes(action)) throw new ActivityAccessUnavailableError()
      return learner.admit(library)
    }
    if (solo && library.status === 'denied' && library.reason === 'not_covered') {
      const supplement = await this.supplement(learner, libraryId)
      if (supplement) return { supplement }
    }
    if (attemptId && action !== 'start') {
      const work = await this.deps.access.decide({
        actor: learner.actor,
        resource: { kind: 'activity_attempt', attemptId },
        action,
      })
      if (work.status === 'allowed') {
        if (!work.actions.includes(action)) throw new ActivityAccessUnavailableError()
        return learner.admit(work)
      }
      if (work.status === 'temporarily_unavailable') throw new ActivityAccessUnavailableError()
    }
    if (library.status === 'temporarily_unavailable') throw new ActivityAccessUnavailableError()
    throw new ActivityAccessDeniedError(deniedMessage(library))
  }

  /**
   * A tentativa da própria criança (outra criança recebe 404, sem revelar). Revisão retirada por
   * segurança encerra a tentativa aberta como bloqueada e responde 410; o histórico fica.
   */
  private async own(learner: ActivityLearner, attemptId: string) {
    const attempt = await this.deps.repository.findAttempt(attemptId)
    if (!attempt || attempt.profileId !== learner.profileId) throw attemptErrors.notFound()
    if (isOpenAttemptState(attempt.state)) {
      const execution = await this.deps.library.revisionExecution(attempt.revisionId)
      if (!execution) throw new ActivityAccessDeniedError()
      if (execution.blocksExecution) {
        await this.deps.repository.blockWithdrawnAttempt(
          learner,
          this.deps.library,
          attempt,
          this.deps.clock(),
        )
        throw new ActivityRevisionWithdrawnError()
      }
    }
    return attempt
  }

  private async pinned(revisionId: string) {
    const pinned = await this.deps.library.pinnedRevision(revisionId)
    if (!pinned) throw new ActivityAccessDeniedError()
    return pinned
  }

  // ── Leituras ───────────────────────────────────────────────────────────────────────────

  /** Bibliotecas publicadas que a licença atual da família cobre para esta criança. */
  async libraries(
    input: ActivityLearnerInput,
    rawQuery: unknown = {},
  ): Promise<LearnerLibraryPage> {
    const learner = await this.learner(input)
    const { relatedTo, ...query } = learnerLibraryQuery(rawQuery)
    const page = await this.deps.catalogue.libraries(learner, query, relatedTo)
    const access = this.deps.access.forLibraryPage?.() ?? this.deps.access
    const cards = await qualifyCataloguePage(
      page.items,
      async (library): Promise<LearnerLibraryCard | null> => {
        const license = await this.resolveLicense(learner, library.libraryId, access, true)
        return license ? { ...library, libraryLicenseId: license } : null
      },
    )
    learner.assertCurrent()
    return LearnerLibraryPageSchema.parse({ ...page, items: cards.filter((card) => card !== null) })
  }

  /**
   * Licença atual de leitura da biblioteca para a criança: o grant que a sustenta, ou `null` sem
   * licença. Indisponível nunca vira "sem licença". Serve ao catálogo e ao "Para fazer".
   */
  async readLicense(learner: ActivityLearner, libraryId: string): Promise<string | null> {
    return this.resolveLicense(learner, libraryId, this.deps.access)
  }

  private async resolveLicense(
    learner: ActivityLearner,
    libraryId: string,
    access: AccessReader,
    listed = false,
  ): Promise<string | null> {
    learner.assertCurrent()
    const decision = await access.decide({
      actor: learner.actor,
      resource: { kind: 'activity_library', libraryId, catalogAudience: 'family' },
      action: 'read',
    })
    if (decision.status === 'temporarily_unavailable') throw new ActivityAccessUnavailableError()
    if (decision.status !== 'allowed')
      return decision.reason === 'not_covered'
        ? ((await this.supplement(learner, libraryId, listed))?.key ?? null)
        : null
    if (!decision.actions.includes('read')) throw new ActivityAccessUnavailableError()
    learner.admit(decision)
    const license = decision.sourceGrantIds[0]
    if (!license) throw new ActivityAccessUnavailableError()
    return license
  }

  /** Point admission: sheet/invitation never depends on the first catalogue page. */
  async libraryAccess(input: ActivityLearnerInput, libraryId: string) {
    const learner = await this.learner(input)
    const library = await this.deps.catalogue.library(learner, libraryId)
    if (!library) throw attemptErrors.notFound()
    const decision = await this.individualAccess(learner, libraryId, 'start', null)
    const license = 'supplement' in decision ? decision.supplement.key : decision.sourceGrantIds[0]
    if (!license) throw new ActivityAccessUnavailableError()
    learner.assertCurrent()
    return LearnerLibraryAccessSchema.parse({ ...library, libraryLicenseId: license })
  }

  async activities(input: ActivityLearnerInput, libraryId: string, rawQuery: unknown = {}) {
    const learner = await this.learner(input)
    const { withProgress, ...query } = activityLibraryItemsQuery(rawQuery)
    await this.individualAccess(
      learner,
      libraryId,
      'read',
      null,
      true,
      withProgress ? 'map_read' : undefined,
    )
    // Mesmo recurso, perfil e ação de leitura. A chave de início exige uma decisão própria.
    const [catalogue, progress] = await Promise.all([
      this.deps.catalogue.activities(learner, libraryId, query),
      withProgress ? this.deps.repository.libraryProgress(learner.profileId, libraryId) : undefined,
    ])
    learner.assertCurrent()
    const { hasAssessments, ...page } = catalogue
    if (!withProgress) return page
    return {
      page,
      progress,
      ...(query.withAssessmentHint && hasAssessments !== undefined ? { hasAssessments } : {}),
    }
  }

  async libraryProgress(input: ActivityLearnerInput, libraryId: string) {
    const learner = await this.learner(input)
    await this.individualAccess(learner, libraryId, 'read', null)
    const cards = await this.deps.repository.libraryProgress(learner.profileId, libraryId)
    learner.assertCurrent()
    return cards
  }

  async list(
    input: ActivityLearnerInput,
    activityId?: string,
  ): Promise<readonly ActivityAttemptCard[]> {
    const learner = await this.learner(input)
    if (!activityId) {
      const recent = await this.deps.repository.recentAttemptCards(learner.profileId)
      learner.assertCurrent()
      return recent
    }
    const open = await this.deps.repository.openForLearner(learner, activityId)
    const cards = await this.cards(open ? [open] : [])
    learner.assertCurrent()
    return cards
  }

  /**
   * O histórico de uma atividade: a tentativa aberta, se houver, e a última entrega de cada forma,
   * da mais nova para a mais antiga. É o que a ficha da prova usa para mostrar o resultado e
   * oferecer a outra prova.
   */
  async history(
    input: ActivityLearnerInput,
    activityId: string,
  ): Promise<readonly ActivityAttemptCard[]> {
    const learner = await this.learner(input)
    const attempts = await this.deps.repository.historyForLearner(learner, activityId)
    const cards = await this.cards(attempts, true)
    learner.assertCurrent()
    return cards
  }

  private async cards(
    attempts: readonly AttemptRecord[],
    comForma = false,
  ): Promise<ActivityAttemptCard[]> {
    const titles = new Map<string, string>()
    const cards: ActivityAttemptCard[] = []
    for (const attempt of attempts) {
      let title = titles.get(attempt.revisionId)
      if (title === undefined) {
        title = (await this.deps.library.pinnedRevision(attempt.revisionId))?.content.title ?? ''
        titles.set(attempt.revisionId, title)
      }
      cards.push({
        attemptId: attempt.id,
        activityId: attempt.activityId,
        libraryId: attempt.libraryId,
        activityTitle: title,
        state: attempt.state,
        sharedSessionId: attempt.sharedSessionId,
        updatedAt: attempt.updatedAt.toISOString(),
        ...(comForma ? { variantId: attempt.variantId } : {}),
      })
    }
    return cards
  }

  async get(input: ActivityLearnerInput, attemptId: string): Promise<ActivityPlayerView> {
    const { learner, attempt } = await this.authorizedAttempt(input, attemptId)
    const view = await this.view(learner, attempt)
    learner.assertCurrent()
    return view
  }

  /** Same original Study/access window for consumers that must persist after the read. */
  private async authorizedAttempt(input: ActivityLearnerInput, attemptId: string) {
    const learner = await this.learner(input)
    const attempt = await this.own(learner, attemptId)
    await this.attemptAccess(learner, attempt, 'read')
    learner.assertCurrent()
    return { learner, attempt }
  }

  /** Para os contadores bastam a variante e as etapas. Evita ler projetos,
   * evidências e interações e recalcular a conclusão a cada lote. */
  async readForMeasurement(
    input: ActivityLearnerInput,
    attemptId: string,
  ): Promise<{ learner: ActivityLearner; view: ActivityMeasurementView }> {
    const { learner, attempt } = await this.authorizedAttempt(input, attemptId)
    const { content } = await this.readContent(attempt)
    learner.assertCurrent()
    return {
      learner,
      view: {
        attempt: toAttemptView(attempt),
        content,
        steps: attempt.policy.steps.map(({ stepId, stage }) => ({ stepId, stage })),
      },
    }
  }

  /**
   * A tentativa para o plano da prova do Arquiteto: só a dona (outra criança recebe 404), com a
   * licença atual, e se a atividade é uma prova.
   */
  async readForAssessmentPlan(
    input: ActivityLearnerInput,
    attemptId: string,
  ): Promise<{
    learner: ActivityLearner
    attemptId: string
    profileId: string
    assessment: boolean
  }> {
    const { learner, attempt } = await this.authorizedAttempt(input, attemptId)
    return {
      learner,
      attemptId: attempt.id,
      profileId: attempt.profileId,
      assessment: attempt.policy.interactionMode === 'assessment',
    }
  }

  // ── Começar, recomeçar, trocar variante ─────────────────────────────────────────────────

  private soloOrigin(learner: ActivityLearner, licenseId: string, team: boolean) {
    if (team)
      return {
        familyId: null,
        origin: { kind: 'team_study' as const, profileId: learner.profileId },
      }
    const familyId = learner.familyId
    if (!familyId) throw new ActivityAccessDeniedError()
    return {
      familyId,
      origin: { kind: 'family_library' as const, familyId, libraryLicenseId: licenseId },
    }
  }

  async start(input: ActivityLearnerInput, raw: unknown): Promise<ActivityPlayerView> {
    const command = parse(StartActivityAttemptCommandSchema, raw)
    const learner = await this.learner(input)
    const { origin } = command
    if (origin.kind !== 'family_library' && origin.kind !== 'current_library')
      throw attemptErrors.originUnavailable()
    const pinned = await this.startable(command.revisionId, command.variantId)
    if (origin.kind === 'current_library' && origin.libraryId !== pinned.revision.libraryId)
      throw new ActivityAccessDeniedError()
    // A mesma decisão atual e auditada do início resolve a fonte. Nunca usar a decisão
    // de leitura do mapa nem substituir uma licença explícita que deixou de valer.
    const decision = await this.individualAccess(learner, pinned.revision.libraryId, 'start', null)
    const allowed = 'supplement' in decision ? [decision.supplement.key] : decision.sourceGrantIds
    const licenseId = origin.kind === 'family_library' ? origin.libraryLicenseId : allowed[0]
    if (!licenseId || !allowed.includes(licenseId)) throw new ActivityAccessDeniedError()
    const source = this.soloOrigin(
      learner,
      licenseId,
      'supplement' in decision && decision.supplement.kind === 'team',
    )
    const policy = this.policy(pinned, command.variantId)
    const originalStart =
      'supplement' in decision
        ? null
        : await this.prepareStart(
            learner,
            pinned.revision.libraryId,
            attemptIdFor(learner.profileId, command.operationId),
            decision,
          )
    const now = originalStart?.startedAt ?? this.deps.clock()
    const { response } = await this.deps.repository.inLearnerOperation(
      learner,
      this.deps.library,
      { revisionId: pinned.revision.id, requireCurrent: true },
      {
        actorId: learner.profileId,
        operationId: command.operationId,
        kind: 'attempt.start',
        requestHash: requestHashOf('attempt.start', learner.profileId, command),
      },
      now,
      async (tx) => {
        const open = await this.deps.repository.findOpenSolo(
          learner.profileId,
          pinned.revision.activityId,
          tx,
        )
        if (open) {
          // Começar de novo pede "Recomeçar" ou "Trocar variante" explícitos.
          if (open.revisionId !== command.revisionId || open.variantId !== command.variantId)
            throw attemptErrors.version()
          return { attemptId: open.id }
        }
        const attempt = await this.deps.repository.insertAttempt(tx, {
          id: attemptIdFor(learner.profileId, command.operationId),
          profileId: learner.profileId,
          creatorAccountId: learner.accountId,
          ...source,
          libraryId: pinned.revision.libraryId,
          activityId: pinned.revision.activityId,
          revisionId: pinned.revision.id,
          variantId: command.variantId,
          libraryLicenseId: licenseId,
          policy,
          state: 'created',
          completedAt: null,
          completionMode: null,
          closedReason: null,
          predecessorAttemptId: null,
          sharedSessionId: null,
          startedAt: now,
        })
        if (attempt) {
          if (originalStart)
            await this.deps.repository.insertOriginalWorkStart(tx, originalStart, learner.profileId)
          return { attemptId: attempt.id }
        }
        throw attemptErrors.version()
      },
    )
    const attemptId = String(response.attemptId)
    return this.view(learner, await this.own(learner, attemptId))
  }

  /** Recomeçar: nova tentativa na revisão atual; a anterior fica preservada. */
  async restart(input: ActivityLearnerInput, attemptId: string, raw: unknown) {
    const command = parse(RestartAttemptCommandSchema, raw)
    return this.successor(input, attemptId, command, null, 'restarted')
  }

  /** Trocar de variante: sucessora com outro ponto de partida; nenhuma evidência é copiada. */
  async variantSuccessor(input: ActivityLearnerInput, attemptId: string, raw: unknown) {
    const command = parse(VariantSuccessorCommandSchema, raw)
    return this.successor(input, attemptId, command, command.variantId, 'variant_changed')
  }

  private async successor(
    input: ActivityLearnerInput,
    attemptId: string,
    command: Readonly<{ operationId: string; expectedVersion: number }>,
    variantId: string | null,
    reason: 'restarted' | 'variant_changed',
  ) {
    const learner = await this.learner(input)
    const previous = await this.own(learner, attemptId)
    if (previous.sharedSessionId) throw attemptErrors.closed()
    if (previous.state === 'blocked_by_policy' || previous.state === 'abandoned')
      throw attemptErrors.closed()
    if (variantId === previous.variantId) throw attemptErrors.version()
    const current = await this.deps.library.pinnedRevision(previous.revisionId)
    const currentId = current?.revision.current
      ? current.revision.id
      : await this.currentRevisionId(learner, previous)
    const nextVariant = variantId ?? previous.variantId
    const pinned = await this.startable(currentId, nextVariant)
    const decision = await this.individualAccess(learner, pinned.revision.libraryId, 'start', null)
    const licenseId =
      'supplement' in decision
        ? decision.supplement.key
        : decision.sourceGrantIds.includes(previous.libraryLicenseId)
          ? previous.libraryLicenseId
          : decision.sourceGrantIds[0]
    if (!licenseId) throw new ActivityAccessDeniedError()
    const source = this.soloOrigin(
      learner,
      licenseId,
      'supplement' in decision && decision.supplement.kind === 'team',
    )
    const policy = this.policy(pinned, nextVariant)
    const originalStart =
      'supplement' in decision
        ? null
        : await this.prepareStart(
            learner,
            pinned.revision.libraryId,
            attemptIdFor(learner.profileId, command.operationId),
            decision,
          )
    const now = originalStart?.startedAt ?? this.deps.clock()
    const { response } = await this.deps.repository.inLearnerOperation(
      learner,
      this.deps.library,
      { revisionId: pinned.revision.id, requireCurrent: true },
      {
        actorId: learner.profileId,
        operationId: command.operationId,
        kind: `attempt.${reason}`,
        requestHash: requestHashOf(`attempt.${reason}`, attemptId, command),
      },
      now,
      async (tx) => {
        await this.deps.repository.lockAttempt(tx, previous.id)
        const locked = await this.deps.repository.findAttempt(previous.id, tx)
        if (!locked) throw attemptErrors.notFound()
        if (locked.version !== command.expectedVersion) throw attemptErrors.version()
        if (await this.deps.repository.hasSuccessor(tx, previous.id)) throw attemptErrors.closed()
        if (isOpenAttemptState(locked.state))
          await this.deps.repository.casAttempt(
            tx,
            previous.id,
            command.expectedVersion,
            OPEN_ATTEMPT_STATES,
            { state: 'abandoned', closedReason: reason },
            now,
          )
        else if (locked.state === 'blocked_by_policy' || locked.state === 'abandoned')
          throw attemptErrors.closed()
        const next = await this.deps.repository.insertAttempt(tx, {
          id: attemptIdFor(learner.profileId, command.operationId),
          profileId: learner.profileId,
          creatorAccountId: learner.accountId,
          ...source,
          libraryId: pinned.revision.libraryId,
          activityId: pinned.revision.activityId,
          revisionId: pinned.revision.id,
          variantId: nextVariant,
          libraryLicenseId: licenseId,
          policy,
          state: 'created',
          completedAt: null,
          completionMode: null,
          closedReason: null,
          predecessorAttemptId: previous.id,
          sharedSessionId: null,
          startedAt: now,
        })
        if (!next) throw attemptErrors.version()
        if (originalStart)
          await this.deps.repository.insertOriginalWorkStart(tx, originalStart, learner.profileId)
        return { attemptId: next.id }
      },
    )
    const nextId = String(response.attemptId)
    return this.view(learner, await this.own(learner, nextId))
  }

  private async currentRevisionId(learner: ActivityLearner, previous: AttemptRecord) {
    const current = await this.deps.catalogue.currentRevision(
      learner,
      previous.libraryId,
      previous.activityId,
    )
    learner.assertCurrent()
    if (!current) throw attemptErrors.notCurrent()
    return current
  }

  /** Só a revisão vigente, não retirada, e variante doméstica começam. */
  async startable(revisionId: string, variantId: string): Promise<PinnedActivityRevision> {
    const pinned = await this.pinned(revisionId)
    if (pinned.revision.withdrawal?.blocksExecution) throw new ActivityRevisionWithdrawnError()
    if (!pinned.revision.current || pinned.revision.withdrawal) throw attemptErrors.notCurrent()
    const variant = pinned.content.variants.find((item) => item.id === variantId)
    if (variant?.audience !== 'home') throw new ActivityAccessDeniedError()
    return pinned
  }

  /**
   * Revisão fixada por quem já começou (a dupla): não precisa ser a vigente, mas a retirada por
   * segurança para tudo e só variante doméstica abre para a família.
   */
  async continuable(revisionId: string, variantId: string): Promise<PinnedActivityRevision> {
    const pinned = await this.pinned(revisionId)
    if (pinned.revision.withdrawal?.blocksExecution) throw new ActivityRevisionWithdrawnError()
    const variant = pinned.content.variants.find((item) => item.id === variantId)
    if (variant?.audience !== 'home') throw new ActivityAccessDeniedError()
    return pinned
  }

  policy(pinned: PinnedActivityRevision, variantId: string): ActivityCompletionPolicy {
    const policy = deriveCompletionPolicy(pinned.content, variantId)
    if (!policy) throw new ActivityAccessDeniedError()
    return policy
  }

  /** Prepare the same actual grant evidence before SQL; native writers persist it atomically. */
  async prepareStart(
    learner: ActivityLearner,
    libraryId: string,
    attemptId: string,
    decision: Extract<AccessDecision, { status: 'allowed' }>,
  ) {
    learner.assertCurrent()
    if (!this.deps.continuity) throw new ActivityAccessUnavailableError()
    const prepared = await this.deps.continuity.prepareStart(
      {
        profileId: learner.profileId,
        work: { kind: 'activity_attempt', attemptId },
        licensedResource: { kind: 'activity_library', libraryId, catalogAudience: 'family' },
      },
      this.deps.clock(),
      decision.sourceGrantIds,
      { evidence: (selection) => this.deps.repository.workStartEvidence(learner, selection) },
    )
    learner.assertCurrent()
    return prepared
  }

  // ── Pausar e retomar ───────────────────────────────────────────────────────────────────

  async pause(input: ActivityLearnerInput, attemptId: string, raw: unknown) {
    return this.toggle(input, attemptId, raw, 'paused')
  }
  async resume(input: ActivityLearnerInput, attemptId: string, raw: unknown) {
    return this.toggle(input, attemptId, raw, 'in_progress')
  }

  private async toggle(
    input: ActivityLearnerInput,
    attemptId: string,
    raw: unknown,
    to: 'paused' | 'in_progress',
  ) {
    const command = parse(AttemptVersionCommandSchema, raw)
    const learner = await this.learner(input)
    const attempt = await this.own(learner, attemptId)
    await this.attemptAccess(learner, attempt, 'continue')
    const from: readonly ActivityAttemptState[] =
      to === 'paused' ? ['created', 'in_progress', 'ready_for_review'] : ['paused']
    await this.deps.repository.inLearnerOperation(
      learner,
      this.deps.library,
      { revisionId: attempt.revisionId, requireCurrent: false, attemptId: attempt.id },
      {
        actorId: learner.profileId,
        operationId: command.operationId,
        kind: `attempt.${to}`,
        requestHash: requestHashOf(`attempt.${to}`, attemptId, command),
      },
      this.deps.clock(),
      async (tx) => {
        const next = await this.deps.repository.casAttempt(
          tx,
          attempt.id,
          command.expectedVersion,
          from,
          { state: to },
          this.deps.clock(),
        )
        return { attemptId: next.id }
      },
    )
    return this.view(learner, await this.own(learner, attemptId))
  }

  // ── Projeto ────────────────────────────────────────────────────────────────────────────

  private ownerOf(attempt: AttemptRecord): ProjectOwner {
    return attempt.sharedSessionId
      ? { kind: 'shared', sharedSessionId: attempt.sharedSessionId }
      : { kind: 'attempt', attemptId: attempt.id }
  }

  private projectStep(attempt: AttemptRecord, stepId: string) {
    return projectStepOf(attempt.policy.steps, stepId)
  }

  /**
   * Onde o BFF busca o projeto da etapa: a revisão salva mais recente ou, sem nenhuma, o começo
   * (material da criança fixado na revisão, ou a etapa anterior). O material só sai se for da
   * audiência `learner` (nunca a solução).
   */
  async projectSource(
    input: ActivityLearnerInput,
    attemptId: string,
    stepId: string,
  ): Promise<AttemptProjectSource> {
    const learner = await this.learner(input)
    const attempt = await this.own(learner, attemptId)
    // Quem saiu da dupla não acompanha o projeto que segue com o irmão.
    if (attempt.closedReason === 'withdrawn_from_pair') throw attemptErrors.notFound()
    await this.attemptAccess(learner, attempt, 'read')
    const pinned = await this.pinned(attempt.revisionId)
    if (pinned.revision.withdrawal?.blocksExecution) throw new ActivityRevisionWithdrawnError()
    const revisions = await this.deps.repository.revisions(this.ownerOf(attempt))
    learner.assertCurrent()
    return resolveProjectSource({
      steps: attempt.policy.steps,
      materials: pinned.materials,
      latest: (id) => latestRevisionOf(revisions, id),
      stepId,
    })
  }

  /** Material da criança citado pela variante (documento da etapa ou recurso), com o tipo. */
  async material(input: ActivityLearnerInput, attemptId: string, materialId: string) {
    const learner = await this.learner(input)
    const attempt = await this.own(learner, attemptId)
    await this.attemptAccess(learner, attempt, 'read')
    const pinned = await this.pinned(attempt.revisionId)
    if (pinned.revision.withdrawal?.blocksExecution) throw new ActivityRevisionWithdrawnError()
    const material = citedLearnerMaterial({
      content: pinned.content,
      variantId: attempt.variantId,
      materials: pinned.materials,
      materialId,
    })
    learner.assertCurrent()
    return material
  }

  /**
   * Confirma a revisão salva que o BFF gravou pela chave derivada do conteúdo. Salvar nunca é
   * bloqueado por pausa; duas abas na mesma revisão: a segunda recebe conflito.
   */
  async commitProject(
    input: ActivityLearnerInput,
    attemptId: string,
    stepId: string,
    raw: unknown,
  ) {
    const objects = this.deps.objects
    // F2: com as licenças ligadas, o commit leva a licença emitida no pedido da chave.
    const withPermit = objects ? parse(CommitAttemptProjectWithPermitSchema, raw) : null
    const command = withPermit ?? parse(CommitAttemptProjectCommandSchema, raw)
    const learner = await this.learner(input)
    const attempt = await this.own(learner, attemptId)
    this.projectStep(attempt, stepId)
    if (!isOpenAttemptState(attempt.state)) throw attemptErrors.closed()
    await this.attemptAccess(learner, attempt, 'edit')
    const owner = this.ownerOf(attempt)
    const ownerId = ownerIdOf(owner)
    // A licença tipada pela própria régua (já validada no esquema do comando): pelo esquema estendido
    // o tipo inferido da licença virava `{}` no typecheck.
    const permit = withPermit?.permit ? AttemptObjectPermitSchema.parse(withPermit.permit) : null
    if (objects && !permit) throw new ValidationError('Projeto inválido.')
    if (
      permit &&
      (permit.ownerKind !== owner.kind ||
        permit.ownerId !== ownerId ||
        permit.stepId !== stepId ||
        permit.sha256 !== command.sha256 ||
        permit.writerProfileId !== learner.profileId)
    )
      throw new ActivityAccessDeniedError()
    const now = this.deps.clock()
    const { response } = await this.deps.repository.inLearnerOperation(
      learner,
      this.deps.library,
      { revisionId: attempt.revisionId, requireCurrent: false, attemptId: attempt.id },
      {
        actorId: learner.profileId,
        operationId: command.operationId,
        kind: 'attempt.project',
        requestHash: requestHashOf('attempt.project', `${attemptId}:${stepId}`, command),
      },
      now,
      async (tx, beforeSql) => {
        if (attempt.sharedSessionId) {
          await this.deps.repository.lockSession(tx, attempt.sharedSessionId)
          await this.deps.repository.setOperator(
            tx,
            attempt.sharedSessionId,
            learner.profileId,
            now,
          )
        }
        await this.deps.repository.touchWorking(tx, attempt.id, now)
        const storageKey =
          objects && permit
            ? await objects.requireIssued(tx, permit, beforeSql)
            : attemptProjectKey(ownerId, stepId, command.sha256)
        const revision = await this.deps.repository.insertRevision(
          tx,
          owner,
          {
            id: revisionRowIdFor(ownerId, stepId, command.expectedRevision + 1),
            stepId,
            expectedRevision: command.expectedRevision,
            sha256: command.sha256,
            bytes: command.bytes,
            storageKey,
            writerProfileId: learner.profileId,
            operationId: command.operationId,
          },
          now,
        )
        return { stepId, revision: revision.revision, sha256: revision.sha256 }
      },
    )
    return { stepId, revision: Number(response.revision), sha256: String(response.sha256) }
  }

  /** Chave onde o BFF grava os bytes antes da confirmação (a mesma que o Members confirma). */
  async projectKey(input: ActivityLearnerInput, attemptId: string, stepId: string, sha256: string) {
    const learner = await this.learner(input)
    const attempt = await this.own(learner, attemptId)
    this.projectStep(attempt, stepId)
    if (!isOpenAttemptState(attempt.state)) throw attemptErrors.closed()
    await this.attemptAccess(learner, attempt, 'edit')
    if (!/^[0-9a-f]{64}$/.test(sha256)) throw new ValidationError('Projeto inválido.')
    const owner = this.ownerOf(attempt)
    const objects = this.deps.objects
    if (!objects) return { storageKey: attemptProjectKey(ownerIdOf(owner), stepId, sha256) }
    // F2: a intenção é registrada ANTES do PUT: uma licença por arquivo, com endereço novo.
    const { response } = await this.deps.repository.inLearnerOperation(
      learner,
      this.deps.library,
      { revisionId: attempt.revisionId, requireCurrent: false, attemptId: attempt.id },
      {
        actorId: learner.profileId,
        operationId: randomUUID(),
        kind: 'attempt.project-key',
        requestHash: requestHashOf('attempt.project-key', `${attemptId}:${stepId}`, { sha256 }),
      },
      this.deps.clock(),
      async (tx, beforeSql) => ({
        ...(await objects.issue(
          tx,
          {
            owner: { kind: owner.kind, id: ownerIdOf(owner) },
            writerProfileId: learner.profileId,
            stepId,
            sha256,
          },
          beforeSql,
        )),
      }),
    )
    return AttemptObjectPermitSchema.parse(response)
  }

  // ── Conferir, declarar e concluir ──────────────────────────────────────────────────────

  /**
   * Conferência no servidor: o texto do projeto precisa ser exatamente a revisão salva mais
   * recente (mesmo hash). O avaliador real roda fora da transação; queda vira
   * `technical_unavailable` (nunca aprovado) e pode ser repetida com outra operação.
   */
  async verify(
    input: ActivityLearnerInput,
    attemptId: string,
    raw: unknown,
    requestSignal?: AbortSignal,
  ) {
    const command = parse(VerifyAttemptCommandSchema, raw)
    const project = copyStudioProjectJson(command.project)
    const signal = AbortSignal.any([
      AbortSignal.timeout(155_000),
      ...(requestSignal ? [requestSignal] : []),
    ])
    signal.throwIfAborted()
    let learner = await this.learner(input)
    const attempt = await this.own(learner, attemptId)
    this.projectStep(attempt, command.stepId)
    if (!isOpenAttemptState(attempt.state)) throw attemptErrors.closed()
    await this.attemptAccess(learner, attempt, 'execute')
    const latest = latestRevisionOf(
      await this.deps.repository.revisions(this.ownerOf(attempt)),
      command.stepId,
    )
    const sha256 = sha256Hex(JSON.stringify(project))
    if (!latest || latest.revision !== command.revision || latest.sha256 !== sha256)
      throw attemptErrors.projectMismatch()
    const criteria = new Map<string, string>()
    for (const requirement of attempt.policy.requirements)
      if (requirement.kind === 'system_check' && requirement.projectStepId === command.stepId)
        criteria.set(requirement.criterionId, requirement.ruleRef)
    const results = await this.evaluate(attempt, learner, criteria, project, signal)
    signal.throwIfAborted()
    learner = await learner.requalifyAfterEvaluation()
    await this.attemptAccess(learner, attempt, 'execute')
    signal.throwIfAborted()
    const now = this.deps.clock()
    await this.deps.repository.inLearnerOperation(
      learner,
      this.deps.library,
      { revisionId: attempt.revisionId, requireCurrent: false, attemptId: attempt.id },
      {
        actorId: learner.profileId,
        operationId: command.operationId,
        kind: 'attempt.verify',
        requestHash: requestHashOf('attempt.verify', attemptId, {
          stepId: command.stepId,
          revision: command.revision,
          sha256,
        }),
      },
      now,
      async (tx) => {
        const current = latestRevisionOf(
          await this.deps.repository.revisions(this.ownerOf(attempt), tx),
          command.stepId,
        )
        if (!current || current.revision !== latest.revision || current.sha256 !== latest.sha256)
          throw attemptErrors.projectMismatch()
        await this.deps.repository.touchWorking(tx, attempt.id, now)
        await this.deps.repository.insertEvidence(
          tx,
          results.map((item) => ({
            id: evidenceIdFor(attempt.id, command.operationId, item.criterionId),
            attemptId: attempt.id,
            kind: 'project_check',
            stepId: command.stepId,
            criterionId: item.criterionId,
            projectRevision: latest.revision,
            projectSha256: latest.sha256,
            result: item.result,
            source: 'system',
            actorId: learner.profileId,
            withSupport: false,
            statement: null,
            evaluatorRelease: ACTIVITY_EVALUATOR_RELEASE,
            operationId: command.operationId,
          })),
          now,
        )
        return { checked: results.length }
      },
    )
    return this.view(learner, await this.own(learner, attemptId))
  }

  private async evaluate(
    attempt: AttemptRecord,
    learner: ActivityLearner,
    criteria: ReadonlyMap<string, string>,
    project: unknown,
    signal: AbortSignal,
  ): Promise<{ criterionId: string; result: 'passed' | 'not_yet' | 'technical_unavailable' }[]> {
    const unavailable = () =>
      [...criteria.keys()].map((criterionId) => ({
        criterionId,
        result: 'technical_unavailable' as const,
      }))
    if (!criteria.size) return []
    if (!this.deps.evaluator) return unavailable()
    try {
      const resolved = await this.deps.rules.resolve(
        {
          revisionId: attempt.revisionId,
          variantId: attempt.variantId,
          criteria: [...criteria].map(([criterionId, ruleRef]) => ({ criterionId, ruleRef })),
        },
        signal,
      )
      signal.throwIfAborted()
      if (!resolved) return unavailable()
      const byCriterion = new Map(resolved.criteria.map((item) => [item.criterionId, item.checks]))
      const checks = [
        ...new Map(
          resolved.criteria.flatMap((item) => item.checks ?? []).map((check) => [check.id, check]),
        ).values(),
      ]
      if (!checks.length) return unavailable()
      const evaluation = await this.deps.evaluator.evaluateObjectives({
        checks,
        project,
        initialProject: resolved.initialProject,
        referenceProjects: resolved.referenceProjects,
        signal,
        requester: learner.profileId,
        screenshots: false,
      })
      signal.throwIfAborted()
      const verdicts = new Map(evaluation.results.map((item) => [item.id, item.passed]))
      return [...criteria.keys()].map((criterionId) => {
        const checks = byCriterion.get(criterionId)
        return {
          criterionId,
          result:
            !checks?.length || checks.some((check) => !verdicts.has(check.id))
              ? 'technical_unavailable'
              : checks.every((check) => verdicts.get(check.id) === true)
                ? 'passed'
                : 'not_yet',
        }
      })
    } catch (error) {
      signal.throwIfAborted()
      this.deps.logger.warn('activity_attempt.verification_unavailable', {
        attemptId: attempt.id,
        error: error instanceof Error ? error.name : 'unknown',
      })
      return unavailable()
    }
  }

  /**
   * Declaração da criança (testei, joguei, contei o que mudou), com "tive ajuda". Jogar e
   * observar só valem sobre a revisão mais recente do projeto.
   */
  async recordParticipation(input: ActivityLearnerInput, attemptId: string, raw: unknown) {
    const command = parse(RecordParticipationCommandSchema, raw)
    const learner = await this.learner(input)
    const attempt = await this.own(learner, attemptId)
    if (!isOpenAttemptState(attempt.state)) throw attemptErrors.closed()
    const requirement = attempt.policy.requirements.find(
      (item) =>
        item.stepId === command.stepId &&
        ((item.kind === 'playtest' && command.criterionId === null) ||
          (item.kind === 'learner_declaration' && item.criterionId === command.criterionId)),
    )
    if (!requirement) throw attemptErrors.stepInvalid()
    await this.attemptAccess(learner, attempt, 'continue')
    const projectStepId =
      requirement.kind === 'playtest' || requirement.kind === 'learner_declaration'
        ? requirement.projectStepId
        : null
    let projectSha256: string | null = null
    if (projectStepId) {
      const latest = latestRevisionOf(
        await this.deps.repository.revisions(this.ownerOf(attempt)),
        projectStepId,
      )
      if (!latest || command.projectRevision !== latest.revision)
        throw attemptErrors.projectMismatch()
      projectSha256 = latest.sha256
    } else if (command.projectRevision !== null) throw attemptErrors.stepInvalid()
    const now = this.deps.clock()
    await this.deps.repository.inLearnerOperation(
      learner,
      this.deps.library,
      { revisionId: attempt.revisionId, requireCurrent: false, attemptId: attempt.id },
      {
        actorId: learner.profileId,
        operationId: command.operationId,
        kind: 'attempt.participation',
        requestHash: requestHashOf('attempt.participation', attemptId, command),
      },
      now,
      async (tx) => {
        if (projectStepId) {
          const current = latestRevisionOf(
            await this.deps.repository.revisions(this.ownerOf(attempt), tx),
            projectStepId,
          )
          if (
            !current ||
            current.revision !== command.projectRevision ||
            current.sha256 !== projectSha256
          )
            throw attemptErrors.projectMismatch()
        }
        await this.deps.repository.touchWorking(tx, attempt.id, now)
        await this.deps.repository.insertEvidence(
          tx,
          [
            {
              id: evidenceIdFor(attempt.id, command.operationId, command.criterionId ?? 'step'),
              attemptId: attempt.id,
              kind: 'participation',
              stepId: command.stepId,
              criterionId: command.criterionId,
              projectRevision: command.projectRevision,
              projectSha256,
              result: 'declared',
              source: 'learner',
              actorId: learner.profileId,
              withSupport: command.withSupport,
              statement: command.statement || null,
              evaluatorRelease: null,
              operationId: command.operationId,
            },
          ],
          now,
        )
        return { recorded: true }
      },
    )
    return this.view(learner, await this.own(learner, attemptId))
  }

  /**
   * Guarda uma resposta ou confere a regra interativa da revisão fixada. Salvar é um evento de
   * trabalho, sem aprovação. A resposta atual é individual, mesmo quando há uma dupla; não
   * fabrica contribuição, conclusão, prêmio nem interpretação pedagógica.
   */
  async recordInteraction(input: ActivityLearnerInput, attemptId: string, raw: unknown) {
    // A entrega da prova chega pela mesma rota, com todas as respostas em `items`.
    if (raw && typeof raw === 'object' && 'items' in raw)
      return this.submitInteractions(input, attemptId, raw)
    const command = parse(RecordActivityInteractionCommandSchema, raw)
    const learner = await this.learner(input)
    const attempt = await this.own(learner, attemptId)
    await this.attemptAccess(learner, attempt, command.action === 'submit' ? 'execute' : 'edit')
    const pinned = await this.continuable(attempt.revisionId, attempt.variantId)
    return this.writeInteractions(learner, attempt, command, [
      {
        ...this.preparedInteraction(learner, attempt, pinned, command.action, command),
        evidencePart: 'interaction',
      },
    ])
  }

  /**
   * A entrega da prova: as mesmas regras de cada resposta, todas conferidas antes de gravar, e uma
   * gravação só (uma versão, uma operação, tudo ou nada). Só na prova: nos jogos, cada etapa é
   * enviada quando a criança a termina.
   */
  private async submitInteractions(input: ActivityLearnerInput, attemptId: string, raw: unknown) {
    const command = parse(SubmitActivityInteractionsCommandSchema, raw)
    const learner = await this.learner(input)
    const attempt = await this.own(learner, attemptId)
    await this.attemptAccess(learner, attempt, 'execute')
    if (attempt.policy.interactionMode !== 'assessment')
      throw new ValidationError('Só a prova entrega várias respostas de uma vez.')
    const pinned = await this.continuable(attempt.revisionId, attempt.variantId)
    return this.writeInteractions(
      learner,
      attempt,
      command,
      command.items.map((item) => ({
        ...this.preparedInteraction(learner, attempt, pinned, 'submit', item),
        evidencePart: `interaction:${item.stepId}`,
      })),
    )
  }

  /** Confere uma resposta com a etapa da revisão fixada e a avalia, sem gravar nada. */
  private preparedInteraction(
    learner: ActivityLearner,
    attempt: AttemptRecord,
    pinned: PinnedActivityRevision,
    action: RecordActivityInteractionCommand['action'],
    answer: SubmitActivityInteractionsCommand['items'][number],
  ): PreparedInteraction {
    const step = pinned.content.variants
      .find((variant) => variant.id === attempt.variantId)
      ?.steps.find((item) => item.id === answer.stepId)
    if (
      step?.workspace.kind !== 'interactive' ||
      !attempt.policy.steps.some(
        (item) => item.stepId === answer.stepId && item.workspace === 'interactive',
      )
    )
      throw attemptErrors.stepInvalid()
    let state: ReturnType<typeof parseActivityInteractionState>
    try {
      state = parseActivityInteractionState(step.workspace.interaction, answer.state)
    } catch {
      throw new ValidationError('Resposta inválida para esta atividade.')
    }
    // Em prática, uma tentativa incorreta já vale como participação. Pular não pode valer.
    if (
      (state.kind === 'numeric' || state.kind === 'justification') &&
      state.blank &&
      (attempt.policy.interactionMode !== 'assessment' || action !== 'submit')
    )
      throw new ValidationError('Só é possível deixar uma questão em branco ao entregar a prova.')
    // O desenho e a fala da resposta explicada: só na prova e só a chave da própria criança,
    // desta tentativa e deste passo (o arquivo foi guardado pelo BFF na pasta do perfil).
    if (state.kind === 'justification' && (state.drawing || state.voice)) {
      const owner = { profileId: learner.profileId, attemptId: attempt.id, stepId: answer.stepId }
      if (
        attempt.policy.interactionMode !== 'assessment' ||
        (state.drawing && !examAnswerKeyBelongsTo(state.drawing.key, 'drawing', owner)) ||
        (state.voice && !examAnswerKeyBelongsTo(state.voice.key, 'voice', owner))
      )
        throw new ValidationError('O desenho ou a fala não pertencem a esta resposta.')
    }
    const answered = isActivityInteractionAnswered(step.workspace.interaction, state)
    if ((answer.support?.openedHints ?? 0) > step.workspace.interaction.hints.length)
      throw new ValidationError('A quantidade de pistas não corresponde a esta atividade.')
    if (
      action === 'submit' &&
      attempt.policy.policyVersion === 'sz-activity-attempt-v3' &&
      !answered
    )
      throw new ValidationError('Preencha uma resposta válida antes de registrar esta etapa.')
    const evaluation =
      action === 'submit' ? evaluateActivityInteraction(step.workspace.interaction, state) : null
    const payload = ActivityInteractionPayloadSchema.parse({
      version: 1,
      state,
      feedback: evaluation?.feedback ?? '',
      summary: evaluation?.summary ?? '',
      // A parte certa de um jogo em partes é guardada, mas ainda não é a resposta do jogo.
      submitted: action === 'submit' && answered && !evaluation?.marks?.includes('parte-certa'),
      ...(evaluation?.review ? { review: evaluation.review } : {}),
      ...(evaluation?.marks ? { marks: evaluation.marks } : {}),
    })
    return { answer, evaluation, payload }
  }

  /** Grava as respostas já conferidas numa transação: uma versão e um recibo para todas. */
  private async writeInteractions(
    learner: ActivityLearner,
    attempt: AttemptRecord,
    command: RecordActivityInteractionCommand | SubmitActivityInteractionsCommand,
    prepared: readonly (PreparedInteraction & Readonly<{ evidencePart: string }>)[],
  ) {
    const now = this.deps.clock()
    await this.deps.repository.inLearnerOperation(
      learner,
      this.deps.library,
      { revisionId: attempt.revisionId, requireCurrent: false, attemptId: attempt.id },
      {
        actorId: learner.profileId,
        operationId: command.operationId,
        kind: 'attempt.interaction',
        requestHash: requestHashOf('attempt.interaction', attempt.id, command),
      },
      now,
      async (tx) => {
        // inLearnerOperation já trava a tentativa e consulta o ledger antes deste callback.
        // O replay repete o recibo; uma segunda aba com outra operação encontra a versão nova.
        await this.deps.repository.casAttempt(
          tx,
          attempt.id,
          command.expectedVersion,
          OPEN_ATTEMPT_STATES,
          { state: 'in_progress' },
          now,
        )
        const previous = new Map(
          (await this.deps.repository.latestInteractions(attempt.id, tx)).map((item) => [
            item.stepId,
            item,
          ]),
        )
        const evidence = prepared.map(({ answer, evaluation, payload, evidencePart }) => {
          const previousInteraction = previous.get(answer.stepId)
          const previousPayload = previousInteraction
            ? ActivityInteractionPayloadSchema.parse(previousInteraction.interactionPayload)
            : undefined
          const support = mergeActivityInteractionSupport(
            answer,
            previousInteraction
              ? {
                  withSupport: previousInteraction.withSupport,
                  ...(previousPayload?.support ? { support: previousPayload.support } : {}),
                }
              : undefined,
          )
          const interactionPayload = {
            ...payload,
            ...(support.support ? { support: support.support } : {}),
          }
          // O envelope inclui a devolutiva privada e os apoios conservados da etapa. Se exceder
          // o CHECK do banco, a transação desfaz também o CAS e não consome a operação.
          assertActivityInteractionPayloadSize(interactionPayload)
          return {
            id: evidenceIdFor(attempt.id, command.operationId, evidencePart),
            attemptId: attempt.id,
            kind: 'interactive_response' as const,
            stepId: answer.stepId,
            criterionId: null,
            projectRevision: null,
            projectSha256: null,
            result: evaluation?.result ?? ('saved' as const),
            source: evaluation ? ('system' as const) : ('learner' as const),
            actorId: learner.profileId,
            withSupport: support.withSupport,
            statement: null,
            interactionPayload,
            evaluatorRelease: evaluation ? ACTIVITY_INTERACTION_EVALUATOR_RELEASE : null,
            operationId: command.operationId,
          }
        })
        await this.deps.repository.insertEvidence(tx, evidence, now)
        return { recorded: true }
      },
    )
    return this.view(learner, await this.own(learner, attempt.id))
  }

  /**
   * Conclui só com todos os requisitos da política (lidos na mesma transação, com a tentativa e
   * a dupla travadas). Falta só confirmação com papel e ninguém pode confirmar: encerra em
   * `closed_pending_validation`, sem data de conclusão e sem prêmio. Concluída, rende o prêmio da
   * atividade na mesma transação (trilhas por faixa, G2).
   */
  async complete(input: ActivityLearnerInput, attemptId: string, raw: unknown) {
    const command = parse(AttemptVersionCommandSchema, raw)
    const learner = await this.learner(input)
    const attempt = await this.own(learner, attemptId)
    await this.attemptAccess(learner, attempt, 'continue')
    const confirmerAvailable = await this.deps.confirmers.available(attempt)
    const now = this.deps.clock()
    await this.deps.repository.inLearnerOperation(
      learner,
      this.deps.library,
      { revisionId: attempt.revisionId, requireCurrent: false, attemptId: attempt.id },
      {
        actorId: learner.profileId,
        operationId: command.operationId,
        kind: 'attempt.complete',
        requestHash: requestHashOf('attempt.complete', attemptId, command),
      },
      now,
      async (tx) => {
        if (attempt.sharedSessionId)
          await this.deps.repository.lockSession(tx, attempt.sharedSessionId)
        await this.deps.repository.lockAttempt(tx, attempt.id)
        const current = await this.deps.repository.findAttempt(attempt.id, tx)
        if (!current) throw attemptErrors.notFound()
        if (current.version !== command.expectedVersion) throw attemptErrors.version()
        if (!isOpenAttemptState(current.state)) throw attemptErrors.closed()
        const { facts } = await this.facts(current, confirmerAvailable, tx)
        const decision = decideAttemptCompletion(current.policy, facts)
        if (decision.kind === 'incomplete') throw attemptErrors.incomplete()
        const next = await this.deps.repository.casAttempt(
          tx,
          current.id,
          command.expectedVersion,
          OPEN_ATTEMPT_STATES,
          decision.kind === 'complete'
            ? { state: 'completed', completedAt: now, completionMode: decision.mode }
            : { state: 'closed_pending_validation', closedReason: 'validation_unavailable' },
          now,
        )
        // Trilhas por faixa (G2): concluída, rende como uma aula (e pode completar a trilha ou
        // valer como desafio), na mesma transação. Encerrada sem conclusão não rende nada.
        if (next.state === 'completed')
          await this.deps.repository.awardCompletion(tx, current.activityId, now)
        return { state: next.state }
      },
    )
    const done = await this.own(learner, attemptId)
    this.deps.logger.info('activity_attempt.closed', { attemptId: done.id, state: done.state })
    return this.view(learner, done)
  }

  // ── Fatos e visão ──────────────────────────────────────────────────────────────────────

  private async facts(
    attempt: AttemptRecord,
    confirmerAvailable: boolean,
    tx?: Parameters<Repository['revisions']>[1],
  ): Promise<{
    facts: AttemptCompletionFacts
    revisions: readonly ProjectRevisionRecord[]
    evidence: readonly EvidenceRecord[]
    interactions: readonly ReturnType<typeof ActivityInteractionViewSchema.parse>[]
  }> {
    const revisions = await this.deps.repository.revisions(this.ownerOf(attempt), tx)
    let attemptIds = [attempt.id]
    if (attempt.sharedSessionId) {
      const session = await this.deps.repository.findSharedSession(attempt.sharedSessionId, tx)
      attemptIds = [
        ...new Set([
          attempt.id,
          ...(session?.participants.flatMap((item) => (item.attemptId ? [item.attemptId] : [])) ??
            []),
        ]),
      ]
    }
    const evidence = await this.deps.repository.evidence(attemptIds, tx)
    const own = evidence.filter((item) => item.attemptId === attempt.id)
    const interactionSteps = new Set(
      attempt.policy.steps
        .filter((step) => step.workspace === 'interactive')
        .map((step) => step.stepId),
    )
    const interactionRows = interactionSteps.size
      ? await this.deps.repository.latestInteractions(attempt.id, tx)
      : []
    const interactions = interactionRows
      .filter((item) => interactionSteps.has(item.stepId))
      .map((item) => {
        const payload = ActivityInteractionPayloadSchema.safeParse(item.interactionPayload)
        if (!payload.success) throw new ActivityAccessUnavailableError()
        return ActivityInteractionViewSchema.parse({
          stepId: item.stepId,
          state: payload.data.state,
          result: item.result,
          feedback: payload.data.feedback,
          summary: payload.data.summary,
          ...(payload.data.submitted !== undefined ? { submitted: payload.data.submitted } : {}),
          ...(payload.data.review ? { review: payload.data.review } : {}),
          ...(payload.data.marks ? { marks: payload.data.marks } : {}),
          ...(payload.data.support ? { support: payload.data.support } : {}),
          withSupport: item.withSupport,
          recordedAt: item.recordedAt.toISOString(),
        })
      })
    const startSha256: Record<string, string | null> = {}
    for (const step of attempt.policy.steps) {
      if (step.workspace !== 'project') continue
      startSha256[step.stepId] =
        step.start?.kind === 'material'
          ? step.start.sha256
          : step.start
            ? (latestRevisionOf(revisions, step.start.stepId)?.sha256 ?? null)
            : null
    }
    return {
      revisions,
      evidence,
      interactions,
      facts: {
        profileId: attempt.profileId,
        startSha256,
        projects: revisions.map((item) => ({
          stepId: item.stepId,
          revision: item.revision,
          sha256: item.sha256,
          writerProfileId: item.writerProfileId,
        })),
        // A conferência é do artefato: na dupla vale a de qualquer participante.
        checks: evidence
          .filter(
            (item) => item.kind === 'project_check' && item.criterionId && item.projectRevision,
          )
          .map((item) => ({
            stepId: item.stepId,
            criterionId: item.criterionId as string,
            revision: item.projectRevision as number,
            result: item.result as 'passed' | 'not_yet' | 'technical_unavailable',
          })),
        declarations: own
          .filter((item) => item.kind === 'participation')
          .map((item) => ({
            stepId: item.stepId,
            criterionId: item.criterionId,
            projectRevision: item.projectRevision,
            withSupport: item.withSupport,
          })),
        confirmations: own
          .filter((item) => item.kind === 'confirmation' && item.criterionId)
          .map((item) => ({
            stepId: item.stepId,
            criterionId: item.criterionId as string,
            role: item.source as 'guardian' | 'teacher' | 'professional',
            result: item.result as 'confirmed' | 'not_yet',
          })),
        interactions: interactions.map(({ stepId, result, withSupport, submitted, state }) => ({
          stepId,
          blankJustification: state.kind === 'justification' && state.blank === true,
          result,
          withSupport,
          ...(submitted !== undefined ? { submitted } : {}),
        })),
        confirmerAvailable,
      },
    }
  }

  private async readContent(attempt: AttemptRecord) {
    const pinned = await this.pinned(attempt.revisionId)
    if (pinned.revision.withdrawal?.blocksExecution) throw new ActivityRevisionWithdrawnError()
    const deferFeedback =
      attempt.policy.interactionMode === 'assessment' && attempt.state !== 'completed'
    const content = toLearnerActivityContent(pinned.content, attempt.variantId, {
      revealAssessmentHints: !deferFeedback,
    })
    if (!content) throw new ActivityAccessDeniedError()
    return { pinned, content, deferFeedback }
  }

  async view(learner: ActivityLearner, attempt: AttemptRecord): Promise<ActivityPlayerView> {
    learner.assertCurrent()
    if (attempt.profileId !== learner.profileId) throw attemptErrors.notFound()
    const { pinned, content, deferFeedback } = await this.readContent(attempt)
    const { facts, revisions, evidence, interactions } = await this.facts(attempt, true)
    const decision = decideAttemptCompletion(attempt.policy, facts)
    const missing = decision.kind === 'complete' ? [] : decision.missing
    const latestChecks = new Map<string, (typeof evidence)[number]>()
    for (const item of evidence)
      if (item.kind === 'project_check' && item.criterionId)
        latestChecks.set(`${item.stepId}:${item.criterionId}`, item)
    learner.assertCurrent()
    return ActivityPlayerViewSchema.parse({
      attempt: toAttemptView(attempt),
      activityTitle: pinned.content.title,
      revisionNumber: pinned.revision.number,
      revisionWithdrawn: pinned.revision.withdrawal !== null,
      content,
      steps: attempt.policy.steps.map((step) => ({
        stepId: step.stepId,
        stage: step.stage,
        latestRevision: step.projectStepId
          ? (latestRevisionOf(revisions, step.projectStepId)?.revision ?? 0)
          : 0,
        done: !missing.some((item) => item.stepId === step.stepId),
      })),
      checks: [...latestChecks.values()].map((item) => ({
        stepId: item.stepId,
        criterionId: item.criterionId,
        revision: item.projectRevision,
        result: item.result,
      })),
      ...(interactions.length
        ? {
            interactions: deferFeedback
              ? interactions.map(({ review: _review, marks: _marks, ...response }) => ({
                  ...response,
                  result: response.result === 'saved' ? 'saved' : 'pending',
                  feedback: '',
                  summary: '',
                }))
              : interactions,
          }
        : {}),
      ...(attempt.policy.interactionMode === 'assessment' && attempt.state === 'completed'
        ? { assessmentReview: toActivityAssessmentReview(pinned.content, attempt.variantId) }
        : {}),
      missing,
      context: {
        kind: 'activity',
        activityId: attempt.activityId,
        revisionId: attempt.revisionId,
        variantId: attempt.variantId,
        attemptId: attempt.id,
        origin: attempt.origin,
      },
    })
  }
}

function parse<T>(
  schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } },
  raw: unknown,
): T {
  const parsed = schema.safeParse(raw)
  if (!parsed.success) throw new ValidationError('Pedido inválido para esta atividade.')
  return parsed.data
}
