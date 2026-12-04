import {
  GUARDIAN_RECENT_AUTH_MAX_AGE_SECONDS,
  guardianSessionFromGatewayHeaders,
  isRecentGuardianAuth,
} from '@sistemazero/core/security'
import { json, jsonError } from '../../lib/http'
import { safeEqual } from '../../lib/safe-equal'
import type { AccountCourseCredit } from './account-course-credit'
import type { AccountSubscribe } from './account-subscribe'
import { familyOrderErrorResponse } from './http-errors'
import type { RecurringRiders } from './recurring-riders'

const DEFAULT_BODY_LIMIT_BYTES = 2 * 1024
const PRIVATE = { 'cache-control': 'private, no-store' } as const

function headerRecord(headers: Headers): Record<string, string> {
  const record: Record<string, string> = {}
  headers.forEach((value, name) => {
    record[name] = value
  })
  return record
}

/** Uma ação da porta da conta: a conta vem da borda; o corpo, já limitado, vai para `run`. */
export type FamilyAccountAction = Readonly<{
  /**
   * Mexe em cobrança ou benefício: pede login recente (sem ele, 403 `PARENT_REAUTH_REQUIRED`, o
   * mesmo código das outras ações sensíveis do responsável, e o Família abre o "confirmar").
   */
  reauthMessage?: string
  /** Teto do corpo (padrão 2 KiB; o pedido com pagador e cartão pede mais). */
  maxBodyBytes?: number
  /** `session.email`: o e-mail da conta, como a borda o injeta (`null` se não veio). */
  run(accountId: string, body: unknown, session: AccountSession): Promise<unknown>
}>
export type AccountSession = Readonly<{ email: string | null }>

/**
 * As ações da porta da conta (proposta Família). Extras da mensalidade: `recurring-riders` e
 * `recurring-rider-leave` ("Remover um extra interrompe a renovação daquele componente e mantém o
 * período pago"). Crédito do curso avulso, passo 7: `course-credits`, `course-credit-authorize` e
 * `course-credit-authorization-revoke` ("Se quem contrata for o outro adulto, o titular autoriza
 * o uso do benefício"). Assinatura do pacote pela conta ("Um único pacote, vendido por duas
 * portas"): `subscribe-quote` (a cotação), `subscribe-order` (o pedido, Pix ou cartão, com o
 * crédito do curso aceito) e `subscribe-status` (acompanhar o pedido e pagar o Pix).
 */
export function familyAccountActions(
  deps: Readonly<{
    riders: Pick<RecurringRiders, 'listForAccount' | 'leaveForAccount'>
    courseCredit: Pick<
      AccountCourseCredit,
      'listForAccount' | 'authorizeForAccount' | 'revokeForAccount'
    >
    subscribe: Pick<AccountSubscribe, 'quoteForAccount' | 'orderForAccount' | 'statusForAccount'>
  }>,
): Readonly<Record<string, FamilyAccountAction>> {
  const benefit = 'Confirme sua identidade para mudar a autorização do crédito do curso.'
  return {
    'recurring-riders': { run: (accountId) => deps.riders.listForAccount(accountId) },
    'recurring-rider-leave': {
      reauthMessage: 'Confirme sua identidade para mudar a mensalidade.',
      run: (accountId, body) => deps.riders.leaveForAccount(accountId, body),
    },
    'course-credits': { run: (accountId) => deps.courseCredit.listForAccount(accountId) },
    'course-credit-authorize': {
      reauthMessage: benefit,
      run: (accountId, body) => deps.courseCredit.authorizeForAccount(accountId, body),
    },
    'course-credit-authorization-revoke': {
      reauthMessage: benefit,
      run: (accountId, body) => deps.courseCredit.revokeForAccount(accountId, body),
    },
    'subscribe-quote': {
      run: (accountId, body) => deps.subscribe.quoteForAccount(accountId, body),
    },
    // Sem login recente: é a própria conta pagando com o cartão ou o Pix dela, nada de outra
    // pessoa muda. O pagador e o cartão tokenizado passam de 2 KiB.
    'subscribe-order': {
      maxBodyBytes: 8 * 1024,
      run: (accountId, body, session) =>
        deps.subscribe.orderForAccount(accountId, body, session.email),
    },
    'subscribe-status': {
      run: (accountId, body) => deps.subscribe.statusForAccount(accountId, body),
    },
  }
}

/**
 * POST /api/internal/family-account/:action — a CONTA da sessão do Família. Só pela borda: o
 * Gateway confere o JWT, injeta o token interno e a identidade. Aqui, de novo: conta ativa e
 * sessão REGULAR própria do adulto (nunca perfil, Kids, suporte ou desktop). A família vem do
 * Auth pela conta; o corpo só diz sobre o quê (ações em `familyAccountActions`).
 */
export async function handleFamilyAccountAction(
  request: Request,
  action: string,
  deps: Readonly<{
    internalToken: string
    actions: Readonly<Record<string, FamilyAccountAction>>
    clock?: () => Date
  }>,
): Promise<Response> {
  const token = request.headers.get('x-internal-token')
  if (!token || !safeEqual(token, deps.internalToken))
    return jsonError('Não autorizado.', 401, 'UNAUTHORIZED')
  const accountId = request.headers.get('x-auth-user-id')?.trim() ?? ''
  const status = request.headers.get('x-auth-user-status')
  if (!accountId || !status) return jsonError('Autenticação necessária.', 401, 'UNAUTHORIZED')
  const carrier = guardianSessionFromGatewayHeaders(headerRecord(request.headers))
  if (status !== 'active' || carrier?.carrier !== 'regular')
    return jsonError('Permissão insuficiente.', 403, 'FORBIDDEN')
  const handler = Object.hasOwn(deps.actions, action) ? deps.actions[action] : undefined
  if (!handler) return jsonError('Ação desconhecida.', 404, 'NOT_FOUND')
  if (
    handler.reauthMessage &&
    !isRecentGuardianAuth(carrier.authenticatedAt, (deps.clock ?? (() => new Date()))())
  )
    return json(
      {
        error: {
          code: 'PARENT_REAUTH_REQUIRED',
          message: handler.reauthMessage,
          maxAgeSeconds: GUARDIAN_RECENT_AUTH_MAX_AGE_SECONDS,
        },
      },
      403,
      PRIVATE,
    )
  let body: unknown = {}
  try {
    const raw = await request.text()
    if (
      new TextEncoder().encode(raw).byteLength > (handler.maxBodyBytes ?? DEFAULT_BODY_LIMIT_BYTES)
    )
      return jsonError('Pedido grande demais.', 413, 'PAYLOAD_TOO_LARGE')
    body = raw ? JSON.parse(raw) : {}
  } catch {
    return jsonError('JSON inválido.', 400, 'BAD_REQUEST')
  }
  try {
    const email = request.headers.get('x-auth-user-email')?.trim() || null
    return json(await handler.run(accountId, body, { email }), 200, PRIVATE)
  } catch (error) {
    const response = familyOrderErrorResponse(error)
    if (response) return response
    throw error
  }
}
