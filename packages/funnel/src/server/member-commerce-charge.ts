import { randomUUID } from 'node:crypto'
import type { CommerceContact } from '@sistemazero/core/commerce'
import type { PlanChangeCreditInput } from '@sistemazero/core/family-plan'
import { familyPlanGroupOf } from '@sistemazero/core/family-tier'
import { z } from 'zod'
import type { PreparedMemberCharge } from '../db/member-commerce-types'
import {
  AddressSchema,
  BirthSchema,
  CardChargeSchema,
  CheckoutContactSchema,
  PixChargeSchema,
  SubscriptionChargeSchema,
} from '../lib/checkout-schema'
import { json, jsonError } from '../lib/http'
import { sameOrigin, sanitizeLeadOrigin } from '../lib/lead-origin'
import { type CheckoutDeps, prepareCard, preparePix, prepareSubscription } from './checkout'
import { executeCheckoutPlan } from './checkout-dispatch'
import { runPostPayment } from './checkout-fulfillment'
import { checkoutPlanChange, type FamilyPlanGuard, PLAN_CHANGE_MESSAGES } from './family-plan'
import { canReleaseProductClaim } from './member-commerce-claim'
import { commerceClaimKey, resolveAccessOfferSkus } from './member-commerce-plan-group'
import { memberCheckoutState } from './member-commerce-state'
import type { MemberCheckout, MemberCommerceStore, MemberCustomer } from './member-commerce-store'

export async function chargeMemberCheckout(
  data: Record<string, unknown>,
  checkout: MemberCheckout,
  account: { userId: string; email: string },
  contact: CommerceContact,
  saved: MemberCustomer | null,
  deps: CheckoutDeps,
  store: MemberCommerceStore,
  funnelUrl: string,
  place: string | null = null,
  /**
   * Lote 15: o que as guardas da tela Planos e do perfil extra decidiram ANTES da trava (a troca, a
   * reivindicação do plano trocado, a primeira cobrança com crédito, a renovação antecipada).
   */
  guard: FamilyPlanGuard | null = null,
): Promise<Response> {
  // Lote 13: a trava e a reivindicação são do GRUPO de planos quando o produto é um plano da
  // família (o plano pelo código e a Comunidade Kids nunca ficam em andamento juntos na conta).
  // Lote 15: a do perfil extra é da VAGA (a origem do checkout).
  const product = checkout.presentation.offer.product
  const extraSlot = guard?.extraProfileSlot
  if (
    extraSlot &&
    (checkout.origin.kind !== 'extra-profile' || checkout.origin.slot !== extraSlot.slot)
  )
    return jsonError(
      'Há uma compra de perfil extra em processamento. Confira o andamento.',
      409,
      'PAYMENT_IN_PROGRESS',
    )
  const familyPlan = familyPlanGroupOf(product.sku) !== null
  // O SKU da oferta de cada acesso da conta é lido AQUI, antes da trava (advisory lock + transação
  // aberta), em paralelo e com prazo curto. Lá dentro só a consulta ao banco usa o resultado.
  const offerSkus = familyPlan
    ? ((await resolveAccessOfferSkus(deps.gateway, account.userId))?.skus ?? null)
    : null
  const planChange = guard?.planChange ?? null
  const selected = await store.withProductLock(
    account.userId,
    commerceClaimKey(product, checkout.origin),
    async (unit) => {
      const current = await unit.owned(checkout.id)
      if (!current || current.leadId !== checkout.leadId)
        return jsonError('Compra não encontrada.', 404, 'NOT_FOUND')
      // Outra oferta (mensal/anual, aula/card) pode ter tomado posse desde a consulta do BFF.
      if (
        unit.claim &&
        (unit.claim.checkoutId !== current.id || unit.claim.leadId !== current.leadId)
      ) {
        // A prova foi obtida pela fonte EXATA antes da transação. Outra assinatura do mesmo
        // produto não bloqueia a reposição; mudança do claim desde a leitura invalida a prova.
        const release = extraSlot
          ? unit.claim.leadId === extraSlot.claimLeadId &&
            unit.claim.checkoutId === extraSlot.claimCheckoutId
          : await canReleaseProductClaim(
              unit,
              deps.gateway,
              account.userId,
              product,
              offerSkus,
              guard?.replacing ?? null,
            )
        // Sem saber se a conta tem o outro plano, nada é cobrado e a reivindicação fica.
        if (release === 'unavailable')
          return jsonError(
            'Não conseguimos conferir os planos da sua conta agora. Tente de novo em instantes.',
            503,
            'CATALOG_UNAVAILABLE',
          )
        if (!release) {
          const prior = await unit.owned(unit.claim.checkoutId)
          // No grupo, a reivindicação pode ser do OUTRO plano: a tela só volta à compra que tem a
          // vez quando ela é do MESMO produto, e as origens nunca passam de um produto ao outro.
          const sameProduct = !familyPlan || prior?.presentation.offer.product.id === product.id
          return prior?.leadId === unit.claim.leadId && sameProduct
            ? { checkout: await unit.registerOrigins(prior, checkout.originKeys), dispatch: false }
            : jsonError(
                familyPlan
                  ? 'Já existe um pagamento de plano em andamento nesta conta. Confira sua conta antes de pagar outro.'
                  : 'Há uma compra deste produto em processamento. Confira sua conta.',
                409,
                'PAYMENT_IN_PROGRESS',
              )
        }
      }
      const lead = await unit.repo.getLead(current.leadId)
      if (!lead || lead.buyerUserId !== account.userId)
        return jsonError('Compra não encontrada.', 404, 'NOT_FOUND')
      // O plano salvo é a fonte da verdade: não recotar, validar novo token nem mudar a chave.
      if (current.dispatchPlan) return { checkout: current, dispatch: true }
      if (lead.paymentId || lead.subscriptionId || lead.paidAt)
        return { checkout: current, dispatch: false }
      if (current.pendingRequest)
        return jsonError(
          'Esta tentativa precisa ser conferida antes de outro pagamento.',
          409,
          'PAYMENT_IN_PROGRESS',
        )
      if (data.resume === true)
        return jsonError(
          'Não há processamento a retomar. Confira o andamento.',
          409,
          'PAYMENT_IN_PROGRESS',
        )
      const { offer, terms } = checkout.presentation
      if (!offer.isAvailable)
        return jsonError(
          'Esta oferta não está disponível para novas compras.',
          410,
          'OFFER_UNAVAILABLE',
        )
      if (data.termsVersion !== terms.version)
        return jsonError(
          'As condições da oferta mudaram. Confira novamente antes de confirmar.',
          409,
          'OFFER_CHANGED',
        )
      if (data.acceptedTerms !== true)
        return jsonError('Confirme as condições da compra.', 400, 'TERMS_REQUIRED')
      const coupon = typeof data.couponCode === 'string' ? data.couponCode.trim() : ''
      if (coupon && (offer.pricingMode === 'subscription' || offer.content?.allowsCoupon !== true))
        return jsonError('Esta oferta não aceita cupom.', 422, 'COUPON_NOT_ALLOWED')
      const posted = z.record(z.string(), z.unknown()).safeParse(data.contact)
      const billing = CheckoutContactSchema.safeParse({
        ...contact,
        ...(posted.success ? posted.data : {}),
        email: account.email,
      })
      if (!billing.success)
        return json(
          {
            error: { code: 'MISSING_CUSTOMER_DATA', message: 'Confira os dados de cobrança.' },
            fields: z.flattenError(billing.error).fieldErrors,
          },
          400,
        )
      const birth = data.birth ?? saved?.birth ?? undefined
      const address = data.address ?? saved?.address ?? undefined
      if (data.method !== 'pix' && data.method !== 'card')
        return jsonError('Escolha a forma de pagamento.', 400, 'BAD_REQUEST')
      const method =
        data.method === 'card' && offer.pricingMode === 'subscription'
          ? 'subscription'
          : data.method
      // Lote 15: a troca na hora é uma assinatura no cartão (a primeira cobrança leva o crédito).
      if (planChange?.kind === 'now' && method !== 'subscription')
        return jsonError('A troca na hora é paga no cartão.', 409, 'PAYMENT_METHOD_NOT_ALLOWED')
      const schema =
        method === 'pix'
          ? PixChargeSchema
          : method === 'subscription'
            ? SubscriptionChargeSchema
            : CardChargeSchema
      const validated = schema.safeParse({
        ...data,
        contact: billing.data,
        birth,
        address,
        offerSlug: offer.slug,
        attemptId: current.cardAttemptId,
      })
      if (!validated.success)
        return jsonError(
          'Confira os dados necessários para esta forma de pagamento.',
          400,
          'MISSING_CUSTOMER_DATA',
        )
      // O botão da plataforma vai ao metadata da cobrança (`origemLugar`) pelo lead: a cobrança
      // da conta não tem o cookie do funil, então o lugar é gravado aqui, antes de preparar.
      if (place) {
        const wanted = { version: 1 as const, code: null, place }
        if (!sameOrigin(wanted, sanitizeLeadOrigin(lead.origin)))
          await unit.repo.updateLead(lead.id, { origin: wanted })
      }
      // Lote 15: a troca de plano desta compra, conferida NA TRAVA (só banco): no máximo um pedido
      // aberto por conta. A troca na hora ganha o id agora (vai ao metadata da cobrança); a compra do
      // pedido guardado usa o id da linha.
      let planChangeId: string | undefined
      let reuseOpen = false
      if (planChange) {
        const open = await unit.planChanges.open()
        const ownPaying = open?.status === 'paying' && open.newLeadId === current.leadId
        if (planChange.kind === 'now') {
          if (open && !ownPaying) return planChangeOpenError(open.id)
          planChangeId = open?.id ?? randomUUID()
          reuseOpen = open !== null
        } else {
          if (!open || open.id !== planChange.changeId)
            return jsonError(
              PLAN_CHANGE_MESSAGES.PLAN_CHANGE_NOT_FOUND,
              404,
              'PLAN_CHANGE_NOT_FOUND',
            )
          if (open.status !== 'scheduled' && !ownPaying)
            return jsonError(PLAN_CHANGE_MESSAGES.PLAN_CHANGE_BUSY, 409, 'PLAN_CHANGE_BUSY')
          planChangeId = open.id
        }
      }
      const request: PreparedMemberCharge = {
        method,
        body: validated.data,
        termsVersion: terms.version,
        expectedPriceCents:
          typeof data.expectedPriceCents === 'number' ? data.expectedPriceCents : offer.priceCents,
      }
      let planChangeCredit: PlanChangeCreditInput | undefined
      if (planChange?.kind === 'now' && planChange.values.creditCents > 0) {
        // Crédito positivo exige fonte e operação explícitas; não enviar desconto sem a reserva.
        if (!planChangeId || !planChange.values.fromPaidPaymentId)
          return jsonError(PLAN_CHANGE_MESSAGES.PLAN_CHANGE_STALE, 409, 'PLAN_CHANGE_STALE')
        planChangeCredit = {
          sourcePaymentId: planChange.values.fromPaidPaymentId,
          changeId: planChangeId,
          accountId: account.userId,
          accountEmail: account.email,
          targetLeadId: current.leadId,
          creditCents: planChange.values.creditCents,
        }
      }
      const chargeDeps = {
        ...deps,
        repo: unit.repo,
        leadId: current.leadId,
        termsVersion: terms.version,
        expectedPriceCents: request.expectedPriceCents,
        // Lote 15: a primeira cobrança com o crédito, o id da troca e a renovação antecipada.
        ...(planChange?.kind === 'now' && typeof guard?.firstChargeCents === 'number'
          ? { firstChargeCents: guard.firstChargeCents }
          : {}),
        ...(planChangeId ? { planChangeId } : {}),
        ...(planChangeCredit ? { planChangeCredit } : {}),
        ...(guard?.stack ? { stackOnActiveSameOffer: true } : {}),
        fulfill: undefined,
        grantMembers: undefined,
        sendWelcome: undefined,
      }
      const http = new Request('http://member-commerce/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(request.body),
      })
      const plan = await (method === 'pix'
        ? preparePix(http, chargeDeps)
        : method === 'subscription'
          ? prepareSubscription(http, chargeDeps)
          : prepareCard(http, chargeDeps))
      if (plan instanceof Response) return plan
      // Lote 15: a linha da troca entra ANTES do plano de despacho, na mesma transação.
      if (planChange?.kind === 'now' && planChangeId && !reuseOpen) {
        const row = await unit.planChanges.insert({
          ...planChange.values,
          id: planChangeId,
          status: 'paying',
          newLeadId: current.leadId,
        })
        if (!row) return planChangeOpenError((await unit.planChanges.open())?.id ?? null)
      }
      // A própria linha `paying` reaproveitada leva a cotação de AGORA (a mesma da cobrança que sai),
      // na mesma transação (revisão do lote 15).
      if (planChange?.kind === 'now' && planChangeId && reuseOpen) {
        const row = await unit.planChanges.transition(
          planChangeId,
          { status: ['paying'] },
          {
            creditCents: planChange.values.creditCents,
            firstChargeCents: planChange.values.firstChargeCents,
            toPriceCents: planChange.values.toPriceCents,
            fromPaidPaymentId: planChange.values.fromPaidPaymentId ?? null,
          },
        )
        if (!row) return jsonError(PLAN_CHANGE_MESSAGES.PLAN_CHANGE_BUSY, 409, 'PLAN_CHANGE_BUSY')
      }
      if (planChange?.kind === 'scheduled' && planChangeId) {
        const row = await unit.planChanges.transition(
          planChangeId,
          { status: ['scheduled', 'paying'] },
          { status: 'paying', newLeadId: current.leadId },
        )
        if (!row) return jsonError(PLAN_CHANGE_MESSAGES.PLAN_CHANGE_BUSY, 409, 'PLAN_CHANGE_BUSY')
      }
      const addressParsed = AddressSchema.safeParse(address)
      const birthParsed = BirthSchema.safeParse(birth)
      const prepared = await unit.savePlan(
        { ...current, presentation: checkout.presentation },
        request,
        { ...plan, buyerAccountId: account.userId },
        {
          contact: billing.data,
          ...(addressParsed.success ? { address: addressParsed.data } : {}),
          ...(birthParsed.success ? { birth: birthParsed.data } : {}),
        },
      )
      return { checkout: prepared, dispatch: true }
    },
  )
  if (selected instanceof Response) return selected
  const target = selected.checkout
  const executionDeps = { ...deps, leadId: target.leadId }
  // O COMMIT do plano/reivindicação acontece antes da chamada externa. Não ocupar uma
  // transação durante cobrança/fulfillment: também funciona com pool de uma conexão.
  if (selected.dispatch && target.dispatchPlan) {
    if (
      target.dispatchPlan.buyerAccountId !== undefined &&
      target.dispatchPlan.buyerAccountId !== target.accountId
    )
      return jsonError(
        'O titular desta compra não corresponde ao plano salvo.',
        409,
        'OFFER_CHANGED',
      )
    // Older durable plans can use their immutable owning checkout row, never a current lead/email.
    const result = await executeCheckoutPlan(
      { ...target.dispatchPlan, buyerAccountId: target.accountId },
      executionDeps,
    )
    if (result.outcome === 'rejected') {
      await store.rejectPlan(target.id, account.userId, target.dispatchPlan.id)
      if (result.rejectionCode === 'CREDIT_SOURCE_BUSY') return result.response
      return jsonError(
        'Confira os dados de cobrança e tente novamente.',
        400,
        'MISSING_CUSTOMER_DATA',
      )
    }
    if (result.outcome === 'unknown') return result.response
    await store.clearRecordedPlan(target.id, account.userId, target.dispatchPlan.id)
  }
  await runPostPayment(target.leadId, executionDeps)
  const fresh = await store.owned(target.id, account.userId)
  return memberCheckoutState(
    fresh ?? target,
    contact,
    await store.customer(account.userId),
    executionDeps,
    funnelUrl,
    undefined,
    await checkoutPlanChange(store.planChanges, fresh ?? target),
  )
}

function planChangeOpenError(changeId: string | null): Response {
  return json(
    {
      error: {
        code: 'PLAN_CHANGE_OPEN',
        message: PLAN_CHANGE_MESSAGES.PLAN_CHANGE_OPEN,
        details: { changeId },
      },
    },
    409,
  )
}
