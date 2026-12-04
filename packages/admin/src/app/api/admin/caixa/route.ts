import { NextResponse } from 'next/server'
import { getEnv } from '@/lib/env'
import { canWriteRole, isAdminRole, isProfessorRole } from '@/lib/types'
import { type CaixaResponse, loadCaixa } from '@/server/caixa'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

const HEADERS = { 'cache-control': 'private, no-store' }

/**
 * A contagem do menu é a mesma Caixa, guardada por 30 segundos por pessoa e público: o chip da
 * coluna recarrega a cada 15 segundos em cada aba aberta, e a Caixa lê sete fontes. Por pessoa
 * porque quem foi afastado de um caso protegido não pode nem contá-lo. A lista inteira (sem
 * `resumo`) nunca vem do cache.
 */
const SUMMARY_TTL_MS = 30_000
const summaries = new Map<string, { at: number; body: unknown }>()

/**
 * A Caixa única da equipe: `?publico=kids|adult` filtra a comunidade nas fontes (sem ele, as
 * duas); `?resumo=1` devolve só as contagens por fila, para o chip do menu.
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
  const cacheKey = `${session.id}:${audience ?? 'tudo'}`
  // `fresco=1`: depois de uma ação na fila, o chip pede a contagem nova sem esperar o cache.
  if (summaryOnly && search.get('fresco') !== '1') {
    const cached = summaries.get(cacheKey)
    if (cached && Date.now() - cached.at < SUMMARY_TTL_MS)
      return NextResponse.json(cached.body, { headers: HEADERS })
  }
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
    if (summaries.size > 200) summaries.clear()
    summaries.set(cacheKey, { at: Date.now(), body })
    return NextResponse.json(body, { headers: HEADERS })
  }
  return NextResponse.json(caixa, { headers: HEADERS })
}
