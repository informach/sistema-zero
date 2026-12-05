import { randomUUID } from 'node:crypto'
import {
  FamilyAccountSubscribeOrderRequestSchema,
  type FamilyAccountSubscribeOrderView,
  FamilyAccountSubscribeQuoteRequestSchema,
  type FamilyAccountSubscribeQuoteView,
  FamilyAccountSubscribeStatusRequestSchema,
} from '@sistemazero/core/commerce/family-order'
import { FAMILY_PACKAGE_OFFER_CODES } from '@sistemazero/core/family-commerce'
import type {
  CreateFamilyOrderInput,
  FamilyOrderService,
  FamilyOrderView,
} from '../checkout-components'
import type { CurrentFamilyAccountAuthority } from './account-authority'
import {
  FAMILY_PACKAGE_UNAVAILABLE,
  type FamilyAuthority,
  FamilyOrderConflictError,
  type FamilyPackageCatalog,
  OrderDependencyUnavailableError,
  type PixCharges,
} from './ports'

type Component = FamilyAccountSubscribeQuoteView['components'][number]

/**
 * A assinatura do pacote pela CONTA da sessão do Família (proposta Família: "Um único pacote,
 * vendido por duas portas"; as duas portas levam à conta). Cotar: a família vem do Auth
 * (`buyerFamily` + `assertCurrent`), a cobertura do Members, as ofertas dos códigos do pacote no
 * Catalog; o corpo só diz a condição e quantas crianças extras. O Catalog decide o que pode ser
 * cotado (plano vigente só renova o de 12 meses na janela; a extra numa base vigente vai pelo outro
 * caminho, a Conta). O crédito do curso avulso é o mesmo cálculo do pedido, sobre a base cotada.
 *
 * Pedir: o mesmo `FamilyOrderService.create` do pedido familiar, com a conta da sessão, o aceite
 * carimbado pelo relógio do servidor e o e-mail da conta no pagador. Acompanhar: o pedido da
 * própria conta, com o Pix da cobrança única aberta lido do Payments.
 */
export function createAccountSubscribe(
  deps: Readonly<{
    family: Pick<FamilyAuthority, 'buyerFamily' | 'coverage'>
    catalog: FamilyPackageCatalog
    orders: Pick<
      FamilyOrderService,
      'courseCreditOptions' | 'createForAccount' | 'status' | 'acceptedAt'
    >
    pix: PixCharges
    /** `FAMILY_COMMERCE_ENABLED`: fechado até os cenários de aceite, como as duas portas. */
    enabled: boolean
    newId?: () => string
    clock?: () => Date
  }>,
) {
  const newId = deps.newId ?? randomUUID
  const clock = deps.clock ?? (() => new Date())

  async function present(
    order: FamilyOrderView,
    account: CurrentFamilyAccountAuthority,
  ): Promise<FamilyAccountSubscribeOrderView> {
    const charges = await Promise.all(
      order.charges.map(async (charge) => {
        account.assertCurrent()
        const pix =
          charge.kind === 'one_time' && charge.state === 'dispatched' && charge.paymentId
            ? await deps.pix.pix(charge.paymentId)
            : null
        account.assertCurrent()
        return {
          kind: charge.kind,
          state: charge.state,
          amountCents: charge.amountCents,
          pix,
        }
      }),
    )
    account.assertCurrent()
    const components = order.components.map((component) => ({
      componentId: component.componentId,
      description: component.description,
      recurring: component.fundingKind === 'recurring',
      paid: component.fundingState === 'funded',
      delivered: component.deliveryState === 'completed',
      inReview: component.reviewReason !== null || component.deliveryState === 'needs_review',
      period: component.period,
    }))
    const view: FamilyAccountSubscribeOrderView = {
      orderId: order.orderId,
      state: order.state,
      inReview: order.state === 'needs_review' || components.some((item) => item.inReview),
      saleTotalCents: order.saleTotalCents,
      appliedCreditCents: order.appliedCreditCents,
      newMoneyCents: order.newMoneyCents,
      components,
      charges,
    }
    account.assertCurrent()
    return view
  }

  return {
    async quoteForAccount(
      accountId: string,
      raw: unknown,
      account: CurrentFamilyAccountAuthority,
    ): Promise<FamilyAccountSubscribeQuoteView> {
      account.assertAccount(accountId)
      account.assertFor('subscribe-quote', raw)
      const { plano, extras } = FamilyAccountSubscribeQuoteRequestSchema.parse(raw)
      if (!deps.enabled) throw new FamilyOrderConflictError(FAMILY_PACKAGE_UNAVAILABLE)
      const codes = FAMILY_PACKAGE_OFFER_CODES[plano]
      const authority = await deps.family.buyerFamily(accountId)
      account.restrictBy(authority)
      account.assertCurrent()
      authority.assertCurrent()
      const [baseOffer, extraOffer] = await Promise.all([
        deps.catalog.offerId(codes.base),
        extras > 0 ? deps.catalog.offerId(codes.extra) : null,
      ])
      account.assertCurrent()
      const coverage = await deps.family.coverage({
        accountId,
        familyId: authority.familyId,
        libraries: [],
      })
      account.assertCurrent()
      const quoteId = newId()
      const checkoutContextId = newId()
      const quote = await deps.catalog.quote({
        quoteId,
        checkoutContextId,
        items: [
          { offerId: baseOffer, quantity: 1 },
          ...(extraOffer ? [{ offerId: extraOffer, quantity: extras }] : []),
        ],
        coverage,
      })
      account.assertCurrent()
      const lines = new Map(quote.snapshot.lines.map((line) => [line.componentId, line]))
      const components = quote.components.map((component): Component => {
        const line = lines.get(component.componentId)
        const kind =
          component.offerId === baseOffer && component.quantity === 1
            ? 'base'
            : component.offerId === extraOffer && component.quantity === 1
              ? 'extra'
              : null
        if (!line || !kind)
          throw new OrderDependencyUnavailableError('catalog', 'Cotação fora do pedido.')
        return {
          componentId: component.componentId,
          kind,
          description: component.description,
          quantity: 1,
          grossCents: line.grossCents,
          discountCents: line.discountCents,
          netCents: line.netCents,
          recurring: component.pricingMode === 'subscription',
          endsWithBase: Boolean(component.coTerm),
          renewal: component.renewsLicense
            ? { startsAt: component.renewsLicense.startsAt, endsAt: component.renewsLicense.endsAt }
            : null,
          terms: component.terms,
          guaranteeDays: component.guaranteeDays,
          paymentMethods: [...component.paymentMethods],
        }
      })
      const base = components.find((component) => component.kind === 'base')
      if (
        !base ||
        components.length !== 1 + extras ||
        components.filter((component) => component.kind === 'base').length !== 1 ||
        components.filter((component) => component.kind === 'extra').length !== extras ||
        new Set(components.map((component) => component.componentId)).size !== components.length
      )
        throw new OrderDependencyUnavailableError('catalog', 'Cotação fora do pedido.')
      const paymentMethods = base.paymentMethods.filter((method) =>
        components.every((component) => component.paymentMethods.includes(method)),
      )
      if (paymentMethods.length === 0)
        throw new OrderDependencyUnavailableError('catalog', 'Componentes sem meio em comum.')
      const { options } = await deps.orders.courseCreditOptions({
        accountId,
        baseNetCents: base.netCents,
        baseRecurring: base.recurring,
      })
      account.assertCurrent()
      const view: FamilyAccountSubscribeQuoteView = {
        plano,
        quoteId,
        checkoutContextId,
        expiresAt: quote.snapshot.expiresAt,
        components,
        totalCents: quote.snapshot.saleTotalCents,
        paymentMethods,
        courseCredits: options.slice(0, 50).map((option) => ({
          sourcePaymentId: option.paymentId,
          owner: option.ownerAccountId === accountId ? 'self' : 'other',
          name: option.name,
          accessEndsAt: option.accessEndsAt,
          creditCents: option.creditCents,
          unusedCents: option.unusedCents,
          coversFirstMonth: option.coversFirstMonth,
          refusal: option.refusal,
        })),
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
      account.assertFor('subscribe-order', raw)
      const body = FamilyAccountSubscribeOrderRequestSchema.parse(raw)
      if (!deps.enabled) throw new FamilyOrderConflictError(FAMILY_PACKAGE_UNAVAILABLE)
      if (!email) throw new FamilyOrderConflictError('Entre de novo na sua conta para assinar.')
      const { payment } = body
      const card =
        payment.kind === 'card'
          ? { token: payment.token, brand: payment.brand, last4: payment.last4 }
          : null
      const input = (acceptedAt: string): CreateFamilyOrderInput => ({
        accountId,
        idempotencyKey: body.idempotencyKey,
        quoteId: body.quoteId,
        checkoutContextId: body.checkoutContextId,
        acceptances: body.acceptances.map((item) => ({ ...item, acceptedAt })),
        workshopRefs: [],
        courseCredit: body.courseCredit,
        payer: { ...body.payer, email },
        // O cartão paga a mensalidade e o que for cobrado uma vez; o Pix, só o de 12 meses (a
        // mensal recusa com "A assinatura mensal exige cartão e dados do pagador.").
        oneTimeMethod: card ? { kind: 'card', ...card } : { kind: 'pix' },
        recurringCard: card,
      })
      const stored = await deps.orders.acceptedAt(accountId, body.idempotencyKey, account)
      account.assertCurrent()
      const acceptedAt = stored ?? clock().toISOString()
      try {
        return await present(
          await deps.orders.createForAccount(input(acceptedAt), account, raw),
          account,
        )
      } catch (error) {
        // Duas abas com a mesma chave ao mesmo tempo: a outra gravou primeiro com o próprio
        // instante. Repetir com o instante gravado retoma o MESMO pedido (corpo diferente
        // continua recusado pelo hash do pedido).
        account.assertCurrent()
        if (stored || !(error instanceof FamilyOrderConflictError)) throw error
        const winner = await deps.orders.acceptedAt(accountId, body.idempotencyKey, account)
        account.assertCurrent()
        if (!winner || winner === acceptedAt) throw error
        return present(await deps.orders.createForAccount(input(winner), account, raw), account)
      }
    },

    async statusForAccount(
      accountId: string,
      raw: unknown,
      account: CurrentFamilyAccountAuthority,
    ): Promise<FamilyAccountSubscribeOrderView> {
      account.assertAccount(accountId)
      account.assertFor('subscribe-status', raw)
      const { orderId } = FamilyAccountSubscribeStatusRequestSchema.parse(raw)
      return present(await deps.orders.status(accountId, orderId, account), account)
    },
  }
}

export type AccountSubscribe = ReturnType<typeof createAccountSubscribe>
