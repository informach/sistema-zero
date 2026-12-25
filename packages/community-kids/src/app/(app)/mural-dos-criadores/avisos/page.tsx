import { redirect } from 'next/navigation'
import { KidsBand } from '@/components/kids/kids-band'
import { PaginaDosAvisos } from '@/components/kids/mural/avisos'
import { lugarDaAtividade } from '@/components/kids/mural/enderecos'
import { bandVisual, jeitoPequeno } from '@/lib/band-visual'
import { messageVoiceFor } from '@/server/message-voice'
import { pedidosDoMural } from '@/server/mural-pedidos'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/** "Avisos da equipe" da Faísca e do Explorador. Nas outras faixas eles abrem na janela do Mural. */
export default async function AvisosDoMuralPage() {
  const [session, platform] = await Promise.all([getSession(), getKidsPlatformContext()])
  if (!session) redirect('/login')
  if (!jeitoPequeno(bandVisual(platform.presentationBand))) redirect('/mural-dos-criadores')
  const [voz, pedidos] = await Promise.all([messageVoiceFor(session), pedidosDoMural()])
  // O jogo publicado sabe de qual projeto do Estúdio ele veio pelo pedido que o levou ao Mural. O
  // projeto de uma aula ou oficina mora lá dentro: sem o "Mudar o jogo".
  const projetos = Object.fromEntries(
    (pedidos ?? []).flatMap((pedido) =>
      pedido.playId && !lugarDaAtividade(pedido.projetoId)
        ? [[pedido.playId, pedido.projetoId] as const]
        : [],
    ),
  )
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <PaginaDosAvisos viewerId={session.id} voz={voz} projetos={projetos} />
    </KidsBand>
  )
}
