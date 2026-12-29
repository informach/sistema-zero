import { ValidationError } from '@sistemazero/core/errors'
import type { LearnerProfileActor } from '@sistemazero/core/family-identity'
import { ForbiddenError } from '@sistemazero/core/http'
import type { AccountSessionLearningStorageContext as LearningStorageContext } from '@sistemazero/core/learning-identity'
import { AccountSessionLearningStorageContextSchema } from '@sistemazero/core/learning-identity'
import type { Logger } from '@sistemazero/core/logging'
import {
  type AffiliationFacts,
  decideHelpRoute,
  HELP_ROUTING_POLICY_VERSION,
  type HelpMediator,
  type HelpOrigin,
  HelpRequestCommandSchema,
  type HelpRequestResult,
  HelpRequestVersionCommandSchema,
  type HelpRequestView,
} from '@sistemazero/core/support-routing'
import { captureConversationDeliveryLifecycle } from '../../domain/conversations/conversation-delivery-lifecycle'
import { captureLearningStorageWindow } from '../../domain/learning/learning-storage-window'
import type { ConversationDeliveryLifecycleSource } from '../../domain/ports/conversation-delivery-lifecycle.port'
import type {
  HelpConversationWriter,
  ProfileAffiliationDirectory,
  SupportRoutingRepository,
} from '../../domain/ports/support-routing.port'
import { stableJson } from '../../domain/shared/stable-json'
import { captureProfileAffiliations } from '../../domain/support-routing/profile-affiliations'
import {
  applicableDecision,
  canChangeRequest,
  GENERAL_HELP_TITLE,
  HelpAcceptedLearningSourceSchema,
  type HelpDelivery,
  type HelpRequestRecord,
  HelpRoutingError,
  helpErrors,
  helpMessageId,
  helpRequestHash,
  helpRequestId,
  type StoredHelpRoute,
} from '../../domain/support-routing/support-route'
import type { LearningServiceActor } from '../learning/learning.service'
import type { LearningExecutionService } from '../learning/learning-execution.service'
import type { LearnerGateSubject } from '../learning/lesson-section-gate'

/** Pedido vindo da borda; vínculos atuais são consultados no Auth, fora do token. */
export type HelpLearnerInput = Readonly<{
  subject: LearnerGateSubject
  actor: LearningServiceActor
}>

type ActivityReader = {
  read(
    actor: LearnerProfileActor,
    revisionId: string,
    variantId: string | null,
  ): Promise<{ activityId: string; content: { title: string } }>
}

type VerifiedOrigin = Readonly<{
  mediator: HelpMediator
  delivery: HelpDelivery
  context: Extract<LearningStorageContext, { kind: 'learner_profile' }> | null
  assertCurrent: (() => unknown) | null
}>
/** A oficina ao vivo da criança, conferida pelo serviço das oficinas (vaga e acesso atuais). */
export type HelpWorkshopOriginReader = {
  workshopHelpOrigin(
    learnerId: string,
    occurrenceId: string,
  ): Promise<{
    educatorId: string
    /** A escola dona da turma; nulo na oficina oficial do Sistema Zero. */
    institutionId: string | null
    courseId: string
    lessonId: string | null
    title: string
  } | null>
}
export type HelpLessonOriginReader = {
  helpOrigin(
    actor: LearningServiceActor,
    subject: LearnerGateSubject,
    lessonId: string,
    sectionId: string,
  ): ReturnType<LearningExecutionService['helpOrigin']>
}

const NO_MEDIATOR: HelpMediator = { kind: 'none' }
const MAX_OPEN_REQUESTS = 50

/**
 * "Preciso de ajuda" da criança (P1-14). Confere a sessão de estudo no Auth, a origem e os vínculos
 * atuais; decide pela regra pura do Core. Sistema Zero recebe o recado; com vínculo e sem principal
 * válida o pedido fica guardado só com a família. Nada vindo do navegador escolhe destino.
 */
export class HelpRequestService {
  constructor(
    private readonly deps: {
      repository: SupportRoutingRepository
      lifecycle: ConversationDeliveryLifecycleSource
      affiliations: ProfileAffiliationDirectory
      writer: HelpConversationWriter
      lessons: HelpLessonOriginReader
      /** Oficinas ao vivo; ausente = a origem oficina continua indisponível. */
      workshops?: HelpWorkshopOriginReader
      activities?: ActivityReader
      clock: () => Date
      logger: Logger
    },
  ) {}

  async request(input: HelpLearnerInput & { command: unknown }): Promise<HelpRequestResult> {
    const parsed = HelpRequestCommandSchema.safeParse(input.command)
    if (!parsed.success) throw new ValidationError('Pedido de ajuda inválido.')
    const command = parsed.data
    const learner = await this.learner(input)
    const id = helpRequestId(learner.profileId, command.operationId)
    const hash = helpRequestHash(command)
    const existing = await this.deps.repository.findForLearner(id, learner.context)
    learner.window.assertCurrent()
    if (existing) return this.replay(existing, hash)

    const origin = await this.verifyOrigin(command.origin, input)
    const affiliations = await this.facts(origin.mediator, learner.profileId)
    const { facts } = affiliations
    const applicable = applicableDecision(
      decideHelpRoute({
        purpose: command.purpose,
        originKind: command.origin.kind,
        mediator: origin.mediator,
        affiliations: facts,
      }),
    )
    const accepted = await this.accept(this.narrowLearner(learner, origin, affiliations.proof), id)
    const now = this.deps.clock()
    const route: StoredHelpRoute | null =
      applicable.kind === 'deliver'
        ? {
            decision: applicable.decision,
            policyVersion: HELP_ROUTING_POLICY_VERSION,
            affiliationVersion: facts.state === 'known' ? facts.version : null,
          }
        : null
    const created = await this.deps.repository.create(
      {
        id,
        operationId: command.operationId,
        requestHash: hash,
        profileId: learner.profileId,
        accountId: input.actor.accountId,
        purpose: command.purpose,
        origin: command.origin,
        delivery: { ...origin.delivery, learningSource: accepted.source },
        body: command.body,
        spoken: command.spoken === true,
        state: route ? 'delivering' : 'route_pending',
        pendingReason: applicable.kind === 'pending' ? applicable.reason : null,
        route,
        messageId: helpMessageId(id),
      },
      {
        kind: route ? 'routed' : 'pending',
        reason: route ? route.decision.reason : (applicable as { reason: string }).reason,
        actor: { kind: 'learner', id: learner.profileId },
      },
      now,
      accepted.authorization,
    )
    learner.window.assertCurrent()
    accepted.assertCurrent()
    // Corrida com a mesma operação: quem perdeu devolve o resultado de quem ganhou.
    if (!created) {
      const winner = await this.deps.repository.findForLearner(id, learner.context)
      if (!winner) throw helpErrors.unavailable()
      return this.replay(winner, hash)
    }
    this.deps.logger.info('help.request_recorded', {
      requestId: created.id,
      state: created.state,
      originKind: command.origin.kind,
    })
    if (created.state === 'route_pending') return pendingResult(created)
    return this.deliver(created)
  }

  /** Nova tentativa de um pedido guardado: confere tudo de novo com os fatos atuais. */
  async retry(input: HelpLearnerInput & { requestId: string; command: unknown }) {
    const { expectedVersion } = parseVersion(input.command)
    const learner = await this.learner(input)
    const request = await this.ownRequest(input.requestId, learner)
    if (request.state === 'delivering') return this.deliver(request)
    if (!canChangeRequest(request.state)) throw helpErrors.state()
    if (request.version !== expectedVersion) throw helpErrors.version()
    const origin = await this.verifyOrigin(request.origin, input)
    const affiliations = await this.facts(origin.mediator, learner.profileId)
    const { facts } = affiliations
    const applicable = applicableDecision(
      decideHelpRoute({
        purpose: request.purpose,
        originKind: request.origin.kind,
        mediator: origin.mediator,
        affiliations: facts,
      }),
    )
    const accepted = await this.accept(
      this.narrowLearner(learner, origin, affiliations.proof),
      request.id,
    )
    const now = this.deps.clock()
    const actor = { kind: 'learner', id: learner.profileId } as const
    if (applicable.kind === 'pending')
      return pendingResult(
        await this.deps.repository.keepPending(
          request.id,
          expectedVersion,
          applicable.reason,
          actor,
          now,
          accepted.authorization,
        ),
      )
    const started = await this.deps.repository.startDelivery(
      request.id,
      expectedVersion,
      {
        decision: applicable.decision,
        policyVersion: HELP_ROUTING_POLICY_VERSION,
        affiliationVersion: facts.state === 'known' ? facts.version : null,
      },
      actor,
      now,
      {
        ...accepted.authorization,
        delivery: { ...origin.delivery, learningSource: accepted.source },
      },
    )
    learner.window.assertCurrent()
    accepted.assertCurrent()
    return this.deliver(started)
  }

  async cancel(input: HelpLearnerInput & { requestId: string; command: unknown }) {
    const { expectedVersion } = parseVersion(input.command)
    const learner = await this.learner(input)
    await this.ownRequest(input.requestId, learner)
    const canceled = await this.deps.repository.cancel(
      input.requestId,
      expectedVersion,
      { kind: 'learner', id: learner.profileId },
      this.deps.clock(),
      { context: learner.context },
    )
    learner.window.assertCurrent()
    return toRequestView(canceled)
  }

  async listOwn(input: Pick<HelpLearnerInput, 'subject' | 'actor'>) {
    const learner = await this.learner(input)
    const rows = await this.deps.repository.listForProfile(
      learner.profileId,
      MAX_OPEN_REQUESTS,
      learner.context,
    )
    learner.window.assertCurrent()
    return { requests: rows.map(toRequestView) }
  }

  /** Conclui a entrega com a linha travada; falha transitória fica para o ciclo e responde 503. */
  async deliver(request: HelpRequestRecord): Promise<HelpRequestResult> {
    try {
      const done = await this.deps.writer.deliver(request.id)
      if (!done.conversationId) throw helpErrors.state()
      this.deps.logger.info('help.request_delivered', {
        requestId: done.id,
        conversationId: done.conversationId,
      })
      return { state: 'delivered', requestId: done.id, conversationId: done.conversationId }
    } catch (error) {
      if (error instanceof HelpRoutingError && error.code !== 'HELP_ROUTE_UNAVAILABLE') throw error
      await this.deps.repository.deferDelivery(request.id, this.deps.clock()).catch(() => {})
      this.deps.logger.warn('help.delivery_deferred', {
        requestId: request.id,
        error: error instanceof Error ? error.name : 'unknown',
      })
      throw helpErrors.unavailable()
    }
  }

  private async replay(existing: HelpRequestRecord, hash: string): Promise<HelpRequestResult> {
    if (existing.requestHash !== hash) throw helpErrors.operationConflict()
    if (existing.state === 'delivered' && existing.conversationId)
      return { state: 'delivered', requestId: existing.id, conversationId: existing.conversationId }
    if (existing.state === 'route_pending') return pendingResult(existing)
    if (existing.state === 'canceled') return { state: 'canceled', requestId: existing.id }
    return this.deliver(existing)
  }

  /** Só a sessão de estudo atestada pelo Auth pede ajuda; o perfil é o do cabeçalho confiável. */
  private async learner(input: Pick<HelpLearnerInput, 'subject' | 'actor'>) {
    const context = await input.subject.storage.resolve()
    if (context.kind !== 'learner_profile')
      throw new ForbiddenError('O pedido de ajuda é feito pela criança, na sessão de estudo.')
    const profileId = context.scope.identity.profileId
    if (profileId !== input.actor.userId || context.scope.actor.userId !== input.actor.accountId)
      throw helpErrors.unavailable()
    const window = captureLearningStorageWindow(context, this.deps.clock)
    return { profileId, actor: context.scope.actor, context, window }
  }

  private async accept(
    learner: Awaited<ReturnType<HelpRequestService['learner']>>,
    requestId: string,
  ) {
    learner.window.assertCurrent()
    const request = {
        purpose: 'conversation_delivery' as const,
        operationId: requestId,
        profileIds: [learner.profileId],
      },
      proof = captureConversationDeliveryLifecycle(
        await this.deps.lifecycle.read(request),
        request,
        this.deps.clock,
      ),
      profileSnapshot = proof.facts.records[0]?.profile
    if (!profileSnapshot) throw helpErrors.unavailable()
    const source = HelpAcceptedLearningSourceSchema.safeParse({
      version: 'learning_conversation_v1',
      identity: learner.context.scope.identity,
      profileSnapshot,
    })
    if (!source.success) throw helpErrors.unavailable()
    const custody = profileSnapshot.custody,
      actualFamily = learner.context.scope.verifiedActor.familyId
    if (custody?.kind === 'family_account' && custody.familyId !== actualFamily)
      throw helpErrors.unavailable()
    learner.window.assertCurrent()
    proof.assertCurrent()
    return {
      source: source.data,
      authorization: { context: learner.context, lifecycle: proof.facts },
      assertCurrent: proof.assertCurrent,
    }
  }

  private async ownRequest(
    requestId: string,
    learner: Awaited<ReturnType<HelpRequestService['learner']>>,
  ) {
    const request = await this.deps.repository.findForLearner(requestId, learner.context)
    learner.window.assertCurrent()
    if (!request || request.profileId !== learner.profileId) throw helpErrors.notFound()
    return request
  }

  private async facts(
    mediator: HelpMediator,
    profileId: string,
  ): Promise<{
    facts: AffiliationFacts
    proof: ReturnType<typeof captureProfileAffiliations> | null
  }> {
    // Origem com mediador conferido não depende dos vínculos gerais.
    if (mediator.kind !== 'none')
      return {
        proof: null,
        facts: {
          state: 'known',
          activeInstitutionIds: [],
          principal: { state: 'not_applicable' },
          version: null,
        },
      }
    const request = { purpose: 'profile_help_affiliations' as const, profileId },
      proof = captureProfileAffiliations(
        await this.deps.affiliations.read(request),
        request,
        this.deps.clock,
      )
    const activeInstitutionIds = proof.snapshot.activeInstitutionIds
    return {
      proof,
      facts: {
        state: 'known',
        activeInstitutionIds,
        principal: activeInstitutionIds.length ? { state: 'unknown' } : { state: 'not_applicable' },
        version: null,
      },
    }
  }

  private narrowLearner(
    learner: Awaited<ReturnType<HelpRequestService['learner']>>,
    origin: VerifiedOrigin,
    affiliations: ReturnType<typeof captureProfileAffiliations> | null,
  ) {
    learner.window.assertCurrent()
    origin.assertCurrent?.()
    affiliations?.assertCurrent()
    let deadline = learner.window.deadline
    if (origin.context) {
      const found = origin.context.scope,
        original = learner.context.scope
      if (
        stableJson(found.identity) !== stableJson(original.identity) ||
        stableJson(found.actor) !== stableJson(original.actor) ||
        found.authorizationVersion !== original.authorizationVersion ||
        found.verifiedActor.familyId !== original.verifiedActor.familyId
      )
        throw helpErrors.unavailable()
      deadline = Math.min(
        deadline,
        captureLearningStorageWindow(origin.context, this.deps.clock).deadline,
      )
    }
    if (affiliations) deadline = Math.min(deadline, affiliations.deadline)
    const context = {
      ...learner.context,
      executionWindow: {
        checkedAt: learner.window.started.toISOString(),
        validUntil: new Date(deadline).toISOString(),
      },
    }
    return { ...learner, context, window: captureLearningStorageWindow(context, this.deps.clock) }
  }

  private async verifyOrigin(origin: HelpOrigin, input: HelpLearnerInput): Promise<VerifiedOrigin> {
    switch (origin.kind) {
      case 'general':
        return {
          context: null,
          assertCurrent: null,
          mediator: NO_MEDIATOR,
          delivery: {
            audience: 'kids',
            contextType: 'general',
            contextRef: null,
            courseId: null,
            lessonId: null,
            title: GENERAL_HELP_TITLE,
            helpContext: null,
          },
        }
      case 'lesson_section': {
        // Jornada por iniciativa própria: sem mediador da origem, segue a ajuda geral.
        const found = await this.deps.lessons.helpOrigin(
          input.actor,
          input.subject,
          origin.lessonId,
          origin.sectionId,
        )
        if (found.audience !== 'kids' || found.context.kind !== 'learner_profile')
          throw helpErrors.originInvalid()
        const context = AccountSessionLearningStorageContextSchema.parse(found.context)
        if (context.kind !== 'learner_profile') throw helpErrors.originInvalid()
        return {
          context,
          assertCurrent: found.assertCurrent,
          mediator: NO_MEDIATOR,
          delivery: {
            audience: 'kids',
            contextType: 'lesson_section',
            contextRef: `${origin.lessonId}:${origin.sectionId}`,
            courseId: found.courseId,
            lessonId: found.lessonId,
            title: found.title,
            helpContext: found.helpContext,
          },
        }
      }
      case 'activity': {
        // A leitura de conteúdo não atesta origem/educador nem conserva a licença até este efeito.
        // A P1-11 deve fornecer a inspeção privada qualificada antes de liberar este contexto.
        throw helpErrors.unavailable()
      }
      case 'workshop_occurrence': {
        // Vai à equipe do encontro, conferida agora (vaga e acesso da criança). Na turma de uma
        // escola (F2 da P1-14, 10/12/2026) a conversa é DA ESCOLA: a educadora a atende no app
        // Escola e a Caixa da equipe do Sistema Zero não a vê (decisão da dona).
        if (!this.deps.workshops) throw helpErrors.workshopUnavailable()
        const learner = await this.learner(input)
        const found = await this.deps.workshops.workshopHelpOrigin(
          learner.profileId,
          origin.occurrenceId,
        )
        if (!found) throw helpErrors.originInvalid()
        return {
          context: null,
          assertCurrent: null,
          mediator: found.institutionId
            ? {
                kind: 'institution',
                institutionId: found.institutionId,
                educatorId: found.educatorId,
              }
            : { kind: 'platform_educator', educatorId: found.educatorId },
          delivery: {
            audience: 'kids',
            contextType: 'workshop_occurrence',
            contextRef: origin.occurrenceId,
            courseId: found.courseId,
            lessonId: found.lessonId,
            title: found.title,
            helpContext: null,
          },
        }
      }
      case 'institution_assignment':
        // Tarefa institucional é da F2: nunca há destinatário institucional na F1.
        throw helpErrors.originInvalid()
    }
  }
}

function parseVersion(command: unknown) {
  const parsed = HelpRequestVersionCommandSchema.safeParse(command)
  if (!parsed.success) throw new ValidationError('Informe a versão do pedido.')
  return parsed.data
}

function pendingResult(request: HelpRequestRecord): HelpRequestResult {
  if (request.state !== 'route_pending' || !request.pendingReason) throw helpErrors.state()
  return {
    state: 'route_pending',
    requestId: request.id,
    reason: request.pendingReason,
    version: request.version,
  }
}

export function toRequestView(request: HelpRequestRecord): HelpRequestView {
  return {
    id: request.id,
    profileId: request.profileId,
    purpose: request.purpose,
    originKind: request.origin.kind,
    title: request.delivery.title,
    state: request.state,
    pendingReason: request.pendingReason,
    body: request.body,
    conversationId: request.conversationId,
    version: request.version,
    createdAt: request.createdAt.toISOString(),
    updatedAt: request.updatedAt.toISOString(),
  }
}
