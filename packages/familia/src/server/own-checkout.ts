import 'server-only'
import { sanitizeReferralCode } from '@sistemazero/core/referrals'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { EMPTY_PAYER, type PayerForm } from '@/lib/family-subscribe'
import { getMeReadonly } from './auth'
import { getSession } from './session'
import { shell } from './shell-context'

/** A sessão regular da conta adulta própria: a única que compra pela conta. */
export function isOwnCheckoutSession(session: SessionUser | null): session is SessionUser {
  return Boolean(
    session && !session.act && !session.kids && !session.activeProfile && session.regularSessionId,
  )
}

/**
 * Quem compra pela conta: só a sessão regular da conta
 * adulta própria (suporte, perfil e Kids, nunca; o BFF recusa de novo). O nome e o telefone da
 * conta já preenchem quem paga; o resto a família escreve. `null` = mostrar o recado da conta.
 */
export async function readOwnCheckout(): Promise<{
  viewerId: string
  initialPayer: PayerForm
} | null> {
  const session = await getSession()
  if (!isOwnCheckoutSession(session)) return null
  return readPayer(session)
}

async function readPayer(session: SessionUser) {
  const me = await getMeReadonly().catch(() => null)
  const user = me?.status === 200 ? me.body?.user : null
  const name = [user?.firstName ?? session.firstName, user?.lastName ?? session.lastName]
    .filter(Boolean)
    .join(' ')
  return { viewerId: session.id, initialPayer: { ...EMPTY_PAYER, name, phone: user?.phone ?? '' } }
}

/** O servidor só lê. null é uma conta sem indicação, undefined impede perder a origem numa falha. */
async function savedOrigin() {
  const signal = AbortSignal.timeout(5000)
  const read = () =>
    shell.gateway
      .gatewayFetchReadonly<{ code: unknown }>('/referrals/me/family-origin', {
        method: 'GET',
        timeoutMs: 3000,
        signal,
      })
      .catch(() => null)
  let result = await read()
  if (!signal.aborted && (!result || (result.status >= 500 && !result.retryAfter)))
    result = await read()
  if (result?.status !== 200 || !result.body || !Object.hasOwn(result.body, 'code')) return
  return result.body.code === null ? null : (sanitizeReferralCode(result.body.code) ?? undefined)
}

export async function readSubscriptionCheckout(lookupOrigin: boolean) {
  const session = await getSession()
  if (!isOwnCheckoutSession(session)) return { buyer: null, origin: null }
  // As duas leituras dependem só da sessão. Retomar um pedido nunca depende da indicação.
  const [buyer, origin] = await Promise.all([
    readPayer(session),
    lookupOrigin ? savedOrigin() : null,
  ])
  return { buyer, origin }
}
