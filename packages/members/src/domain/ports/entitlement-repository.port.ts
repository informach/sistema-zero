import type { EntitlementAggregate } from '../entitlement/entitlement.aggregate'
import type { EntitlementStatus } from '../entitlement/entitlement.status'
import type { EntitlementReadModel } from '../entitlement/entitlement-read-model'
import type { CourseEntitlementReadDecision } from './entitlement-access-read.port'

/** Sumário de um membro (1 linha = 1 usuário com ≥1 matrícula) para a listagem admin. */
export interface MemberSummary {
  userId: string
  /** Total de matrículas (qualquer status). */
  totalCount: number
  /** Matrículas com acesso atual comprovado. O total físico permanece separado. */
  activeCount: number
  /** `granted_at` mais recente entre as matrículas do membro (ordenação da lista). */
  lastGrantedAt: Date
  /** Cursos referenciados pelas matrículas (slugs distintos, sem nulos). */
  courseRefs: string[]
}

/** Filtro da listagem admin de membros. Membership por HAVING (contagens são do conjunto TODO). */
export interface ListMembersFilter {
  /** Responsáveis com chave Kids ou matrícula específica de curso para pais. */
  learner?: 'parents'
  /** Mantém membros com ≥1 matrícula nesse status (`active` = predicado runtime). */
  status?: EntitlementStatus
  /** Mantém membros com ≥1 matrícula nesse `courseRef`. */
  courseRef?: string
  limit: number
  offset: number
}

export interface ListMembersResult {
  items: MemberSummary[]
  /** Nº de membros (grupos) que passam no filtro — NÃO o nº de matrículas. */
  total: number
}

export interface SubscriptionStatusUpdateResult {
  /** Nº de matrículas alteradas. */
  affected: number
  /** Usuários distintos afetados — usado para invalidar caches downstream. */
  userIds: string[]
}

/**
 * Persistência da matrícula. `save` é uma inserção idempotente (ON CONFLICT DO
 * NOTHING na `idempotencyKey`); `update` usa concorrência otimista (`version`).
 */
export interface EntitlementRepository {
  findByIdempotencyKey(idempotencyKey: string): Promise<EntitlementAggregate | null>
  /** Por id (admin: gerenciar uma matrícula específica). `null` se não existe. */
  findById(id: string): Promise<EntitlementAggregate | null>
  /** Insere; se a `idempotencyKey` já existe, NÃO faz nada e retorna `false`. */
  save(entitlement: EntitlementAggregate): Promise<boolean>
  /**
   * Insere todas as matrículas numa única unidade atômica. Se qualquer índice único
   * conflitar, nenhuma linha nova fica persistida e retorna `false`.
   */
  saveMany(entitlements: EntitlementAggregate[]): Promise<boolean>
  /** `UPDATE ... WHERE id = ? AND version = ?` → `false` se houve conflito de versão. */
  update(entitlement: EntitlementAggregate): Promise<boolean>
  /** Proved course decision, with an unchanged primary receipt and separate resource union.
   * Unknown authority is review, distinct from known absence/inactivity. */
  resolveCourseAccess(
    userId: string,
    courseRef: string,
    now: Date,
    opts?: { masterType?: 'all_courses' | 'all_kids_courses' | null },
  ): Promise<CourseEntitlementReadDecision>
  /** One bounded MVCC query for card windows, including proved future continuation. */
  resolveCourseAccessBatch(
    userId: string,
    courseRefs: readonly string[],
    now: Date,
    opts?: { masterType?: 'all_courses' | 'all_kids_courses' | null },
  ): Promise<ReadonlyMap<string, CourseEntitlementReadDecision>>
  /** Only currently proved grants. Returned models cannot be passed to a writer. */
  listActiveByUser(userId: string, now: Date): Promise<EntitlementReadModel[]>
  /**
   * A âncora da renovação antecipada (lote 15, `stackOnActiveSameOffer`): o maior fim de período
   * pago comprovado depois de `now`, inclusive alocações futuras, de COMPRA (`sourceKind: 'payment'`,
   * nunca assinatura), da mesma oferta (`snapshot.offerSlug`) e de prazo fixo
   * (`snapshot.accessPolicy.mode = 'fixed'`). `excludeSourceId` tira as matrículas da própria
   * compra (a reentrega do mesmo pagamento não empilha sobre si mesma). `asOf` confere a prova
   * no processamento; não confundir com a data histórica do pagamento. `null` = nenhuma.
   * Compra anterior sem prova disponível exige recuperação; nunca ignorá-la para sobrepor prazos.
   */
  latestActiveFixedExpiry(
    userId: string,
    offerSlug: string,
    now: Date,
    excludeSourceId?: string,
    asOf?: Date,
  ): Promise<Date | null>
  /**
   * Lote 16 (a contagem das famílias pagantes pelo código, rota interna do `institutions`): o
   * subconjunto de `accountIds` com um período financeiro atual comprovado (uma restauração
   * manual após estorno continua dando acesso, mas não conta como pagamento)
   * (`sourceKind` `payment` ou `subscription`) do plano pelo código (`snapshot.offerSlug` em
   * TEXTO, `plano-familia-codigo` ou com o prefixo `plano-familia-codigo-`) e que não vem de
   * instituição (`sourceId` sem `institution:`). Contas distintas. ⚠️ Espelho SQL do
   * `isPaidCodePlanEntitlement` do core: mudou lá, mude aqui (e no falso em memória).
   */
  listCodePlanPayerAccounts(accountIds: readonly string[], now: Date): Promise<string[]>
  /** Original receipts and effective access, scoped to the account. Null means absent/foreign;
   * an owned historical receipt without qualified authority remains an explicit review model. */
  readAccessByIds(
    userId: string,
    ids: readonly string[],
    now: Date,
  ): Promise<ReadonlyMap<string, EntitlementReadModel | null>>
  /** TODAS as matrículas do aluno (qualquer status), mais recentes primeiro (admin). */
  listByUserId(userId: string): Promise<EntitlementAggregate[]>
  /**
   * Listagem admin de MEMBROS (distinct user com sumário), paginada. Agrupa por
   * `user_id`; `total` é a contagem de GRUPOS (não de linhas). `now` alimenta o
   * `activeCount`. Ordena por `max(granted_at)` desc + `user_id` (paginação estável).
   */
  listMembers(filter: ListMembersFilter, now: Date): Promise<ListMembersResult>
  /**
   * Revoga (corte imediato) TODAS as matrículas da assinatura num único UPDATE
   * atômico — sem load-mutate-save por linha (evita lost-update sob concorrência
   * com um grant de renovação). Idempotente: não toca em quem já está `revoked`.
   * Retorna linhas afetadas e usuários alterados para invalidação de cache.
   */
  revokeBySubscriptionId(subscriptionId: string, now: Date): Promise<SubscriptionStatusUpdateResult>
  /**
   * Expira (fim natural) TODAS as matrículas da assinatura num único UPDATE
   * atômico. Idempotente: não rebaixa `revoked` nem reexpira `expired`.
   */
  expireBySubscriptionId(subscriptionId: string, now: Date): Promise<SubscriptionStatusUpdateResult>
  /**
   * Marca como `expired` as matrículas `active` cuja validade já passou (a
   * validade já embute a carência). Faz a COLUNA parar de contradizer a régua de
   * acesso — antes, uma compra por período ou uma validade manual ficava `active`
   * para sempre e o painel dizia "Ativo" sobre acesso cortado.
   * Devolve quantas foram marcadas (para o log do ciclo).
   */
  expireLapsed(now: Date, limit: number): Promise<number>
}
