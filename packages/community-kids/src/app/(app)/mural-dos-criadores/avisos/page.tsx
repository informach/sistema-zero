import { redirect } from 'next/navigation'
import { KidsBand } from '@/components/kids/kids-band'
import { PaginaDosAvisos } from '@/components/kids/mural/avisos'
import { lugarDaAtividade } from '@/components/kids/mural/enderecos'
import { jeitoPequeno } from '@/lib/band-visual'
import { messageVoiceFor } from '@/server/message-voice'
import { pedidosDoMural } from '@/server/mural-pedidos'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/** "Avisos da equipe": o que saiu do Mural ou do Clube, nas sete faixas. */
export default async function AvisosDoMuralPage() {
  const [session, { presentationBand }] = await Promise.all([
    getSession(),
    getKidsPlatformContext(),
  ])
  if (!session) redirect('/login')
  // A voz e o "Mudar o jogo" são até o Explorador.
  const [voz, pedidos] = jeitoPequeno(presentationBand)
    ? await Promise.all([messageVoiceFor(session), pedidosDoMural()])
    : [false, null]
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
