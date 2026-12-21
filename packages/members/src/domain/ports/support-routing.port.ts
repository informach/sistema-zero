import type {
  AccountSessionLearningStorageContext,
  ConversationDeliveryLifecycle,
  LearningStorageContext,
} from '@sistemazero/core/learning-identity'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import type {
  HelpPendingReason,
  HelpQueueSummary,
  HelpRoutingDecision,
  ProfileAffiliationsRequest,
  ProfileAffiliationsSnapshot,
} from '@sistemazero/core/support-routing'
import type { StaffConversationTarget } from '../conversations/learning-conversation'
import type { GuardianActionAuthorization } from '../guardians/guardian-action-authorization'
import type { HelpRequestRecord, StoredHelpRoute } from '../support-routing/support-route'
import type { GuardianConversationHeader } from './guardian-conversation-reader.port'
export type HelpRequestAcceptance = Readonly<{
  context: Extract<AccountSessionLearningStorageContext, { kind: 'learner_profile' }>
  lifecycle: ConversationDeliveryLifecycle
}>
export type HelpRequestCancellationAuthority =
  | Readonly<{ context: Extract<LearningStorageContext, { kind: 'learner_profile' }> }>
  | Readonly<{ guardian: GuardianActionAuthorization }>

export type HelpActor = Readonly<{ kind: 'learner' | 'guardian' | 'system'; id: string | null }>

export type NewHelpRequest = Omit<
  HelpRequestRecord,
  'version' | 'attempts' | 'createdAt' | 'updatedAt' | 'conversationId'
>

export type RoutedDecision = Extract<HelpRoutingDecision, { kind: 'routed' }>

export type HelpRouteRecord = Readonly<{
  conversationId: string
  purpose: HelpRequestRecord['purpose']
  originKind: HelpRequestRecord['origin']['kind']
  ownerKind: 'platform' | 'institution'
  ownerInstitutionId: string | null
  state: 'assigned' | 'institution_coordination_queue' | 'escalated'
  reason: RoutedDecision['reason']
  policyVersion: string
  decidedAt: Date
}>

export type HelpRouteEventRecord = Readonly<{
  kind: 'pending' | 'routed' | 'delivered' | 'retried' | 'canceled'
  reason: string | null
  actorKind: HelpActor['kind']
  occurredAt: Date
}>

/** Persistência do roteamento. Cada efeito é uma transação; o pedido é o ponto de retomada. */
export interface SupportRoutingRepository {
  find(requestId: string): Promise<HelpRequestRecord | null>
  findForLearner(
    requestId: string,
    context: LearningStorageContext,
  ): Promise<HelpRequestRecord | null>
  /** Grava o pedido novo (pendente ou entregando) com o evento; `null` se a operação já existe. */
  create(
    request: NewHelpRequest,
    event: { kind: 'pending' | 'routed'; reason: string; actor: HelpActor },
    now: Date,
    accepted?: HelpRequestAcceptance,
  ): Promise<HelpRequestRecord | null>
  /** Pendente → entregando (nova tentativa com a mesma versão esperada). */
  startDelivery(
    requestId: string,
    expectedVersion: number,
    route: StoredHelpRoute,
    actor: HelpActor,
    now: Date,
    accepted?: HelpRequestAcceptance & Readonly<{ delivery: HelpRequestRecord['delivery'] }>,
  ): Promise<HelpRequestRecord>
  /** Pendente continua pendente (nova tentativa sem destino): só versão e evento. */
  keepPending(
    requestId: string,
    expectedVersion: number,
    reason: HelpPendingReason,
    actor: HelpActor,
    now: Date,
    accepted?: HelpRequestAcceptance,
  ): Promise<HelpRequestRecord>
  cancel(
    requestId: string,
    expectedVersion: number,
    actor: HelpActor,
    now: Date,
    authorization?: HelpRequestCancellationAuthority,
  ): Promise<HelpRequestRecord>
  /**
   * O responsável cancela o pedido JÁ ENTREGUE (Mesa da família, lote 6): a conversa da criança
   * esperando a equipe e sem nenhuma mensagem dela vai a `resolved`, e o evento `canceled` do
   * responsável fica no pedido entregue ligado à conversa. Estado diferente do esperado: 409.
   */
  withdrawConversation(
    conversationId: string,
    expected: Readonly<{
      lastMessageSequence: number
      workflowStatus: 'waiting_teacher' | 'waiting_student' | 'resolved'
    }>,
    actor: HelpActor,
    now: Date,
    guardian: GuardianActionAuthorization,
  ): Promise<{ conversation: GuardianConversationHeader; route: HelpRouteRecord }>
  /** Falha transitória ao entregar: agenda a próxima tentativa do ciclo. */
  deferDelivery(requestId: string, now: Date): Promise<void>
  /** Read-only recovery selector. The native writer owns all effects and the receipt in one transaction. */
  listStalled(now: Date, limit: number): Promise<HelpRequestRecord[]>
  listForProfile(
    profileId: string,
    limit: number,
    context: LearningStorageContext,
  ): Promise<HelpRequestRecord[]>
  routesOf(conversationIds: readonly string[]): Promise<Map<string, HelpRouteRecord>>
  routeHistory(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
  ): Promise<{ route: HelpRouteRecord | null; events: HelpRouteEventRecord[] }>
  queueSummary(
    authority: ResolvedStaffConversationAuthorization,
    now: Date,
  ): Promise<HelpQueueSummary>
}

/**
 * Vínculos atuais do perfil para a ajuda geral. Sem o contrato de preferência principal no Auth,
 * a principal é `unknown` (nunca presumida). Indisponível nunca vira "sem vínculo".
 */
export interface ProfileAffiliationDirectory {
  read(input: ProfileAffiliationsRequest): Promise<ProfileAffiliationsSnapshot>
}

/** Escrita do recado pelo núcleo de recados existente (consumido, nunca editado). */
export interface HelpConversationWriter {
  /** Accepted ledger + current lifecycle; message, route, event and receipt commit together. */
  deliver(requestId: string): Promise<HelpRequestRecord>
}
