import {
  FamilyAccountLibraryOffersRequestSchema,
  FamilyAccountLibraryOffersViewSchema,
  FamilyAccountLibraryQuoteRequestSchema,
  FamilyAccountLibraryQuoteViewSchema,
  FamilyAccountSubscribeOrderRequestSchema,
  FamilyAccountSubscribeOrderViewSchema,
  FamilyAccountSubscribeQuoteRequestSchema,
  FamilyAccountSubscribeQuoteViewSchema,
  FamilyAccountSubscribeStatusRequestSchema,
  FamilyAccountWorkshopGroupOrderRequestSchema,
  FamilyAccountWorkshopGroupQuoteRequestSchema,
  FamilyAccountWorkshopGroupQuoteViewSchema,
  FamilyAccountWorkshopOrderRequestSchema,
  FamilyAccountWorkshopQuoteRequestSchema,
  FamilyAccountWorkshopQuoteViewSchema,
  FamilyAccountWorkshopWithdrawRequestSchema,
  FamilyAccountWorkshopWithdrawViewSchema,
} from '@sistemazero/core/commerce/family-order'
import { RequestBodyTooLargeError, readJsonBodyWithLimit } from '@sistemazero/core/http'
import { isSameOriginRequest } from '@sistemazero/member-shell/lib/csrf'
import {
  documentMatchesParentSession,
  parentSessionOf,
} from '@sistemazero/member-shell/lib/parent-session'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { NextResponse } from 'next/server'
import type { ZodType } from 'zod'

/**
 * A assinatura do pacote pela conta (proposta Família: "Um único pacote, vendido por duas portas";
 * as duas portas levam a `/conta/assinar`). Cotar, pedir e acompanhar pela porta da conta do funil
 * (`/funnel/internal/family-account/subscribe-*`): a família sai do Auth pela conta da sessão e o
 * e-mail do pagador é o da conta (a borda repassa). O navegador diz a condição, as extras, o
 * aceite, o crédito escolhido, o pagador e o cartão JÁ tokenizado na Efí (nunca número nem CVV).
 * Só a conta adulta própria com a sessão regular do Família: suporte, perfil e Kids, nunca.
 *
 * A biblioteca avulsa usa a mesma porta: a vitrine da conta (`library-offers`, vazia com
 * "Incluído na sua assinatura" para quem já tem o catálogo inteiro) e a cotação de UMA biblioteca
 * (`library-quote`); o pedido e o acompanhamento são os mesmos da assinatura, sem crédito do curso.
 *
 * Sem `'server-only'` de propósito: a fábrica é testada com dependências falsas; quem compõe com o
 * shell é `family-subscribe-routes.ts`.
 */
type Upstream = { status: number; body: unknown }

export type FamilySubscribeDeps = {
  getSession: () => Promise<SessionUser | null>
  quote: (body: unknown) => Promise<Upstream>
  order: (body: unknown) => Promise<Upstream>
  status: (body: unknown) => Promise<Upstream>
  /** Biblioteca avulsa (proposta Família: "avulsos para não assinantes"): vitrine e cotação. */
  libraryOffers: (body: unknown) => Promise<Upstream>
  libraryQuote: (body: unknown) => Promise<Upstream>
  /**
   * Ingresso da oficina oficial (Etapa 4): a cotação reserva a vaga da criança escolhida; o pedido
   * cobra. O acompanhamento é o mesmo `status`.
   */
  workshopQuote: (body: unknown) => Promise<Upstream>
  workshopOrder: (body: unknown) => Promise<Upstream>
  /** A turma exclusiva: a cotação reserva a turma inteira; o pedido cobra. */
  workshopGroupQuote: (body: unknown) => Promise<Upstream>
  workshopGroupOrder: (body: unknown) => Promise<Upstream>
  /** A desistência da turma exclusiva em até 7 dias (o funil libera e devolve). */
  workshopGroupWithdraw: (body: unknown) => Promise<Upstream>
}

const PRIVATE = { 'cache-control': 'private, no-store' }

function refuse(code: string, status: number, message?: string) {
  return NextResponse.json(
    { error: message ? { code, message } : { code } },
    { status, headers: PRIVATE },
  )
}

const UNAVAILABLE = 'Não conseguimos falar com a loja agora. Tente de novo em alguns minutos.'
/**
 * O pedido pode ter sido gravado antes da falha (o funil chama Catalog, Members, Auth e Payments
 * na mesma ida). A tela repete com a MESMA chave e o MESMO corpo: o funil retoma o pedido, nunca
 * cobra duas vezes.
 */
const ORDER_UNKNOWN =
  'Não tivemos a resposta do pedido. Confira de novo: se ele já foi feito, mostramos o andamento.'

/** A frase do funil, quando é frase para a família (curta e sem cara de erro técnico). */
function upstreamMessage(result: Upstream): string | null {
  const error = (result.body as { error?: { message?: unknown } } | null)?.error
  const message = typeof error?.message === 'string' ? error.message.trim() : ''
  return message && message.length <= 200 && !/[{}<>]/.test(message) ? message : null
}

function upstreamError(result: Upstream, unavailable: string) {
  if (result.status === 403) {
    const code =
      typeof result.body === 'object' &&
      result.body !== null &&
      'error' in result.body &&
      typeof result.body.error === 'object' &&
      result.body.error !== null &&
      'code' in result.body.error
        ? result.body.error.code
        : null
    return code === 'PARENT_REAUTH_REQUIRED'
      ? refuse('PARENT_REAUTH_REQUIRED', 403, 'Confirme sua identidade para continuar.')
      : refuse('OWN_ACCOUNT_REQUIRED', 403, 'Sua conta não pode administrar este contrato.')
  }
  if (result.status === 401) return refuse('UNAUTHENTICATED', 401)
  if (result.status === 409)
    return refuse(
      'FAMILY_ORDER_CONFLICT',
      409,
      upstreamMessage(result) ?? 'Não foi possível seguir com a assinatura agora.',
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

async function ownRegularSession(deps: Pick<FamilySubscribeDeps, 'getSession'>) {
  const session = await deps.getSession()
  if (!session) return refuse('UNAUTHENTICATED', 401)
  if (session.act) return refuse('IMPERSONATION_FORBIDDEN', 403)
  if (session.kids || session.activeProfile || !session.regularSessionId)
    return refuse('OWN_ACCOUNT_REQUIRED', 403)
  return session
}

export function familyAccountAction<Input, Output>(
  deps: Pick<FamilySubscribeDeps, 'getSession'>,
  input: ZodType<Input>,
  output: ZodType<Output>,
  run: (body: Input, request: Request) => Promise<Upstream>,
  unavailable: string,
  options: { maxBodyBytes?: number; matches?: (input: Input, output: Output) => boolean } = {},
) {
  return async (req: Request) => {
    if (
      !isSameOriginRequest({
        secFetchSite: req.headers.get('sec-fetch-site'),
        origin: req.headers.get('origin'),
        host:
          req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? new URL(req.url).host,
      })
    )
      return refuse('ORIGIN_FORBIDDEN', 403, 'Reabra esta página para continuar.')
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
    let raw: unknown
    try {
      raw = await readJsonBodyWithLimit(req, options.maxBodyBytes ?? 8192, req.signal)
    } catch (error) {
      req.signal.throwIfAborted()
      return refuse(
        error instanceof RequestBodyTooLargeError ? 'BODY_TOO_LARGE' : 'INVALID_INPUT',
        error instanceof RequestBodyTooLargeError ? 413 : 400,
      )
    }
    const body = input.safeParse(raw)
    if (!body.success) return refuse('INVALID_INPUT', 400)
    try {
      req.signal.throwIfAborted()
      const result = await run(body.data, req)
      req.signal.throwIfAborted()
      if (result.status !== 200) return upstreamError(result, unavailable)
      const view = output.safeParse(result.body)
      if (!view.success || (options.matches && !options.matches(body.data, view.data)))
        return refuse('SERVICE_UNAVAILABLE', 503, unavailable)
      return NextResponse.json(view.data, { headers: PRIVATE })
    } catch {
      req.signal.throwIfAborted()
      return refuse('SERVICE_UNAVAILABLE', 503, unavailable)
    }
  }
}

export function createFamilySubscribeRoutes(deps: FamilySubscribeDeps) {
  return {
    quote: {
      POST: familyAccountAction(
        deps,
        FamilyAccountSubscribeQuoteRequestSchema,
        FamilyAccountSubscribeQuoteViewSchema,
        deps.quote,
        UNAVAILABLE,
      ),
    },
    order: {
      POST: familyAccountAction(
        deps,
        FamilyAccountSubscribeOrderRequestSchema,
        FamilyAccountSubscribeOrderViewSchema,
        deps.order,
        ORDER_UNKNOWN,
      ),
    },
    status: {
      POST: familyAccountAction(
        deps,
        FamilyAccountSubscribeStatusRequestSchema,
        FamilyAccountSubscribeOrderViewSchema,
        deps.status,
        UNAVAILABLE,
      ),
    },
    libraryOffers: {
      POST: familyAccountAction(
        deps,
        FamilyAccountLibraryOffersRequestSchema,
        FamilyAccountLibraryOffersViewSchema,
        deps.libraryOffers,
        UNAVAILABLE,
      ),
    },
    libraryQuote: {
      POST: familyAccountAction(
        deps,
        FamilyAccountLibraryQuoteRequestSchema,
        FamilyAccountLibraryQuoteViewSchema,
        deps.libraryQuote,
        UNAVAILABLE,
      ),
    },
    workshopQuote: {
      POST: familyAccountAction(
        deps,
        FamilyAccountWorkshopQuoteRequestSchema,
        FamilyAccountWorkshopQuoteViewSchema,
        deps.workshopQuote,
        UNAVAILABLE,
      ),
    },
    workshopOrder: {
      POST: familyAccountAction(
        deps,
        FamilyAccountWorkshopOrderRequestSchema,
        FamilyAccountSubscribeOrderViewSchema,
        deps.workshopOrder,
        ORDER_UNKNOWN,
      ),
    },
    workshopGroupQuote: {
      POST: familyAccountAction(
        deps,
        FamilyAccountWorkshopGroupQuoteRequestSchema,
        FamilyAccountWorkshopGroupQuoteViewSchema,
        deps.workshopGroupQuote,
        UNAVAILABLE,
      ),
    },
    workshopGroupOrder: {
      POST: familyAccountAction(
        deps,
        FamilyAccountWorkshopGroupOrderRequestSchema,
        FamilyAccountSubscribeOrderViewSchema,
        deps.workshopGroupOrder,
        ORDER_UNKNOWN,
      ),
    },
    workshopGroupWithdraw: {
      POST: familyAccountAction(
        deps,
        FamilyAccountWorkshopWithdrawRequestSchema,
        FamilyAccountWorkshopWithdrawViewSchema,
        deps.workshopGroupWithdraw,
        UNAVAILABLE,
      ),
    },
  }
}
