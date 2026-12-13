import { redirect } from 'next/navigation'
import { getSession } from '@/server/session'
import { RecadosScreen } from '../recados-screen'
import { RecadoThreadClient } from './recado-thread-client'

export const dynamic = 'force-dynamic'

export default async function RecadoThreadPage({
  params,
}: {
  params: Promise<{ threadId: string }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { threadId } = await params
  return (
    <RecadosScreen selectedId={threadId}>
      <RecadoThreadClient key={threadId} threadId={threadId} viewerId={session.id} />
    </RecadosScreen>
  )
}
