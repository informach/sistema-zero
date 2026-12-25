import { redirect } from 'next/navigation'
import { KidsBand } from '@/components/kids/kids-band'
import { RecadoAberto } from '@/components/kids/recados/conversa'
import { figurasDosRecados } from '@/server/convivio'
import { listTeacherThreadsReadonly } from '@/server/members'
import { messageVoiceFor } from '@/server/message-voice'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * Uma conversa com a equipe. A leitura, a resposta e o "marcar como lido" são do navegador: aqui só
 * vem a figura do jogo de que ela fala. Sem a figura, a conversa abre do mesmo jeito.
 */
async function figuraDaConversa(threadId: string) {
  const lista = await listTeacherThreadsReadonly().catch(() => null)
  const recado = lista?.status === 200 && lista.body?.threads.find(({ id }) => id === threadId)
  return recado ? ((await figurasDosRecados([recado]))[threadId] ?? null) : null
}

export default async function RecadoPage({ params }: { params: Promise<{ threadId: string }> }) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { threadId } = await params
  const [voz, figura] = await Promise.all([messageVoiceFor(session), figuraDaConversa(threadId)])
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <RecadoAberto threadId={threadId} viewerId={session.id} voz={voz} figura={figura} />
    </KidsBand>
  )
}
