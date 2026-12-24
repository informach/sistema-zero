import { redirect } from 'next/navigation'
import { ExploradorRecadoAberto } from '@/components/kids/explorador/convivio-recados'
import { bandVisual } from '@/lib/band-visual'
import { figurasDosRecados } from '@/server/convivio'
import { getAvatarReadonly, listTeacherThreadsReadonly } from '@/server/members'
import { messageVoiceFor } from '@/server/message-voice'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'
import { RecadoThreadClient } from './recado-thread-client'

export const dynamic = 'force-dynamic'

/**
 * Uma conversa com o professor. A carga + a resposta + o "marcar lido" são do CLIENT
 * (apiGet/apiSend nos shims) — evita escrita de cookie em Server Component e mantém a
 * troca de mensagens interativa. As faixas moram no client porque o cabeçalho mostra
 * o título e o tipo da conversa, que só chegam com a carga.
 */
export default async function RecadoThreadPage({
  params,
}: {
  params: Promise<{ threadId: string }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { threadId } = await params
  // Falar em vez de escrever (14/10/2026): a escolha dos pais, lida no próprio perfil da
  // criança. Só a criança fala (nunca a sessão de suporte), e só com a fala ligada no servidor.
  const [voiceEnabled, platform] = await Promise.all([
    messageVoiceFor(session),
    getKidsPlatformContext(),
  ])
  const visual = bandVisual(platform.presentationBand)
  if (visual === 'explorador') {
    // A figura do que o recado fala e o rosto da criança. Sem eles, a conversa abre do mesmo jeito.
    const [lista, avatar] = await Promise.all([
      listTeacherThreadsReadonly().catch(() => null),
      session.kids?.kind === 'student' ? getAvatarReadonly().catch(() => null) : null,
    ])
    const recado = lista?.status === 200 ? lista.body?.threads.find((t) => t.id === threadId) : null
    return (
      <ExploradorRecadoAberto
        threadId={threadId}
        viewerId={session.id}
        voz={voiceEnabled}
        figura={recado ? ((await figurasDosRecados([recado]))[threadId] ?? null) : null}
        foto={avatar?.status === 200 ? (avatar.body?.photoUrl ?? null) : null}
      />
    )
  }
  return (
    <RecadoThreadClient
      threadId={threadId}
      viewerId={session.id}
      voiceEnabled={voiceEnabled}
      visual={visual}
    />
  )
}
