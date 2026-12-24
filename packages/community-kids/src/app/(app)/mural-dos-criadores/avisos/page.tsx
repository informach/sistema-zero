import { redirect } from 'next/navigation'
import { ExploradorAvisos } from '@/components/kids/explorador/convivio-avisos'
import { KidsBand } from '@/components/kids/kids-band'
import { bandVisual } from '@/lib/band-visual'
import { messageVoiceFor } from '@/server/message-voice'
import { pedidosDoMural } from '@/server/mural-pedidos'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/** "Avisos da equipe" (Explorador, 24/12/2026). Nas outras faixas eles abrem na janela do Mural. */
export default async function AvisosDoMuralPage() {
  const [session, platform] = await Promise.all([getSession(), getKidsPlatformContext()])
  if (!session) redirect('/login')
  if (bandVisual(platform.presentationBand) !== 'explorador') redirect('/mural-dos-criadores')
  const [voz, pedidos] = await Promise.all([messageVoiceFor(session), pedidosDoMural()])
  // O jogo publicado sabe de qual projeto do Estúdio ele veio pelo pedido que o levou ao Mural. O
  // projeto de uma aula ou oficina mora lá dentro: sem o "Mudar o jogo".
  const projetos = Object.fromEntries(
    (pedidos ?? []).flatMap((pedido) =>
      pedido.playId && !/^sz_(aula|oficina)_/.test(pedido.projetoId)
        ? [[pedido.playId, pedido.projetoId] as const]
        : [],
    ),
  )
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
      <ExploradorAvisos viewerId={session.id} voz={voz} projetos={projetos} />
    </KidsBand>
  )
}
