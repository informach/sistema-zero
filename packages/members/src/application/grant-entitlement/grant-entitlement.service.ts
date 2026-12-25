import { type BillingPeriod, readBillingPeriod } from '@sistemazero/core/billing'
import { isCourseSale, STANDALONE_COURSE_ACCESS } from '@sistemazero/core/course/standalone'
import type { Logger } from '@sistemazero/core/logging'
import { addUtcCalendarMonths } from '@sistemazero/core/time'
import { EntitlementAggregate } from '../../domain/entitlement/entitlement.aggregate'
import { InvalidPurchasedAccessPolicyError } from '../../domain/entitlement/entitlement.errors'
import {
  advertisedDaysFor,
  type EntitlementSnapshot,
  type PurchasedAccessPolicy,
} from '../../domain/entitlement/entitlement-snapshot'
import {
  createMuralVisitorSnapshot,
  MURAL_GIFT_ACCESS,
  type MuralAudience,
} from '../../domain/entitlement/mural-visitor'
import type {
  CatalogGateway,
  ResolvedOffer,
  ResolvedOfferItem,
} from '../../domain/ports/catalog-gateway.port'
import type { EntitlementRepository } from '../../domain/ports/entitlement-repository.port'

/**
 * Intenção de concessão. A política comprada vence os campos legados; sem ela,
 * `subscription` → ciclo, `accessPeriodMonths` → prazo fixo em meses, e a
 * ausência de ambos preserva a compra vitalícia histórica.
 */
export interface GrantEntitlementCommand {
  userId: string
  /** Slug ou id da oferta no catálogo. */
  offerRef: string
  /** Id do pagamento (compra única) ou da cobrança do ciclo. */
  paymentId: string
  grantedAt: Date
  subscription?: {
    subscriptionId: string
    intervalMonths: number | null
    billingPeriod?: BillingPeriod
  } | null
  /** Meses de acesso de uma compra única POR PERÍODO (ignorado com `subscription`). */
  accessPeriodMonths?: number | null
  /** Contrato imutável aceito na compra; ausente somente em eventos legados. */
  accessPolicy?: PurchasedAccessPolicy | null
  /**
   * Lote 15 (renovação antecipada dos 6 meses do plano pelo código): com política `fixed`, o
   * período novo começa no FIM do atual da mesma oferta (a maior validade ativa de compra, nunca
   * assinatura), e não na hora da compra. Nenhum dia pago se perde (regra 7). Sem compra ativa da
   * mesma oferta, conta da compra, como sempre. Ignorado nas outras políticas.
   */
  stackOnActiveSameOffer?: boolean
}

export interface GrantEntitlementDeps {
  catalog: CatalogGateway
  entitlements: EntitlementRepository
  graceDays: number
  newId: () => string
  logger?: Logger
  /**
   * Decisão 5: a marca do estorno do pagamento. Conferida ANTES (pagamento já estornado não
   * concede) e DEPOIS de gravar (o estorno que correu junto desfaz o que acabou de entrar).
   */
  refunds?: { reapplyIfRefunded(paymentId: string): Promise<boolean> }
}

export interface GrantResult {
  /** `false` = a oferta NÃO foi resolvida no catálogo (404). O chamador deve tratar
   * como falha retryável (não como sucesso), para auto-curar uma corrida (grant antes
   * da oferta existir) e aflorar uma divergência de slug permanente. */
  offerFound: boolean
  granted: number
  itemsResolved: number
  /** O pagamento foi estornado (decisão 5): nada desta concessão vale. */
  refunded?: boolean
}

/**
 * Motor de concessão. Resolve no catálogo o que a oferta dá direito, congela o
 * snapshot e cria (ou estende, p/ assinatura) uma matrícula por item entregável.
 * Idempotente: chave única derivada da origem; extensão só move a validade p/ frente.
 */
export class GrantEntitlementService {
  constructor(private readonly deps: GrantEntitlementDeps) {}

  async execute(cmd: GrantEntitlementCommand): Promise<GrantResult> {
    // Valida a coerência ANTES de catálogo ou persistência. Uma política presente
    // nunca é reinterpretada por campos legados divergentes.
    const accessPolicy = resolvePurchasedAccessPolicy(cmd)
    const billingPeriod = cmd.subscription ? confirmedBillingPeriod(cmd.subscription) : null
    if (await this.deps.refunds?.reapplyIfRefunded(cmd.paymentId)) {
      this.deps.logger?.warn('grant.payment_refunded', { paymentId: cmd.paymentId })
      return { offerFound: true, granted: 0, itemsResolved: 0, refunded: true }
    }
    const offer = await this.deps.catalog.resolveOfferEntitlements(cmd.offerRef)
    if (!offer) {
      this.deps.logger?.warn('grant.offer_not_found', {
        offerRef: cmd.offerRef,
        userId: cmd.userId,
      })
      return { offerFound: false, granted: 0, itemsResolved: 0 }
    }

    // A âncora do período (lote 15): calculada UMA vez para todos os itens da compra, antes de
    // gravar qualquer um (senão o segundo item empilharia sobre o primeiro). Sem pedido de
    // empilhar, ou fora do prazo fixo, é a hora da compra, como sempre.
    const startsAt = await this.periodStart(cmd, offer.offerSlug, accessPolicy)
    const fixedExpiry =
      accessPolicy.mode === 'fixed'
        ? computeFixedExpiry(startsAt, accessPolicy.durationValue, accessPolicy.durationUnit)
        : null

    // Uma cobrança vitalícia emitida antes da transição pode chegar depois dela.
    // Mantemos o snapshot pago. Só a matrícula do curso principal adota o prazo novo.
    const legacyCourse =
      accessPolicy.mode === 'lifetime' &&
      offer.accessPolicy?.mode === STANDALONE_COURSE_ACCESS.accessMode &&
      offer.accessPolicy.durationValue === STANDALONE_COURSE_ACCESS.accessDurationValue &&
      offer.accessPolicy.durationUnit === STANDALONE_COURSE_ACCESS.accessDurationUnit
    let granted = 0
    for (const item of offer.items) {
      const snapshot: EntitlementSnapshot = {
        offerId: offer.offerId,
        offerSlug: offer.offerSlug,
        productId: item.productId,
        sku: item.sku,
        name: item.name,
        kind: item.kind,
        accessType: item.fulfillment?.accessType ?? 'none',
        courseRef: item.fulfillment?.courseRef ?? null,
        fulfillment: item.fulfillment,
        resolvedAt: cmd.grantedAt.toISOString(),
        accessPolicy,
        // Prazo divulgado (25/11/2026): o e-mail dos dias a mais sai no fim dele.
        ...advertisedDaysFor(offer.advertisedAccessDays, accessPolicy, fixedExpiry),
        // Lote 15: o período começa no fim do atual da mesma oferta (renovação antecipada).
        ...(cmd.stackOnActiveSameOffer && accessPolicy.mode === 'fixed'
          ? { accessStartsAt: startsAt.toISOString() }
          : {}),
      }
      let applied: boolean
      if (accessPolicy.mode === 'billing_cycle') {
        const subscription = cmd.subscription
        // Defesa em profundidade: `resolvePurchasedAccessPolicy` já fecha este caso.
        if (!subscription) throw new InvalidPurchasedAccessPolicyError()
        applied = await this.grantSubscription(cmd, item, snapshot, subscription, billingPeriod)
      } else {
        const expiresAt =
          legacyCourse &&
          item.isPrimary &&
          item.fulfillment?.accessType === 'course' &&
          isCourseSale(item.kind, 'one_time', offer.offerSlug)
            ? addUtcCalendarMonths(cmd.grantedAt, STANDALONE_COURSE_ACCESS.accessDurationValue)
            : fixedExpiry
        applied = await this.grantOneTime(cmd, item, snapshot, expiresAt)
      }
      if (applied) granted += 1
    }

    const visitor = permanentMuralVisitorGrant(offer, cmd, accessPolicy)
    if (visitor && (await this.grantPermanentMuralVisitor(cmd, offer, visitor))) granted += 1

    // O estorno que correu junto com esta concessão já gravou a marca: o que entrou sai.
    if (await this.deps.refunds?.reapplyIfRefunded(cmd.paymentId)) {
      this.deps.logger?.warn('grant.payment_refunded_after', { paymentId: cmd.paymentId })
      return { offerFound: true, granted: 0, itemsResolved: offer.items.length, refunded: true }
    }
    this.deps.logger?.info('grant.done', {
      userId: cmd.userId,
      offerId: offer.offerId,
      itemsResolved: offer.items.length,
      granted,
    })
    return { offerFound: true, granted, itemsResolved: offer.items.length }
  }

  /**
   * Onde o período pago começa. Com `stackOnActiveSameOffer` e prazo fixo (lote 15):
   * `max(grantedAt, maior validade ativa de compra da mesma oferta)`, sem contar as matrículas
   * desta mesma compra (a reentrega não empilha sobre si mesma). Fora disso, a hora da compra.
   */
  private async periodStart(
    cmd: GrantEntitlementCommand,
    offerSlug: string,
    accessPolicy: PurchasedAccessPolicy,
  ): Promise<Date> {
    if (!cmd.stackOnActiveSameOffer || accessPolicy.mode !== 'fixed') return cmd.grantedAt
    const current = await this.deps.entitlements.latestActiveFixedExpiry(
      cmd.userId,
      offerSlug,
      cmd.grantedAt,
      cmd.paymentId,
    )
    return current && current.getTime() > cmd.grantedAt.getTime() ? current : cmd.grantedAt
  }

  /**
   * Compra única → matrícula VITALÍCIA (`expiresAt = null`) ou POR PERÍODO sem
   * carência de assinatura. Renovar é uma NOVA compra (paymentId novo → linha
   * nova, sem tocar esta). Idempotente por pagamento+produto. `expiresAt` já vem
   * calculado da âncora do período (`execute`); vitalícia = `null`.
   */
  private async grantOneTime(
    cmd: GrantEntitlementCommand,
    item: ResolvedOfferItem,
    snapshot: EntitlementSnapshot,
    expiresAt: Date | null,
  ): Promise<boolean> {
    const entitlement = EntitlementAggregate.grant({
      id: this.deps.newId(),
      userId: cmd.userId,
      productId: item.productId,
      productKind: item.kind,
      accessType: snapshot.accessType,
      courseRef: snapshot.courseRef,
      offerId: snapshot.offerId,
      snapshot,
      sourceKind: 'payment',
      sourceId: cmd.paymentId,
      subscriptionId: null,
      grantedAt: cmd.grantedAt,
      expiresAt,
      idempotencyKey: `payment:${cmd.paymentId}:${item.productId}`,
    })
    return this.deps.entitlements.save(entitlement)
  }

  /** Bônus pago permanente, sem vínculo revogável com o ciclo da assinatura. */
  private async grantPermanentMuralVisitor(
    cmd: GrantEntitlementCommand,
    offer: ResolvedOffer,
    { idempotencyKey, audience }: MuralVisitorGrant,
  ): Promise<boolean> {
    const access = MURAL_GIFT_ACCESS[audience]
    const snapshot = createMuralVisitorSnapshot(
      offer.offerId,
      offer.offerSlug,
      cmd.grantedAt,
      audience,
    )
    const entitlement = EntitlementAggregate.grant({
      id: this.deps.newId(),
      userId: cmd.userId,
      productId: access.visitorProductId,
      productKind: 'community',
      accessType: 'community',
      courseRef: access.visitorRef,
      offerId: offer.offerId,
      snapshot,
      sourceKind: 'payment',
      sourceId: cmd.paymentId,
      subscriptionId: null,
      grantedAt: cmd.grantedAt,
      expiresAt: null,
      idempotencyKey,
    })
    return this.deps.entitlements.save(entitlement)
  }

  /** Assinatura → cria/estende com validade = grant + intervalo + carência. */
  private async grantSubscription(
    cmd: GrantEntitlementCommand,
    item: ResolvedOfferItem,
    snapshot: EntitlementSnapshot,
    sub: Subscription,
    period: BillingPeriod | null,
  ): Promise<boolean> {
    const idempotencyKey = `subscription:${sub.subscriptionId}:${item.productId}`
    const expiresAt = period
      ? new Date(Date.parse(period.endsAt) + this.deps.graceDays * 86_400_000)
      : sub.intervalMonths && sub.intervalMonths > 0
        ? computeSubscriptionExpiry(cmd.grantedAt, sub.intervalMonths, this.deps.graceDays)
        : null

    const existing = await this.deps.entitlements.findByIdempotencyKey(idempotencyKey)
    if (existing) {
      if (!expiresAt) return false
      return this.extendWithRetry(existing, expiresAt, cmd.grantedAt, idempotencyKey)
    }

    const entitlement = EntitlementAggregate.grant({
      id: this.deps.newId(),
      userId: cmd.userId,
      productId: item.productId,
      productKind: item.kind,
      accessType: snapshot.accessType,
      courseRef: snapshot.courseRef,
      offerId: snapshot.offerId,
      snapshot,
      sourceKind: 'subscription',
      sourceId: sub.subscriptionId,
      subscriptionId: sub.subscriptionId,
      grantedAt: cmd.grantedAt,
      expiresAt,
      idempotencyKey,
    })
    return this.deps.entitlements.save(entitlement)
  }

  /**
   * Estende a validade re-tentando sob conflito otimista (renovação concorrendo
   * com cancel/ação admin). Sem o retry, o `update` perdedor fazia o webhook
   * responder 200 e a EXTENSÃO deste ciclo se perdia de vez (sem re-entrega).
   * Esgotou as tentativas → lança (500 → o gateway re-entrega). `false` = no-op
   * legítimo (revogada, ou a validade vigente já cobre o alvo).
   */
  private async extendWithRetry(
    first: EntitlementAggregate,
    expiresAt: Date,
    now: Date,
    idempotencyKey: string,
  ): Promise<boolean> {
    let current: EntitlementAggregate | null = first
    for (let attempt = 0; attempt < EXTEND_MAX_ATTEMPTS && current; attempt++) {
      const before = current.toSnapshot()
      current.extendTo(expiresAt, now)
      const after = current.toSnapshot()
      const changed =
        after.status !== before.status ||
        (after.expiresAt?.getTime() ?? null) !== (before.expiresAt?.getTime() ?? null)
      if (!changed) return false
      if (await this.deps.entitlements.update(current)) return true
      this.deps.logger?.warn('grant.extend_conflict', { idempotencyKey, attempt })
      current = await this.deps.entitlements.findByIdempotencyKey(idempotencyKey)
    }
    if (!current) return false // a linha sumiu (não deveria) — nada a estender
    throw new Error(`conflito persistente ao estender a matrícula (${idempotencyKey})`)
  }
}

interface MuralVisitorGrant {
  idempotencyKey: string
  audience: MuralAudience
}

/**
 * O público do Mural COMPLETO que a oferta inclui como item, se incluir. É o que decide a visita
 * permanente depois do prazo (`fixedTermMuralVisitorAudience`).
 */
export function fullMuralAudienceOf(offer: Pick<ResolvedOffer, 'items'>): MuralAudience | null {
  for (const audience of ['kids', 'adult'] as const)
    if (
      offer.items.some(
        (item) =>
          item.kind === 'community' &&
          item.fulfillment?.accessType === 'community' &&
          item.fulfillment.courseRef === MURAL_GIFT_ACCESS[audience].fullRef,
      )
    )
      return audience
  return null
}

/**
 * Regra geral (15/11/2026, no lugar do mapa fixo das ofertas do Desafio): uma oferta de PRAZO FIXO
 * que inclui o Mural completo deixa, depois do prazo, a visita permanente ao Mural do mesmo
 * público. Vale para a compra e para o presente da campanha (`grantByOffer`), com a mesma oferta.
 */
export function fixedTermMuralVisitorAudience(
  offer: Pick<ResolvedOffer, 'items'>,
  policy: Pick<PurchasedAccessPolicy, 'mode'>,
): MuralAudience | null {
  return policy.mode === 'fixed' ? fullMuralAudienceOf(offer) : null
}

function permanentMuralVisitorGrant(
  offer: ResolvedOffer,
  cmd: GrantEntitlementCommand,
  resolvedPolicy: PurchasedAccessPolicy,
): MuralVisitorGrant | null {
  // Duas regras, nesta ordem:
  // 1) ASSINATURA: só a assinatura Kids (Mural Kids pleno) ganha a visita permanente; a assinatura
  //    adulta não ganha (fora do escopo). Esta exceção vale só para assinatura.
  // 2) PRAZO FIXO (regra geral, Kids E adulto): oferta de prazo fixo que inclui o Mural completo
  //    como ITEM da oferta (não como componente de um produto pacote) deixa a visita permanente ao
  //    Mural do mesmo público depois do prazo, como já valia no Desafio de 30 dias.
  if (
    resolvedPolicy.mode === 'billing_cycle' &&
    cmd.subscription &&
    fullMuralAudienceOf(offer) === 'kids'
  ) {
    return {
      idempotencyKey: `subscription-visitor:${cmd.subscription.subscriptionId}:${MURAL_GIFT_ACCESS.kids.visitorProductId}`,
      audience: 'kids',
    }
  }
  const audience =
    cmd.accessPolicy != null ? fixedTermMuralVisitorAudience(offer, resolvedPolicy) : null
  if (!audience) return null
  return {
    idempotencyKey: `payment:${cmd.paymentId}:${MURAL_GIFT_ACCESS[audience].visitorProductId}`,
    audience,
  }
}

/** Tentativas de extensão sob conflito otimista antes de desistir (→ re-entrega). */
const EXTEND_MAX_ATTEMPTS = 3

type Subscription = {
  subscriptionId: string
  intervalMonths: number | null
  billingPeriod?: BillingPeriod
}

function confirmedBillingPeriod(subscription: Subscription): BillingPeriod | null {
  if (!subscription.billingPeriod) return null
  try {
    const period = readBillingPeriod(subscription.billingPeriod)
    if (
      subscription.intervalMonths &&
      addUtcCalendarMonths(new Date(period.startsAt), subscription.intervalMonths).toISOString() !==
        period.endsAt
    )
      throw new Error('Intervalo divergente')
    return period
  } catch {
    throw new InvalidPurchasedAccessPolicyError('Período confirmado incoerente com a assinatura')
  }
}

/** Resolve e valida a precedência do contrato comercial antes de qualquer efeito. */
export function resolvePurchasedAccessPolicy(
  cmd: Pick<GrantEntitlementCommand, 'accessPolicy' | 'subscription' | 'accessPeriodMonths'>,
): PurchasedAccessPolicy {
  if (cmd.accessPolicy) {
    const policy = cmd.accessPolicy
    if (policy.mode === 'billing_cycle') {
      if (!cmd.subscription?.intervalMonths || cmd.subscription.intervalMonths <= 0) {
        throw new InvalidPurchasedAccessPolicyError(
          'Política billing_cycle exige uma assinatura com intervalo válido',
        )
      }
      return policy
    }
    if (cmd.subscription) {
      throw new InvalidPurchasedAccessPolicyError(
        'Compra vitalícia ou por prazo fixo não pode carregar uma assinatura',
      )
    }
    if (
      policy.mode === 'fixed' &&
      (!Number.isInteger(policy.durationValue) || policy.durationValue <= 0)
    ) {
      throw new InvalidPurchasedAccessPolicyError('Prazo fixo exige uma duração positiva')
    }
    return policy
  }

  if (cmd.subscription) {
    // Compatibilidade: eventos de assinatura antigos podiam chegar sem intervalo
    // e já eram persistidos sem validade calculada. Só o contrato novo explícito
    // fecha essa inconsistência; não quebramos uma reentrega histórica.
    return { mode: 'billing_cycle', durationValue: null, durationUnit: null }
  }
  if (cmd.accessPeriodMonths) {
    return {
      mode: 'fixed',
      durationValue: cmd.accessPeriodMonths,
      durationUnit: 'months',
    }
  }
  return { mode: 'lifetime', durationValue: null, durationUnit: null }
}

/**
 * Fim de uma compra única por prazo fixo. Dias são blocos exatos de 24h em UTC;
 * meses seguem o calendário e limitam o dia ao último dia do mês de destino.
 */
export function computeFixedExpiry(
  grantedAt: Date,
  durationValue: number,
  durationUnit: 'days' | 'months',
): Date {
  let expiresAt: Date
  if (durationUnit === 'days') {
    expiresAt = new Date(grantedAt.getTime() + durationValue * 86_400_000)
  } else {
    expiresAt = addUtcCalendarMonths(grantedAt, durationValue)
  }
  if (Number.isNaN(expiresAt.getTime())) {
    throw new InvalidPurchasedAccessPolicyError('Prazo fixo excede o calendário suportado')
  }
  return expiresAt
}

/** Fim do ciclo recorrente: mês-calendário em UTC + carência configurada. */
export function computeSubscriptionExpiry(
  grantedAt: Date,
  intervalMonths: number,
  graceDays: number,
): Date {
  const d = addUtcCalendarMonths(grantedAt, intervalMonths)
  d.setUTCDate(d.getUTCDate() + graceDays)
  return d
}
