import type { CampaignConversion } from '@sistemazero/core/business-metrics'
import { campaignConversionInputSchema } from '@sistemazero/core/business-metrics'
import { sql } from 'drizzle-orm'
import type { Database } from '../db/client'
import { json, jsonError } from '../lib/http'
import { safeEqual } from '../lib/safe-equal'
import { cohortSql } from './reports'

/**
 * Visitas e compras por origem para os Indicadores do admin (melhoria do admin, Lote 12). A mesma
 * régua do painel do funil: sessões que começaram no período (produção) e compras do lead ligado à
 * sessão em até 7 dias. As compras dos e-mails de teste não contam.
 */
export async function campaignConversion(
  db: Database,
  input: { from: Date; to: Date; excludeEmails: readonly string[] },
): Promise<CampaignConversion> {
  const cohort = cohortSql({ from: input.from, to: input.to, environment: 'production' })
  const real = input.excludeEmails.length
    ? sql`and (l.email is null or lower(l.email) not in (${sql.join(
        input.excludeEmails.map((email) => sql`${email}`),
        sql`, `,
      )}))`
    : sql``
  const paid = sql`select a.session_id from funil.analytics_lead_links a
    join funil.leads l on l.id = a.lead_id
    join cohort s2 on s2.id = a.session_id
    where l.paid_at between s2.started_at and s2.started_at + interval '7 days' ${real}`
  const rows = [
    ...(await db.execute<{
      source: string | null
      campaign: string | null
      sessions: number
      paid: number
    }>(sql`
      with cohort as (${cohort}), paid as (${paid})
      select s.attribution->>'utmSource' as source, s.attribution->>'utmCampaign' as campaign,
        count(*)::int as sessions,
        count(*) filter (where exists (select 1 from paid p where p.session_id = s.id))::int as paid
      from cohort s
      group by 1, 2 order by sessions desc limit 100`)),
  ]
  const campaigns = rows.map((row) => ({
    source: row.source === null ? null : String(row.source),
    campaign: row.campaign === null ? null : String(row.campaign),
    sessions: Number(row.sessions),
    paid: Number(row.paid),
  }))
  // O total é do período inteiro (não só das 100 origens com mais visitas).
  const [totals] = [
    ...(await db.execute<{ sessions: number; paid: number }>(sql`
      with cohort as (${cohort}), paid as (${paid})
      select count(*)::int as sessions,
        count(*) filter (where exists (select 1 from paid p where p.session_id = s.id))::int as paid
      from cohort s`)),
  ]
  const summary = { sessions: Number(totals?.sessions ?? 0), paid: Number(totals?.paid ?? 0) }
  return {
    window: { from: input.from.toISOString(), to: input.to.toISOString() },
    available: summary.sessions > 0,
    summary,
    campaigns,
  }
}

/** A rota interna (o gateway injeta o token e só libera a assinatura do BFF do admin). */
export async function handleCampaignConversion(
  request: Request,
  deps: {
    internalToken: string
    report: (input: {
      from: Date
      to: Date
      excludeEmails: readonly string[]
    }) => Promise<CampaignConversion>
  },
) {
  const token = request.headers.get('x-internal-token')
  if (!deps.internalToken || !token || !safeEqual(token, deps.internalToken))
    return jsonError('Não autorizado.', 401, 'UNAUTHORIZED')
  const text = await request.text()
  if (text.length > 64_000) return jsonError('Pedido muito grande.', 413, 'PAYLOAD_TOO_LARGE')
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return jsonError('Pedido inválido.', 400, 'BAD_REQUEST')
  }
  const parsed = campaignConversionInputSchema.safeParse(body)
  if (!parsed.success) return jsonError('Período inválido.', 400, 'BAD_REQUEST')
  const from = new Date(parsed.data.from)
  const to = new Date(parsed.data.to)
  if (from >= to || to.getTime() - from.getTime() > 92 * 86_400_000)
    return jsonError('O período vai até 92 dias.', 400, 'BAD_REQUEST')
  try {
    const response = json(await deps.report({ from, to, excludeEmails: parsed.data.excludeEmails }))
    response.headers.set('cache-control', 'no-store')
    return response
  } catch {
    return jsonError('Medição indisponível.', 503, 'REPORT_UNAVAILABLE')
  }
}
