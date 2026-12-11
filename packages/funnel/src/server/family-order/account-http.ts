import {
  GUARDIAN_RECENT_AUTH_MAX_AGE_SECONDS,
  guardianSessionFromGatewayHeaders,
  isRecentGuardianAuth,
  SESSION_EXPIRATION_HEADER,
} from '@sistemazero/core/security'
import { json, jsonError } from '../../lib/http'
import { safeEqual } from '../../lib/safe-equal'
import {
  type CurrentFamilyAccountAuthority,
  FamilyAccountAuthorityDeniedError,
  FamilyAccountAuthorityUnavailableError,
  FamilyAccountReauthenticationRequiredError,
  type FamilyAccountSessionAuthority,
} from './account-authority'
import type { AccountCourseCredit } from './account-course-credit'
import type { AccountLibrary } from './account-library'
import type { AccountSubscribe } from './account-subscribe'
import { familyOrderErrorResponse } from './http-errors'
import type { RecurringRiders } from './recurring-riders'
import type { FamilyRenewals } from './renewal'
import type { WorkshopWithdrawals } from './workshop-withdrawal'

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
  run(
    accountId: string,
    body: unknown,
    authority: CurrentFamilyAccountAuthority,
    session: AccountSession,
  ): Promise<unknown>
}>
export type AccountSession = Readonly<{ email: string | null }>

/**
 * As ações da porta da conta (proposta Família). Extras da mensalidade: `recurring-riders` e
 * `recurring-rider-leave` ("Remover um extra interrompe a renovação daquele componente e mantém o
 * período pago"). Crédito do curso avulso, passo 7: `course-credits`, `course-credit-authorize` e
 * `course-credit-authorization-revoke` ("Se quem contrata for o outro adulto, o titular autoriza
 * o uso do benefício"). Assinatura do pacote pela conta ("Um único pacote, vendido por duas
 * portas"): `subscribe-quote` (a cotação), `subscribe-order` (o pedido, Pix ou cartão, com o
 * crédito do curso aceito) e `subscribe-status` (acompanhar o pedido e pagar o Pix). Biblioteca
 * avulsa ("avulsos para não assinantes"): `library-offers` (a vitrine) e `library-quote` (a
 * cotação); o pedido e o estado são os da assinatura. Ingresso da oficina oficial (Etapa 4):
 * `workshop-quote` (reserva a vaga da criança e mostra o texto) e `workshop-order` (o pedido, Pix ou
 * cartão); o estado é o `subscribe-status`.
 */
export function familyAccountActions(
  deps: Readonly<{
    riders: Pick<RecurringRiders, 'listForAccount' | 'leaveForAccount'>
    courseCredit: Pick<
      AccountCourseCredit,
      'listForAccount' | 'authorizeForAccount' | 'revokeForAccount'
    >
    subscribe: Pick<
      AccountSubscribe,
      | 'quoteForAccount'
      | 'orderForAccount'
      | 'statusForAccount'
      | 'workshopQuoteForAccount'
      | 'workshopOrderForAccount'
      | 'workshopGroupQuoteForAccount'
      | 'workshopGroupOrderForAccount'
    >
    library: Pick<AccountLibrary, 'offersForAccount' | 'quoteForAccount'>
    /** A desistência da turma exclusiva no prazo (ausente: a ação não existe). */
    withdrawals?: Pick<WorkshopWithdrawals, 'withdrawForAccount'>
    renewals?: Pick<
      FamilyRenewals,
      'familiesForAccount' | 'listForAccount' | 'ownedForAccount' | 'cancelForAccount'
    >
  }>,
): Readonly<Record<string, FamilyAccountAction>> {
  const benefit = 'Confirme sua identidade para mudar a autorização do crédito do curso.'
  const withdrawals = deps.withdrawals
  const renewals = deps.renewals
  const renewalActions: Readonly<Record<string, FamilyAccountAction>> = renewals
    ? {
        'renewal-families': {
          run: (accountId, body, authority) =>
            renewals.familiesForAccount(accountId, body, authority),
        },
        'renewal-contracts': {
          run: (accountId, body, authority) => renewals.listForAccount(accountId, body, authority),
        },
        'renewal-owned-contracts': {
          run: (accountId, body, authority) => renewals.ownedForAccount(accountId, body, authority),
        },
        'renewal-cancel': {
          reauthMessage: 'Confirme sua identidade para cancelar a renovação do pacote.',
          run: (accountId, body, authority) =>
            renewals.cancelForAccount(accountId, body, authority),
        },
      }
    : {}
  return {
    ...renewalActions,
    'recurring-riders': {
      run: (accountId, _body, authority) => deps.riders.listForAccount(accountId, authority),
    },
    'recurring-rider-leave': {
      reauthMessage: 'Confirme sua identidade para mudar a mensalidade.',
      run: (accountId, body, authority) => deps.riders.leaveForAccount(accountId, body, authority),
    },
    'course-credits': {
      run: (accountId, _body, authority) => deps.courseCredit.listForAccount(accountId, authority),
    },
    'course-credit-authorize': {
      reauthMessage: benefit,
      run: (accountId, body, authority) =>
        deps.courseCredit.authorizeForAccount(accountId, body, authority),
    },
    'course-credit-authorization-revoke': {
      reauthMessage: benefit,
      run: (accountId, body, authority) =>
        deps.courseCredit.revokeForAccount(accountId, body, authority),
    },
    'subscribe-quote': {
      run: async (accountId, body, authority) => {
        authority.assertAccount(accountId)
        authority.assertFor('subscribe-quote', body)
        const view = await deps.subscribe.quoteForAccount(accountId, body, authority)
        authority.assertCurrent()
        return view
      },
    },
    // Sem login recente: é a própria conta pagando com o cartão ou o Pix dela, nada de outra
    // pessoa muda. O pagador e o cartão tokenizado passam de 2 KiB.
    'subscribe-order': {
      maxBodyBytes: 8 * 1024,
      run: (accountId, body, authority, session) =>
        deps.subscribe.orderForAccount(accountId, body, session.email, authority),
    },
    'subscribe-status': {
      run: (accountId, body, authority) =>
        deps.subscribe.statusForAccount(accountId, body, authority),
    },
    'library-offers': {
      run: (accountId, body, authority) =>
        deps.library.offersForAccount(accountId, body, authority),
    },
    'library-quote': {
      run: (accountId, body, authority) => deps.library.quoteForAccount(accountId, body, authority),
    },
    'workshop-quote': {
      run: (accountId, body, authority) =>
        deps.subscribe.workshopQuoteForAccount(accountId, body, authority),
    },
    // Como o `subscribe-order`: a própria conta pagando; pagador e cartão passam de 2 KiB.
    'workshop-order': {
      maxBodyBytes: 8 * 1024,
      run: (accountId, body, authority, session) =>
        deps.subscribe.workshopOrderForAccount(accountId, body, session.email, authority),
    },
    // A turma exclusiva: a cotação reserva a turma inteira; o pedido cobra.
    'workshop-group-quote': {
      run: (accountId, body, authority) =>
        deps.subscribe.workshopGroupQuoteForAccount(accountId, body, authority),
    },
    'workshop-group-order': {
      maxBodyBytes: 8 * 1024,
      run: (accountId, body, authority, session) =>
        deps.subscribe.workshopGroupOrderForAccount(accountId, body, session.email, authority),
    },
    // A desistência da turma exclusiva em até 7 dias (CDC, art. 49): mexe em dinheiro, pede login
    // recente.
    ...(withdrawals
      ? {
          'workshop-group-withdraw': {
            reauthMessage: 'Para desistir da turma, entre de novo na sua conta.',
            run: (accountId: string, body: unknown, authority: CurrentFamilyAccountAuthority) =>
              withdrawals.withdrawForAccount(accountId, body, authority),
          } satisfies FamilyAccountAction,
        }
      : {}),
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
    authority: FamilyAccountSessionAuthority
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
    const sessionExpiresAt = request.headers.get(SESSION_EXPIRATION_HEADER)
    if (!sessionExpiresAt) throw new FamilyAccountAuthorityDeniedError()
    const authority = await deps.authority.capture(
      { userId: accountId, sessionId: carrier.sessionId, sessionExpiresAt },
      action,
      body,
      handler.reauthMessage ? { requireRecentAuthentication: true } : undefined,
    )
    authority.assertActor(accountId, carrier.sessionId)
    const email = request.headers.get('x-auth-user-email')?.trim() || null
    const result = await handler.run(accountId, body, authority, { email })
    authority.assertCurrent()
    return json(result, 200, PRIVATE)
  } catch (error) {
    if (error instanceof FamilyAccountReauthenticationRequiredError)
      return json(
        { error: { code: error.code, message: handler.reauthMessage ?? error.message } },
        403,
        PRIVATE,
      )
    if (error instanceof FamilyAccountAuthorityDeniedError)
      return json({ error: { code: 'UNAUTHENTICATED', message: error.message } }, 401, PRIVATE)
    if (error instanceof FamilyAccountAuthorityUnavailableError)
      return json({ error: { code: error.code, message: error.message } }, 503, PRIVATE)
    const response = familyOrderErrorResponse(error)
    if (response) return response
    throw error
  }
}
