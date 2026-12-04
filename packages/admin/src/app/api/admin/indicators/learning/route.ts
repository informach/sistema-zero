import { businessWindow } from '@/lib/business-window'
import { forwardUpstream } from '@/server/forward'
import { getLearningIndicators } from '@/server/learning-indicators'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/** Indicadores de aprendizagem (Lote 13): só números agregados, com o piso de 10 pessoas. */
export async function GET(request: Request) {
  const window = businessWindow(new URL(request.url).searchParams, new Date(), 366)
  // O professor (Lote 16) não lê a lista das contas de teste, e o Members ignora a lista na
  // leitura dele (comparar leituras com e sem uma conta diria o que ela fez).
  const session = await getSession()
  const result = forwardUpstream(
    await getLearningIndicators(window, session?.role === 'professor' ? { ids: [] } : undefined),
  )
  result.headers.set('cache-control', 'private, no-store')
  return result
}
