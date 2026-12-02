import type {
  AffiliationFacts,
  HelpPendingReason,
  HelpQueueSummary,
  HelpRoutingDecision,
} from '@sistemazero/core/support-routing'
import type { HelpRequestRecord, StoredHelpRoute } from '../support-routing/support-route'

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
  /** Grava o pedido novo (pendente ou entregando) com o evento; `null` se a operação já existe. */
  create(
    request: NewHelpRequest,
    event: { kind: 'pending' | 'routed'; reason: string; actor: HelpActor },
    now: Date,
  ): Promise<HelpRequestRecord | null>
  /** Pendente → entregando (nova tentativa com a mesma versão esperada). */
  startDelivery(
    requestId: string,
    expectedVersion: number,
    route: StoredHelpRoute,
    actor: HelpActor,
    now: Date,
  ): Promise<HelpRequestRecord>
  /** Pendente continua pendente (nova tentativa sem destino): só versão e evento. */
  keepPending(
    requestId: string,
    expectedVersion: number,
    reason: HelpPendingReason,
    actor: HelpActor,
    now: Date,
  ): Promise<HelpRequestRecord>
  cancel(
    requestId: string,
    expectedVersion: number,
    actor: HelpActor,
    now: Date,
  ): Promise<HelpRequestRecord>
  /** Reserva a entrega por lease curto (transação curta, sem segurar conexão na escrita). */
  acquireDelivery(
    requestId: string,
    now: Date,
  ): Promise<
    | { kind: 'acquired'; request: HelpRequestRecord; lease: Date }
    | { kind: 'done'; request: HelpRequestRecord }
    | { kind: 'busy' }
  >
  /** Conclui a entrega de quem tem o lease; lease perdido sem conclusão = indisponível. */
  finishDelivery(
    requestId: string,
    lease: Date,
    conversationId: string,
    now: Date,
  ): Promise<HelpRequestRecord>
  /** Falha ao gravar: devolve o próprio lease e agenda a próxima tentativa (espera crescente). */
  releaseDelivery(requestId: string, lease: Date, now: Date): Promise<void>
  /** Pedidos em "entregando" com a próxima tentativa vencida e sem entrega em curso. */
  listStalled(now: Date, limit: number): Promise<HelpRequestRecord[]>
  listForProfile(profileId: string, limit: number): Promise<HelpRequestRecord[]>
  routesOf(conversationIds: readonly string[]): Promise<Map<string, HelpRouteRecord>>
  routeHistory(
    conversationId: string,
  ): Promise<{ route: HelpRouteRecord | null; events: HelpRouteEventRecord[] }>
  queueSummary(now: Date): Promise<HelpQueueSummary>
}

/**
 * Vínculos atuais do perfil para a ajuda geral. Sem o contrato de preferência principal no Auth,
 * a principal é `unknown` (nunca presumida). Indisponível nunca vira "sem vínculo".
 */
export interface ProfileAffiliationDirectory {
  facts(input: {
    profileId: string
    claimedInstitutionIds: readonly string[]
  }): Promise<AffiliationFacts>
}

/** Escrita do recado pelo núcleo de recados existente (consumido, nunca editado). */
export interface HelpConversationWriter {
  /** Grava a mensagem com id determinístico e devolve a conversa. Repetir não duplica. */
  post(request: HelpRequestRecord): Promise<string>
}
