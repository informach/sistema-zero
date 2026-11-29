import { randomUUID } from 'node:crypto'
import type { CommerceContact, CommerceOrigin } from '@sistemazero/core/commerce'
import {
  EXTRA_PROFILE_OFFER_SLUG,
  MAX_EXTRA_PROFILES_PER_ACCOUNT,
  type OldPlanCancelState,
  PLAN_CHANGE_OPEN_STATUSES,
  PLAN_CHANGE_REMINDER_AFTER_DAYS,
  type PlanChangeStatus,
} from '@sistemazero/core/family-plan'
import { and, asc, desc, eq, inArray, isNotNull, isNull, lt, lte, ne, or, sql } from 'drizzle-orm'
import type { Database } from '../db/client'
import type { MemberCheckoutPresentation, PreparedMemberCharge } from '../db/member-commerce-types'
import { createFunnelRepo, type FunnelRepo } from '../db/repo'
import {
  leads,
  type MemberCheckoutContext,
  memberCheckouts,
  memberCustomers,
  memberProductClaims,
  planChanges,
} from '../db/schema'
import type { AddressFormInput } from '../lib/checkout-schema'
import type { CheckoutPlan } from './checkout-plan'
import { commerceOriginKey, institutionEnrollmentIdsFromKeys } from './member-commerce-origin'
import {
  commerceClaimKey,
  extraProfileClaimKey,
  FAMILY_PLAN_CLAIM_KEY,
  FAMILY_PLAN_SKUS,
} from './member-commerce-plan-group'

export type MemberCheckout = typeof memberCheckouts.$inferSelect
export type MemberCustomer = typeof memberCustomers.$inferSelect
export type MemberProductClaim = typeof memberProductClaims.$inferSelect
/** Uma linha de `funil.plan_changes` (lote 15). */
export type PlanChangeRow = typeof planChanges.$inferSelect
/** O que se grava ao criar a troca (o banco dá o id, se faltar, e as datas). */
export type NewPlanChange = Omit<typeof planChanges.$inferInsert, 'createdAt' | 'updatedAt'>
/** O que uma transição muda (`updated_at` sempre vira agora). */
export type PlanChangePatch = Partial<
  Pick<
    PlanChangeRow,
    | 'status'
    | 'reason'
    | 'toSku'
    | 'toOfferSlug'
    | 'toOfferId'
    | 'toPriceCents'
    | 'creditCents'
    | 'firstChargeCents'
    | 'fromPaidPaymentId'
    | 'oldCancel'
    | 'cancelAttempts'
    | 'newLeadId'
    | 'notifiedAt'
    | 'remindedAt'
    | 'leaseUntil'
    | 'completedAt'
  >
>
/** A condição de uma transição: a troca só muda se ainda estiver assim (`where status = …`). */
export interface PlanChangeCondition {
  accountId?: string
  status?: readonly PlanChangeStatus[]
  oldCancel?: readonly OldPlanCancelState[]
}
/** As operações da troca de plano DENTRO da trava da conta (mesma transação; só banco). */
export interface PlanChangeUnitOps {
  /** O pedido aberto da conta travada (no máximo um: o índice único parcial). */
  open(): Promise<PlanChangeRow | null>
  /** Grava a troca; `null` quando o índice único parcial recusou (já há um pedido aberto). */
  insert(values: NewPlanChange): Promise<PlanChangeRow | null>
  transition(
    id: string,
    when: PlanChangeCondition,
    set: PlanChangePatch,
  ): Promise<PlanChangeRow | null>
}
/** O que o ciclo da troca (`plan-change-cycle.ts`) reivindica a cada volta. */
export interface PlanChangeClaimInput {
  now: Date
  /** O dia de hoje em São Paulo (`AAAA-MM-DD`). */
  today: string
  /** Já passou das 8 h em São Paulo: os e-mails da troca pronta podem sair. */
  emailsDue: boolean
  /** A reivindicação: ninguém mais pega a linha até lá. */
  leaseMs: number
  /** `scheduling` parado há mais que isto: o pedido caiu no meio, o ciclo repete o cancelamento. */
  schedulingStaleMs: number
  /** `paying` parado há mais que isto: o ciclo confere o pagamento novo. */
  payingStaleMs: number
  limit: number
}
/** A troca de plano da conta (lote 15, `funil.plan_changes`) fora da trava. */
export interface PlanChangeStore {
  open(accountId: string): Promise<PlanChangeRow | null>
  get(id: string, accountId: string): Promise<PlanChangeRow | null>
  /** A troca mais recente cuja compra nova é deste lead (o `afterGrant` e o estado do checkout). */
  byNewLead(leadId: string): Promise<PlanChangeRow | null>
  transition(
    id: string,
    when: PlanChangeCondition,
    set: PlanChangePatch,
  ): Promise<PlanChangeRow | null>
  /**
   * `paying` → `completed` para a compra deste lead, ATÔMICO: só uma chamada vence (o webhook e
   * a consulta da tela podem concluir ao mesmo tempo). `null` = nada em `paying` para o lead.
   */
  completeForLead(leadId: string, at: Date): Promise<PlanChangeRow | null>
  /**
   * A compra deste lead não vai sair (cartão recusado, pagamento encerrado ou parado): a troca na
   * hora fecha como `canceled` (a antiga não é cancelada: `old_cancel = 'not-needed'`) e o
   * pedido guardado volta a `scheduled`. O `new_lead_id` fica (o pagamento atrasado ainda
   * conclui a troca).
   */
  releasePaying(leadId: string): Promise<void>
  /** O ciclo: reivindica com `FOR UPDATE SKIP LOCKED` e `lease_until`, numa transação curta. */
  claimForCycle(input: PlanChangeClaimInput): Promise<PlanChangeRow[]>
  /** O pedido guardado sem compra vence depois do dia `before` (exclusivo). Devolve quantos. */
  expireScheduled(before: string, at: Date): Promise<number>
}
export interface MemberCustomerInput {
  contact: CommerceContact
  birth?: string
  address?: AddressFormInput
}
export interface PrepareCheckoutInput {
  accountId: string
  offerId: string
  offerRef: string
  origin: CommerceOrigin
  contact: CommerceContact
  context: MemberCheckoutContext
  presentation: MemberCheckoutPresentation
  replaceCheckoutId?: string
  /**
   * Lote 15 (a vaga seguinte do perfil extra): o checkout novo recomeça só com a chave da origem
   * de agora (`extra-profile:<n>`), sem as das compras anteriores da mesma oferta.
   */
  resetOriginKeys?: boolean
}
export interface MemberCommerceUnit {
  repo: FunnelRepo
  claim: MemberProductClaim | null
  owned(id: string): Promise<MemberCheckout | null>
  registerOrigins(checkout: MemberCheckout, originKeys: string[]): Promise<MemberCheckout>
  savePlan(
    checkout: MemberCheckout,
    request: PreparedMemberCharge,
    plan: CheckoutPlan,
    customer: MemberCustomerInput,
  ): Promise<MemberCheckout>
  /** Lote 15: a troca de plano na mesma transação da trava (antes do `savePlan`). */
  planChanges: PlanChangeUnitOps
}
export interface MemberCommerceStore {
  customer(accountId: string): Promise<MemberCustomer | null>
  /** Fontes financeiras duráveis, inclusive quando o checkout da oferta já foi rotacionado. */
  extraProfileClaims(accountId: string): Promise<MemberProductClaim[]>
  prepare(input: PrepareCheckoutInput): Promise<MemberCheckout>
  owned(id: string, accountId: string): Promise<MemberCheckout | null>
  pending(accountId: string, audience: 'kids' | 'adult'): Promise<MemberCheckout[]>
  recover(
    accountId: string,
    audience: 'kids' | 'adult',
    origin: CommerceOrigin,
  ): Promise<MemberCheckout | null>
  /**
   * A trava da conta. `productId` é a CHAVE da trava (`commerceClaimKey`): o id do produto ou,
   * para os planos da família, o uuid fixo do grupo (lote 13).
   */
  withProductLock<T>(
    accountId: string,
    productId: string,
    task: (unit: MemberCommerceUnit) => Promise<T>,
  ): Promise<T>
  rejectPlan(checkoutId: string, accountId: string, planId: string): Promise<void>
  clearRecordedPlan(checkoutId: string, accountId: string, planId: string): Promise<void>
  /**
   * As inscrições pelo código que esperam a compra deste lead (lote 14): as chaves
   * `institution-enrollment:<uuid>` das `origin_keys` do checkout do lead, mais a origem gravada
   * nele. O `prepare` junta as origens no MESMO checkout (um por conta e oferta), então um
   * pagamento confirma todas as inscrições que esperavam por ele. Lead sem checkout da conta
   * (checkout público) → lista vazia. `productSku` é o SKU do produto da oferta do checkout (a
   * apresentação gravada no `prepare`): é por ele que a confirmação reconhece o plano pelo código,
   * com a mesma régua das guardas (`isCodePlanOffer`), mesmo numa oferta de slug sem o prefixo.
   */
  institutionEnrollmentsForLead(
    leadId: string,
  ): Promise<{ enrollmentIds: string[]; productSku: string | null }>
  /** Lote 15: a troca de plano da conta (`funil.plan_changes`). */
  planChanges: PlanChangeStore
}
type MemberSql = Pick<Database, 'select' | 'insert' | 'update' | 'delete'>
async function owned(db: MemberSql, id: string, accountId: string) {
  return (
    (
      await db
        .select()
        .from(memberCheckouts)
        .where(and(eq(memberCheckouts.id, id), eq(memberCheckouts.accountId, accountId)))
        .limit(1)
    )[0] ?? null
  )
}
/**
 * Transição do lote 13 (revisão): a reivindicação de um plano da família gravada ANTES do deploy
 * ficou com o id do produto (a chave de então). Sob a chave do grupo, sem reivindicação nova, a
 * loja ainda enxerga a antiga pelo produto da compra que a gravou. O `savePlan` e a recusa do
 * despacho (`finish`) a apagam.
 */
async function legacyFamilyPlanClaim(db: MemberSql, accountId: string) {
  return (
    (
      await db
        .select({ claim: memberProductClaims })
        .from(memberProductClaims)
        .innerJoin(memberCheckouts, eq(memberCheckouts.id, memberProductClaims.checkoutId))
        .where(
          and(
            eq(memberProductClaims.accountId, accountId),
            ne(memberProductClaims.productId, FAMILY_PLAN_CLAIM_KEY),
            inArray(sql`${memberCheckouts.presentation}->'offer'->'product'->>'sku'`, [
              ...FAMILY_PLAN_SKUS,
            ]),
          ),
        )
        .orderBy(desc(memberProductClaims.createdAt))
        .limit(1)
    )[0]?.claim ?? null
  )
}
function pendingForAccount(accountId: string, audience: 'kids' | 'adult') {
  return and(
    eq(memberCheckouts.accountId, accountId),
    sql`${memberCheckouts.presentation}->'offer'->'product'->>'audience' = ${audience}`,
    sql`exists (select 1 from ${leads} where ${leads.id} = ${memberCheckouts.leadId} and (${memberCheckouts.pendingRequest} is not null or ${memberCheckouts.dispatchPlan} is not null or ${leads.paymentId} is not null or ${leads.subscriptionId} is not null) and not (${leads.paidAt} is not null and ${leads.membersGrantedAt} is not null))`,
  )
}
export function createMemberCommerceStore(db: Database): MemberCommerceStore {
  const lock = <T>(
    accountId: string,
    productId: string,
    task: (tx: Parameters<Parameters<Database['transaction']>[0]>[0]) => Promise<T>,
  ) =>
    db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`member-product:${accountId}:${productId}`}, 0))`,
      )
      return task(tx)
    })
  const finish = async (id: string, accountId: string, planId: string, rejected: boolean) => {
    const initial = await owned(db, id, accountId)
    if (!initial) return
    const claimKey = commerceClaimKey(initial.presentation.offer.product, initial.origin)
    // A chave do grupo e, na transição, a antiga (o id do produto) da mesma compra.
    const claimKeys = [...new Set([claimKey, initial.presentation.offer.product.id])]
    await lock(accountId, claimKey, async (tx) => {
      const current = await owned(tx, id, accountId)
      if (current?.dispatchPlan?.id !== planId) return
      await tx
        .update(memberCheckouts)
        .set({
          pendingRequest: null,
          dispatchPlan: null,
          attemptPhase: rejected ? 'rejected' : 'recorded',
          ...(rejected ? { cardAttemptId: randomUUID() } : {}),
        })
        .where(eq(memberCheckouts.id, id))
      if (rejected) {
        await tx
          .delete(memberProductClaims)
          .where(
            and(
              eq(memberProductClaims.accountId, accountId),
              inArray(memberProductClaims.productId, claimKeys),
              eq(memberProductClaims.checkoutId, id),
              eq(memberProductClaims.leadId, current.leadId),
            ),
          )
        // Lote 15: a recusa antes de criar a cobrança fecha a troca desta compra (a antiga nem foi
        // tocada), na MESMA transação.
        await releasePayingFor(tx, current.leadId)
      }
    })
  }
  return {
    extraProfileClaims: (accountId) =>
      db
        .select()
        .from(memberProductClaims)
        .where(
          and(
            eq(memberProductClaims.accountId, accountId),
            or(
              inArray(
                memberProductClaims.productId,
                Array.from({ length: MAX_EXTRA_PROFILES_PER_ACCOUNT }, (_, index) =>
                  extraProfileClaimKey(index + 1),
                ),
              ),
              sql`exists (select 1 from ${leads} where ${leads.id} = ${memberProductClaims.leadId} and ${leads.buyerUserId} = ${accountId} and ${leads.offerRef} = ${EXTRA_PROFILE_OFFER_SLUG})`,
            ),
          ),
        ),
    async customer(accountId) {
      return (
        (
          await db
            .select()
            .from(memberCustomers)
            .where(eq(memberCustomers.accountId, accountId))
            .limit(1)
        )[0] ?? null
      )
    },
    async prepare(input) {
      return lock(
        input.accountId,
        commerceClaimKey(input.presentation.offer.product, input.origin),
        async (tx) => {
          const existing = (
            await tx
              .select()
              .from(memberCheckouts)
              .where(
                and(
                  eq(memberCheckouts.accountId, input.accountId),
                  eq(memberCheckouts.offerId, input.offerId),
                ),
              )
              .limit(1)
          )[0]
          const originKeys =
            input.resetOriginKeys && input.replaceCheckoutId === existing?.id
              ? [commerceOriginKey(input.origin)]
              : [...new Set([...(existing?.originKeys ?? []), commerceOriginKey(input.origin)])]
          if (existing && input.replaceCheckoutId !== existing.id) {
            const [updated] = await tx
              .update(memberCheckouts)
              .set({ originKeys })
              .where(eq(memberCheckouts.id, existing.id))
              .returning()
            return updated ?? existing
          }
          const [lead] = await tx
            .insert(leads)
            .values({
              funnel: `${input.context.audience}/member-commerce`,
              nome: input.contact.nome,
              email: input.contact.email,
              telefone: input.contact.telefone,
              document: input.contact.cpf || null,
              offerRef: input.offerRef,
              buyerUserId: input.accountId,
              buyerIsNew: false,
              buyerRegisteredAt: new Date(),
              memberContext: input.context,
            })
            .returning({ id: leads.id })
          if (!lead) throw new Error('Não foi possível iniciar a compra.')
          const values = {
            accountId: input.accountId,
            offerId: input.offerId,
            offerRef: input.offerRef,
            leadId: lead.id,
            origin: input.origin,
            originKeys,
            presentation: input.presentation,
          }
          const [checkout] = existing
            ? await tx
                .update(memberCheckouts)
                .set({
                  ...values,
                  id: randomUUID(),
                  cardAttemptId: randomUUID(),
                  pendingRequest: null,
                  dispatchPlan: null,
                  attemptPhase: 'ready',
                  createdAt: new Date(),
                })
                .where(eq(memberCheckouts.id, existing.id))
                .returning()
            : await tx.insert(memberCheckouts).values(values).returning()
          if (!checkout) throw new Error('Não foi possível registrar a compra.')
          return checkout
        },
      )
    },
    owned: (id, accountId) => owned(db, id, accountId),
    pending: (accountId, audience) =>
      db
        .select()
        .from(memberCheckouts)
        .where(pendingForAccount(accountId, audience))
        .orderBy(desc(memberCheckouts.createdAt))
        .limit(50),
    async recover(accountId, audience, origin) {
      return (
        (
          await db
            .select()
            .from(memberCheckouts)
            .where(
              and(
                pendingForAccount(accountId, audience),
                or(
                  sql`${commerceOriginKey(origin)} = ANY(${memberCheckouts.originKeys})`,
                  sql`${memberCheckouts.origin} = ${JSON.stringify(origin)}::jsonb`,
                  // Lote 15: a tela Planos também recupera a compra pela oferta.
                  ...(origin.kind === 'promotion' ||
                  origin.kind === 'offer' ||
                  origin.kind === 'family-plan'
                    ? [eq(memberCheckouts.offerRef, origin.offerRef)]
                    : []),
                ),
              ),
            )
            .orderBy(desc(memberCheckouts.createdAt))
            .limit(1)
        )[0] ?? null
      )
    },
    async withProductLock(accountId, productId, task) {
      return lock(accountId, productId, async (tx) => {
        const current =
          (
            await tx
              .select()
              .from(memberProductClaims)
              .where(
                and(
                  eq(memberProductClaims.accountId, accountId),
                  eq(memberProductClaims.productId, productId),
                ),
              )
              .limit(1)
          )[0] ?? null
        const legacy =
          !current && productId === FAMILY_PLAN_CLAIM_KEY
            ? await legacyFamilyPlanClaim(tx, accountId)
            : null
        const claim = current ?? legacy
        return task({
          repo: createFunnelRepo(tx),
          claim,
          owned: (id) => owned(tx, id, accountId),
          planChanges: {
            open: () => openPlanChange(tx, accountId),
            async insert(values) {
              if (values.accountId !== accountId) throw new Error('Troca de outra conta.')
              const [row] = await tx
                .insert(planChanges)
                .values(values)
                .onConflictDoNothing()
                .returning()
              return row ?? null
            },
            transition: (id, when, set) =>
              transitionPlanChange(tx, id, { ...when, accountId }, set),
          },
          async registerOrigins(checkout, keys) {
            const originKeys = [...new Set([...checkout.originKeys, ...keys])]
            const [updated] = await tx
              .update(memberCheckouts)
              .set({ originKeys })
              .where(
                and(eq(memberCheckouts.id, checkout.id), eq(memberCheckouts.accountId, accountId)),
              )
              .returning()
            if (!updated) throw new Error('Compra não encontrada.')
            return updated
          },
          async savePlan(checkout, pendingRequest, dispatchPlan, customer) {
            if (
              checkout.accountId !== accountId ||
              commerceClaimKey(checkout.presentation.offer.product, checkout.origin) !== productId
            )
              throw new Error('Compra incompatível com o produto.')
            const [saved] = await tx
              .update(memberCheckouts)
              .set({
                pendingRequest,
                dispatchPlan,
                attemptPhase: 'dispatched',
                presentation: checkout.presentation,
              })
              .where(
                and(eq(memberCheckouts.id, checkout.id), eq(memberCheckouts.accountId, accountId)),
              )
              .returning()
            if (!saved) throw new Error('Compra não encontrada.')
            await tx
              .insert(memberProductClaims)
              .values({ accountId, productId, checkoutId: saved.id, leadId: saved.leadId })
              .onConflictDoUpdate({
                target: [memberProductClaims.accountId, memberProductClaims.productId],
                set: { checkoutId: saved.id, leadId: saved.leadId, createdAt: new Date() },
              })
            // A reivindicação antiga (de antes do lote 13) foi liberada ou era desta compra.
            if (legacy)
              await tx
                .delete(memberProductClaims)
                .where(
                  and(
                    eq(memberProductClaims.accountId, accountId),
                    eq(memberProductClaims.productId, legacy.productId),
                  ),
                )
            await tx
              .insert(memberCustomers)
              .values({ accountId, ...customer })
              .onConflictDoUpdate({
                target: memberCustomers.accountId,
                set: { ...customer, updatedAt: new Date() },
              })
            return saved
          },
        })
      })
    },
    rejectPlan: (id, accountId, planId) => finish(id, accountId, planId, true),
    clearRecordedPlan: (id, accountId, planId) => finish(id, accountId, planId, false),
    async institutionEnrollmentsForLead(leadId) {
      const rows = await db
        .select({
          originKeys: memberCheckouts.originKeys,
          origin: memberCheckouts.origin,
          productSku: sql<
            string | null
          >`${memberCheckouts.presentation}->'offer'->'product'->>'sku'`,
        })
        .from(memberCheckouts)
        .where(eq(memberCheckouts.leadId, leadId))
      return {
        enrollmentIds: institutionEnrollmentIdsFromKeys(
          rows.flatMap((row) => [...row.originKeys, commerceOriginKey(row.origin)]),
        ),
        productSku: rows.find((row) => typeof row.productSku === 'string')?.productSku ?? null,
      }
    },
    planChanges: createPlanChangeStore(db),
  }
}

// ── A troca de plano (lote 15, `funil.plan_changes`) ─────────────────────────────────────────

function openPlanChange(db: MemberSql, accountId: string): Promise<PlanChangeRow | null> {
  return db
    .select()
    .from(planChanges)
    .where(
      and(
        eq(planChanges.accountId, accountId),
        inArray(planChanges.status, [...PLAN_CHANGE_OPEN_STATUSES]),
      ),
    )
    .limit(1)
    .then((rows) => rows[0] ?? null)
}

/**
 * A transição condicional (`where status = …`): `null` quando a linha já não está assim. Só
 * soltar a reivindicação (`lease_until`) não conta como mudança: `updated_at` é o relógio das
 * esperas do ciclo (2 min no `scheduling`, 26 h no `paying`).
 */
async function transitionPlanChange(
  db: MemberSql,
  id: string,
  when: PlanChangeCondition,
  set: PlanChangePatch,
): Promise<PlanChangeRow | null> {
  const conditions = [eq(planChanges.id, id)]
  if (when.accountId) conditions.push(eq(planChanges.accountId, when.accountId))
  if (when.status) conditions.push(inArray(planChanges.status, [...when.status]))
  if (when.oldCancel) conditions.push(inArray(planChanges.oldCancel, [...when.oldCancel]))
  const touches = Object.keys(set).some((key) => key !== 'leaseUntil')
  const [row] = await db
    .update(planChanges)
    .set(touches ? { ...set, updatedAt: new Date() } : set)
    .where(and(...conditions))
    .returning()
  return row ?? null
}

/** `paying` → `canceled` (troca na hora) ou `scheduled` (pedido guardado), do lead. */
async function releasePayingFor(db: MemberSql, leadId: string): Promise<void> {
  await db
    .update(planChanges)
    .set({
      status: sql`case when ${planChanges.mode} = 'now' then 'canceled' else 'scheduled' end`,
      oldCancel: sql`case when ${planChanges.mode} = 'now' then 'not-needed' else ${planChanges.oldCancel} end`,
      updatedAt: new Date(),
    })
    .where(and(eq(planChanges.newLeadId, leadId), eq(planChanges.status, 'paying')))
}

export function createPlanChangeStore(db: Database): PlanChangeStore {
  return {
    open: (accountId) => openPlanChange(db, accountId),
    async get(id, accountId) {
      const [row] = await db
        .select()
        .from(planChanges)
        .where(and(eq(planChanges.id, id), eq(planChanges.accountId, accountId)))
        .limit(1)
      return row ?? null
    },
    async byNewLead(leadId) {
      const [row] = await db
        .select()
        .from(planChanges)
        .where(eq(planChanges.newLeadId, leadId))
        .orderBy(desc(planChanges.createdAt))
        .limit(1)
      return row ?? null
    },
    transition: (id, when, set) => transitionPlanChange(db, id, when, set),
    async completeForLead(leadId, at) {
      const [row] = await db
        .update(planChanges)
        .set({ status: 'completed', completedAt: at, updatedAt: at })
        .where(and(eq(planChanges.newLeadId, leadId), eq(planChanges.status, 'paying')))
        .returning()
      return row ?? null
    },
    releasePaying: (leadId) => releasePayingFor(db, leadId),
    async claimForCycle(input) {
      const schedulingStale = new Date(input.now.getTime() - input.schedulingStaleMs)
      const payingStale = new Date(input.now.getTime() - input.payingStaleMs)
      const work = [
        // O cancelamento da antiga a repetir: no pedido guardado em qualquer estado e, na troca na
        // hora, só DEPOIS de a nova ser paga (`completed`). O `scheduling` recente ainda é do pedido.
        and(
          inArray(planChanges.oldCancel, ['pending', 'requested']),
          isNotNull(planChanges.fromSubscriptionId),
          or(eq(planChanges.mode, 'scheduled'), eq(planChanges.status, 'completed')),
          or(ne(planChanges.status, 'scheduling'), lt(planChanges.updatedAt, schedulingStale)),
        ),
        and(eq(planChanges.status, 'scheduling'), lt(planChanges.updatedAt, schedulingStale)),
        and(eq(planChanges.status, 'paying'), lt(planChanges.updatedAt, payingStale)),
      ]
      if (input.emailsDue)
        work.push(
          and(
            eq(planChanges.status, 'scheduled'),
            lte(planChanges.availableOn, input.today),
            // O lembrete: `PLAN_CHANGE_REMINDER_AFTER_DAYS` dias (de São Paulo) depois do 1º e-mail.
            or(
              isNull(planChanges.notifiedAt),
              and(
                isNull(planChanges.remindedAt),
                sql`(${planChanges.notifiedAt} at time zone 'America/Sao_Paulo')::date + ${PLAN_CHANGE_REMINDER_AFTER_DAYS}::int <= ${input.today}::date`,
              ),
            ),
          ),
        )
      return db.transaction(async (tx) => {
        const rows = await tx
          .select()
          .from(planChanges)
          .where(
            and(
              or(isNull(planChanges.leaseUntil), lt(planChanges.leaseUntil, input.now)),
              or(...work),
            ),
          )
          .orderBy(asc(planChanges.updatedAt))
          .limit(input.limit)
          .for('update', { skipLocked: true })
        if (rows.length === 0) return []
        const leaseUntil = new Date(input.now.getTime() + input.leaseMs)
        await tx
          .update(planChanges)
          .set({ leaseUntil })
          .where(
            inArray(
              planChanges.id,
              rows.map((row) => row.id),
            ),
          )
        return rows.map((row) => ({ ...row, leaseUntil }))
      })
    },
    async expireScheduled(before, at) {
      const rows = await db
        .update(planChanges)
        .set({ status: 'expired', updatedAt: at })
        .where(and(eq(planChanges.status, 'scheduled'), lt(planChanges.availableOn, before)))
        .returning({ id: planChanges.id })
      return rows.length
    },
  }
}
