import { forwardUpstream } from '@/server/forward'
import { getSkillsCoverage } from '@/server/members'

/**
 * Cobertura do Mapa de habilidades (Famílias e Escolas, lote 6; staff+ na borda). A pasta não se
 * chama `coverage`: o `.gitignore` da raiz ignora toda pasta com esse nome.
 */
export async function GET(req: Request) {
  const audience = new URL(req.url).searchParams.get('audience') === 'adult' ? 'adult' : 'kids'
  return forwardUpstream(await getSkillsCoverage(audience))
}
