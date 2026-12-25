import { redirect } from 'next/navigation'
import { KidsBand } from '@/components/kids/kids-band'
import { PedidosDoMural } from '@/components/kids/mural/pedidos'
import { bandVisual, jeitoPequeno } from '@/lib/band-visual'
import { convivioDoMural } from '@/server/convivio'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/** "Meus pedidos" da Faísca e do Explorador. Nas outras faixas eles aparecem inteiros no Mural. */
export default async function PedidosDoMuralPage() {
  const [session, platform] = await Promise.all([getSession(), getKidsPlatformContext()])
  if (!session) redirect('/login')
  if (!jeitoPequeno(bandVisual(platform.presentationBand))) redirect('/mural-dos-criadores')
  const { pedidos, comAEquipe, fonte, autor } = await convivioDoMural(session, {})
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <PedidosDoMural
        viewerId={session.id}
        fonte={fonte}
        autor={autor}
        pedidosIniciais={pedidos}
        comAEquipe={comAEquipe}
      />
    </KidsBand>
  )
}
