import { listMetricsExclusions, markMetricsExclusion } from '@/server/business-metrics'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'

/** Contas de teste (melhoria do admin, Lote 12): a lista e marcar uma conta. */
export async function GET() {
  const result = forwardUpstream(await listMetricsExclusions())
  result.headers.set('cache-control', 'private, no-store')
  return result
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await markMetricsExclusion(body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
