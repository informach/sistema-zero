/**
 * MP-56: o ORÁCULO dos intervalos de direito, escrito à parte da implementação do Core
 * (`hosting-policy.ts` e `hosted-play.ts`). Não importa nada dela: o calendário, a união das
 * fontes e os estados são refeitos aqui pela definição do contrato confirmado pela dona.
 *
 * - Multiplayer vale enquanto alguma fonte com o benefício cobre o instante (fim exclusivo).
 * - O jogo individual vale até T + 12 meses de calendário, sendo T o fim da cobertura.
 * - Meses de calendário em UTC: mesmo dia e hora; no mês mais curto, o último dia (31/01 + 1 mês =
 *   28/02 ou 29/02).
 * - Sem fonte que já acabou e sem cobertura agora, não existe T (`ambiguous`).
 * - A resposta vale no máximo 15 s e nunca passa da próxima borda conhecida.
 */

export interface OracleInterval {
  start: number
  /** `null` = sem fim. */
  end: number | null
  single: boolean
  multi: boolean
}

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
function leap(year: number) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}
function daysIn(year: number, month0: number) {
  return month0 === 1 && leap(year) ? 29 : MONTH_DAYS[month0]!
}

/** Soma meses de calendário pela definição (partes da data em UTC, dia limitado ao mês). */
export function oracleAddMonths(ms: number, months: number): number {
  const iso = new Date(ms).toISOString() // AAAA-MM-DDTHH:mm:ss.sssZ
  const year = Number(iso.slice(0, 4))
  const month0 = Number(iso.slice(5, 7)) - 1
  const day = Number(iso.slice(8, 10))
  const timeOfDay = ms - Date.parse(`${iso.slice(0, 10)}T00:00:00.000Z`)
  const total = year * 12 + month0 + months
  const targetYear = Math.floor(total / 12)
  const targetMonth0 = total - targetYear * 12
  const targetDay = Math.min(day, daysIn(targetYear, targetMonth0))
  const pad = (value: number, size: number) => String(value).padStart(size, '0')
  return (
    Date.parse(
      `${pad(targetYear, 4)}-${pad(targetMonth0 + 1, 2)}-${pad(targetDay, 2)}T00:00:00.000Z`,
    ) + timeOfDay
  )
}

const INF = Number.POSITIVE_INFINITY

/** O instante está coberto por algum intervalo `[start, end)`. */
function covers(spans: readonly { start: number; end: number }[], at: number) {
  return spans.some((span) => span.start <= at && at < span.end)
}

/**
 * O fim do trecho sem buraco que contém `at` (as fontes que se encostam continuam o trecho).
 * Anda de fim em fim enquanto alguma fonte começa até o fim atual e vai além dele.
 */
function reachFrom(spans: readonly { start: number; end: number }[], at: number): number {
  let end = at
  for (;;) {
    let next = end
    for (const span of spans) if (span.start <= end && span.end > next) next = span.end
    if (next === end) return end
    end = next
  }
}

export interface OracleDecision {
  allowed: boolean
  reason: 'ACCESS_ENDED' | 'HOSTING_UNAVAILABLE' | null
  effectiveEnd: number | null
  singlePlayerEnd: number | null
}

export interface OracleRights {
  individual: OracleDecision
  multiplayer: OracleDecision
  recheckAt: number
}

const LEASE_MS = 15_000

export function oracleRights(intervals: readonly OracleInterval[], now: number): OracleRights {
  const multi = intervals.filter((i) => i.multi).map((i) => ({ start: i.start, end: i.end ?? INF }))
  const single = intervals
    .filter((i) => i.single)
    .map((i) => ({ start: i.start, end: i.end === null ? INF : oracleAddMonths(i.end, 12) }))
  function state(spans: { start: number; end: number }[]) {
    if (covers(spans, now)) return { current: true, end: reachFrom(spans, now) }
    // Sem cobertura agora: o último fim que já passou (o de um trecho inteiro antes de agora).
    const ended = spans.filter((span) => span.end <= now).map((span) => span.end)
    return ended.length ? { current: false, end: Math.max(...ended) } : null
  }
  const singleState = state(single)
  const singlePlayerEnd = singleState ? finite(singleState.end) : null
  function decision(spans: { start: number; end: number }[]): OracleDecision {
    const s = state(spans)
    return {
      allowed: Boolean(s?.current),
      reason: s?.current ? null : s ? 'ACCESS_ENDED' : 'HOSTING_UNAVAILABLE',
      effectiveEnd: s ? finite(s.end) : null,
      singlePlayerEnd,
    }
  }
  // As bordas futuras: começo e fim de cada trecho (da união de cada lado) depois de agora.
  const boundaries: number[] = []
  for (const spans of [single, multi])
    for (const span of spans) {
      if (span.start > now && !covers(spans, span.start - 1) && Number.isFinite(span.start))
        boundaries.push(span.start)
      const reach = reachFrom(spans, span.start)
      if (reach > now && Number.isFinite(reach)) boundaries.push(reach)
    }
  return {
    individual: decision(single),
    multiplayer: decision(multi),
    recheckAt: Math.min(now + LEASE_MS, ...boundaries),
  }
}

function finite(value: number) {
  return Number.isFinite(value) ? value : null
}

export type OracleHostedState = 'covered' | 'tail' | 'dormant' | 'ambiguous'

/** O estado do jogo individual hospedado (MP-26): cada fonte vale para o jogo individual. */
export function oracleHostedPlay(
  intervals: readonly { start: number; end: number | null }[],
  now: number,
): {
  state: OracleHostedState
  rightsEnd: number | null
  singlePlayerEnd: number | null
  recheckAt: number
} {
  const all = intervals.map((i) => ({ ...i, single: true, multi: true }))
  const rights = oracleRights(all, now)
  if (rights.multiplayer.allowed)
    return {
      state: 'covered',
      rightsEnd: rights.multiplayer.effectiveEnd,
      singlePlayerEnd: rights.individual.singlePlayerEnd,
      recheckAt: rights.recheckAt,
    }
  if (rights.multiplayer.reason !== 'ACCESS_ENDED')
    return {
      state: 'ambiguous',
      rightsEnd: null,
      singlePlayerEnd: null,
      recheckAt: rights.recheckAt,
    }
  return {
    state: rights.individual.allowed ? 'tail' : 'dormant',
    rightsEnd: rights.multiplayer.effectiveEnd,
    singlePlayerEnd: rights.individual.singlePlayerEnd,
    recheckAt: rights.recheckAt,
  }
}
