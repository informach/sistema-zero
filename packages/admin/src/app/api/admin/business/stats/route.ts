import { businessWindow } from '@/lib/business-window'
import { getBusinessReport } from '@/server/business-metrics'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'

/** A leitura de negócio (Lote 12): planos, coortes, saídas, cobranças e o avulso que vira plano. */
export async function GET(request: Request) {
  const window = businessWindow(new URL(request.url).searchParams, new Date(), 366)
  const result = forwardUpstream(await getBusinessReport(window))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
