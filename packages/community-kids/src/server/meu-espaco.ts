import 'server-only'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { desde } from '@sistemazero/member-shell/components/kids'
import { redirect } from 'next/navigation'
import { getKidsPlatformContext } from './platform-context'
import { getSession } from './session'

/**
 * Quem abre uma página de dentro do Meu espaço. Na Faísca tudo cabe na página principal, e o diário
 * só existe do Inventor em diante: antes de `primeira`, o endereço leva de volta para ela.
 */
export async function exigirMeuEspaco(primeira: AgeBand = 'explorador') {
  const [session, platform] = await Promise.all([getSession(), getKidsPlatformContext()])
  if (!session) redirect('/login')
  if (!session.activeProfile) redirect('/perfis')
  const faixa = platform.presentationBand ?? 'construtor'
  if (!desde(faixa, primeira)) redirect('/perfil')
  return { session, faixa }
}
