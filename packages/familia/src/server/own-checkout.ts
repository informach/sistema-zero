import 'server-only'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { EMPTY_PAYER, type PayerForm } from '@/lib/family-subscribe'
import { getMeReadonly } from './auth'
import { getSession } from './session'

/** A sessão regular da conta adulta própria: a única que compra pela conta. */
export function isOwnCheckoutSession(session: SessionUser | null): session is SessionUser {
  return Boolean(
    session && !session.act && !session.kids && !session.activeProfile && session.regularSessionId,
  )
}

/**
 * Quem compra pela conta (assinatura do pacote e biblioteca avulsa): só a sessão regular da conta
 * adulta própria (suporte, perfil e Kids, nunca; o BFF recusa de novo). O nome e o telefone da
 * conta já preenchem quem paga; o resto a família escreve. `null` = mostrar o recado da conta.
 */
export async function readOwnCheckout(): Promise<{
  viewerId: string
  initialPayer: PayerForm
} | null> {
  const session = await getSession()
  if (!isOwnCheckoutSession(session)) return null
  const me = await getMeReadonly().catch(() => null)
  const user = me?.status === 200 ? me.body?.user : null
  const name = [user?.firstName ?? session.firstName, user?.lastName ?? session.lastName]
    .filter(Boolean)
    .join(' ')
  return { viewerId: session.id, initialPayer: { ...EMPTY_PAYER, name, phone: user?.phone ?? '' } }
}
