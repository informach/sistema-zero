import { redirect } from 'next/navigation'
import { ExploradorPedirAjuda } from '@/components/kids/explorador/convivio-recados'
import { bandVisual } from '@/lib/band-visual'
import { messageVoiceFor } from '@/server/message-voice'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/** "Preciso de ajuda" (Explorador, 24/12/2026). Nas outras faixas o pedido abre dentro dos Recados. */
export default async function PedirAjudaPage() {
  const [session, platform] = await Promise.all([getSession(), getKidsPlatformContext()])
  if (!session) redirect('/login')
  if (bandVisual(platform.presentationBand) !== 'explorador') redirect('/recados')
  return <ExploradorPedirAjuda viewerId={session.id} voz={await messageVoiceFor(session)} />
}
