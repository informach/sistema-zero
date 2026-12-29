import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { SalaDeJogo } from '@/components/kids/multiplayer/sala-de-jogo'
import { hasGuestCookie } from '@/server/guest-play-routes'
import { multiplayerOpenForFamilies } from '@/server/multiplayer-kids'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Sala de jogo · Sistema Zero',
  robots: { index: false, follow: false },
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * MP-46: a mesma sala da criança, para o convidado, pela sessão própria dele (as rotas
 * `/api/convidado/*`). Sem a sessão de convidado neste aparelho, volta à entrada do código.
 */
export default async function SalaDoConvidadoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ g?: string }>
}) {
  if (!multiplayerOpenForFamilies()) notFound()
  const [{ id }, { g }] = await Promise.all([params, searchParams])
  const generation = Number(g)
  if (!UUID.test(id) || !Number.isSafeInteger(generation) || generation < 1) notFound()
  if (!(await hasGuestCookie())) redirect('/convidado')
  return <SalaDeJogo roomId={id.toLowerCase()} generation={generation} convidado />
}
