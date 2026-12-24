import 'server-only'
import { redirect } from 'next/navigation'
import { bandVisual } from '@/lib/band-visual'
import { getKidsPlatformContext } from './platform-context'
import { getSession } from './session'

/**
 * As telas de dentro do Meu espaço existem só no Explorador (proposta de 24/12/2026): nas outras
 * faixas o mesmo conteúdo continua na página inteira, então o endereço leva para ela.
 */
export async function exigirExplorador(destino: string) {
  const [session, platform] = await Promise.all([getSession(), getKidsPlatformContext()])
  if (!session) redirect('/login')
  if (!session.activeProfile) redirect('/perfis')
  if (bandVisual(platform.presentationBand) !== 'explorador') redirect(destino)
  return session
}
