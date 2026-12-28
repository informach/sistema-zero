import { randomUUID } from 'node:crypto'
import {
  FamilyAccountSubscribeOrderRequestSchema,
  type FamilyAccountSubscribeOrderView,
  FamilyAccountSubscribeQuoteRequestSchema,
  type FamilyAccountSubscribeQuoteView,
  FamilyAccountSubscribeStatusRequestSchema,
  FamilyAccountWorkshopGroupOrderRequestSchema,
  FamilyAccountWorkshopGroupQuoteRequestSchema,
  type FamilyAccountWorkshopGroupQuoteView,
  FamilyAccountWorkshopGroupQuoteViewSchema,
  FamilyAccountWorkshopOrderRequestSchema,
  FamilyAccountWorkshopQuoteRequestSchema,
  type FamilyAccountWorkshopQuoteView,
  FamilyAccountWorkshopQuoteViewSchema,
} from '@sistemazero/core/commerce/family-order'
import { FAMILY_PACKAGE_OFFER_CODES } from '@sistemazero/core/family-commerce'
import { liveTicketPrice } from '@sistemazero/core/live'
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
  FamilyOrderValidationError,
  type FamilyPackageCatalog,
  OrderDependencyUnavailableError,
  type PixCharges,
  type WorkshopHolds,
} from './ports'
import {
  OFFICIAL_WORKSHOP_GUARANTEE_DAYS,
  workshopGroupTerms,
  workshopTicketTerms,
} from './workshop-ticket'

/** Quanto a vaga fica guardada enquanto a família lê o ingresso e paga (o Pix vence antes). */
export const WORKSHOP_QUOTE_HOLD_MS = 60 * 60_000

type Component = FamilyAccountSubscribeQuoteView['components'][number]

/** A venda das oficinas segue a chave da venda pela conta (`FAMILY_COMMERCE_ENABLED`). */
export const WORKSHOP_UNAVAILABLE = 'A venda das oficinas ainda não está aberta.'

/**
 * O pedido visto pela conta (assinatura, biblioteca, oficina e criança extra): por componente pago,
 * entregue ou em conferência, e o Pix da cobrança única aberta lido do Payments. Nenhum id de
 * pagamento nem motivo interno sai.
 */
export async function presentFamilyAccountOrder(
  order: FamilyOrderView,
  account: CurrentFamilyAccountAuthority,
  pixCharges: PixCharges,
): Promise<FamilyAccountSubscribeOrderView> {
  const charges = await Promise.all(
    order.charges.map(async (charge) => {
      account.assertCurrent()
      const pix =
        charge.kind === 'one_time' && charge.state === 'dispatched' && charge.paymentId
          ? await pixCharges.pix(charge.paymentId)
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
    family: Pick<FamilyAuthority, 'buyerFamily' | 'coverage' | 'canSelectProfiles'>
    catalog: FamilyPackageCatalog
    orders: Pick<
      FamilyOrderService,
      | 'courseCreditOptions'
      | 'createForAccount'
      | 'createWorkshopForAccount'
      | 'createWorkshopGroupForAccount'
      | 'status'
      | 'acceptedAt'
    >
    /** A vaga da oficina oficial no Members (ingresso avulso, Etapa 4). */
    workshopHolds?: WorkshopHolds
    pix: PixCharges
    /** `FAMILY_COMMERCE_ENABLED`: fechado até os cenários de aceite, como as duas portas. */
    enabled: boolean
    newId?: () => string
    clock?: () => Date
  }>,
) {
  const newId = deps.newId ?? randomUUID
  const clock = deps.clock ?? (() => new Date())

  const present = (order: FamilyOrderView, account: CurrentFamilyAccountAuthority) =>
    presentFamilyAccountOrder(order, account, deps.pix)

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
      // A cotação gravada no Catalog e, depois, os cursos dos adultos são etapas próprias: a sessão
      // e a família são relidas antes de cada uma (cada conferência vale 2 s).
      await account.renew(() => deps.family.buyerFamily(accountId, authority.familyId))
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
      await account.renew(() => deps.family.buyerFamily(accountId, authority.familyId))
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
        indicacao: body.indicacao,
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

    /**
     * Ingresso da oficina oficial (Etapa 4): reserva a vaga da criança escolhida na turma à venda e
     * devolve o preço, os encontros e o texto que a família aceita. A mesma operação devolve a
     * mesma reserva; o preço e os encontros saem do Members, nunca do corpo.
     */
    async workshopQuoteForAccount(
      accountId: string,
      raw: unknown,
      account: CurrentFamilyAccountAuthority,
    ): Promise<FamilyAccountWorkshopQuoteView> {
      account.assertAccount(accountId)
      account.assertFor('workshop-quote', raw)
      const parsed = FamilyAccountWorkshopQuoteRequestSchema.safeParse(raw)
      if (!parsed.success) throw new FamilyOrderValidationError('Escolha a turma e a criança.')
      const body = parsed.data
      if (!deps.enabled) throw new FamilyOrderConflictError(WORKSHOP_UNAVAILABLE)
      if (!deps.workshopHolds)
        throw new OrderDependencyUnavailableError('members', 'Oficinas indisponíveis agora.')
      const authority = await deps.family.buyerFamily(accountId)
      account.restrictBy(authority)
      account.assertCurrent()
      authority.assertCurrent()
      if (
        body.profileId !== null &&
        !(await deps.family.canSelectProfiles(accountId, authority.familyId, [body.profileId]))
      )
        throw new FamilyOrderValidationError('Escolha uma criança da sua família.')
      account.assertCurrent()
      const hold = await deps.workshopHolds.hold({
        operationId: body.operationId,
        cohortId: body.cohortId,
        accountId,
        profileId: body.profileId,
        holdMs: WORKSHOP_QUOTE_HOLD_MS,
      })
      account.assertCurrent()
      if (hold.cohortId !== body.cohortId)
        throw new OrderDependencyUnavailableError('members', 'Reserva fora do pedido.')
      if (!hold.current || hold.status !== 'held' || !hold.expiresAt)
        throw new FamilyOrderConflictError(
          'A vaga reservada venceu ou mudou. Volte à oficina para reservar de novo.',
        )
      const terms = workshopTicketTerms(hold)
      const price = liveTicketPrice(
        { occurrencePriceCents: hold.occurrencePriceCents ?? 0 },
        hold.occurrences,
        clock().toISOString(),
        hold.timeZone,
      )
      return FamilyAccountWorkshopQuoteViewSchema.parse({
        operationId: body.operationId,
        holdId: hold.holdId,
        cohortId: hold.cohortId,
        title: hold.title,
        timeZone: hold.timeZone,
        expiresAt: hold.expiresAt,
        occurrences: hold.occurrences.map(({ occurrenceId, startsAt, endsAt }) => ({
          occurrenceId,
          startsAt,
          endsAt,
        })),
        occurrencePriceCents: hold.occurrencePriceCents,
        totalCents: price.totalCents,
        guaranteeDays: OFFICIAL_WORKSHOP_GUARANTEE_DAYS,
        terms,
      })
    },

    /**
     * O pedido do ingresso: relê a MESMA reserva, confere o texto aceito e cobra no Pix ou no
     * cartão, com o e-mail da conta no pagador. O acompanhamento é o `subscribe-status`.
     */
    async workshopOrderForAccount(
      accountId: string,
      raw: unknown,
      email: string | null,
      account: CurrentFamilyAccountAuthority,
    ): Promise<FamilyAccountSubscribeOrderView> {
      account.assertAccount(accountId)
      account.assertFor('workshop-order', raw)
      const body = FamilyAccountWorkshopOrderRequestSchema.parse(raw)
      if (!deps.enabled) throw new FamilyOrderConflictError(WORKSHOP_UNAVAILABLE)
      if (!email) throw new FamilyOrderConflictError('Entre de novo na sua conta para comprar.')
      const { payment } = body
      const order = await deps.orders.createWorkshopForAccount(
        {
          accountId,
          idempotencyKey: body.idempotencyKey,
          operationId: body.operationId,
          cohortId: body.cohortId,
          profileId: body.profileId,
          termsVersion: body.termsVersion,
          termsSha256: body.termsSha256,
          payer: { ...body.payer, email },
          oneTimeMethod:
            payment.kind === 'card'
              ? { kind: 'card', token: payment.token, brand: payment.brand, last4: payment.last4 }
              : { kind: 'pix' },
        },
        account,
        raw,
      )
      account.assertCurrent()
      return present(order, account)
    },

    /**
     * A turma exclusiva (decisão preservada 9): reserva a turma INTEIRA para quem compra e devolve
     * o preço do grupo, os encontros, quantas crianças cabem e o texto que ela aceita. As vagas
     * nascem dos convites aceitos depois; a compra não escolhe criança.
     */
    async workshopGroupQuoteForAccount(
      accountId: string,
      raw: unknown,
      account: CurrentFamilyAccountAuthority,
    ): Promise<FamilyAccountWorkshopGroupQuoteView> {
      account.assertAccount(accountId)
      account.assertFor('workshop-group-quote', raw)
      const parsed = FamilyAccountWorkshopGroupQuoteRequestSchema.safeParse(raw)
      if (!parsed.success) throw new FamilyOrderValidationError('Escolha a turma.')
      const body = parsed.data
      if (!deps.enabled) throw new FamilyOrderConflictError(WORKSHOP_UNAVAILABLE)
      if (!deps.workshopHolds)
        throw new OrderDependencyUnavailableError('members', 'Oficinas indisponíveis agora.')
      const authority = await deps.family.buyerFamily(accountId)
      account.restrictBy(authority)
      account.assertCurrent()
      authority.assertCurrent()
      const hold = await deps.workshopHolds.holdGroup({
        operationId: body.operationId,
        cohortId: body.cohortId,
        accountId,
        holdMs: WORKSHOP_QUOTE_HOLD_MS,
      })
      account.assertCurrent()
      if (hold.cohortId !== body.cohortId)
        throw new OrderDependencyUnavailableError('members', 'Reserva fora do pedido.')
      if (!hold.current || hold.status !== 'held')
        throw new FamilyOrderConflictError(
          'A turma reservada venceu ou mudou. Volte à oficina para reservar de novo.',
        )
      const terms = workshopGroupTerms(hold)
      const price = liveTicketPrice(
        { occurrencePriceCents: hold.groupOccurrencePriceCents ?? 0 },
        hold.occurrences,
        clock().toISOString(),
        hold.timeZone,
      )
      return FamilyAccountWorkshopGroupQuoteViewSchema.parse({
        operationId: body.operationId,
        groupBookingId: hold.groupBookingId,
        cohortId: hold.cohortId,
        title: hold.title,
        timeZone: hold.timeZone,
        expiresAt: hold.expiresAt,
        capacity: hold.capacity,
        occurrences: hold.occurrences.map(({ occurrenceId, startsAt, endsAt }) => ({
          occurrenceId,
          startsAt,
          endsAt,
        })),
        groupOccurrencePriceCents: hold.groupOccurrencePriceCents,
        totalCents: price.totalCents,
        guaranteeDays: OFFICIAL_WORKSHOP_GUARANTEE_DAYS,
        terms,
      })
    },

    /** O pedido da turma exclusiva: relê a MESMA reserva, confere o texto e cobra. */
    async workshopGroupOrderForAccount(
      accountId: string,
      raw: unknown,
      email: string | null,
      account: CurrentFamilyAccountAuthority,
    ): Promise<FamilyAccountSubscribeOrderView> {
      account.assertAccount(accountId)
      account.assertFor('workshop-group-order', raw)
      const body = FamilyAccountWorkshopGroupOrderRequestSchema.parse(raw)
      if (!deps.enabled) throw new FamilyOrderConflictError(WORKSHOP_UNAVAILABLE)
      if (!email) throw new FamilyOrderConflictError('Entre de novo na sua conta para comprar.')
      const { payment } = body
      const order = await deps.orders.createWorkshopGroupForAccount(
        {
          accountId,
          idempotencyKey: body.idempotencyKey,
          operationId: body.operationId,
          cohortId: body.cohortId,
          profileId: null,
          exclusive: true,
          termsVersion: body.termsVersion,
          termsSha256: body.termsSha256,
          payer: { ...body.payer, email },
          oneTimeMethod:
            payment.kind === 'card'
              ? { kind: 'card', token: payment.token, brand: payment.brand, last4: payment.last4 }
              : { kind: 'pix' },
        },
        account,
        raw,
      )
      account.assertCurrent()
      return present(order, account)
    },

    async statusForAccount(
      accountId: string,
      raw: unknown,
      account: CurrentFamilyAccountAuthority,
    ): Promise<FamilyAccountSubscribeOrderView> {
      account.assertAccount(accountId)
      account.assertFor('subscribe-status', raw)
      // Só o BFF, quando a resposta se perde antes de devolver o orderId, usa a segunda
      // forma. A consulta continua assinada, restrita à conta e sem efeitos de pagamento.
      const lookup = FamilyAccountSubscribeStatusRequestSchema.or(
        FamilyAccountSubscribeOrderRequestSchema.pick({ idempotencyKey: true, quoteId: true }),
      ).parse(raw)
      const reference = 'orderId' in lookup ? lookup.orderId : lookup
      return present(await deps.orders.status(accountId, reference, account), account)
    },
  }
}

export type AccountSubscribe = ReturnType<typeof createAccountSubscribe>
