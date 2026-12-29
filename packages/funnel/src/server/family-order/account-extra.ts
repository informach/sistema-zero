import { randomUUID } from 'node:crypto'
import {
  FamilyAccountExtraOrderRequestSchema,
  FamilyAccountExtraQuoteRequestSchema,
  type FamilyAccountExtraQuoteView,
  type FamilyAccountSubscribeOrderView,
  type FamilyExtraRefusalCode,
} from '@sistemazero/core/commerce/family-order'
import {
  contractDaysBetween,
  FAMILY_EXTRA_PROFILES_MAX,
  FAMILY_PACKAGE_OFFER_CODES,
  type FamilyPlanBase,
  type FamilyQuoteCoverage,
  familyBaseOfferMode,
} from '@sistemazero/core/family-commerce'
import { saoPauloDayKey } from '@sistemazero/core/time'
import type { CreateFamilyOrderInput, FamilyOrderService } from '../checkout-components'
import type { CurrentFamilyAccountAuthority } from './account-authority'
import type { ExtraBaseBilling, ExtraBaseBillingReader } from './account-extra-store'
import { presentFamilyAccountOrder } from './account-subscribe'
import {
  FAMILY_EXTRA_REFUSAL_MESSAGES,
  FAMILY_PACKAGE_UNAVAILABLE,
  type FamilyAuthority,
  FamilyExtraRefusedError,
  FamilyOrderConflictError,
  type FamilyPackageCatalog,
  FamilyQuoteExpiredError,
  OrderDependencyUnavailableError,
  type PixCharges,
} from './ports'

const DAY_MS = 24 * 60 * 60_000

const refuse = (reason: FamilyExtraRefusalCode) =>
  new FamilyExtraRefusedError(reason, FAMILY_EXTRA_REFUSAL_MESSAGES[reason])

export type ExtraBaseCheck = Readonly<{
  plano: 'mensal' | 'anual'
  base: FamilyPlanBase
  /** A extra entra na mensalidade depois do pagamento (só na mensal cobrada por assinatura). */
  joinsMonthly: boolean
}>

/**
 * A régua da base para a criança extra depois de assinar, na ordem das recusas: base vigente (com
 * pelo menos um dia de contrato pela frente), o teto de 3 extras e, na mensal cobrada por
 * assinatura, a mensalidade em dia (cobrança paga, sem ciclo pago à espera do período e o período
 * pago ainda correndo) e a próxima cobrança a mais de 1 dia (a mesma régua do Payments para mudar o
 * valor da assinatura: o dia da cobrança precisa vir depois do dia de amanhã em São Paulo).
 */
export function checkExtraBase(
  input: Readonly<{
    coverage: FamilyQuoteCoverage
    extras: number
    now: Date
    billing: (base: FamilyPlanBase) => Promise<ExtraBaseBilling>
  }>,
): Promise<ExtraBaseCheck> {
  const base = input.coverage.activeFamilyPlan?.base
  const nowIso = input.now.toISOString()
  if (
    !base ||
    input.now.getTime() >= Date.parse(base.periodEnd) ||
    contractDaysBetween(nowIso, base.periodEnd) === 0
  )
    return Promise.reject(refuse('FAMILY_EXTRA_BASE_NOT_CURRENT'))
  if (base.extraProfiles + input.extras > FAMILY_EXTRA_PROFILES_MAX)
    return Promise.reject(refuse('FAMILY_EXTRA_LIMIT'))
  if (familyBaseOfferMode(base) !== 'subscription')
    return Promise.resolve({ plano: 'anual', base, joinsMonthly: false })
  return input.billing(base).then((billing): ExtraBaseCheck => {
    // O mês pago pelo crédito do curso não tem assinatura: a extra termina com ele.
    if (billing.kind === 'none') return { plano: 'mensal', base, joinsMonthly: false }
    if (billing.kind === 'ambiguous') throw refuse('FAMILY_EXTRA_BASE_NOT_CURRENT')
    if (
      billing.chargeState !== 'paid' ||
      billing.awaitingPeriod ||
      !billing.paidThrough ||
      Date.parse(billing.paidThrough) <= input.now.getTime()
    )
      throw refuse('FAMILY_EXTRA_BASE_OVERDUE')
    if (
      saoPauloDayKey(new Date(billing.paidThrough)) <=
      saoPauloDayKey(new Date(input.now.getTime() + DAY_MS))
    )
      throw refuse('FAMILY_EXTRA_NEXT_CHARGE_TOO_CLOSE')
    return { plano: 'mensal', base, joinsMonthly: true }
  })
}

/**
 * Incluir uma criança extra depois de assinar, pela CONTA do Família (Mesa da família, lote 6).
 * Só quem paga a assinatura (`checkout_scope`: `manage_billing` no Auth) e com login recente (a
 * porta da conta confere). A família vem do Auth e a licença da base da cobertura do Members; o
 * corpo só diz quantas crianças entram (cotar) ou repete a cotação aceita (pedir).
 *
 * Cotar: a oferta da criança extra na forma de pagamento da base (`FAMILY_PACKAGE_OFFER_CODES`),
 * sozinha no carrinho; o Catalog devolve cada extra coterminal (`coTerm`: os dias que faltam sobre
 * o preço cheio, com o fim da base). Pedir: o mesmo pedido familiar, cobrança única
 * (`existing_family_license`, `co_termed`), pela cotação reservada no Catalog. Depois do pagamento,
 * na mensal a extra entra na fila das extras que acompanham a mensalidade (`recurring_riders`) e
 * passa a ser cobrada com ela; na anual, termina com a base. O valor da assinatura nunca muda aqui.
 */
export function createAccountExtra(
  deps: Readonly<{
    family: Pick<FamilyAuthority, 'buyerFamily' | 'coverage'>
    catalog: Pick<FamilyPackageCatalog, 'offerId' | 'quote'>
    orders: Pick<FamilyOrderService, 'createExtraForAccount' | 'acceptedAt'>
    billing: ExtraBaseBillingReader
    pix: PixCharges
    /** `FAMILY_COMMERCE_ENABLED`, como a assinatura pela conta. */
    enabled: boolean
    newId?: () => string
    clock?: () => Date
  }>,
) {
  const newId = deps.newId ?? randomUUID
  const clock = deps.clock ?? (() => new Date())

  /** Quem paga a assinatura da família, a cobertura dela e a régua da base. */
  async function billingFamily(
    accountId: string,
    extras: number,
    account: CurrentFamilyAccountAuthority,
  ) {
    let authority: Awaited<ReturnType<FamilyAuthority['buyerFamily']>>
    try {
      // Etapa própria: a sessão é relida junto com a família (o pedido ainda passa por outras).
      authority = await account.renew(() => deps.family.buyerFamily(accountId))
    } catch (error) {
      account.assertCurrent()
      // `checkout_scope` sem família: a conta não cuida da cobrança (sem `manage_billing`).
      if (error instanceof FamilyOrderConflictError) throw refuse('FAMILY_EXTRA_BILLING_ONLY')
      throw error
    }
    account.assertCurrent()
    authority.assertCurrent()
    const coverage = await deps.family.coverage({
      accountId,
      familyId: authority.familyId,
      libraries: [],
    })
    account.assertCurrent()
    const checked = await checkExtraBase({
      coverage,
      extras,
      now: clock(),
      billing: (base) => deps.billing.billing(authority.familyId, base.licenseId, account),
    })
    account.assertCurrent()
    return { coverage, checked }
  }

  return {
    async quoteForAccount(
      accountId: string,
      raw: unknown,
      account: CurrentFamilyAccountAuthority,
    ): Promise<FamilyAccountExtraQuoteView> {
      account.assertAccount(accountId)
      account.assertFor('extra-quote', raw)
      const { extras } = FamilyAccountExtraQuoteRequestSchema.parse(raw)
      if (!deps.enabled) throw new FamilyOrderConflictError(FAMILY_PACKAGE_UNAVAILABLE)
      const { coverage, checked } = await billingFamily(accountId, extras, account)
      const extraOffer = await deps.catalog.offerId(FAMILY_PACKAGE_OFFER_CODES[checked.plano].extra)
      account.assertCurrent()
      const quoteId = newId()
      const checkoutContextId = newId()
      const quote = await deps.catalog.quote({
        quoteId,
        checkoutContextId,
        items: [{ offerId: extraOffer, quantity: extras }],
        coverage,
      })
      account.assertCurrent()
      const lines = new Map(quote.snapshot.lines.map((line) => [line.componentId, line]))
      const components = quote.components.map((component) => {
        const line = lines.get(component.componentId)
        const coTerm = component.coTerm
        if (
          !line ||
          !coTerm ||
          component.offerId !== extraOffer ||
          component.unit !== 'additional_profile' ||
          component.quantity !== 1 ||
          coTerm.licenseId !== checked.base.licenseId ||
          coTerm.licenseVersion !== checked.base.licenseVersion ||
          line.netCents <= 0
        )
          throw new OrderDependencyUnavailableError('catalog', 'Cotação fora do pedido.')
        return {
          componentId: component.componentId,
          description: component.description,
          grossCents: line.grossCents,
          discountCents: line.discountCents,
          netCents: line.netCents,
          endsAt: coTerm.proration.referenceEnd,
          remainingDays: coTerm.proration.remainingDays,
          referenceDays: coTerm.proration.referenceDays,
          terms: component.terms,
          guaranteeDays: component.guaranteeDays,
          paymentMethods: [...component.paymentMethods],
        }
      })
      const [first] = components
      if (
        !first ||
        components.length !== extras ||
        new Set(components.map((component) => component.componentId)).size !== extras
      )
        throw new OrderDependencyUnavailableError('catalog', 'Cotação fora do pedido.')
      const paymentMethods = first.paymentMethods.filter((method) =>
        components.every((component) => component.paymentMethods.includes(method)),
      )
      if (paymentMethods.length === 0)
        throw new OrderDependencyUnavailableError('catalog', 'Componentes sem meio em comum.')
      const view: FamilyAccountExtraQuoteView = {
        plano: checked.plano,
        quoteId,
        checkoutContextId,
        expiresAt: quote.snapshot.expiresAt,
        base: {
          endsAt: checked.base.periodEnd,
          extrasActive: checked.base.extraProfiles,
          extrasAvailable: FAMILY_EXTRA_PROFILES_MAX - checked.base.extraProfiles,
        },
        components,
        totalCents: quote.snapshot.saleTotalCents,
        paymentMethods,
        monthlyCents: checked.plano === 'mensal' ? first.grossCents : null,
        joinsMonthly: checked.joinsMonthly,
      }
      account.assertCurrent()
      return view
    },

    async orderForAccount(
      accountId: string,
      raw: unknown,
      email: string | null,
      account: CurrentFamilyAccountAuthority,
    ): Promise<FamilyAccountSubscribeOrderView> {
      account.assertAccount(accountId)
      account.assertFor('extra-order', raw)
      const body = FamilyAccountExtraOrderRequestSchema.parse(raw)
      if (!deps.enabled) throw new FamilyOrderConflictError(FAMILY_PACKAGE_UNAVAILABLE)
      if (!email)
        throw new FamilyOrderConflictError('Entre de novo na sua conta para incluir a criança.')
      const { payment } = body
      const input = (acceptedAt: string): CreateFamilyOrderInput => ({
        accountId,
        idempotencyKey: body.idempotencyKey,
        quoteId: body.quoteId,
        checkoutContextId: body.checkoutContextId,
        acceptances: body.acceptances.map((item) => ({ ...item, acceptedAt })),
        workshopRefs: [],
        courseCredit: null,
        payer: { ...body.payer, email },
        oneTimeMethod:
          payment.kind === 'card'
            ? { kind: 'card', token: payment.token, brand: payment.brand, last4: payment.last4 }
            : { kind: 'pix' },
        recurringCard: null,
      })
      const stored = await deps.orders.acceptedAt(accountId, body.idempotencyKey, account)
      account.assertCurrent()
      // Pedido NOVO passa pela régua da base antes de reservar a cotação; a repetição de um pedido
      // já gravado (inclusive depois de pago e entregue, quando a extra já conta no teto) não.
      if (!stored) await billingFamily(accountId, body.acceptances.length, account)
      const acceptedAt = stored ?? clock().toISOString()
      const create = (at: string) =>
        deps.orders
          .createExtraForAccount(input(at), account, raw)
          .then((order) => presentFamilyAccountOrder(order, account, deps.pix))
      try {
        try {
          return await create(acceptedAt)
        } catch (error) {
          // Duas abas com a mesma chave: repete com o instante gravado pela outra (o mesmo
          // pedido); corpo diferente continua recusado pelo hash.
          account.assertCurrent()
          if (stored || !(error instanceof FamilyOrderConflictError)) throw error
          if (error instanceof FamilyExtraRefusedError || error instanceof FamilyQuoteExpiredError)
            throw error
          const winner = await deps.orders.acceptedAt(accountId, body.idempotencyKey, account)
          account.assertCurrent()
          if (!winner || winner === acceptedAt) throw error
          return await create(winner)
        }
      } catch (error) {
        if (error instanceof FamilyQuoteExpiredError) throw refuse('FAMILY_EXTRA_QUOTE_EXPIRED')
        throw error
      }
    },
  }
}

export type AccountExtra = ReturnType<typeof createAccountExtra>
