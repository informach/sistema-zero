import { randomUUID } from 'node:crypto'
import {
  FamilyAccountSubscribeQuoteRequestSchema,
  type FamilyAccountSubscribeQuoteView,
} from '@sistemazero/core/commerce/family-order'
import { FAMILY_PACKAGE_OFFER_CODES } from '@sistemazero/core/family-commerce'
import type { FamilyOrderService } from '../checkout-components'
import {
  FAMILY_PACKAGE_UNAVAILABLE,
  type FamilyAuthority,
  FamilyOrderConflictError,
  type FamilyPackageCatalog,
  OrderDependencyUnavailableError,
} from './ports'

type Component = FamilyAccountSubscribeQuoteView['components'][number]

/**
 * A assinatura do pacote pela CONTA da sessão do Família (proposta Família: "Um único pacote,
 * vendido por duas portas"; as duas portas levam à conta). Cotar: a família vem do Auth
 * (`buyerFamily` + `assertCurrent`), a cobertura do Members, as ofertas dos códigos do pacote no
 * Catalog; o corpo só diz a condição e quantas crianças extras. O Catalog decide o que pode ser
 * cotado (plano vigente só renova o de 12 meses na janela; a extra numa base vigente vai pelo outro
 * caminho, a Conta). O crédito do curso avulso é o mesmo cálculo do pedido, sobre a base cotada.
 */
export function createAccountSubscribe(
  deps: Readonly<{
    family: Pick<FamilyAuthority, 'buyerFamily' | 'coverage'>
    catalog: FamilyPackageCatalog
    orders: Pick<FamilyOrderService, 'courseCreditOptions'>
    /** `FAMILY_COMMERCE_ENABLED`: fechado até os cenários de aceite, como as duas portas. */
    enabled: boolean
    newId?: () => string
  }>,
) {
  const newId = deps.newId ?? randomUUID
  return {
    async quoteForAccount(
      accountId: string,
      raw: unknown,
    ): Promise<FamilyAccountSubscribeQuoteView> {
      const { plano, extras } = FamilyAccountSubscribeQuoteRequestSchema.parse(raw)
      if (!deps.enabled) throw new FamilyOrderConflictError(FAMILY_PACKAGE_UNAVAILABLE)
      const codes = FAMILY_PACKAGE_OFFER_CODES[plano]
      const authority = await deps.family.buyerFamily(accountId)
      authority.assertCurrent()
      const [baseOffer, extraOffer] = await Promise.all([
        deps.catalog.offerId(codes.base),
        extras > 0 ? deps.catalog.offerId(codes.extra) : null,
      ])
      const coverage = await deps.family.coverage({
        accountId,
        familyId: authority.familyId,
        libraries: [],
      })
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
      return {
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
    },
  }
}

export type AccountSubscribe = ReturnType<typeof createAccountSubscribe>
