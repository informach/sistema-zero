import { learningDeliveryActor } from '@sistemazero/member-shell/lib/learning-delivery-actor'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PublicTopBar } from '@/components/community/public-top-bar'
import {
  ConviteDaSalaDoAdulto,
  type ImpedimentoDoAdulto,
} from '@/components/familia/multiplayer/sala-de-outra-pessoa'
import { multiplayerControlsOffered } from '@/server/multiplayer-controls'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Convite para jogar',
  robots: { index: false, follow: false },
}

/**
 * MP-45 e MP-46 (28/12/2026): o convite da sala de jogo de outra pessoa para o adulto. O código
 * vem no `#` do link (o servidor nunca o vê) e fica só nesta aba. Fora do grupo `(app)` e dos
 * prefixos protegidos: sem login, a página mostra o convite sem nada da sala e leva ao login, que
 * volta para cá (`/login?next=%2Fsala`). Só a própria conta adulta pede (a mesma régua do BFF da
 * sala, `learningDeliveryActor`); perfil dentro da conta, suporte e conta suspensa ouvem o motivo,
 * sem pedir nada. Nada aparece enquanto o Multiplayer não estiver aberto para as famílias.
 */
export default async function ConviteDaSalaPage() {
  if (!multiplayerControlsOffered()) notFound()
  const session = await getSession().catch(() => null)
  const impedimento: ImpedimentoDoAdulto = !session
    ? 'sem-sessao'
    : session.status !== 'active'
      ? 'conta-suspensa'
      : learningDeliveryActor(session)?.kind !== 'adult_account'
        ? 'outra-sessao'
        : null
  return (
    <div className="min-h-dvh bg-background">
      <PublicTopBar href="/" />
      <ConviteDaSalaDoAdulto impedimento={impedimento} />
    </div>
  )
}
