/**
 * As datas, os números e as frases curtas das telas do Escola (A2). Puro, no fuso de São Paulo:
 * o servidor e o navegador escrevem a mesma coisa. Sem travessão; estado sempre em texto.
 */

const TZ = 'America/Sao_Paulo'
const DAY_KEY = /^(\d{4})-(\d{2})-(\d{2})$/

const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const

function dayParts(day: string): { year: number; month: number; day: number } | null {
  const match = DAY_KEY.exec(day)
  if (!match) return null
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) }
}

/** O dia `AAAA-MM-DD` de São Paulo de um instante. */
export function saoPauloDay(at: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(at)
}

/** A hora de São Paulo (0 a 23) de um instante. */
export function saoPauloHour(at: Date): number {
  const hour = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hourCycle: 'h23' })
    .format(at)
    .slice(0, 2)
  return Number(hour)
}

/** O dia de um instante ISO ou de um `AAAA-MM-DD`. */
function dayOf(value: string): string | null {
  if (DAY_KEY.test(value)) return value
  const at = new Date(value)
  return Number.isNaN(at.getTime()) ? null : saoPauloDay(at)
}

/** "18/12/2026". */
export function formatDay(value: string | null | undefined): string {
  const day = value ? dayOf(value) : null
  const parts = day ? dayParts(day) : null
  if (!parts) return ''
  return `${String(parts.day).padStart(2, '0')}/${String(parts.month).padStart(2, '0')}/${parts.year}`
}

/** "18/12". */
export function formatShortDay(value: string | null | undefined): string {
  return formatDay(value).slice(0, 5)
}

/** "18 de dezembro de 2026". */
export function formatLongDay(value: string | null | undefined): string {
  const day = value ? dayOf(value) : null
  const parts = day ? dayParts(day) : null
  if (!parts) return ''
  return `${parts.day} de ${MONTHS[parts.month - 1]} de ${parts.year}`
}

/** "10 de março". */
export function formatDayMonth(value: string | null | undefined): string {
  const day = value ? dayOf(value) : null
  const parts = day ? dayParts(day) : null
  if (!parts) return ''
  return `${parts.day} de ${MONTHS[parts.month - 1]}`
}

/** "15:10" no fuso de São Paulo. */
export function formatTime(iso: string): string {
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return ''
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: TZ,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(at)
}

/** "Hoje, 10:42", "Ontem, 14:05" ou "25/02, 15:10". */
export function formatWhen(iso: string | null | undefined, now: Date): string {
  if (!iso) return ''
  const day = dayOf(iso)
  if (!day) return ''
  const today = saoPauloDay(now)
  const yesterday = saoPauloDay(new Date(now.getTime() - 86_400_000))
  const time = formatTime(iso)
  if (day === today) return `Hoje, ${time}`
  if (day === yesterday) return `Ontem, ${time}`
  return `${formatShortDay(day)}, ${time}`
}

/** "27/01, 14h" (o encontro), ou "27/01" sem hora. */
export function formatMeeting(iso: string): string {
  const time = formatTime(iso)
  const [hour, minute] = time.split(':')
  if (!hour) return formatShortDay(iso)
  return `${formatShortDay(iso)}, ${hour}h${minute && minute !== '00' ? minute : ''}`
}

/** O mês da cobrança (`2027-03`): "Março" no ano de referência, "Março de 2027" fora dele. */
export function formatChargeMonth(month: string, referenceYear?: number): string {
  const match = /^(\d{4})-(\d{2})$/.exec(month)
  if (!match) return month
  const name = MONTHS[Number(match[2]) - 1] ?? ''
  const label = name.charAt(0).toUpperCase() + name.slice(1)
  return referenceYear === Number(match[1]) ? label : `${label} de ${match[1]}`
}

/** Dias inteiros entre um instante e agora. */
export function daysSince(iso: string, now: Date): number {
  const at = Date.parse(iso)
  if (Number.isNaN(at)) return 0
  return Math.max(0, Math.floor((now.getTime() - at) / 86_400_000))
}

/** "1 aluno", "22 alunos". */
export function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`
}

/** "4º A, 5º A e 5º B". */
export function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} e ${names.at(-1)}`
}

/** "Bom dia", "Boa tarde" ou "Boa noite", pela hora de São Paulo. */
export function greeting(now: Date): string {
  const hour = saoPauloHour(now)
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

/** "semana de 8 a 12 de março" (segunda a sexta da semana de agora). */
export function schoolWeek(now: Date): string {
  const today = saoPauloDay(now)
  const parts = dayParts(today)
  if (!parts) return ''
  const base = new Date(Date.UTC(parts.year, parts.month - 1, parts.day))
  const weekday = base.getUTCDay() || 7
  const monday = new Date(base.getTime() - (weekday - 1) * 86_400_000)
  const friday = new Date(monday.getTime() + 4 * 86_400_000)
  const m = monday.getUTCMonth()
  const f = friday.getUTCMonth()
  return m === f
    ? `semana de ${monday.getUTCDate()} a ${friday.getUTCDate()} de ${MONTHS[f]}`
    : `semana de ${monday.getUTCDate()} de ${MONTHS[m]} a ${friday.getUTCDate()} de ${MONTHS[f]}`
}

/** A primeira letra do nome (o avatar redondo). */
export function initialOf(name: string | null | undefined): string {
  return (name?.trim().charAt(0) || '?').toLocaleUpperCase('pt-BR')
}

/** O primeiro nome ("Paula Ribeiro" vira "Paula"). */
export function firstName(name: string | null | undefined): string {
  return name?.trim().split(/\s+/)[0] ?? ''
}

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'] as const

/** "Terça, 9 de março" (A3, o cabeçalho do professor e a aula em sala), no dia de São Paulo. */
export function formatWeekdayDay(at: Date): string {
  const day = saoPauloDay(at)
  const parts = dayParts(day)
  if (!parts) return ''
  const weekday = new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay()
  return `${WEEKDAYS[weekday]}, ${formatDayMonth(day)}`
}

/** "15h" ou "15h50" no fuso de São Paulo. */
export function formatHour(iso: string): string {
  const [hour, minute] = formatTime(iso).split(':')
  if (!hour) return ''
  return `${Number(hour)}h${minute && minute !== '00' ? minute : ''}`
}
