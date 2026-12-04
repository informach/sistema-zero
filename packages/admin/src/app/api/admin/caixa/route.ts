import { NextResponse } from 'next/server'
import { getEnv } from '@/lib/env'
import { canWriteRole, isAdminRole, isProfessorRole } from '@/lib/types'
import { type CaixaResponse, loadCaixa } from '@/server/caixa'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

const HEADERS = { 'cache-control': 'private, no-store' }

/**
 * A Caixa única da equipe: `?publico=kids|adult` filtra a comunidade nas fontes (sem ele, as
 * duas); `?resumo=1` devolve só as contagens por fila, para o chip do menu.
 * Cada leitura passa pelas fontes autorizadas: papel e afastamento de caso podem mudar sem
 * mudar o UUID da pessoa. O chip já deduplica e limita as leituras no navegador; guardar dados
 * aqui permitiria responder sem o Gateway e o Helpdesk revalidarem a autorização atual.
 */
export async function GET(request: Request) {
  const session = await getSession()
  if (!session || !isAdminRole(session.role) || session.status !== 'active')
    return NextResponse.json(
      { error: { code: 'FORBIDDEN', message: 'Sem acesso.' } },
      { status: 403, headers: HEADERS },
    )
  const search = new URL(request.url).searchParams
  const publico = search.get('publico')
  const audience = publico === 'kids' || publico === 'adult' ? publico : null
  const canReadProtected = canWriteRole(session.role)
  const summaryOnly = search.get('resumo') === '1'
  const caixa: CaixaResponse = await loadCaixa({
    audience,
    canReadProtected,
    helpdeskAppUrl: getEnv().HELPDESK_APP_URL ?? null,
    now: new Date(),
    countOnly: summaryOnly,
    teachingOnly: isProfessorRole(session.role),
  })
  if (summaryOnly) {
    const body = {
      total: caixa.total,
      totalPartial: caixa.totalPartial,
      queues: caixa.queues.map(({ key, label, count, partial }) => ({
        key,
        label,
        count,
        partial,
      })),
      generatedAt: caixa.generatedAt,
    }
    return NextResponse.json(body, { headers: HEADERS })
  }
  return NextResponse.json(caixa, { headers: HEADERS })
}
