import { isAgeBand } from '@sistemazero/core/age-bands'
import { NextResponse } from 'next/server'
import type { ScoreboardPage, ScoreboardRow } from '@/lib/band-scoreboard'
import { parseLimit, parseOffset } from '@/lib/list-params'
import { normalizeUpstreamError } from '@/lib/upstream'
import { resolveIdentities } from '@/server/identities'
import { getBandScoreboard } from '@/server/members'

export const dynamic = 'force-dynamic'

/**
 * Trilhas por faixa (U4): o placar de uma faixa ("XP e liga"). O members manda a posição pela régua
 * do ranking das crianças e quem está fora; aqui só entram o nome da criança e o de quem responde
 * (`resolveIdentities`, em melhor esforço, como o ranking de sempre). A borda recusa quem não é da
 * equipe (o professor também).
 */
export async function GET(req: Request) {
  const url = new URL(req.url)
  const band = url.searchParams.get('band')
  const periodParam = url.searchParams.get('period')
  if (
    !isAgeBand(band) ||
    (periodParam !== null && periodParam !== 'month' && periodParam !== 'week')
  )
    return NextResponse.json(
      { error: { code: 'INVALID_INPUT', message: 'Escolha uma faixa e o mês ou a semana.' } },
      { status: 400 },
    )
  const result = await getBandScoreboard({
    band,
    period: periodParam === 'week' ? 'week' : 'month',
    limit: parseLimit(url.searchParams.get('limit'), 100) || 50,
    offset: parseOffset(url.searchParams.get('offset')) ?? 0,
  })
  if (result.status !== 200 || !result.body || !Array.isArray(result.body.items))
    return NextResponse.json(normalizeUpstreamError(result.body), {
      status: result.status === 200 ? 502 : result.status,
    })
  const page = result.body
  const identityOf = await resolveIdentities(
    page.items.map((item) => ({ userId: item.profileId, accountId: item.accountId })),
  )
  const items = page.items.map((item): ScoreboardRow => {
    const identity = identityOf({ userId: item.profileId, accountId: item.accountId })
    return {
      ...item,
      name: identity.childName,
      accountName: identity.accountName,
      href: `/admin/membros/${encodeURIComponent(item.accountId)}?learner=${encodeURIComponent(item.profileId)}&aba=trilhas`,
    }
  })
  const response = NextResponse.json({ ...page, items } satisfies ScoreboardPage, { status: 200 })
  response.headers.set('cache-control', 'private, no-store')
  return response
}
