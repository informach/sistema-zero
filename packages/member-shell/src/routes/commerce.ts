import {
  CommerceBlockSchema,
  type CommerceCatalogOffer,
  CommerceCatalogOfferSchema,
  type CommerceOrigin,
  CommerceOriginSchema,
  memberPromotionSchema,
} from '@sistemazero/core/commerce'
import { EXTRA_PROFILE_OFFER_SLUG, isExtraProfileOffer } from '@sistemazero/core/family-plan'
import { CODE_PLAN_DEFAULT_OFFER_SLUG, familyPlanGroupOf } from '@sistemazero/core/family-tier'
import type { InstitutionEnrollmentView } from '@sistemazero/core/institutions'
import type { ReferralGiftOfferView } from '@sistemazero/core/referrals'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import type { PromotionCardView } from '../lib/commerce'
import {
  type CommerceAccess,
  commerceEligibility,
  giftAlreadyIncluded,
  hasOngoingSubscription,
} from '../lib/commerce-eligibility'
import { isSameOriginRequest } from '../lib/csrf'
import { isInstitutionEnrollmentView, upstreamError } from '../lib/institution-enrollment'
import type { UserView } from '../lib/types'
import type { AuthClient, MembersClient, PaymentsClient } from '../server/clients'
import type { GatewayModule } from '../server/gateway'
import { pageSellableStatus, primaryOfferSlugFor } from '../server/page-sellable'
import type { SessionModule } from '../server/session'

export interface CommerceRouteDeps {
  session: Pick<SessionModule, 'getSession'>
  gateway: Pick<GatewayModule, 'gatewayFetch' | 'gatewayFetchHmac'>
  auth: Pick<AuthClient, 'getMe'>
  members: Pick<MembersClient, 'getLesson'>
  payments: Pick<PaymentsClient, 'listMySubscriptions' | 'getCardConfig'>
  audience: 'kids' | 'adult'
}
const bodySchema = z.strictObject({
  action: z.enum(['inspect', 'redeem', 'pay', 'status', 'restart', 'quote']),
  origin: CommerceOriginSchema,
  checkoutId: z.uuid().optional(),
  /** O outro plano do mesmo produto (mensal ou anual): só vale se for a irmã da oferta da origem. */
  offerRef: z
    .string()
    .regex(/^[a-zA-Z0-9][a-zA-Z0-9-]{0,139}$/)
    .optional(),
  /** O botão que abriu a compra. Fora da lista do público, vale o lugar padrão da origem. */
  place: z.string().max(48).optional(),
  data: z.record(z.string(), z.unknown()).optional(),
})
/**
 * Os botões da plataforma que vendem (25/11/2026). Vão ao metadata da cobrança como `origemLugar`
 * e alimentam a Origem das vendas no Admin. A aula é sempre `aula`.
 */
export const COMMERCE_PLACES = {
  kids: {
    inicio: 'pais-inicio',
    cursos: 'pais-cursos',
    curso: 'pais-curso-fechado',
    // A inscrição pelo código de uma instituição (lote 14): quem decide é a origem.
    codigo: 'pais-codigo',
    // A tela Planos, em Conta (lote 15): as origens `family-plan` e `extra-profile`.
    planos: 'pais-planos',
  },
  adult: { inicio: 'inicio', cursos: 'cursos', curso: 'curso-fechado' },
} as const
/** Duas ofertas do mesmo produto ligadas pelo alternador (`content.altOffer`), em qualquer sentido. */
const isSubscription = (offer: CommerceCatalogOffer) => offer.pricingMode === 'subscription'
function siblingOffers(a: CommerceCatalogOffer, b: CommerceCatalogOffer) {
  return (
    a.id !== b.id &&
    a.product.id === b.product.id &&
    (a.content?.altOffer?.slug === b.slug || b.content?.altOffer?.slug === a.slug)
  )
}
const OFFER_PRODUCT_SKU = z.object({ product: z.object({ sku: z.string() }) })
/** A conta já tem um plano da família e tentou o outro (lote 13; a troca é do lote 15). */
export const PLAN_GROUP_MANAGE_MESSAGE =
  'Sua família já tem o outro plano. Os dois planos não valem juntos: confira o seu em Conta.'
/**
 * A inscrição pelo código e a família já tem o plano da família (lote 14): nada é cobrado, e o botão
 * leva de volta à página da inscrição, que mostra "Inscrever sem pagar" (o caso c do contrato).
 */
export const FAMILY_PLAN_ACTIVE_MESSAGE =
  'Sua família já tem o plano da família. A inscrição não cobra nada a mais.'
function enrollmentManage(code: string) {
  return {
    mode: 'manage' as const,
    message: FAMILY_PLAN_ACTIVE_MESSAGE,
    manageUrl: `/pais/codigo/${encodeURIComponent(code)}`,
    manageLabel: 'Inscrever sem pagar',
  }
}
function failure(message: string, status = 503) {
  return NextResponse.json({ error: { code: 'COMMERCE_UNAVAILABLE', message } }, { status })
}
/** A conta que compra, como o funil a recebe. */
export interface CommerceActor {
  userId: string
  email: string
  name: string
  phone?: string
  audience: 'kids' | 'adult'
}
/** A conta do `/auth/me` no formato que o funil recebe (também a tela Planos, lote 15). */
export function commerceActorOf(
  user: Pick<UserView, 'id' | 'email' | 'firstName' | 'lastName' | 'phone'>,
  audience: 'kids' | 'adult',
): CommerceActor {
  return {
    userId: user.id,
    email: user.email,
    name: `${user.firstName} ${user.lastName}`.trim().slice(0, 120),
    phone: typeof user.phone === 'string' ? user.phone : undefined,
    audience,
  }
}
/** As origens da tela Planos (lote 15): só a área dos pais, e o funil decide sozinho. */
const isPlanosOrigin = (origin: CommerceOrigin) =>
  origin.kind === 'family-plan' || origin.kind === 'extra-profile'
/**
 * Quem compra: a própria conta (sem suporte, sem perfil; no Kids, o responsável), revalidada no
 * `/auth/me`. `null` = não pode comprar aqui. Também serve à inscrição pelo código
 * (`routes/institution-enrollment.ts`, o "inscrever sem pagar").
 */
export function createCommerceAccount(
  deps: Pick<CommerceRouteDeps, 'session' | 'auth' | 'audience'>,
) {
  return async function account(): Promise<CommerceActor | NextResponse | null> {
    const session = await deps.session.getSession()
    if (
      !session ||
      session.act ||
      session.activeProfile ||
      (deps.audience === 'kids' && session.kids?.kind !== 'parent')
    )
      return null
    // A leitura do JWT sozinha pode tolerar exp no app adulto; /auth/me revalida e renova.
    const response = await deps.auth.getMe()
    if (response.status >= 500)
      return failure('Não foi possível conferir sua conta agora. Tente novamente.')
    const user = response.body?.user
    if (response.status !== 200 || !user || user.id !== session.id || user.status !== 'active')
      return null
    return commerceActorOf(user, deps.audience)
  }
}
export function createCommerceRoutes(deps: CommerceRouteDeps) {
  function placeFor(origin: CommerceOrigin, requested: string | undefined) {
    if (origin.kind === 'lesson') return 'aula'
    if (origin.kind === 'institution-enrollment') return COMMERCE_PLACES.kids.codigo
    if (isPlanosOrigin(origin)) return COMMERCE_PLACES.kids.planos
    const places = COMMERCE_PLACES[deps.audience]
    // O lugar da inscrição pelo código e o da tela Planos são só das origens deles (a Origem das
    // vendas não se confunde).
    if (
      requested &&
      requested !== COMMERCE_PLACES.kids.codigo &&
      requested !== COMMERCE_PLACES.kids.planos &&
      (Object.values(places) as string[]).includes(requested)
    )
      return requested
    return origin.kind === 'offer' ? places.curso : places.inicio
  }
  const account = createCommerceAccount(deps)
  /** O produto pelo SKU (oferta principal), pelo cache curto de `page-sellable.ts`. */
  const productBySku = (sku: string) =>
    deps.gateway.gatewayFetch<{ primaryOfferSlug?: unknown }>(
      `/catalog/products/by-sku/${encodeURIComponent(sku)}`,
    )
  async function offer(ref: string): Promise<CommerceCatalogOffer | null> {
    const found = await deps.gateway.gatewayFetch(`/catalog/offers/${encodeURIComponent(ref)}`)
    const parsed = CommerceCatalogOfferSchema.safeParse(found.body)
    return found.status === 200 && parsed.success && parsed.data.product.audience === deps.audience
      ? parsed.data
      : null
  }
  async function originConfig(origin: CommerceOrigin, actor: CommerceActor) {
    if (origin.kind === 'community') {
      const response = await deps.gateway.gatewayFetchHmac<{ offer: unknown }>(
        '/funnel/internal/commerce/default-offer',
        { method: 'POST', body: { account: actor, origin } },
      )
      const target = CommerceCatalogOfferSchema.safeParse(response.body?.offer)
      return response.status === 200 &&
        target.success &&
        target.data.product.audience === deps.audience
        ? {
            config: { kind: 'purchase' as const, offerRef: target.data.slug },
            expectedOfferId: target.data.id,
          }
        : null
    }
    if (origin.kind === 'offer') {
      // A página do curso só vende a oferta principal do produto ou uma marcada no Admin
      // "Pode ser vendida na página do produto": a oferta de presente nunca abre à venda.
      const target = await offer(origin.offerRef)
      if (!target) return null
      const sellable = await pageSellableStatus(target, productBySku)
      if (sellable === 'unavailable') return 'unavailable' as const
      if (sellable !== 'sellable') return null
      return {
        config: { kind: 'purchase' as const, offerRef: target.slug },
        expectedOfferId: target.id,
      }
    }
    if (origin.kind === 'institution-enrollment') {
      // Lote 14: só a área dos pais vende o plano pelo código, e só para uma inscrição PAGÁVEL da
      // própria conta (o serviço confere o dono pelo JWT). Quem recusa de verdade é o funil.
      if (deps.audience !== 'kids') return null
      const read = await deps.gateway.gatewayFetch<{ enrollment?: unknown }>(
        `/institutions/enrollments/${encodeURIComponent(origin.enrollmentId)}`,
      )
      if (read.status === 404) return null
      const found = read.body?.enrollment
      const enrollment: InstitutionEnrollmentView | null = isInstitutionEnrollmentView(found)
        ? found
        : null
      if (read.status !== 200 || !enrollment || enrollment.id !== origin.enrollmentId)
        return 'unavailable' as const
      if (!enrollment.payable) return null
      return {
        config: { kind: 'purchase' as const, offerRef: CODE_PLAN_DEFAULT_OFFER_SLUG },
        expectedOfferId: null,
        enrollment,
      }
    }
    if (origin.kind === 'family-plan') {
      // Lote 15: a tela Planos compra, troca, volta a assinar ou renova um plano do GRUPO. Sem a
      // escolha de plano (o alternador): cada alvo tem o seu botão e a sua cotação. A elegibilidade
      // local não roda (quem decide é o funil, pela cotação, antes da trava).
      if (deps.audience !== 'kids') return null
      const target = await offer(origin.offerRef)
      if (!target || !familyPlanGroupOf(target.product.sku)) return null
      return {
        config: { kind: 'purchase' as const, offerRef: target.slug },
        expectedOfferId: target.id,
        planos: true as const,
      }
    }
    if (origin.kind === 'extra-profile') {
      // Lote 15: o perfil extra, a vaga numerada. A oferta é sempre a do perfil extra; a vaga, o
      // plano ativo e o limite são do funil.
      if (deps.audience !== 'kids') return null
      const target = await offer(EXTRA_PROFILE_OFFER_SLUG)
      if (!target || !isExtraProfileOffer(target)) return null
      return {
        config: { kind: 'purchase' as const, offerRef: target.slug },
        expectedOfferId: target.id,
        planos: true as const,
      }
    }
    if (origin.kind === 'lesson') {
      const lesson = await deps.members.getLesson(origin.courseSlug, origin.lessonId)
      if (lesson.status !== 200 || !lesson.body) return null
      const block = lesson.body.blocks.find((b) => b.id === origin.blockId)
      const parsed = CommerceBlockSchema.safeParse(block?.content)
      return parsed.success
        ? {
            config: parsed.data,
            expectedOfferId: null,
            accessSource: lesson.body.commerceAccessSource ?? null,
          }
        : null
    }
    const target = await offer(origin.offerRef)
    const promotion = memberPromotionSchema.safeParse(target?.content?.memberPromotion)
    if (!target?.isAvailable || !promotion.success || !promotion.data.enabled) return null
    const p = promotion.data
    const config =
      p.mode === 'gift' && p.campaignCode
        ? {
            kind: 'gift' as const,
            campaignCode: p.campaignCode,
            title: p.title,
            description: p.description,
            buttonLabel: p.buttonLabel,
          }
        : p.mode === 'purchase'
          ? {
              kind: 'purchase' as const,
              offerRef: target.slug,
              title: p.title,
              description: p.description,
              buttonLabel: p.buttonLabel,
            }
          : null
    return config ? { config, expectedOfferId: target.id } : null
  }
  /**
   * A outra ponta do alternador, nos dois sentidos: a que esta oferta aponta (`altOffer`) ou, numa
   * assinatura que não aponta para ninguém, a oferta principal do produto quando É ELA que aponta
   * para esta. `known` é a irmã já lida (a oferta da origem depois de trocar de plano).
   */
  async function otherPlan(target: CommerceCatalogOffer, known?: CommerceCatalogOffer) {
    if (known) return known.isAvailable && siblingOffers(target, known) ? known : null
    const slug = target.content?.altOffer?.slug
    if (slug && slug !== target.slug) {
      const other = await offer(slug)
      return other?.isAvailable && siblingOffers(target, other) ? other : null
    }
    if (!isSubscription(target)) return null
    const primary = await primaryOfferSlugFor(productBySku, target.product.sku)
    // `'unavailable'` é o marcador de catálogo fora, não um slug: sem a irmã, segue sem trocar.
    if (typeof primary !== 'string' || primary === 'unavailable' || primary === target.slug)
      return null
    const other = await offer(primary)
    return other?.isAvailable &&
      other.content?.altOffer?.slug === target.slug &&
      siblingOffers(target, other)
      ? other
      : null
  }
  async function eligibility(target: CommerceCatalogOffer) {
    const [access, subscriptions] = await Promise.all([
      deps.gateway.gatewayFetch<{ items: CommerceAccess[] }>('/members/commerce/access'),
      deps.payments.listMySubscriptions(),
    ])
    if (
      access.status !== 200 ||
      !Array.isArray(access.body?.items) ||
      subscriptions.status !== 200 ||
      !Array.isArray(subscriptions.body?.items)
    )
      return null
    if (access.body.items.some((a) => a.productId === target.product.id && a.kind !== 'gift'))
      return { kind: 'manage' as const }
    const resolved = await Promise.all(
      subscriptions.body.items.map(async (subscription) => {
        const relevant = hasOngoingSubscription(subscription)
        if (!subscription.offerId)
          return { subscription, productId: null, productSku: null, unresolved: relevant }
        const bought = await offer(subscription.offerId)
        return {
          subscription,
          productId: bought?.product.id ?? null,
          productSku: bought?.product.sku ?? null,
          unresolved: relevant && !bought,
        }
      }),
    )
    if (resolved.some((s) => s.unresolved)) return null
    // Lote 13: plano da família? Então cada acesso (que não é presente) diz pela OFERTA se é de um
    // plano do grupo. Só nesse caso o catálogo é lido; sem resposta, a compra espera.
    const accessOfferSkus = new Map<string, string>()
    if (familyPlanGroupOf(target.product.sku)) {
      const offerIds = [
        ...new Set(
          access.body.items.flatMap((a) =>
            a.kind !== 'gift' && typeof a.offerId === 'string' && a.offerId ? [a.offerId] : [],
          ),
        ),
      ]
      const skus = await Promise.all(offerIds.map(offerProductSku))
      for (const [index, read] of skus.entries()) {
        const offerId = offerIds[index]
        if (!read.ok) return null
        if (offerId && read.sku) accessOfferSkus.set(offerId, read.sku)
      }
    }
    return commerceEligibility(target, access.body.items, resolved, new Date(), accessOfferSkus)
  }
  /**
   * O SKU do produto de uma oferta pelo id (qualquer público). `sku: null` = o catálogo não a tem
   * (não é plano); `ok: false` = sem resposta (quem chama não decide sem ela).
   */
  async function offerProductSku(
    ref: string,
  ): Promise<{ ok: true; sku: string | null } | { ok: false }> {
    const found = await deps.gateway.gatewayFetch(`/catalog/offers/${encodeURIComponent(ref)}`)
    if (found.status === 404) return { ok: true, sku: null }
    const parsed = OFFER_PRODUCT_SKU.safeParse(found.body)
    return found.status === 200 && parsed.success
      ? { ok: true, sku: parsed.data.product.sku }
      : { ok: false }
  }
  const commerce = {
    POST: async (request: Request) => {
      if (
        !isSameOriginRequest({
          secFetchSite: request.headers.get('sec-fetch-site'),
          origin: request.headers.get('origin'),
          host: request.headers.get('x-forwarded-host') ?? request.headers.get('host'),
        })
      )
        return failure('Origem não permitida.', 403)
      const actor = await account()
      if (actor instanceof NextResponse) return actor
      if (!actor)
        return failure(
          'Entre com a própria conta do responsável ou do aluno adulto para continuar.',
          403,
        )
      if (Number(request.headers.get('content-length') || 0) > 16384)
        return failure('Pedido muito grande.', 413)
      const parsed = bodySchema.safeParse(await request.json().catch(() => null))
      if (!parsed.success) return failure('Pedido inválido.', 400)
      const input = parsed.data
      // A inscrição pelo código (lote 14) e a tela Planos (lote 15) só existem na área dos pais
      // (antes até de recuperar uma compra).
      if (
        (input.origin.kind === 'institution-enrollment' || isPlanosOrigin(input.origin)) &&
        deps.audience !== 'kids'
      )
        return failure('Esta oferta não está disponível neste local.', 404)
      if (input.action === 'inspect' && !input.checkoutId && !input.offerRef) {
        // Recuperar uma operação própria precede regras de NOVAS vendas e a leitura
        // do bloco/card atual. Não cria lead nem inicia pagamento. Com `offerRef` a pessoa
        // escolheu um plano na tela aberta: a compra em andamento de outro plano não toma o lugar.
        const recovered = await deps.gateway.gatewayFetchHmac<Record<string, unknown>>(
          '/funnel/internal/commerce/recover',
          { method: 'POST', body: { account: actor, origin: input.origin } },
        )
        if (recovered.status === 200 && recovered.body) {
          const recoveredOffer = CommerceCatalogOfferSchema.safeParse(recovered.body.offer)
          if (!recoveredOffer.success || recoveredOffer.data.product.audience !== deps.audience)
            return failure('Não foi possível conferir sua compra em andamento. Tente novamente.')
          const cardConfig = await deps.payments.getCardConfig()
          return NextResponse.json(
            {
              ...recovered.body,
              mode: 'purchase',
              config: {
                kind: 'purchase',
                offerRef: recoveredOffer.data.slug,
              },
              ...(cardConfig.status === 200 ? { cardConfig: cardConfig.body } : {}),
            },
            { headers: { 'cache-control': 'no-store' } },
          )
        }
        if (recovered.status !== 404)
          return failure('Não foi possível conferir sua compra em andamento. Tente novamente.')
      }
      if (
        input.checkoutId &&
        (input.action === 'inspect' ||
          input.action === 'status' ||
          (input.action === 'pay' && input.data?.resume === true))
      ) {
        // A conta pode consultar/retomar uma compra própria já iniciada mesmo que o bloco
        // saia da aula ou a oferta seja pausada. O serviço confere dono e tentativa gravada.
        const response = await deps.gateway.gatewayFetchHmac(
          `/funnel/internal/commerce/${input.action === 'inspect' ? 'status' : input.action}`,
          {
            method: 'POST',
            body: {
              account: actor,
              origin: input.origin,
              checkoutId: input.checkoutId,
              data: input.data,
            },
          },
        )
        const cardConfig = input.action === 'inspect' ? await deps.payments.getCardConfig() : null
        return NextResponse.json(
          {
            ...(response.body as object),
            ...(response.status === 200 ? { mode: 'purchase' } : {}),
            ...(cardConfig?.status === 200 ? { cardConfig: cardConfig.body } : {}),
          },
          { status: response.status, headers: { 'cache-control': 'no-store' } },
        )
      }
      const source = await originConfig(input.origin, actor)
      if (source === 'unavailable')
        return failure('Não foi possível consultar esta oferta. Tente novamente.')
      if (!source) return failure('Esta oferta não está disponível neste local.', 404)
      const { config } = source
      // O código da inscrição (lote 14): a volta do "Inscrever sem pagar".
      const enrollment = 'enrollment' in source ? source.enrollment : undefined
      const enrollmentCode = enrollment?.code ?? null
      // A tela Planos (lote 15): sem alternador e sem a elegibilidade local (decide o funil).
      const planos = 'planos' in source
      if (config.kind === 'gift') {
        if (input.action !== 'inspect' && input.action !== 'redeem')
          return failure('Ação inválida.', 400)
        const benefitCode = 'benefitCode' in config ? config.benefitCode : undefined
        const code = benefitCode ?? config.campaignCode
        if (!code) return failure('Presente não configurado.', 404)
        if (benefitCode && input.origin.kind !== 'lesson')
          return failure('Este benefício é ativado dentro do curso.', 403)
        const body = {
          account: actor,
          code,
          originKind: input.origin.kind,
          originId:
            input.origin.kind === 'lesson'
              ? input.origin.lessonId
              : input.origin.kind === 'promotion'
                ? input.origin.offerRef
                : 'community',
          ...(input.origin.kind === 'lesson' ? { blockId: input.origin.blockId } : {}),
          ...(input.origin.kind === 'lesson'
            ? {
                sourceLesson: {
                  courseSlug: input.origin.courseSlug,
                  lessonId: input.origin.lessonId,
                  blockId: input.origin.blockId,
                  accessSource: 'accessSource' in source ? source.accessSource : null,
                },
              }
            : {}),
        }
        const inspected = await deps.gateway.gatewayFetchHmac<{
          gift?: ReferralGiftOfferView
          state?: string
        }>('/referrals/internal/member-gifts', {
          method: 'POST',
          body: { ...body, action: 'inspect' },
        })
        if (inspected.status !== 200 || !inspected.body?.gift)
          return NextResponse.json(inspected.body, { status: inspected.status })
        if (source.expectedOfferId && inspected.body.gift.offerId !== source.expectedOfferId)
          return failure('Este presente está vinculado a outra oferta.', 409)
        const gift = inspected.body.gift
        if (gift.courseSlug && (input.action === 'inspect' || input.action === 'redeem')) {
          const access = await deps.gateway.gatewayFetch<{ items: CommerceAccess[] }>(
            '/members/commerce/access',
          )
          if (
            access.status !== 200 ||
            !Array.isArray(access.body?.items) ||
            access.body.items.some((entry) => !entry.accessType)
          )
            return failure('Não foi possível conferir seus acessos agora. Tente novamente.')
          if (giftAlreadyIncluded(access.body.items, gift.courseSlug, deps.audience))
            return NextResponse.json(
              {
                mode: 'included',
                courseTitle: gift.courseTitle || gift.offerTitle,
                continueUrl:
                  deps.audience === 'kids' && gift.learner === 'child'
                    ? '/pais/familia'
                    : `${deps.audience === 'kids' ? '/pais' : ''}/cursos/${encodeURIComponent(gift.courseSlug)}`,
                message:
                  'Este curso já faz parte do seu acesso. Vocês podem começar sem ativar o presente.',
              },
              { headers: { 'cache-control': 'no-store' } },
            )
        }
        if (input.action === 'inspect')
          return NextResponse.json(
            { ...inspected.body, mode: 'gift', config },
            { headers: { 'cache-control': 'no-store' } },
          )
        const redeemed = await deps.gateway.gatewayFetchHmac('/referrals/internal/member-gifts', {
          method: 'POST',
          body: { ...body, action: 'redeem' },
        })
        return NextResponse.json(redeemed.body, {
          status: redeemed.status,
          headers: { 'cache-control': 'no-store' },
        })
      }
      const base = await offer(config.offerRef)
      if (!base) return failure('Não foi possível consultar esta oferta.')
      let target = base
      if (input.offerRef && input.offerRef !== base.slug) {
        // Trocar de plano: só a irmã do alternador, do mesmo produto e do mesmo público. Na tela
        // Planos cada alvo é uma origem própria: nunca troca aqui.
        const chosen = planos ? null : await offer(input.offerRef)
        if (!chosen || !siblingOffers(base, chosen))
          return failure('Este plano não está disponível aqui.', 404)
        target = chosen
      }
      let plans: CommerceCatalogOffer[] | undefined
      if (input.action === 'inspect' && !planos) {
        const other = await otherPlan(target, target.id === base.id ? undefined : base)
        if (other) plans = [target, other]
      }
      if (
        !planos &&
        (input.action === 'inspect' || input.action === 'pay' || input.action === 'restart')
      ) {
        const decision = await eligibility(target)
        if (!decision)
          return failure('Não foi possível conferir seus acessos e assinaturas. Tente novamente.')
        // Lote 14: com o plano da família (o outro do grupo, ou uma assinatura deste em andamento),
        // a inscrição não cobra: a tela volta à inscrição, que inscreve sem pagar.
        if (decision.kind === 'manage' && enrollmentCode !== null)
          return NextResponse.json(enrollmentManage(enrollmentCode))
        if (decision.kind === 'manage')
          return NextResponse.json({
            mode: 'manage',
            manageUrl: deps.audience === 'kids' ? '/pais/conta' : '/compras',
            message:
              'reason' in decision && decision.reason === 'plan-group'
                ? PLAN_GROUP_MANAGE_MESSAGE
                : 'Você já tem acesso ou uma assinatura deste produto.',
          })
      }
      const response = await deps.gateway.gatewayFetchHmac(
        `/funnel/internal/commerce/${input.action}`,
        {
          method: 'POST',
          body: {
            account: actor,
            origin: input.origin,
            offerRef: target.slug,
            checkoutId: input.checkoutId,
            place: placeFor(input.origin, input.place),
            data: input.data,
          },
        },
      )
      // O funil achou o plano da família ativo (o de 6 meses, que o "já tem" por produto não
      // enxerga no combo, ou a Comunidade): a mesma tela do "Inscrever sem pagar".
      if (
        enrollmentCode !== null &&
        response.status === 409 &&
        upstreamError(response.body).code === 'FAMILY_PLAN_ACTIVE'
      )
        return NextResponse.json(enrollmentManage(enrollmentCode), {
          headers: { 'cache-control': 'no-store' },
        })
      if (response.status !== 200 || input.action === 'quote')
        return NextResponse.json(response.body, {
          status: response.status,
          headers: { 'cache-control': 'no-store' },
        })
      const cardConfig = input.action === 'inspect' ? await deps.payments.getCardConfig() : null
      return NextResponse.json(
        {
          ...(response.body as object),
          mode: 'purchase',
          config,
          ...(plans ? { plans } : {}),
          ...(cardConfig?.status === 200 ? { cardConfig: cardConfig.body } : {}),
        },
        { headers: { 'cache-control': 'no-store' } },
      )
    },
  }
  /** O outro plano da assinatura (mensal ou anual) para a linha de preço do cartão. */
  async function plansOf(target: CommerceCatalogOffer) {
    const other = await otherPlan(target)
    return other ? [target, other] : undefined
  }
  const commercePromotions = {
    GET: async () => {
      const actor = await account()
      if (actor instanceof NextResponse) return actor
      if (!actor) return failure('Conta adulta necessária.', 403)
      const result = await deps.gateway.gatewayFetch<{ items: unknown[] }>(
        '/catalog/member-promotions',
        { query: { audience: deps.audience } },
      )
      if (result.status !== 200 || !Array.isArray(result.body?.items))
        return failure('Não foi possível consultar as ofertas.')
      const items: PromotionCardView[] = []
      for (const raw of result.body.items) {
        const parsed = CommerceCatalogOfferSchema.safeParse(raw)
        if (!parsed.success || parsed.data.product.audience !== deps.audience) continue
        const target = parsed.data
        const promotion = target.content?.memberPromotion
        if (!promotion?.enabled || promotion.location !== 'parent_home') continue
        const decision =
          promotion.mode === 'purchase' ? await eligibility(target) : { kind: 'gift' }
        if (!decision) continue
        items.push({
          offerRef: target.slug,
          promotion,
          decision,
          ...(promotion.mode === 'purchase'
            ? { offer: target, plans: isSubscription(target) ? await plansOf(target) : undefined }
            : {}),
        })
      }
      if (
        !result.body.items.some((raw) => {
          const p = CommerceCatalogOfferSchema.safeParse(raw)
          return (
            p.success &&
            p.data.content?.memberPromotion?.enabled &&
            p.data.content.memberPromotion.location === 'parent_home' &&
            p.data.content.memberPromotion.mode === 'purchase'
          )
        })
      ) {
        const current = await deps.gateway.gatewayFetchHmac<{ offer: unknown }>(
          '/funnel/internal/commerce/default-offer',
          { method: 'POST', body: { account: actor, origin: { kind: 'community' } } },
        )
        const parsed = CommerceCatalogOfferSchema.safeParse(current.body?.offer)
        if (
          current.status === 200 &&
          parsed.success &&
          parsed.data.product.audience === deps.audience &&
          (!parsed.data.content?.memberPromotion ||
            (parsed.data.content.memberPromotion.enabled &&
              parsed.data.content.memberPromotion.location === 'parent_home'))
        ) {
          const target = parsed.data
          const decision = await eligibility(target)
          // O destaque da Comunidade na Início dos pais (Canvas "pais-inicio", 25/11/2026).
          if (decision)
            items.push({
              origin: { kind: 'community' as const },
              offerRef: target.slug,
              promotion: {
                enabled: true,
                mode: 'purchase' as const,
                location: 'parent_home' as const,
                ...(deps.audience === 'kids'
                  ? {
                      title: 'Seus filhos também podem criar os próprios jogos',
                      description:
                        'Na Comunidade dos Criadores, crianças e adolescentes de 5 a 17 anos aprendem a criar jogos, com aulas, o Estúdio e a nossa equipe por perto. E você fica com todos os cursos para pais.',
                      buttonLabel: 'Assinar a Comunidade',
                      // A ilustração da criança criando um jogo (`public/ilustra` do app Kids).
                      imageUrl: '/ilustra/criando.webp',
                    }
                  : {
                      title: target.name,
                      description: 'Aulas, ferramentas e acompanhamento para continuar criando.',
                      buttonLabel: 'Assinar a comunidade',
                    }),
              },
              decision,
              offer: target,
              plans: await plansOf(target),
            })
        }
      }
      return NextResponse.json(
        {
          items: items.map((item) => ({
            ...item,
            decision: {
              ...item.decision,
              manageUrl: deps.audience === 'kids' ? '/pais/conta' : '/compras',
            },
          })),
        },
        { headers: { 'cache-control': 'no-store' } },
      )
    },
  }
  const commercePending = {
    GET: async () => {
      const actor = await account()
      if (actor instanceof NextResponse) return actor
      if (!actor) return failure('Conta adulta necessária.', 403)
      const result = await deps.gateway.gatewayFetchHmac('/funnel/internal/commerce/pending', {
        method: 'POST',
        body: { account: actor, origin: { kind: 'community' } },
      })
      const parsed = z
        .object({
          items: z.array(
            z.object({ checkoutId: z.uuid(), origin: CommerceOriginSchema, title: z.string() }),
          ),
        })
        .safeParse(result.body)
      if (result.status !== 200 || !parsed.success)
        return failure('Não foi possível conferir suas compras em andamento.')
      return NextResponse.json(parsed.data, { headers: { 'cache-control': 'no-store' } })
    },
  }
  return { commerce, commercePromotions, commercePending }
}
