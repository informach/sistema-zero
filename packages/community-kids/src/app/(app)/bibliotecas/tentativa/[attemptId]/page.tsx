import { notFound, redirect } from 'next/navigation'
import { KidsBand } from '@/components/kids/kids-band'
import { getSession } from '@/server/session'
import { AttemptPlayer } from './attempt-player'

export const dynamic = 'force-dynamic'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Player de uma tentativa (P1-11): construir, conferir, jogar e fechar. */
export default async function TentativaPage({
  params,
}: {
  params: Promise<{ attemptId: string }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { attemptId } = await params
  if (!UUID.test(attemptId)) notFound()
  return (
    <KidsBand tone="creme">
      <AttemptPlayer attemptId={attemptId} />
    </KidsBand>
  )
}
