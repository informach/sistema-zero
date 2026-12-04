import { listTeachingPeople } from '@/server/editorial'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'

/** Quem pode ser autor ou revisor: só nome e papel, sem dados da conta (Lote 16). */
export async function GET() {
  const result = forwardUpstream(await listTeachingPeople())
  result.headers.set('cache-control', 'private, no-store')
  return result
}
