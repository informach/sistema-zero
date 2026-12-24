import { redirect } from 'next/navigation'
import { ExploradorPedidosDoMural } from '@/components/kids/explorador/mural-mostrar'
import { KidsBand } from '@/components/kids/kids-band'
import { bandVisual } from '@/lib/band-visual'
import { convivioDoMural } from '@/server/convivio'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/** "Meus pedidos" do Mural (Explorador, 24/12/2026). As outras faixas publicam sem pedido. */
export default async function PedidosDoMuralPage() {
  const [session, platform] = await Promise.all([getSession(), getKidsPlatformContext()])
  if (!session) redirect('/login')
  if (bandVisual(platform.presentationBand) !== 'explorador') redirect('/mural-dos-criadores')
  const { pedidos, comAEquipe, fonte, autor } = await convivioDoMural(session, {})
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
      <ExploradorPedidosDoMural
        viewerId={session.id}
        fonte={fonte}
        autor={autor}
        pedidosIniciais={pedidos}
        comAEquipe={comAEquipe}
      />
    </KidsBand>
  )
}
