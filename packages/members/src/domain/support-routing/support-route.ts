import { createHash } from 'node:crypto'
import { DomainError } from '@sistemazero/core/errors'
import {
  ConversationDeliveryLifecycleRecordSchema,
  LearnerStorageIdentitySchema,
} from '@sistemazero/core/learning-identity'
import type {
  HelpErrorCode,
  HelpOrigin,
  HelpPendingReason,
  HelpRequestCommand,
  HelpRequestState,
  HelpRoutingDecision,
  PedagogicalPurpose,
} from '@sistemazero/core/support-routing'
import { z } from 'zod'
import type { CourseAudience } from '../course/course'
import { deterministicSourceId } from '../gamification/source-id'
import type {
  TeacherHelpContext,
  TeacherThreadContext,
} from '../ports/teacher-thread-repository.port'

/**
 * Pedido de ajuda da criança (P1-14). A rota sai da origem conferida e dos vínculos atuais; o
 * navegador nunca escolhe dono ou destino. Pendente fica só com a família: sem recado, sem equipe.
 */
export class HelpRoutingError extends DomainError {
  constructor(
    readonly code: HelpErrorCode,
    message: string,
  ) {
    super(message)
  }
}

export const helpErrors = {
  originInvalid: () =>
    new HelpRoutingError('HELP_ORIGIN_INVALID', 'Não encontramos de onde veio este pedido.'),
  unavailable: () =>
    new HelpRoutingError(
      'HELP_ROUTE_UNAVAILABLE',
      'Não deu para enviar agora. Tente de novo em instantes.',
    ),
  workshopUnavailable: () =>
    new HelpRoutingError(
      'HELP_ROUTE_UNAVAILABLE',
      'A ajuda da oficina ainda não está disponível por aqui.',
    ),
  operationConflict: () =>
    new HelpRoutingError(
      'HELP_OPERATION_CONFLICT',
      'Este pedido já foi enviado com outro conteúdo.',
    ),
  version: () =>
    new HelpRoutingError(
      'HELP_VERSION_CONFLICT',
      'O pedido mudou enquanto você olhava. Atualize e tente de novo.',
    ),
  state: () =>
    new HelpRoutingError('HELP_INVALID_STATE', 'Este pedido não pode mais ser alterado.'),
  notFound: () => new HelpRoutingError('HELP_NOT_FOUND', 'Pedido não encontrado.'),
}

/** Namespaces fixos (nunca mudar: mudariam os ids de pedidos e mensagens já gravados). */
const HELP_REQUEST_NAMESPACE = '2f0d7c51-8a3e-4b96-9c14-6e5a0b7d3f21'
const HELP_MESSAGE_NAMESPACE = '9b4e1a27-3c6d-4f08-a5e2-7d19c0b84e63'
const HELP_EVENT_NAMESPACE = 'c71a5e09-4b28-4d3f-8e61-0a9f2d5b7c14'

/** Um pedido por (perfil, operação): o mesmo `operationId` de outro perfil é outro pedido. */
export const helpRequestId = (profileId: string, operationId: string) =>
  deterministicSourceId(HELP_REQUEST_NAMESPACE, `${profileId}:${operationId}`)
/** Mensagem do recado: a mesma em qualquer nova tentativa, para nunca duplicar. */
export const helpMessageId = (requestId: string) =>
  deterministicSourceId(HELP_MESSAGE_NAMESPACE, requestId)
export const helpEventId = (requestId: string, sequence: string) =>
  deterministicSourceId(HELP_EVENT_NAMESPACE, `${requestId}:${sequence}`)

/** Hash do comando inteiro (exceto `operationId`): repetir com outro conteúdo é conflito. */
export function helpRequestHash(command: HelpRequestCommand): string {
  const canonical = JSON.stringify({
    purpose: command.purpose,
    origin: canonicalOrigin(command.origin),
    body: command.body,
    spoken: command.spoken === true,
  })
  return createHash('sha256').update(canonical).digest('hex')
}

function canonicalOrigin(origin: HelpOrigin) {
  switch (origin.kind) {
    case 'lesson_section':
      return { kind: origin.kind, lessonId: origin.lessonId, sectionId: origin.sectionId }
    case 'activity':
      return { kind: origin.kind, activityId: origin.activityId, revisionId: origin.revisionId }
    case 'workshop_occurrence':
      return { kind: origin.kind, occurrenceId: origin.occurrenceId }
    case 'institution_assignment':
      return {
        kind: origin.kind,
        institutionId: origin.institutionId,
        assignmentId: origin.assignmentId,
      }
    case 'general':
      return { kind: origin.kind }
  }
}

/** Fatos imutáveis aceitos no pedido; não guarda SID ou reaproveita uma autorização vencida. */
export const HelpAcceptedLearningSourceSchema = z
  .strictObject({
    version: z.literal('learning_conversation_v1'),
    identity: LearnerStorageIdentitySchema,
    profileSnapshot: ConversationDeliveryLifecycleRecordSchema.shape.profile.unwrap(),
  })
  .superRefine((value, ctx) => {
    if (
      value.identity.profileId !== value.profileSnapshot.profileId ||
      value.identity.creatorAccountSnapshotId !== value.profileSnapshot.creatorAccountSnapshotId ||
      (value.identity.creatorAccountSnapshotId === null &&
        (value.identity.provenance.institutionId !==
          value.profileSnapshot.provenance?.institutionId ||
          value.identity.provenance.registrationId !==
            value.profileSnapshot.provenance?.registrationId)) ||
      value.profileSnapshot.status !== 'active' ||
      value.profileSnapshot.admissionState !== 'ready'
    )
      ctx.addIssue({ code: 'custom', message: 'A origem aceita não corresponde ao perfil atual.' })
  })
  .readonly()
export type HelpAcceptedLearningSource = z.infer<typeof HelpAcceptedLearningSourceSchema>

/** Como o recado é gravado, montado no servidor a partir da origem conferida. */
export type HelpDelivery = Readonly<{
  /** Ausente apenas em dados históricos; o escritor nativo não adivinha a proveniência. */
  learningSource?: HelpAcceptedLearningSource | null
  audience: CourseAudience
  contextType: Extract<TeacherThreadContext, 'lesson_section' | 'general' | 'workshop_occurrence'>
  contextRef: string | null
  courseId: string | null
  lessonId: string | null
  title: string
  helpContext: TeacherHelpContext | null
}>

export const GENERAL_HELP_TITLE = 'Preciso de ajuda'

/** Destino decidido ao entrar em entrega; o ciclo de recuperação conclui com ele. */
export type StoredHelpRoute = Readonly<{
  decision: Extract<HelpRoutingDecision, { kind: 'routed' }>
  policyVersion: string
  affiliationVersion: number | null
}>

export type HelpRequestRecord = Readonly<{
  id: string
  operationId: string
  requestHash: string
  profileId: string
  accountId: string
  purpose: PedagogicalPurpose
  origin: HelpOrigin
  delivery: HelpDelivery
  body: string | null
  spoken: boolean
  state: HelpRequestState
  pendingReason: HelpPendingReason | null
  route: StoredHelpRoute | null
  conversationId: string | null
  messageId: string
  version: number
  attempts: number
  createdAt: Date
  updatedAt: Date
}>

/** Só o pedido guardado (pendente) pode ser reenviado ou cancelado. */
export const canChangeRequest = (state: HelpRequestState) => state === 'route_pending'

/** Decisão pedagógica aplicável: Sistema Zero ou a escola da oficina entregam; o resto não sai da família. */
export type ApplicableDecision =
  | Readonly<{ kind: 'deliver'; decision: Extract<HelpRoutingDecision, { kind: 'routed' }> }>
  | Readonly<{ kind: 'pending'; reason: HelpPendingReason }>

/**
 * Rota que tem quem a receba. Sistema Zero sempre. A escola (F2 da P1-14, 10/12/2026) só quando
 * a origem a mediou com a educadora conferida: a ajuda pedida na oficina de uma turma da escola,
 * que a educadora atende no app Escola. A fila de coordenação da escola (ajuda geral com principal
 * escolhida) ainda não tem leitor: continua guardada com a família.
 */
export function isDeliverableRoute(decision: Extract<HelpRoutingDecision, { kind: 'routed' }>) {
  if (decision.owner.kind === 'platform') return true
  return (
    decision.reason === 'origin_owner' &&
    decision.state === 'assigned' &&
    decision.responsibleAdultId !== null
  )
}

/**
 * Destino institucional sem leitor nunca é entregue a um destinatário inexistente: o pedido fica
 * guardado na família, como a principal pendente. Canal formal não passa por aqui (o Helpdesk o
 * atende); indisponível não grava nada.
 */
export function applicableDecision(decision: HelpRoutingDecision): ApplicableDecision {
  if (decision.kind === 'unavailable') throw helpErrors.unavailable()
  if (decision.kind === 'formal_channel') throw helpErrors.originInvalid()
  if (decision.kind === 'route_pending') return { kind: 'pending', reason: decision.reason }
  if (isDeliverableRoute(decision)) return { kind: 'deliver', decision }
  return { kind: 'pending', reason: 'principal_required' }
}

/** Retry backoff only; never extends the authorization or creates a delivery lease. */
export function nextDeliveryAttempt(now: Date, attempts: number): Date {
  const delay = Math.min(6 * 60 * 60_000, 60_000 * 2 ** Math.max(0, attempts - 1))
  return new Date(now.getTime() + delay)
}
