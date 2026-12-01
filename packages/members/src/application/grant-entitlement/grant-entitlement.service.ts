import { type BillingPeriod, readBillingPeriod } from '@sistemazero/core/billing'
import { PurchaseFulfillmentSnapshotSchema } from '@sistemazero/core/commerce'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { Logger } from '@sistemazero/core/logging'
import { addUtcCalendarMonths } from '@sistemazero/core/time'
import {
  capturePurchasedCourseAccessPolicy,
  readPurchasedCourseAccessPolicy,
} from '../../domain/entitlement/course-access-policy'
import { EntitlementAggregate } from '../../domain/entitlement/entitlement.aggregate'
import { InvalidPurchasedAccessPolicyError } from '../../domain/entitlement/entitlement.errors'
import { EntitlementAccessUnavailableError } from '../../domain/entitlement/entitlement-access-definition'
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
import {
  capturePurchaseContract,
  PurchaseContractConflictError,
  PurchaseContractInvalidError,
  PurchaseContractUnavailableError,
} from '../../domain/entitlement/purchase-contract'
import type {
  CatalogGateway,
  ResolvedOffer,
  ResolvedOfferItem,
} from '../../domain/ports/catalog-gateway.port'
import type { EntitlementRepository } from '../../domain/ports/entitlement-repository.port'
import type {
  GrantEntitlementScope,
  GrantEntitlementUnitOfWork,
  PurchaseContractProposal,
  PurchaseContractRepository,
  PurchaseSource,
  StoredPurchaseContract,
} from '../../domain/ports/purchase-contract.port'

/**
 * Intenção de concessão. A política comprada vence os campos legados; sem ela,
 * `subscription` → ciclo, `accessPeriodMonths` → prazo fixo em meses, e a
 * ausência de ambos preserva a compra vitalícia histórica.
 */
export interface GrantEntitlementCommand {
  /** New immutable checkout contract. Runtime validation occurs before any write or catalog call. */
  purchaseFulfillment?: unknown
  purchaseTermsVersion?: string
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
  purchaseContracts?: PurchaseContractRepository
  unitOfWork?: GrantEntitlementUnitOfWork
  catalog: CatalogGateway
  entitlements: EntitlementRepository
  graceDays: number
  newId: () => string
  logger?: Logger
}

export interface GrantResult {
  /** `false` = a oferta NÃO foi resolvida no catálogo (404). O chamador deve tratar
   * como falha retryável (não como sucesso), para auto-curar uma corrida (grant antes
   * da oferta existir) e aflorar uma divergência de slug permanente. */
  offerFound: boolean
  granted: number
  itemsResolved: number
}

/** Prepared outside locks. Applying uses only the caller's local transaction. */
export interface PreparedEntitlementGrant {
  readonly accountId: string
  readonly source: Readonly<PurchaseSource>
  apply(scope: GrantEntitlementScope): Promise<GrantResult>
}
interface PreparedDefinition {
  cmd: GrantEntitlementCommand
  offer: ResolvedOffer | null
  proposal?: PurchaseContractProposal
}

/**
 * Motor de concessão. Resolve no catálogo o que a oferta dá direito, congela o
 * snapshot e cria (ou estende, p/ assinatura) uma matrícula por item entregável.
 * Idempotente: chave única derivada da origem; extensão só move a validade p/ frente.
 */
export class GrantEntitlementService {
  constructor(private readonly deps: GrantEntitlementDeps) {}

  async execute(input: GrantEntitlementCommand): Promise<GrantResult> {
    const prepared = await this.prepareDefinition(input)
    if (!prepared.offer) return { offerFound: false, granted: 0, itemsResolved: 0 }
    if (this.deps.unitOfWork)
      return this.deps.unitOfWork.run(prepared.cmd.userId, (scope) =>
        this.applyInScope(prepared, scope),
      )
    return this.executePrepared(prepared.cmd, prepared.offer, prepared.proposal)
  }

  /** Compose grants with the financial inbox/projection without opening a second connection. */
  async prepare(input: GrantEntitlementCommand): Promise<PreparedEntitlementGrant> {
    const prepared = await this.prepareDefinition(input)
    const owner = IdentityUuidSchema.safeParse(prepared.cmd.userId)
    if (!owner.success) throw new PurchaseContractInvalidError()
    return Object.freeze({
      accountId: owner.data,
      source: Object.freeze({ ...purchaseSource(prepared.cmd) }),
      apply: (scope: GrantEntitlementScope) => this.applyInScope(prepared, scope),
    })
  }

  private async applyInScope(prepared: PreparedDefinition, scope: GrantEntitlementScope) {
    const actual = IdentityUuidSchema.safeParse(scope.accountId),
      expected = IdentityUuidSchema.safeParse(prepared.cmd.userId)
    if (!actual.success || !expected.success || actual.data !== expected.data)
      throw new PurchaseContractConflictError()
    if (scope.source) {
      const preparedSource = purchaseSource(prepared.cmd)
      const scopedId = IdentityUuidSchema.safeParse(scope.source.id)
      const preparedId = IdentityUuidSchema.safeParse(preparedSource.id)
      if (
        !scopedId.success ||
        !preparedId.success ||
        scope.source.kind !== preparedSource.kind ||
        scopedId.data !== preparedId.data
      )
        throw new PurchaseContractConflictError()
    }
    if (!prepared.offer) return { offerFound: false, granted: 0, itemsResolved: 0 }
    const scoped = new GrantEntitlementService({
      ...this.deps,
      entitlements: scope.entitlements,
      purchaseContracts: scope.contracts,
      unitOfWork: undefined,
    })
    return scoped.executePrepared(prepared.cmd, prepared.offer, prepared.proposal)
  }

  private async prepareDefinition(input: GrantEntitlementCommand): Promise<PreparedDefinition> {
    const cmd: GrantEntitlementCommand = {
      ...input,
      accessPolicy: input.accessPolicy ? { ...input.accessPolicy } : input.accessPolicy,
      grantedAt: new Date(input.grantedAt.getTime()),
      subscription: input.subscription
        ? {
            ...input.subscription,
            ...(input.subscription.billingPeriod
              ? { billingPeriod: { ...input.subscription.billingPeriod } }
              : {}),
          }
        : input.subscription,
    }
    let proposal: PurchaseContractProposal | undefined
    if (cmd.purchaseFulfillment !== undefined) {
      if (!this.deps.purchaseContracts || !this.deps.unitOfWork)
        throw new PurchaseContractUnavailableError()
      const parsed = PurchaseFulfillmentSnapshotSchema.safeParse(cmd.purchaseFulfillment)
      if (!parsed.success || !cmd.purchaseTermsVersion || !cmd.accessPolicy)
        throw new PurchaseContractInvalidError()
      const id = IdentityUuidSchema.safeParse(cmd.offerRef)
      if (
        cmd.offerRef !== parsed.data.offerSlug &&
        (!id.success || id.data !== parsed.data.offerId)
      )
        throw new PurchaseContractConflictError()
      if (
        cmd.stackOnActiveSameOffer !== undefined &&
        cmd.stackOnActiveSameOffer !== (parsed.data.stackOnActiveSameOffer === true)
      )
        throw new PurchaseContractConflictError()
      proposal = capturePurchaseContract({
        accountId: cmd.userId,
        source: purchaseSource(cmd),
        fulfillment: parsed.data,
        accessPolicy: resolvePurchasedAccessPolicy(cmd),
        termsVersion: cmd.purchaseTermsVersion,
        billingIntervalMonths: cmd.subscription?.intervalMonths ?? null,
        purchasedAt: cmd.grantedAt,
      }).proposal
    } else if (cmd.purchaseTermsVersion !== undefined) throw new PurchaseContractInvalidError()
    const stored = await this.deps.purchaseContracts?.find(cmd.userId, purchaseSource(cmd))
    if (stored && !this.deps.unitOfWork) throw new PurchaseContractUnavailableError()
    // Resolve remote catalog data before opening the local account transaction.
    if (!proposal && !stored) resolvePurchasedAccessPolicy(cmd)
    const offer = proposal
      ? contractOffer(proposal)
      : stored
        ? contractOffer(stored)
        : await this.deps.catalog.resolveOfferEntitlements(cmd.offerRef)
    if (!offer) {
      this.deps.logger?.warn('grant.offer_not_found', {
        offerRef: cmd.offerRef,
        userId: cmd.userId,
      })
    }
    return { cmd, offer: offer ? structuredClone(offer) : null, proposal }
  }

  private async executePrepared(
    input: GrantEntitlementCommand,
    prepared: ResolvedOffer,
    proposal?: PurchaseContractProposal,
  ): Promise<GrantResult> {
    const contract = proposal
      ? await this.deps.purchaseContracts!.capture(proposal)
      : await this.deps.purchaseContracts?.find(input.userId, purchaseSource(input))
    const offer = contract ? contractOffer(contract) : prepared
    if (contract?.source.kind === 'payment' && contract.fulfilledAt !== null)
      return { offerFound: true, granted: 0, itemsResolved: offer.items.length }
    const cmd: GrantEntitlementCommand = contract
      ? {
          ...input,
          userId: contract.accountId,
          offerRef: contract.fulfillment.offerSlug,
          accessPolicy: contract.accessPolicy,
          stackOnActiveSameOffer: contract.fulfillment.stackOnActiveSameOffer === true,
          ...(contract.source.kind === 'payment'
            ? { paymentId: contract.source.id, grantedAt: new Date(contract.purchasedAt.getTime()) }
            : {
                subscription: input.subscription
                  ? {
                      ...input.subscription,
                      subscriptionId: contract.source.id,
                      intervalMonths: contract.billingIntervalMonths,
                    }
                  : input.subscription,
              }),
        }
      : input
    const accessPolicy = contract?.accessPolicy ?? resolvePurchasedAccessPolicy(cmd)
    const billingPeriod = cmd.subscription ? confirmedBillingPeriod(cmd.subscription) : null

    // A âncora do período (lote 15): calculada UMA vez para todos os itens da compra, antes de
    // gravar qualquer um (senão o segundo item empilharia sobre o primeiro). Sem pedido de
    // empilhar, ou fora do prazo fixo, é a hora da compra, como sempre.
    const startsAt = await this.periodStart(cmd, offer.offerSlug, accessPolicy)
    const fixedExpiry =
      accessPolicy.mode === 'fixed'
        ? computeFixedExpiry(startsAt, accessPolicy.durationValue, accessPolicy.durationUnit)
        : null

    let granted = 0
    for (const item of offer.items) {
      const snapshot: EntitlementSnapshot = {
        ...(contract
          ? {
              schemaVersion: 2 as const,
              purchaseContract: {
                version: 2 as const,
                termsVersion: contract.termsVersion,
                contractHash: contract.contractHash,
              },
            }
          : {}),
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
        ...(contract && accessPolicy.mode === 'billing_cycle'
          ? { courseAccessPolicy: capturePurchasedCourseAccessPolicy(this.deps.graceDays) }
          : {}),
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
        applied = await this.grantOneTime(cmd, item, snapshot, fixedExpiry)
      }
      if (applied) granted += 1
    }

    const visitor = permanentMuralVisitorGrant(offer, cmd, accessPolicy)
    if (visitor && (await this.grantPermanentMuralVisitor(cmd, offer, visitor))) granted += 1

    if (contract)
      await this.deps.purchaseContracts!.markFulfilled(
        contract.accountId,
        contract.source,
        contract.contractHash,
      )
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
    const existing = await this.deps.entitlements.findByIdempotencyKey(idempotencyKey)
    const frozen = readPurchasedCourseAccessPolicy(existing?.snapshot ?? snapshot)
    // A historical V2 receipt without this policy cannot adopt a new runtime value as its past.
    if (existing?.snapshot.schemaVersion === 2 && frozen.status === 'review') return false
    const graceDays =
      frozen.status === 'resolved' ? frozen.policy.subscriptionGraceDays : this.deps.graceDays
    const expiresAt = period
      ? new Date(Date.parse(period.endsAt) + graceDays * 86_400_000)
      : sub.intervalMonths && sub.intervalMonths > 0
        ? computeSubscriptionExpiry(cmd.grantedAt, sub.intervalMonths, graceDays)
        : null
    if (
      expiresAt &&
      (!Number.isFinite(expiresAt.getTime()) ||
        expiresAt.getUTCFullYear() < 100 ||
        expiresAt.getUTCFullYear() > 9999)
    )
      throw new EntitlementAccessUnavailableError()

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

function purchaseSource(cmd: GrantEntitlementCommand): PurchaseSource {
  return cmd.subscription
    ? { kind: 'subscription', id: cmd.subscription.subscriptionId }
    : { kind: 'payment', id: cmd.paymentId }
}
function contractOffer(contract: PurchaseContractProposal | StoredPurchaseContract): ResolvedOffer {
  return {
    offerId: contract.fulfillment.offerId,
    offerSlug: contract.fulfillment.offerSlug,
    items: contract.fulfillment.items,
    accessPolicy: contract.accessPolicy,
    ...(contract.fulfillment.advertisedAccessDays !== null
      ? { advertisedAccessDays: contract.fulfillment.advertisedAccessDays }
      : {}),
  }
}
