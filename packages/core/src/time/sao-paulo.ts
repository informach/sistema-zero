import { addUtcCalendarMonths } from './calendar-months'

const SAO_PAULO_DATE_FORMAT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Dia civil corrente em São Paulo, no formato lexicograficamente ordenável `YYYY-MM-DD`. */
export function saoPauloDayKey(now: Date = new Date()): string {
  let year = ''
  let month = ''
  let day = ''

  for (const part of SAO_PAULO_DATE_FORMAT.formatToParts(now)) {
    if (part.type === 'year') year = part.value
    if (part.type === 'month') month = part.value
    if (part.type === 'day') day = part.value
  }

  return `${year}-${month}-${day}`
}

const SAO_PAULO_DATE_TIME_FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

/** O relógio de parede de São Paulo naquele instante, lido como se fosse UTC (em ms). */
function saoPauloWallClock(instant: number): number {
  const parts = SAO_PAULO_DATE_TIME_FORMAT.formatToParts(instant)
  const get = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((part) => part.type === type)?.value ?? ''
  return Date.parse(
    `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}:${get('second')}Z`,
  )
}

/**
 * 00:00 de São Paulo do dia `AAAA-MM-DD`, pela base de fusos do runtime (molde do
 * `referrals/campaign-schedule.ts`), sem depender do fuso de quem roda. Dia que não é data de
 * verdade (31/02, formato errado) LANÇA `RangeError`.
 */
export function saoPauloMidnight(dayKey: string): Date {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(dayKey)
    ? Date.parse(`${dayKey}T00:00:00.000Z`)
    : Number.NaN
  if (!Number.isFinite(day) || new Date(day).toISOString().slice(0, 10) !== dayKey)
    throw new RangeError(`Dia inválido: ${dayKey}`)
  let instant = day
  for (let attempt = 0; attempt < 3; attempt++) {
    const local = saoPauloWallClock(instant)
    if (local === day) return new Date(instant)
    instant += day - local
  }
  throw new RangeError(`Não foi possível achar a meia-noite de São Paulo de ${dayKey}.`)
}

/** Primeiro instante do dia civil, inclusive quando o horário de verão suprimiu 00:00. */
export function saoPauloDayStart(dayKey: string): Date {
  // Valida também as datas que Date normalizaria. O caminho usual encontra 00:00 diretamente.
  try {
    return saoPauloMidnight(dayKey)
  } catch (error) {
    const nominal = Date.parse(`${dayKey}T00:00:00.000Z`)
    if (
      !(error instanceof RangeError) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(dayKey) ||
      !Number.isFinite(nominal) ||
      new Date(nominal).toISOString().slice(0, 10) !== dayKey
    )
      throw error
    // Em São Paulo o início está nessa janela. Busca o limite civil, sem fixar o UTC-3
    // nem inventar uma meia-noite que não existiu na base histórica de fusos.
    let lower = nominal - 86_400_000
    let upper = nominal + 86_400_000
    while (lower < upper) {
      const middle = lower + Math.floor((upper - lower) / 2)
      if (saoPauloDayKey(new Date(middle)) < dayKey) lower = middle + 1
      else upper = middle
    }
    const result = new Date(lower)
    if (saoPauloDayKey(result) !== dayKey) throw error
    return result
  }
}

/** Calendar months in the contractual zone, preserving wall time and milliseconds. */
export function addSaoPauloCalendarMonths(instant: Date, months: number): Date {
  if (!Number.isFinite(instant.getTime()) || !Number.isSafeInteger(months) || months < 0)
    throw new RangeError('Instante ou quantidade de meses inválidos.')
  if (months === 0) return new Date(instant.getTime())
  const milliseconds = instant.getUTCMilliseconds(),
    local = new Date(saoPauloWallClock(instant.getTime()) + milliseconds),
    target = addUtcCalendarMonths(local, months).getTime()
  if (!Number.isFinite(target)) throw new RangeError('Período fora do calendário suportado.')
  let candidate = target
  for (let attempt = 0; attempt < 4; attempt++) {
    const wall = saoPauloWallClock(candidate) + (((candidate % 1000) + 1000) % 1000)
    if (wall === target) return new Date(candidate)
    candidate += target - wall
  }
  throw new RangeError('Horário contratual inexistente no calendário de São Paulo.')
}

/** End of the current civil day, for facts that can change at a birthday. */
export function saoPauloNextMidnight(now: Date): Date {
  const tomorrow = new Date(`${saoPauloDayKey(now)}T00:00:00Z`)
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
  return saoPauloMidnight(tomorrow.toISOString().slice(0, 10))
}
