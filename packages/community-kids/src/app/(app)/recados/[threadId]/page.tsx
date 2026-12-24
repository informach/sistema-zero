import { redirect } from 'next/navigation'
import { bandVisual } from '@/lib/band-visual'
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
  return (
    <RecadoThreadClient
      threadId={threadId}
      viewerId={session.id}
      voiceEnabled={voiceEnabled}
      visual={bandVisual(platform.presentationBand)}
    />
  )
}
