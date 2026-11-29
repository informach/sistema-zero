import type { CheckoutTerms, CommerceOrigin } from '@sistemazero/core/commerce'
import {
  type ActiveFamilyPlan,
  activeFamilyPlan,
  CODE_PLAN_PRODUCT_SKU,
  isCodePlanOffer,
} from '@sistemazero/core/family-tier'
import {
  ENROLLMENT_CONFIRM_OUTCOMES,
  INSTITUTION_ENROLLMENT_STATUSES,
  INSTITUTION_KINDS,
} from '@sistemazero/core/institutions'
import { z } from 'zod'
import { CODE_PLAN_TERMS_PATH, CODE_PLAN_TERMS_VERSION } from '../content/termos-plano-codigo'
import type { FunnelRepo, Lead } from '../db/repo'
import type { GatewayClient, GatewayResult } from '../lib/gateway-client'
import { json, jsonError } from '../lib/http'
import { resolveAccessOfferSkus } from './member-commerce-plan-group'
import type { MemberCommerceStore } from './member-commerce-store'
import { parsePurchasedOfferSnapshot } from './purchased-offer-snapshot'

/**
 * A inscrição pelo código de uma instituição no mini checkout (29/11/2026, Famílias e Escolas,
 * lote 14; contrato em `docs/familias-e-escolas/contratos/lote-14-codigo.md`, seções 3.2 e 5).
 *
 * O funil é QUEM RECUSA DE VERDADE: o plano pelo código só é cobrado com uma inscrição pagável de
 * instituição (`institutionOriginGuard`, antes da trava), e a inscrição é confirmada no
 * `institutions` depois do pagamento (`makeConfirmInstitutionEnrollments`, o `afterGrant` do
 * grant) ou na hora, para quem já tem o plano da família (`enrollExistingPlan`).
 */

type Log = (event: string, meta?: Record<string, unknown>) => void

/** As frases dos códigos do mini checkout (seção 7.5 do contrato; o painel mostra como vêm). */
export const INSTITUTION_COMMERCE_MESSAGES = {
  CODE_PLAN_REQUIRES_INSTITUTION:
    'Este plano é vendido só com o código de uma escola ou instituição.',
  ORIGIN_OFFER_MISMATCH: 'Esta inscrição só aceita o plano da família pelo código.',
  NOT_FOUND: 'Inscrição não encontrada.',
  INSTITUTION_CODE_UNAVAILABLE: 'As inscrições por este código não estão abertas agora.',
  INSTITUTIONS_UNAVAILABLE:
    'Não conseguimos conferir a inscrição agora. Tente de novo em instantes.',
  FAMILY_PLAN_ACTIVE: 'Sua família já tem o plano da família. A inscrição não cobra nada a mais.',
  FAMILY_PLAN_REQUIRED: 'Não encontramos um plano da família ativo nesta conta.',
  // A mesma frase do lote 13 (`member-commerce-charge.ts`).
  CATALOG_UNAVAILABLE:
    'Não conseguimos conferir os planos da sua conta agora. Tente de novo em instantes.',
} as const

const checkSchema = z.object({
  enrollment: z.object({
    id: z.string(),
    status: z.enum(INSTITUTION_ENROLLMENT_STATUSES),
    institutionKind: z.enum(INSTITUTION_KINDS),
  }),
  payable: z.boolean(),
  reason: z
    .enum([
      'nao-aguarda-pagamento',
      'instituicao-indisponivel',
      'codigo-desativado',
      'sem-plano-pelo-codigo',
    ])
    .nullable(),
})
type CheckView = z.infer<typeof checkSchema>

const confirmSchema = z.object({
  outcome: z.enum(ENROLLMENT_CONFIRM_OUTCOMES),
  enrollment: z.unknown().nullable().optional(),
})

function errorCode(body: unknown): string | null {
  const code = (body as { error?: { code?: unknown } } | null)?.error?.code
  return typeof code === 'string' ? code : null
}

/** Falha passageira do `institutions` (acerto 1 da revisão): repetir pode dar certo. */
export function isTransientInstitutionsFailure(status: number): boolean {
  return status >= 500 || status === 429 || status === 408
}

type CheckOutcome =
  | { kind: 'ok'; view: CheckView }
  | { kind: 'not-found' }
  | { kind: 'unavailable' }

/**
 * A conferência da inscrição no `institutions`. O 404 só é "não existe" com o código do serviço
 * (`ENROLLMENT_NOT_FOUND`): o 404 genérico da borda é a rota ausente (produção sem o módulo das
 * instituições) e conta como fora do ar, como a rede, o 5xx e a resposta torta.
 */
async function checkEnrollment(
  gateway: Pick<GatewayClient, 'checkInstitutionEnrollment'>,
  enrollmentId: string,
  accountId: string,
): Promise<CheckOutcome> {
  const result = await gateway.checkInstitutionEnrollment({ enrollmentId, accountId })
  if (result.status === 404 && errorCode(result.body) === 'ENROLLMENT_NOT_FOUND')
    return { kind: 'not-found' }
  const parsed = checkSchema.safeParse(result.body)
  if (result.status !== 200 || !parsed.success || parsed.data.enrollment.id !== enrollmentId)
    return { kind: 'unavailable' }
  return { kind: 'ok', view: parsed.data }
}

/**
 * O plano da família ativo na conta (seção 2.4): os acessos ATIVOS do members e o SKU da oferta de
 * cada um, lidos com o prazo total de 3 s do lote 13, decididos pelo `activeFamilyPlan` do core.
 * Sem leitura completa a tempo, `unknown` (quem decide nunca libera no escuro).
 */
export async function readFamilyPlan(
  gateway: Pick<GatewayClient, 'getCommerceAccess' | 'getOffer'>,
  accountId: string,
  deadlineMs?: number,
): Promise<ActiveFamilyPlan> {
  const read = await resolveAccessOfferSkus(gateway, accountId, deadlineMs)
  if (!read) return { state: 'unknown' }
  return activeFamilyPlan(read.items, read.skus)
}

/**
 * As guardas da seção 3.2, ANTES da trava (`chargeMemberCheckout` abre advisory lock e transação):
 * nenhuma chamada HTTP acontece lá dentro. Rodam em `inspect`, `pay` sem `resume`, `restart` e
 * `quote`. `null` = pode seguir.
 * 1. plano pelo código por origem que não é a inscrição nem a tela Planos (`family-plan`, lote 15)
 *    → 403 (fecha `community`, `promotion`, `offer`, `lesson` e `extra-profile`, mesmo que alguém
 *    marque a oferta no Admin);
 * 2. origem da inscrição com outra oferta → 403;
 * 3. a inscrição pagável no `institutions` (404, 409 ou 503: nada é cobrado);
 * 4. a conta sem plano da família ativo (409 `FAMILY_PLAN_ACTIVE`; leitura incompleta 503).
 */
export async function institutionOriginGuard(
  gateway: Pick<GatewayClient, 'checkInstitutionEnrollment' | 'getCommerceAccess' | 'getOffer'>,
  input: {
    origin: CommerceOrigin
    offer: { slug: string; product: { sku: string } }
    accountId: string
  },
  deadlineMs?: number,
): Promise<Response | null> {
  const codePlan = isCodePlanOffer(input.offer)
  const enrollment = input.origin.kind === 'institution-enrollment' ? input.origin : null
  // Lote 15: a tela Planos (origem `family-plan`) também vende, renova e troca para o plano pelo
  // código; quem confere a elegibilidade da conta é a guarda dela (`familyPlanOriginGuard`).
  if (codePlan && !enrollment && input.origin.kind !== 'family-plan')
    return jsonError(
      INSTITUTION_COMMERCE_MESSAGES.CODE_PLAN_REQUIRES_INSTITUTION,
      403,
      'CODE_PLAN_REQUIRES_INSTITUTION',
    )
  if (!enrollment) return null
  if (!codePlan)
    return jsonError(
      INSTITUTION_COMMERCE_MESSAGES.ORIGIN_OFFER_MISMATCH,
      403,
      'ORIGIN_OFFER_MISMATCH',
    )
  const check = await checkEnrollment(gateway, enrollment.enrollmentId, input.accountId)
  if (check.kind === 'not-found')
    return jsonError(INSTITUTION_COMMERCE_MESSAGES.NOT_FOUND, 404, 'NOT_FOUND')
  if (check.kind === 'unavailable')
    return jsonError(
      INSTITUTION_COMMERCE_MESSAGES.INSTITUTIONS_UNAVAILABLE,
      503,
      'INSTITUTIONS_UNAVAILABLE',
    )
  if (!check.view.payable)
    return jsonError(
      INSTITUTION_COMMERCE_MESSAGES.INSTITUTION_CODE_UNAVAILABLE,
      409,
      'INSTITUTION_CODE_UNAVAILABLE',
    )
  const plan = await readFamilyPlan(gateway, input.accountId, deadlineMs)
  if (plan.state === 'active')
    return jsonError(INSTITUTION_COMMERCE_MESSAGES.FAMILY_PLAN_ACTIVE, 409, 'FAMILY_PLAN_ACTIVE')
  if (plan.state === 'unknown')
    return jsonError(INSTITUTION_COMMERCE_MESSAGES.CATALOG_UNAVAILABLE, 503, 'CATALOG_UNAVAILABLE')
  return null
}

/**
 * A ação `enroll-existing-plan` (caso c, seção 2.4): a família com o plano da família ativo
 * inscreve sem pagar. Confere a inscrição, lê o plano no servidor e confirma com
 * `planSource: 'plano-existente'` e o SKU achado. Inscrição já confirmada (ou esperando a criança)
 * segue para a confirmação, que é idempotente no serviço.
 */
export async function enrollExistingPlan(
  gateway: Pick<
    GatewayClient,
    'checkInstitutionEnrollment' | 'confirmInstitutionEnrollment' | 'getCommerceAccess' | 'getOffer'
  >,
  input: { origin: CommerceOrigin; accountId: string },
  opts?: { log?: Log; deadlineMs?: number },
): Promise<Response> {
  if (input.origin.kind !== 'institution-enrollment')
    return jsonError('Pedido inválido.', 400, 'BAD_REQUEST')
  const enrollmentId = input.origin.enrollmentId
  const check = await checkEnrollment(gateway, enrollmentId, input.accountId)
  if (check.kind === 'not-found')
    return jsonError(INSTITUTION_COMMERCE_MESSAGES.NOT_FOUND, 404, 'NOT_FOUND')
  if (check.kind === 'unavailable')
    return jsonError(
      INSTITUTION_COMMERCE_MESSAGES.INSTITUTIONS_UNAVAILABLE,
      503,
      'INSTITUTIONS_UNAVAILABLE',
    )
  if (!check.view.payable && check.view.reason !== 'nao-aguarda-pagamento')
    return jsonError(
      INSTITUTION_COMMERCE_MESSAGES.INSTITUTION_CODE_UNAVAILABLE,
      409,
      'INSTITUTION_CODE_UNAVAILABLE',
    )
  const plan = await readFamilyPlan(gateway, input.accountId, opts?.deadlineMs)
  if (plan.state === 'unknown')
    return jsonError(INSTITUTION_COMMERCE_MESSAGES.CATALOG_UNAVAILABLE, 503, 'CATALOG_UNAVAILABLE')
  if (plan.state === 'none')
    return jsonError(
      INSTITUTION_COMMERCE_MESSAGES.FAMILY_PLAN_REQUIRED,
      409,
      'FAMILY_PLAN_REQUIRED',
    )
  const result = await gateway.confirmInstitutionEnrollment({
    enrollmentId,
    accountId: input.accountId,
    planSource: 'plano-existente',
    planSku: plan.sku,
    offerSlug: null,
    leadId: null,
  })
  const parsed = confirmSchema.safeParse(result.body)
  if (result.status === 200 && parsed.success) {
    opts?.log?.('funnel.institution_enrollment.existing_plan', {
      enrollmentId,
      outcome: parsed.data.outcome,
      planSku: plan.sku,
    })
    // O corpo vai como o serviço respondeu (`InstitutionEnrollmentConfirmView`).
    return json(result.body)
  }
  if (result.status === 409 && errorCode(result.body) === 'INSTITUTION_CODE_UNAVAILABLE')
    return jsonError(
      INSTITUTION_COMMERCE_MESSAGES.INSTITUTION_CODE_UNAVAILABLE,
      409,
      'INSTITUTION_CODE_UNAVAILABLE',
    )
  opts?.log?.('funnel.institution_enrollment.existing_plan_failed', {
    enrollmentId,
    status: result.status,
    code: errorCode(result.body),
  })
  return jsonError(
    INSTITUTION_COMMERCE_MESSAGES.INSTITUTIONS_UNAVAILABLE,
    503,
    'INSTITUTIONS_UNAVAILABLE',
  )
}

export interface ConfirmInstitutionEnrollmentsDeps {
  gateway: Pick<GatewayClient, 'confirmInstitutionEnrollment'>
  store: Pick<MemberCommerceStore, 'institutionEnrollmentsForLead'>
  repo: Pick<FunnelRepo, 'paymentContext'>
  log?: Log
}

/** Uma confirmação deu falha passageira: o grant repete (o `members-grant` vira 502). */
export class InstitutionEnrollmentConfirmRetryError extends Error {
  constructor(readonly status: number) {
    super(`confirmação da inscrição pendente (status ${status})`)
    this.name = 'InstitutionEnrollmentConfirmRetryError'
  }
}

/**
 * O `afterGrant` do grant (seção 5 e acerto 1 da revisão): depois do 200/201 do members e ANTES do
 * `membersGrantedAt`, confirma no `institutions` as inscrições que esperavam esta compra.
 * 1. as inscrições vêm das `origin_keys` do checkout do lead (`institutionEnrollmentsForLead`);
 *    nenhuma → nada a fazer (as outras compras seguem iguais, com uma consulta a mais);
 * 2. só segue se a oferta comprada é do plano pelo código, pela MESMA régua das guardas
 *    (`isCodePlanOffer`): o SKU do produto da oferta do checkout (a apresentação gravada no
 *    `prepare`), com o slug comprado (snapshot da cobrança, `lead_payments.offer_ref` ou
 *    `lead.offerRef`) só como reserva. Sem isso, uma oferta do produto `plano-familia-codigo` de
 *    slug sem o prefixo (criada no Admin) seria cobrada e a inscrição nunca confirmada;
 * 3. confirma TODAS ao mesmo tempo (cada uma com o seu prazo de 15 s no cliente: o `status` do
 *    mini checkout cabe nos 45 s da rota `member-commerce` da borda) com `planSource:
 *    'pagamento'`. `confirmada`, `ja_confirmada`, `aguardando_crianca` e `ignorada` são sucesso.
 *    Falha PASSAGEIRA (5xx, rede, tempo esgotado, 408, 429, ou 200 com corpo torto) faz lançar,
 *    depois de tentar todas: o `membersGrantedAt` não é gravado e o webhook ou a consulta da tela
 *    repetem (o grant do members é idempotente). Resposta 4xx é DEFINITIVA: registra
 *    `funnel.institution_enrollment.confirm_rejected` (sem PII) e segue, para a família que pagou
 *    não ficar presa em "processando" para sempre.
 */
export function makeConfirmInstitutionEnrollments(
  deps: ConfirmInstitutionEnrollmentsDeps,
): (lead: Lead) => Promise<void> {
  return async (lead) => {
    const accountId = lead.buyerUserId
    if (!accountId) return
    const { enrollmentIds: ids, productSku } = await deps.store.institutionEnrollmentsForLead(
      lead.id,
    )
    if (ids.length === 0) return
    const context = lead.paymentId ? await deps.repo.paymentContext(lead.paymentId) : null
    const offerSlug =
      parsePurchasedOfferSnapshot(context?.offerSnapshot ?? null)?.offerSlug ??
      context?.offerRef ??
      lead.offerRef ??
      null
    if (!isCodePlanOffer({ slug: offerSlug ?? '', product: { sku: productSku ?? '' } })) {
      deps.log?.('funnel.institution_enrollment.skipped_not_code_plan', {
        leadId: lead.id,
        enrollments: ids.length,
      })
      return
    }
    const results = await Promise.all(
      ids.map(async (enrollmentId) => ({
        enrollmentId,
        result: (await deps.gateway.confirmInstitutionEnrollment({
          enrollmentId,
          accountId,
          planSource: 'pagamento',
          planSku: CODE_PLAN_PRODUCT_SKU,
          offerSlug,
          leadId: lead.id,
        })) satisfies GatewayResult,
      })),
    )
    let retry: number | null = null
    for (const { enrollmentId, result } of results) {
      const parsed = confirmSchema.safeParse(result.body)
      if (result.status === 200 && parsed.success) {
        deps.log?.('funnel.institution_enrollment.confirmed', {
          enrollmentId,
          leadId: lead.id,
          outcome: parsed.data.outcome,
        })
        continue
      }
      if (result.status === 200 || isTransientInstitutionsFailure(result.status)) {
        deps.log?.('funnel.institution_enrollment.confirm_retry', {
          enrollmentId,
          leadId: lead.id,
          status: result.status,
        })
        retry ??= result.status === 200 ? 502 : result.status
        continue
      }
      deps.log?.('funnel.institution_enrollment.confirm_rejected', {
        enrollmentId,
        leadId: lead.id,
        status: result.status,
        code: errorCode(result.body),
      })
    }
    if (retry !== null) throw new InstitutionEnrollmentConfirmRetryError(retry)
  }
}

/**
 * O Termo do plano pelo código (seção 3.2, "Termos"): as ofertas do lote 13 não têm
 * `checkoutTerms` e nenhuma página do registry vende o SKU, então o mini checkout lê o termo daqui.
 * Só no público Kids (o produto é da área Kids). `null` = não é o plano pelo código.
 */
export function codePlanTermsFor(
  offer: { slug: string; product: { sku: string } },
  audience: 'kids' | 'adult',
  publicUrl: string,
): CheckoutTerms | null {
  if (audience !== 'kids' || offer.product.sku !== CODE_PLAN_PRODUCT_SKU) return null
  return { url: new URL(CODE_PLAN_TERMS_PATH, publicUrl).href, version: CODE_PLAN_TERMS_VERSION }
}
