import { notFound, redirect } from 'next/navigation'
import { activityOrigin } from '@/lib/activity-return'
import { getSession } from '@/server/session'
import { AttemptPlayer } from './attempt-player'

export const dynamic = 'force-dynamic'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Player de uma tentativa (P1-11): construir, conferir, jogar e fechar. */
export default async function TentativaPage({
  params,
  searchParams,
}: {
  params: Promise<{ attemptId: string }>
  searchParams: Promise<{ de?: string; rodada?: string }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { attemptId } = await params
  if (!UUID.test(attemptId)) notFound()
  const { de, rodada } = await searchParams
  const origin = activityOrigin(de)
  // A banda e o voltar ficam no player: o jogo da Faísca abre em tela de jogo, na cor da ilha.
  return (
    <AttemptPlayer
      level={rodada && /^[123]$/.test(rodada) ? Number(rodada) - 1 : undefined}
      key={attemptId}
      attemptId={attemptId}
      from={origin}
      viewerId={session.id}
    />
  )
}
