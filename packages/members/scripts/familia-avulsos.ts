/** Corte da Comunidade adulta. Por padrão só lê e imprime totais, sem dados pessoais.
 * Executar antes de projetar os direitos V1. Ver o roteiro de promoção da Família.
 */
import { createHash } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { isAbsolute } from 'node:path'
import { isCourseGift } from '@sistemazero/core/course/standalone'
import postgres from 'postgres'
import { computeFixedExpiry, paidCourseExpiry } from '../src/domain/entitlement/purchase-expiry'

type Row = {
  id: string
  version: number
  buyer: string
  payment: string
  slug: string
  offer: string
  granted: Date
  expiry: Date | null
  verified: boolean
  ownerMatches: boolean
  terms: string | null
  charged: boolean
  paidCents: string | null
  projected: boolean
  policy: { mode?: string; durationValue?: number; durationUnit?: string } | null
  starts: string | null
  child: boolean
  available: boolean
}

function classify(row: Row, now: Date) {
  if (row.child || isCourseGift(row.offer)) return { action: 'fora' } as const
  const start = row.starts === null ? row.granted : new Date(row.starts)
  if (!Number.isFinite(start.getTime()) || start < row.granted)
    return { action: 'revisar' } as const

  // Depois dos seis meses, uma matrícula inativa já é histórica. Uma interrupção
  // anterior exige conferir quando terminava a oferta original.
  if (!row.available && paidCourseExpiry(start, null) <= now)
    return { action: 'encerrada' } as const

  // A oferta atual não prova o contrato vendido. Antes de encurtar uma matrícula,
  // confrontar a conta, o preço liquidado e a versão dos termos da compra original.
  if (!row.verified || !row.policy || !row.ownerMatches || !row.terms?.trim() || !row.charged)
    return { action: 'revisar' } as const
  if (row.expiry && row.expiry <= start) return { action: 'revisar' } as const
  let promised: Date | null = null
  const policy = row.policy
  if (policy.mode === 'fixed') {
    const { durationValue: n, durationUnit: unit } = policy
    if (
      !n ||
      !Number.isSafeInteger(n) ||
      n < 1 ||
      n > 100000 ||
      (unit !== 'days' && unit !== 'months')
    )
      return { action: 'revisar' } as const
    promised = computeFixedExpiry(start, n, unit)
  } else if (policy.mode !== 'lifetime') return { action: 'revisar' } as const

  const limit = paidCourseExpiry(start, promised)
  // Nunca reativar automaticamente uma compra suspensa, revogada ou vencida.
  if (!row.available) {
    if (limit <= now) return { action: 'encerrada' } as const
    return { action: 'revisar' } as const
  }
  // Só o prazo contratado ou o teto já aplicado são esperados. Um terceiro prazo
  // pode indicar ajuste manual. Não substituir nem prolongar uma vigência diferente.
  if (row.expiry?.getTime() === limit.getTime()) return { action: 'manter' } as const
  if (row.expiry?.getTime() !== promised?.getTime() || row.projected || row.version !== 0)
    return { action: 'revisar' } as const
  return { action: 'limitar', limit } as const
}

export async function reconcileCourses(
  sql: postgres.Sql,
  environment: string,
  approved?: string,
  receipt?: string,
) {
  return sql.begin(
    approved ? 'isolation level serializable' : 'isolation level repeatable read read only',
    async (tx) => {
      await tx`set local lock_timeout = '3s'`
      await tx`set local statement_timeout = '30s'`
      const [schema] =
        await tx`select now() as instant, to_regclass('members.access_grant_sources') is not null as ready`
      if (!schema || !(schema.instant instanceof Date))
        throw new Error('Relógio do banco indisponível.')
      if (approved && !schema.ready) throw new Error('Conferir primeiro a cadeia do Members.')
      const projected = schema.ready
        ? tx`exists(select 1 from members.access_grant_sources s where s.kind='legacy' and s.id=e.id)`
        : tx`false`
      const active = tx`(e.status='active' and (e.expires_at is null or e.expires_at>now()))`
      const rows = await tx<Row[]>`
      select (${active} and e.revoked_at is null) as available, e.id, e.version, e.user_id as buyer, e.source_id as payment,
        e.course_ref as slug, e.snapshot->>'offerSlug' as offer, e.granted_at as granted,
        e.expires_at as expiry, e.snapshot->'accessPolicy' as policy,
        e.snapshot->>'accessStartsAt' as starts, ${projected} as projected,
        (c.audience='kids' and c.learner='child') as child,
        (lead.buyer_user_id=e.user_id::text) is true as "ownerMatches",
        case when jsonb_typeof(l.offer_snapshot->'termsVersion')='string'
          then l.offer_snapshot->>'termsVersion' end as terms,
        p.amount_in_cents::text as "paidCents",
        (p.currency='BRL' and l.offer_snapshot->>'currency'=p.currency
          and l.offer_snapshot->>'chargedPriceCents'=p.amount_in_cents::text) is true as charged,
        (p.status='PAID' and p.paid_at is not null and p.subscription_id is null
          and p.amount_in_cents>0 and e.revoked_at is null
          and c.status='published' and e.snapshot->>'courseRef'=e.course_ref
          and e.snapshot->>'offerId'=e.offer_id::text and e.snapshot->>'productId'=e.product_id::text
          and e.snapshot->>'offerSlug'=o.slug and o.pricing_mode='one_time'
          and o.product_id=e.product_id and e.snapshot->>'giftAudience' is null
          and (l.offer_ref=o.slug or l.offer_ref=o.id::text)
          and (l.access_period_months is null or
            (e.snapshot#>>'{accessPolicy,durationUnit}'='months' and
             e.snapshot#>>'{accessPolicy,durationValue}'=l.access_period_months::text))
          and (l.offer_snapshot is not null and (
            l.offer_snapshot->>'offerId'=o.id::text and l.offer_snapshot->>'pricingMode'='one_time'
            and l.offer_snapshot->>'offerSlug'=o.slug
            and l.offer_snapshot->>'accessMode'=e.snapshot#>>'{accessPolicy,mode}'
            and (l.offer_snapshot->>'accessDurationValue') is not distinct from (e.snapshot#>>'{accessPolicy,durationValue}')
            and (l.offer_snapshot->>'accessDurationUnit') is not distinct from (e.snapshot#>>'{accessPolicy,durationUnit}')
          ))) as verified
      from members.entitlements e
      left join members.courses c on c.slug=e.course_ref
      left join catalog.offers o on o.id=e.offer_id
      left join payments.payments p on p.id::text=e.source_id
      left join funil.lead_payments l on l.payment_id=p.id
      left join funil.leads lead on lead.id=l.lead_id
      where (${active}
        or (p.status='PAID' and p.subscription_id is null and p.amount_in_cents>0))
        and e.product_kind='course' and e.access_type='course'
        and e.source_kind='payment' and e.subscription_id is null
        and e.source_id not like 'institution:%'
      order by e.id`
      const [missing] = await tx`
      select count(*)::int as total from funil.lead_payments l
      join payments.payments p on p.id=l.payment_id
      join catalog.offers o on (o.slug=l.offer_ref or o.id::text=l.offer_ref)
      join catalog.products product on product.id=o.product_id
      where p.status='PAID' and p.subscription_id is null and p.amount_in_cents>0
        and o.pricing_mode='one_time' and (product.kind='course' or product.fulfillment->>'accessType'='course')
        and not exists(select 1 from members.entitlements e where e.source_kind='payment'
          and e.subscription_id is null and e.product_kind='course'
          and e.source_id=p.id::text and e.product_id=o.product_id and e.access_type='course')`
      const counts = {
        manter: 0,
        encerrada: 0,
        inativasParaRevisar: 0,
        limitar: 0,
        revisar: 0,
        fora: 0,
        semMatricula: Number(missing?.total),
        vencemNoCorte: 0,
        titularNaoConfirmado: 0,
        termosAusentes: 0,
        valorNaoConfirmado: 0,
      }
      const plan = rows.map((row) => ({ row, decision: classify(row, schema.instant) }))
      for (const { row, decision } of plan) {
        counts[decision.action]++
        if (decision.action === 'revisar') {
          if (!row.available) counts.inativasParaRevisar++
          if (!row.ownerMatches) counts.titularNaoConfirmado++
          if (!row.terms?.trim()) counts.termosAusentes++
          if (!row.charged) counts.valorNaoConfirmado++
        }
        if (decision.action === 'limitar' && decision.limit <= schema.instant)
          counts.vencemNoCorte++
      }
      const digest = createHash('sha256')
        .update(JSON.stringify({ environment, counts, plan }))
        .digest('hex')
      if (approved) {
        if (approved !== digest || counts.revisar || counts.semMatricula)
          throw new Error('Plano alterado ou com pendências. Nenhuma mudança aplicada.')
        if (!receipt || !isAbsolute(receipt))
          throw new Error(
            'Informe AVULSOS_RECEIPT_PATH absoluto em armazenamento privado e persistente.',
          )
        // Falhar antes do UPDATE se a cópia não puder ser criada. Não substituir prova anterior.
        const changes = plan.flatMap(({ row, decision }) =>
          decision.action === 'limitar'
            ? [
                {
                  id: row.id,
                  before: { version: row.version, expiresAt: row.expiry },
                  expected: { version: row.version + 1, expiresAt: decision.limit },
                },
              ]
            : [],
        )
        writeFileSync(
          receipt,
          JSON.stringify({ environment, digest, preparedAt: schema.instant, counts, changes }),
          { flag: 'wx', mode: 0o600, flush: true },
        )
        for (const { row, decision } of plan) {
          if (decision.action !== 'limitar') continue
          const changed = await tx`
          update members.entitlements set expires_at=${decision.limit.toISOString()}, updated_at=now(), version=version+1
          where id=${row.id} and version=${row.version} and status='active'
            and (expires_at is null or expires_at>${decision.limit.toISOString()})
          returning id`
          if (changed.length !== 1) throw new Error('Matrícula mudou durante o corte.')
        }
      }
      return { environment, applied: Boolean(approved), digest, ...counts }
    },
  )
}

if (import.meta.main) {
  const [target, option, approved, ...extra] = process.argv.slice(2)
  const url = new URL(process.env.DATABASE_URL ?? '')
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !target ||
    !['local', 'staging', 'production'].includes(target) ||
    (target === 'local'
      ? !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
        process.env.RAILWAY_ENVIRONMENT_NAME
      : process.env.RAILWAY_ENVIRONMENT_NAME !== target) ||
    extra.length ||
    (option !== undefined &&
      (option !== '--apply' || !approved || !/^[a-f0-9]{64}$/.test(approved)))
  )
    throw new Error(
      'Confira o ambiente e os argumentos: local|staging|production [--apply digest].',
    )
  const sql = postgres(url.toString(), { max: 1, onnotice: () => {} })
  try {
    const result = await reconcileCourses(sql, target, approved, process.env.AVULSOS_RECEIPT_PATH)
    console.log(JSON.stringify(result))
    if (result.semMatricula || result.revisar) process.exitCode = 2
  } finally {
    await sql.end()
  }
}
