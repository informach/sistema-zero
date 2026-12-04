import { businessWindow } from '@/lib/business-window'
import { forwardUpstream } from '@/server/forward'
import { getLearningIndicators } from '@/server/learning-indicators'

export const dynamic = 'force-dynamic'

/** Indicadores de aprendizagem (Lote 13): só números agregados, com o piso de 10 pessoas. */
export async function GET(request: Request) {
  const window = businessWindow(new URL(request.url).searchParams, new Date(), 366)
  const result = forwardUpstream(await getLearningIndicators(window))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
