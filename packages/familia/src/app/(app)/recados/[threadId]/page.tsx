import { RecadoThreadClient } from '@/components/familia/recados/recado-thread-client'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/** Uma conversa da pessoa com a equipe (a lista fica no layout de `/recados`). */
export default async function RecadoThreadPage({
  params,
}: {
  params: Promise<{ threadId: string }>
}) {
  const session = await getSession()
  const { threadId } = await params
  return <RecadoThreadClient key={threadId} threadId={threadId} viewerId={session?.id ?? null} />
}
