import { ValidationError } from '@sistemazero/core/errors'
import type { LearnerProfileActor } from '@sistemazero/core/family-identity'
import { ForbiddenError } from '@sistemazero/core/http'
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
import {
  ActivityAccessDeniedError,
  ActivityAccessUnavailableError,
  ActivityRevisionWithdrawnError,
} from '../../domain/activity-library/errors'
import type {
  HelpConversationWriter,
  ProfileAffiliationDirectory,
  SupportRoutingRepository,
} from '../../domain/ports/support-routing.port'
import {
  applicableDecision,
  canChangeRequest,
  GENERAL_HELP_TITLE,
  type HelpDelivery,
  type HelpRequestRecord,
  helpErrors,
  helpMessageId,
  helpRequestHash,
  helpRequestId,
  type StoredHelpRoute,
} from '../../domain/support-routing/support-route'
import type { LearningActor, LearningService } from '../learning/learning.service'
import type { LearnerGateSubject } from '../learning/lesson-section-gate'

/** Pedido vindo da borda: identidade dos cabeçalhos confiáveis e candidatos de vínculo do token. */
export type HelpLearnerInput = Readonly<{
  subject: LearnerGateSubject
  actor: LearningActor
  claimedInstitutionIds: readonly string[]
}>

type ActivityReader = {
  read(
    actor: LearnerProfileActor,
    revisionId: string,
    variantId: string | null,
  ): Promise<{ activityId: string; content: { title: string } }>
}

type VerifiedOrigin = Readonly<{ mediator: HelpMediator; delivery: HelpDelivery }>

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
      affiliations: ProfileAffiliationDirectory
      writer: HelpConversationWriter
      lessons: Pick<LearningService, 'helpOrigin'>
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
    const existing = await this.deps.repository.find(id)
    if (existing) return this.replay(existing, hash)

    const origin = await this.verifyOrigin(command.origin, input, learner.actor)
    const facts = await this.facts(origin.mediator, learner.profileId, input)
    const applicable = applicableDecision(
      decideHelpRoute({
        purpose: command.purpose,
        originKind: command.origin.kind,
        mediator: origin.mediator,
        affiliations: facts,
      }),
    )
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
        delivery: origin.delivery,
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
    )
    // Corrida com a mesma operação: quem perdeu devolve o resultado de quem ganhou.
    if (!created) {
      const winner = await this.deps.repository.find(id)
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
    const request = await this.ownRequest(input.requestId, learner.profileId)
    if (request.state === 'delivering') return this.deliver(request)
    if (!canChangeRequest(request.state)) throw helpErrors.state()
    if (request.version !== expectedVersion) throw helpErrors.version()
    const origin = await this.verifyOrigin(request.origin, input, learner.actor)
    const facts = await this.facts(origin.mediator, learner.profileId, input)
    const applicable = applicableDecision(
      decideHelpRoute({
        purpose: request.purpose,
        originKind: request.origin.kind,
        mediator: origin.mediator,
        affiliations: facts,
      }),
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
    )
    return this.deliver(started)
  }

  async cancel(input: HelpLearnerInput & { requestId: string; command: unknown }) {
    const { expectedVersion } = parseVersion(input.command)
    const learner = await this.learner(input)
    await this.ownRequest(input.requestId, learner.profileId)
    const canceled = await this.deps.repository.cancel(
      input.requestId,
      expectedVersion,
      { kind: 'learner', id: learner.profileId },
      this.deps.clock(),
    )
    return toRequestView(canceled)
  }

  async listOwn(input: Pick<HelpLearnerInput, 'subject' | 'actor'>) {
    const learner = await this.learner(input)
    const rows = await this.deps.repository.listForProfile(learner.profileId, MAX_OPEN_REQUESTS)
    return { requests: rows.map(toRequestView) }
  }

  /**
   * Entrega com lease curto: reserva, grava o recado sem transação aberta (id determinístico) e
   * conclui. Outra entrega em curso → 503 (quem tem o lease termina); falha ao gravar devolve o
   * lease e fica para o ciclo.
   */
  async deliver(request: HelpRequestRecord): Promise<HelpRequestResult> {
    const claim = await this.deps.repository.acquireDelivery(request.id, this.deps.clock())
    if (claim.kind === 'done') return deliveredResult(claim.request)
    if (claim.kind === 'busy') throw helpErrors.unavailable()
    let conversationId: string
    try {
      conversationId = await this.deps.writer.post(claim.request)
    } catch (error) {
      await this.deps.repository
        .releaseDelivery(request.id, claim.lease, this.deps.clock())
        .catch(() => {})
      this.deps.logger.warn('help.delivery_deferred', {
        requestId: request.id,
        error: error instanceof Error ? error.name : 'unknown',
      })
      throw helpErrors.unavailable()
    }
    const done = await this.deps.repository.finishDelivery(
      request.id,
      claim.lease,
      conversationId,
      this.deps.clock(),
    )
    this.deps.logger.info('help.request_delivered', {
      requestId: done.id,
      conversationId: done.conversationId,
    })
    return deliveredResult(done)
  }

  private async replay(existing: HelpRequestRecord, hash: string): Promise<HelpRequestResult> {
    if (existing.requestHash !== hash) throw helpErrors.operationConflict()
    if (existing.state === 'delivered') return deliveredResult(existing)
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
    if (profileId !== input.actor.userId) throw helpErrors.unavailable()
    return { profileId, actor: context.scope.actor }
  }

  private async ownRequest(requestId: string, profileId: string) {
    const request = await this.deps.repository.find(requestId)
    if (!request || request.profileId !== profileId) throw helpErrors.notFound()
    return request
  }

  private async facts(
    mediator: HelpMediator,
    profileId: string,
    input: HelpLearnerInput,
  ): Promise<AffiliationFacts> {
    // Origem com mediador conferido não depende dos vínculos gerais.
    if (mediator.kind !== 'none')
      return {
        state: 'known',
        activeInstitutionIds: [],
        principal: { state: 'not_applicable' },
        version: null,
      }
    return this.deps.affiliations.facts({
      profileId,
      claimedInstitutionIds: input.claimedInstitutionIds,
    })
  }

  private async verifyOrigin(
    origin: HelpOrigin,
    input: HelpLearnerInput,
    learnerActor: LearnerProfileActor,
  ): Promise<VerifiedOrigin> {
    switch (origin.kind) {
      case 'general':
        return {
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
        if (found.audience !== 'kids') throw helpErrors.originInvalid()
        return {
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
        // Biblioteca familiar sem educador designado: ajuda geral. Leitura conferida pela P1-03.
        if (!this.deps.activities) throw helpErrors.unavailable()
        let read: Awaited<ReturnType<ActivityReader['read']>>
        try {
          read = await this.deps.activities.read(learnerActor, origin.revisionId, null)
        } catch (error) {
          if (error instanceof ActivityAccessUnavailableError) throw helpErrors.unavailable()
          if (
            error instanceof ActivityAccessDeniedError ||
            error instanceof ActivityRevisionWithdrawnError
          )
            throw helpErrors.originInvalid()
          throw error
        }
        if (read.activityId !== origin.activityId) throw helpErrors.originInvalid()
        return {
          mediator: NO_MEDIATOR,
          delivery: {
            audience: 'kids',
            contextType: 'general',
            contextRef: null,
            courseId: null,
            lessonId: null,
            title: `Atividade · ${read.content.title}`.slice(0, 300),
            helpContext: null,
          },
        }
      }
      case 'workshop_occurrence':
        // Ocorrência oficial e educador da ocorrência chegam com a P1-15/P1-16.
        throw helpErrors.workshopUnavailable()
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

function deliveredResult(request: HelpRequestRecord): HelpRequestResult {
  if (request.state !== 'delivered' || !request.conversationId) throw helpErrors.state()
  return { state: 'delivered', requestId: request.id, conversationId: request.conversationId }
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
