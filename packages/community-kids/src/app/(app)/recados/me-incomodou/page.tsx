import { redirect } from 'next/navigation'
import { ExploradorMeIncomodou } from '@/components/kids/explorador/convivio-recados'
import { bandVisual } from '@/lib/band-visual'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * "Algo me incomodou" (Explorador, 24/12/2026): o canal que só a equipe de proteção lê. Sem o Falar:
 * a "Voz para recados" da família não vale para um relato protegido.
 */
export default async function MeIncomodouPage() {
  const [session, platform] = await Promise.all([getSession(), getKidsPlatformContext()])
  if (!session) redirect('/login')
  if (bandVisual(platform.presentationBand) !== 'explorador') redirect('/recados')
  return <ExploradorMeIncomodou viewerId={session.id} />
}
