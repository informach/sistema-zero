import { notFound, redirect } from 'next/navigation'
import { KidsBackButton } from '@/components/kids/back-button'
import { KidsBand } from '@/components/kids/kids-band'
import { activityOrigin } from '@/lib/activity-return'
import { resolveCourseBack } from '@/lib/course-return'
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
  searchParams: Promise<{ de?: string }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { attemptId } = await params
  if (!UUID.test(attemptId)) notFound()
  const { de } = await searchParams
  const origin = activityOrigin(de)
  const back = origin ? resolveCourseBack(origin) : null
  return (
    <KidsBand tone="creme">
      {back ? (
        <KidsBackButton href={back.href} label={back.label} showLabel className="mb-4" />
      ) : null}
      <AttemptPlayer attemptId={attemptId} from={origin} viewerId={session.id} />
    </KidsBand>
  )
}
