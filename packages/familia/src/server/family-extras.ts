import {
  FAMILY_EXTRA_REFUSAL_CODES,
  FamilyAccountExtraOrderRequestSchema,
  FamilyAccountExtraQuoteRequestSchema,
  FamilyAccountExtraQuoteViewSchema,
  FamilyAccountRiderLeaveRequestSchema,
  FamilyAccountRidersViewSchema,
  FamilyAccountSubscribeOrderViewSchema,
  FamilyRecurringRiderViewSchema,
} from '@sistemazero/core/commerce/family-order'
import {
  documentMatchesParentSession,
  parentSessionOf,
} from '@sistemazero/member-shell/lib/parent-session'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { NextResponse } from 'next/server'
import type { ZodType } from 'zod'

/**
 * As crianças extras que acompanham a mensalidade da família (proposta Família: "No mensal, o
 * próximo período cobra R$ 297 e os extras ativos pelo preço previamente aceito"; "Remover um
 * extra interrompe a renovação daquele componente e mantém o período pago"). Lista e retirada na
 * Conta › Compras, pela porta da conta do funil (`/funnel/internal/family-account/*`): a família
 * sai do Auth pela conta da sessão, nunca do navegador. Só a conta adulta própria com a sessão
 * regular do Família: suporte, perfil e sessão do Kids, nunca.
 *
 * Sem `'server-only'` de propósito: a fábrica é testada com dependências falsas; quem compõe com o
 * shell é a rota (`app/api/familia/conta/extras/**`).
 */
type Upstream = { status: number; body: unknown }

export type FamilyExtrasDeps = {
  getSession: () => Promise<SessionUser | null>
  list: () => Promise<Upstream>
  leave: (ref: { orderId: string; componentId: string }) => Promise<Upstream>
}

const PRIVATE = { 'cache-control': 'private, no-store' }

function refuse(code: string, status: number, message?: string) {
  return NextResponse.json(
    { error: message ? { code, message } : { code } },
    { status, headers: PRIVATE },
  )
}

const UNAVAILABLE = 'Não conseguimos conferir a mensalidade agora. Tente de novo em alguns minutos.'

function upstreamCode(result: Upstream): string | null {
  const error = (result.body as { error?: { code?: unknown } } | null)?.error
  return typeof error?.code === 'string' ? error.code : null
}

/** A recusa do funil dita à família, sem repassar a frase técnica do serviço. */
function leaveError(result: Upstream) {
  if (result.status === 401) return refuse('UNAUTHENTICATED', 401)
  if (result.status === 403 && upstreamCode(result) === 'PARENT_REAUTH_REQUIRED')
    return refuse(
      'PARENT_REAUTH_REQUIRED',
      403,
      'Por segurança, confirme que é você para mudar a mensalidade.',
    )
  if (result.status === 409)
    return refuse(
      'FAMILY_ORDER_CONFLICT',
      409,
      'Só quem cuida da cobrança da família pode mudar a mensalidade.',
    )
  if (result.status === 404)
    return refuse('RIDER_NOT_FOUND', 404, 'Esta criança extra não está mais na mensalidade.')
  if (result.status === 400 || result.status === 422) return refuse('INVALID_INPUT', 400)
  return refuse('SERVICE_UNAVAILABLE', 503, UNAVAILABLE)
}

async function ownRegularSession(deps: Pick<FamilyExtrasDeps, 'getSession'>) {
  const session = await deps.getSession()
  if (!session) return refuse('UNAUTHENTICATED', 401)
  if (session.act) return refuse('IMPERSONATION_FORBIDDEN', 403)
  if (session.kids || session.activeProfile || !session.regularSessionId)
    return refuse('OWN_ACCOUNT_REQUIRED', 403)
  return session
}

export function createFamilyExtrasRoutes(deps: FamilyExtrasDeps) {
  return {
    list: {
      GET: async () => {
        const session = await ownRegularSession(deps)
        if (session instanceof Response) return session
        const result = await deps.list()
        if (result.status === 401) return refuse('UNAUTHENTICATED', 401)
        const view =
          result.status === 200 ? FamilyAccountRidersViewSchema.safeParse(result.body) : null
        if (!view?.success) return refuse('SERVICE_UNAVAILABLE', 503, UNAVAILABLE)
        return NextResponse.json(view.data, { headers: PRIVATE })
      },
    },
    leave: {
      POST: async (req: Request) => {
        const session = await ownRegularSession(deps)
        if (session instanceof Response) return session
        // O cookie pode ter mudado em outra aba; o botão pertence à conta que abriu a página.
        if (req.headers.get('x-sz-viewer') !== session.id) return refuse('SESSION_CHANGED', 409)
        const body = FamilyAccountRiderLeaveRequestSchema.safeParse(
          await req.json().catch(() => null),
        )
        if (!body.success) return refuse('INVALID_INPUT', 400)
        const result = await deps.leave(body.data)
        if (result.status !== 200) return leaveError(result)
        const view = FamilyRecurringRiderViewSchema.safeParse(result.body)
        if (
          !view.success ||
          view.data.orderId !== body.data.orderId ||
          view.data.componentId !== body.data.componentId
        )
          return refuse('SERVICE_UNAVAILABLE', 503, UNAVAILABLE)
        return NextResponse.json(view.data, { headers: PRIVATE })
      },
    },
  }
}

/**
 * Incluir uma criança extra depois de assinar (Mesa da família, lote 6): a cotação (`{extras}`,
 * só a oferta da extra, terminando junto com a base) e o pedido (cobrança única pela porta da
 * conta do funil, `extra-quote`/`extra-order`); o andamento é o mesmo `subscribe-status` da
 * assinatura. A família e a licença saem do Auth no funil, nunca do corpo. As duas ações pedem
 * login recente (o funil responde `PARENT_REAUTH_REQUIRED`). As recusas próprias (quarta extra,
 * cotação vencida, mensalidade pendente, próxima cobrança em menos de 2 dias, sem assinatura
 * vigente, quem não paga a assinatura) chegam com o código `FAMILY_EXTRA_*` e a frase do funil.
 */
export type FamilyExtraOrderDeps = {
  getSession: () => Promise<SessionUser | null>
  quote: (body: unknown) => Promise<Upstream>
  order: (body: unknown) => Promise<Upstream>
  status: (body: unknown) => Promise<Upstream>
}

const STORE_UNAVAILABLE = 'Não conseguimos falar com a loja agora. Tente de novo em alguns minutos.'
/** O pedido pode ter sido gravado antes da falha: a tela repete com a MESMA chave e o MESMO corpo. */
const ORDER_UNKNOWN =
  'Não tivemos a resposta do pedido. Confira de novo: se ele já foi feito, mostramos o andamento.'
const EXTRA_REFUSALS: ReadonlySet<string> = new Set(FAMILY_EXTRA_REFUSAL_CODES)

/** A frase do funil, quando é frase para a família (curta e sem cara de erro técnico). */
function upstreamMessage(result: Upstream): string | null {
  const error = (result.body as { error?: { message?: unknown } } | null)?.error
  const message = typeof error?.message === 'string' ? error.message.trim() : ''
  return message && message.length <= 200 && !/[{}<>]/.test(message) ? message : null
}

function extraOrderError(result: Upstream, unavailable: string) {
  const upstream = upstreamCode(result)
  if (result.status === 401) return refuse('UNAUTHENTICATED', 401)
  if (result.status === 403 && upstream === 'PARENT_REAUTH_REQUIRED')
    return refuse(
      'PARENT_REAUTH_REQUIRED',
      403,
      'Por segurança, confirme que é você para incluir uma criança extra.',
    )
  if (result.status === 403) return refuse('OWN_ACCOUNT_REQUIRED', 403)
  if (result.status === 409 && upstream && EXTRA_REFUSALS.has(upstream))
    return refuse(
      upstream,
      409,
      upstreamMessage(result) ?? 'Não foi possível incluir a criança extra agora.',
    )
  if (result.status === 409)
    return refuse(
      'FAMILY_ORDER_CONFLICT',
      409,
      upstreamMessage(result) ?? 'Não foi possível incluir a criança extra agora.',
    )
  if (result.status === 422)
    return refuse(
      'NOT_ALLOWED',
      422,
      upstreamMessage(result) ?? 'Confira os dados e tente de novo.',
    )
  if (result.status === 404)
    return refuse('ORDER_NOT_FOUND', 404, 'Não encontramos este pedido na sua conta.')
  if (result.status === 429)
    return refuse(
      'RATE_LIMITED',
      429,
      'Muitas tentativas seguidas. Espere um pouco e tente de novo.',
    )
  if (result.status === 400) return refuse('INVALID_INPUT', 400)
  return refuse('SERVICE_UNAVAILABLE', 503, unavailable)
}

function extraAction(
  deps: FamilyExtraOrderDeps,
  input: ZodType,
  output: ZodType,
  run: (body: unknown) => Promise<Upstream>,
  unavailable: string,
) {
  return async (req: Request) => {
    const session = await ownRegularSession(deps)
    if (session instanceof Response) return session
    // O cookie pode ter mudado em outra aba; a tela pertence à conta que a abriu.
    const parent = parentSessionOf(session)
    if (
      req.headers.get('x-sz-viewer') !== session.id ||
      !parent ||
      !documentMatchesParentSession(req, parent)
    )
      return refuse('SESSION_CHANGED', 409)
    const body = input.safeParse(await req.json().catch(() => null))
    if (!body.success) return refuse('INVALID_INPUT', 400)
    const result = await run(body.data)
    if (result.status !== 200) return extraOrderError(result, unavailable)
    const view = output.safeParse(result.body)
    if (!view.success) return refuse('SERVICE_UNAVAILABLE', 503, unavailable)
    return NextResponse.json(view.data, { headers: PRIVATE })
  }
}

export function createFamilyExtraOrderRoutes(deps: FamilyExtraOrderDeps) {
  return {
    quote: {
      POST: extraAction(
        deps,
        FamilyAccountExtraQuoteRequestSchema,
        FamilyAccountExtraQuoteViewSchema,
        deps.quote,
        STORE_UNAVAILABLE,
      ),
    },
    order: {
      POST: extraAction(
        deps,
        FamilyAccountExtraOrderRequestSchema,
        FamilyAccountSubscribeOrderViewSchema,
        async (body) => {
          const result = await deps.order(body)
          if (result.status !== 503) return result
          // O pagamento pode ter sido gravado enquanto a resposta se perdia: consulta uma vez
          // pela chave, sem reenviar o cartão.
          const { idempotencyKey, quoteId } = FamilyAccountExtraOrderRequestSchema.parse(body)
          const lookup = await deps.status({ idempotencyKey, quoteId })
          return lookup.status === 200 ? lookup : result
        },
        ORDER_UNKNOWN,
      ),
    },
  }
}
