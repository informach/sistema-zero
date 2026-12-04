import { forwardUpstream } from '@/server/forward'
import { listTeamCandidates } from '@/server/team'

export const dynamic = 'force-dynamic'

/** As contas ativas da equipe no Auth, para escolher quem entra no cadastro das filas. */
export async function GET() {
  const result = forwardUpstream(await listTeamCandidates())
  result.headers.set('cache-control', 'private, no-store')
  return result
}
