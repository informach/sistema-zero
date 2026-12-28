import { learningDeliveryActor } from '@sistemazero/member-shell/lib/learning-delivery-actor'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { SalaDoAdulto } from '@/components/familia/multiplayer/sala-de-outra-pessoa'
import { loginHref } from '@/lib/login-next'
import { multiplayerControlsOffered } from '@/server/multiplayer-controls'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Sala de jogo',
  robots: { index: false, follow: false },
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * MP-45 e MP-46 (28/12/2026): a sala de jogo de outra pessoa para o adulto que entrou pelo convite
 * (`/sala/<id>?g=<geração>`), em tela cheia. O jogo vem da sala; o adulto aparece para os outros
 * com o primeiro nome e conversa só com reações prontas. Sem sessão, o login volta ao convite (o
 * código continua guardado na aba); sem a própria conta adulta, a página não existe.
 */
export default async function SalaDoAdultoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ g?: string }>
}) {
  if (!multiplayerControlsOffered()) notFound()
  const [{ id }, { g }] = await Promise.all([params, searchParams])
  const generation = Number(g)
  if (!UUID.test(id) || !Number.isSafeInteger(generation) || generation < 1) notFound()
  const session = await getSession().catch(() => null)
  if (!session) redirect(loginHref('/sala'))
  if (learningDeliveryActor(session)?.kind !== 'adult_account') notFound()
  return <SalaDoAdulto roomId={id.toLowerCase()} generation={generation} />
}
