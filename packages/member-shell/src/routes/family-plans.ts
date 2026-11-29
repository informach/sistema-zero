import type { FamilyPlanOptionsView } from '@sistemazero/core/family-plan'
import { normalizeInstitutionCode } from '@sistemazero/core/institutions'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isSameOriginRequest } from '../lib/csrf'
import {
  FAMILY_PLAN_READ_FAILED,
  type FamilyPlanCancelOutcome,
  type FamilyPlanCancelResult,
  INVALID_CODE_MESSAGE,
  isFamilyPlanOptionsView,
  isPlanChangeView,
  SUPPORT_SESSION_MESSAGE,
} from '../lib/family-plans'
import { upstreamError } from '../lib/institution-enrollment'
import type { AuthClient } from '../server/clients'
import type { GatewayModule, GatewayResponse } from '../server/gateway'
import type { SessionModule } from '../server/session'
import { type CommerceActor, commerceActorOf } from './commerce'

/**
 * O BFF da tela Planos e do "Tenho um código" da Conta (29/11/2026, Famílias e Escolas, lote 15;
 * contrato em `docs/familias-e-escolas/contratos/lote-15-planos.md`, seções 4.5, 8.9 e 11.3). Só a
 * área dos pais do Kids: no app adulto tudo responde 404.
 *
 * - `familyPlanOptions` (GET): a ação `plan-options` do funil, por HMAC, com a conta do responsável.
 *   A sessão de suporte LÊ (só olha); a escrita recusa com `SUPPORT_SESSION`.
 * - `familyPlanChange` (POST `{op, toOfferSlug?, changeId?}`): o pedido guardado (guardar, mudar a
 *   escolha, desistir), repassado ao funil `plan-change`. Quem decide é o funil, pela cotação.
 * - `familyPlanCancel` (POST `{extraProfiles}`): "Cancelar o plano". Relê o `plan-options` para
 *   achar os ids (nunca aceita id do navegador), desiste do pedido guardado aberto, cancela a
 *   assinatura do plano pela rota de sempre do payments (origem `CUSTOMER`) e, SÓ se a família
 *   marcou, cada perfil extra. Uma falha num não desfaz o outro: a resposta diz o que aconteceu.
 * - `parentCodeSubmit` (POST `{code}`): o campo do "Tenho um código", normalizado.
 *
 * Os atalhos do Kids embrulham as rotas com `requireParentGateAccountOnly`; a régua de sessão roda
 * aqui também (defesa em profundidade). As rotas moram em `/api/parents/*`, que a política do BFF
 * (`lib/kids-bff-policy.ts`) já reserva ao responsável.
 */
export interface FamilyPlanRouteDeps {
  session: Pick<SessionModule, 'getSession'>
  gateway: Pick<GatewayModule, 'gatewayFetch' | 'gatewayFetchHmac'>
  auth: Pick<AuthClient, 'getMe'>
  audience: 'kids' | 'adult'
}

const NO_STORE = { 'cache-control': 'private, no-store' }
const TRY_AGAIN = 'Não foi possível concluir agora. Tente de novo em instantes.'
/** "Cancelar o plano" com uma troca no meio (paga na hora ou sendo guardada): espere terminar. */
export const PLAN_CHANGE_IN_PROGRESS_MESSAGE =
  'Há uma troca de plano em andamento. Espere ela terminar para cancelar.'

function fail(
  status: number,
  code: string,
  message?: string,
  details?: Record<string, unknown>,
): NextResponse {
  return NextResponse.json(
    { error: { code, ...(message ? { message } : {}), ...(details ? { details } : {}) } },
    { status, headers: NO_STORE },
  )
}

function sameOrigin(req: Request): boolean {
  return isSameOriginRequest({
    secFetchSite: req.headers.get('sec-fetch-site'),
    origin: req.headers.get('origin'),
    host: req.headers.get('x-forwarded-host') ?? req.headers.get('host'),
  })
}

/** O corpo JSON até `maxBytes`; grande demais ou quebrado = `undefined`. */
async function readBody(req: Request, maxBytes: number): Promise<unknown> {
  if (Number(req.headers.get('content-length') || 0) > maxBytes) return undefined
  const raw = await req.text().catch(() => '')
  if (raw.length > maxBytes || raw.trim() === '') return undefined
  try {
    return JSON.parse(raw) as unknown
  } catch {
    return undefined
  }
}

/** Os erros do funil que a tela explica (9.3): passam com o código, a frase e os detalhes. */
const KNOWN_ERRORS = new Set([
  'PLAN_CHANGE_STALE',
  'PLAN_CHANGE_BUSY',
  'PLAN_CHANGE_OPEN',
  'PLAN_CHANGE_SCHEDULE_REQUIRED',
  'PLAN_CHANGE_NOT_ALLOWED',
  'PLAN_CHANGE_NOT_FOUND',
  // 424: o funil não conseguiu parar a renovação do plano de hoje e fechou o pedido (nada mudou).
  'PLAN_CHANGE_CANCEL_FAILED',
  'CODE_PLAN_NOT_ELIGIBLE',
  'FAMILY_PLAN_REQUIRED',
  // A oferta do pedido saiu do catálogo (404) e as recusas do mini checkout que a tela também lê.
  'OFFER_UNAVAILABLE',
  'PAYMENT_METHOD_NOT_ALLOWED',
  'EXTRA_PROFILE_SLOT_TAKEN',
  'EXTRA_PROFILE_LIMIT',
  'PAYMENTS_UNAVAILABLE',
  'INSTITUTIONS_UNAVAILABLE',
  'CATALOG_UNAVAILABLE',
])

/** A resposta de erro do funil, como a tela a recebe. */
function relayError(response: GatewayResponse<unknown>, fallback: string): NextResponse {
  const { code, message } = upstreamError(response.body)
  if (code && KNOWN_ERRORS.has(code) && response.status >= 400) {
    const error = (response.body as { error?: { details?: unknown } } | null)?.error
    const details =
      typeof error?.details === 'object' && error.details !== null && !Array.isArray(error.details)
        ? (error.details as Record<string, unknown>)
        : undefined
    return fail(response.status, code, message ?? fallback, details)
  }
  // Rota ausente neste ambiente (funil antigo: 404), rede, 5xx: "tente de novo".
  return fail(response.status === 502 ? 502 : 503, 'SERVICE_UNAVAILABLE', fallback)
}

const ChangeBody = z.discriminatedUnion('op', [
  z.strictObject({ op: z.literal('schedule'), toOfferSlug: z.string().min(1).max(140) }),
  z.strictObject({
    op: z.literal('retarget'),
    changeId: z.uuid(),
    toOfferSlug: z.string().min(1).max(140),
  }),
  z.strictObject({ op: z.literal('cancel'), changeId: z.uuid() }),
])

const CancelBody = z.strictObject({ extraProfiles: z.boolean() })
const CodeBody = z.strictObject({ code: z.string().max(64) })

export function createFamilyPlanRoutes(deps: FamilyPlanRouteDeps) {
  /**
   * A conta do responsável (sem perfil), revalidada no `/auth/me`. `write`: a sessão de suporte
   * (qualquer modo) não muda plano nem assinatura.
   */
  async function family(write: boolean): Promise<CommerceActor | NextResponse> {
    if (deps.audience !== 'kids') return fail(404, 'NOT_FOUND')
    const user = await deps.session.getSession()
    if (!user) return fail(401, 'UNAUTHENTICATED')
    if (user.kids?.kind !== 'parent' || user.activeProfile)
      return fail(403, 'PARENT_SESSION_REQUIRED')
    if (write && user.act) return fail(403, 'SUPPORT_SESSION', SUPPORT_SESSION_MESSAGE)
    const me = await deps.auth.getMe()
    if (me.status >= 500) return fail(503, 'SERVICE_UNAVAILABLE', FAMILY_PLAN_READ_FAILED)
    const account = me.body?.user
    if (me.status !== 200 || !account || account.id !== user.id || account.status !== 'active')
      return fail(403, 'PARENT_SESSION_REQUIRED')
    return commerceActorOf(account, 'kids')
  }

  /** O `plan-options` do funil, conferido; fora da forma, a leitura falhou. */
  async function readOptions(
    account: CommerceActor,
  ): Promise<{ ok: true; view: FamilyPlanOptionsView } | { ok: false; response: NextResponse }> {
    const response = await deps.gateway.gatewayFetchHmac<unknown>(
      '/funnel/internal/commerce/plan-options',
      { method: 'POST', body: { account } },
    )
    if (response.status === 200 && isFamilyPlanOptionsView(response.body))
      return { ok: true, view: response.body }
    return {
      ok: false,
      response:
        response.status === 200
          ? fail(502, 'SERVICE_UNAVAILABLE', FAMILY_PLAN_READ_FAILED)
          : relayError(response, FAMILY_PLAN_READ_FAILED),
    }
  }

  /** Cancela uma assinatura da própria conta pela rota de sempre (anti-IDOR no payments). */
  async function cancelSubscription(id: string): Promise<FamilyPlanCancelOutcome> {
    const response = await deps.gateway.gatewayFetch(
      `/payments/my/subscriptions/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    )
    if (response.status === 200) return 'canceled'
    if (
      response.status === 409 &&
      upstreamError(response.body).code === 'SUBSCRIPTION_CANCELLATION_PENDING'
    )
      return 'pending'
    return 'failed'
  }

  const familyPlanOptions = {
    GET: async () => {
      const account = await family(false)
      if (account instanceof NextResponse) return account
      const read = await readOptions(account)
      if (!read.ok) return read.response
      return NextResponse.json(read.view, { headers: NO_STORE })
    },
  }

  const familyPlanChange = {
    POST: async (req: Request) => {
      if (deps.audience !== 'kids') return fail(404, 'NOT_FOUND')
      if (!sameOrigin(req)) return fail(403, 'FORBIDDEN', 'Origem não permitida.')
      const account = await family(true)
      if (account instanceof NextResponse) return account
      const parsed = ChangeBody.safeParse(await readBody(req, 4096))
      if (!parsed.success) return fail(400, 'INVALID_INPUT')
      const response = await deps.gateway.gatewayFetchHmac<{ change?: unknown }>(
        '/funnel/internal/commerce/plan-change',
        { method: 'POST', body: { account, data: parsed.data } },
      )
      if (response.status !== 200) return relayError(response, TRY_AGAIN)
      const change = response.body?.change
      if (!isPlanChangeView(change)) return fail(502, 'SERVICE_UNAVAILABLE', TRY_AGAIN)
      return NextResponse.json({ change }, { headers: NO_STORE })
    },
  }

  const familyPlanCancel = {
    POST: async (req: Request) => {
      if (deps.audience !== 'kids') return fail(404, 'NOT_FOUND')
      if (!sameOrigin(req)) return fail(403, 'FORBIDDEN', 'Origem não permitida.')
      const account = await family(true)
      if (account instanceof NextResponse) return account
      const parsed = CancelBody.safeParse(await readBody(req, 1024))
      if (!parsed.success) return fail(400, 'INVALID_INPUT')
      // Os ids saem da leitura do servidor, nunca do navegador.
      const read = await readOptions(account)
      if (!read.ok) return read.response
      const { current, openChange, extraProfiles } = read.view

      // 0. Uma troca em andamento (a da hora sendo paga, ou o pedido sendo guardado) termina antes:
      //    cancelar agora deixaria a assinatura nova paga e renovando sem a família saber.
      if (openChange && (openChange.status === 'paying' || openChange.status === 'scheduling'))
        return fail(409, 'PLAN_CHANGE_BUSY', PLAN_CHANGE_IN_PROGRESS_MESSAGE)

      // 1. O pedido guardado aberto é desfeito antes (a troca não sobrevive ao cancelamento).
      //    Falhou? Nada foi cancelado: a família tenta de novo.
      let change: FamilyPlanCancelResult['change'] = null
      if (openChange && openChange.status === 'scheduled') {
        const desist = await deps.gateway.gatewayFetchHmac<{ change?: unknown }>(
          '/funnel/internal/commerce/plan-change',
          { method: 'POST', body: { account, data: { op: 'cancel', changeId: openChange.id } } },
        )
        if (desist.status !== 200) return relayError(desist, TRY_AGAIN)
        change = 'canceled'
      }

      // 2. A assinatura do plano, só se ainda renova (a cancelada segue até o fim, sem nada a fazer).
      const planSubscription =
        current.state === 'active' &&
        current.billing.kind === 'subscription' &&
        current.billing.renewing
          ? current.billing.subscriptionId
          : null
      const plan: FamilyPlanCancelResult['plan'] = planSubscription
        ? await cancelSubscription(planSubscription)
        : 'none'

      // 3. Os perfis extras, só os que ainda renovam e só se a família marcou (regra adotada 34).
      const extras: FamilyPlanCancelResult['extras'] = []
      if (parsed.data.extraProfiles)
        for (const item of extraProfiles.subscriptions)
          if (item.renewing)
            extras.push({
              subscriptionId: item.subscriptionId,
              result: await cancelSubscription(item.subscriptionId),
            })

      const result: FamilyPlanCancelResult = { plan, extras, change }
      return NextResponse.json(result, { headers: NO_STORE })
    },
  }

  const parentCodeSubmit = {
    POST: async (req: Request) => {
      if (deps.audience !== 'kids') return fail(404, 'NOT_FOUND')
      if (!sameOrigin(req)) return fail(403, 'FORBIDDEN', 'Origem não permitida.')
      const user = await deps.session.getSession()
      if (!user) return fail(401, 'UNAUTHENTICATED')
      if (user.kids?.kind !== 'parent' || user.activeProfile)
        return fail(403, 'PARENT_SESSION_REQUIRED')
      const parsed = CodeBody.safeParse(await readBody(req, 1024))
      const code = parsed.success ? normalizeInstitutionCode(parsed.data.code) : null
      if (!code) return fail(400, 'INVALID_CODE', INVALID_CODE_MESSAGE)
      // O bilhete do lote 28 entra aqui, antes do ramo da instituição.
      return NextResponse.json(
        { next: `/pais/codigo/${encodeURIComponent(code)}` },
        { headers: NO_STORE },
      )
    },
  }

  return { familyPlanOptions, familyPlanChange, familyPlanCancel, parentCodeSubmit }
}
