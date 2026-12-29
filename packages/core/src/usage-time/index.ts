import type { ParentControls } from '../parent-controls'
import { PARENT_LIMIT_WARNING_MINUTES } from '../parent-controls'
import { saoPauloDayKey } from '../time'

/**
 * Tempo de uso da área da criança (Famílias e Escolas, lote 4; tela B12). O navegador manda um
 * batimento a cada `USAGE_HEARTBEAT_MS` enquanto a área está visível; o servidor soma o intervalo
 * desde o último batimento de QUALQUER aba do perfil, no máximo `USAGE_GRANT_MS`. Assim duas abas
 * não contam em dobro (o relógio é um só por perfil) e uma aba fechada sem aviso conta no máximo a
 * concessão. Molde: a sessão de tempo do Arquipélago (`arquipelago-api`).
 */
export const USAGE_HEARTBEAT_MS = 15_000

/** O máximo que um batimento conta desde o anterior. Acima disso a contagem recomeça do zero. */
export const USAGE_GRANT_MS = 20_000

export type UsageBeatAction = 'beat' | 'pause'

export interface UsageParcel {
  /** Dia civil de São Paulo, `YYYY-MM-DD`. */
  readonly day: string
  readonly seconds: number
}

/** Identifica a aba que manda o batimento (uma por página aberta). */
export const USAGE_TAB_ID_PATTERN = /^[A-Za-z0-9-]{1,64}$/

export function isUsageTabId(value: unknown): value is string {
  return typeof value === 'string' && USAGE_TAB_ID_PATTERN.test(value)
}

/** O relógio de um perfil: a hora do último batimento e a aba que o mandou. */
export interface UsageClock {
  /** `null` = parado (pausa, ou nunca bateu). */
  readonly lastBeatAt: Date | null
  readonly lastTabId: string | null
}

export const STOPPED_USAGE_CLOCK: UsageClock = Object.freeze({ lastBeatAt: null, lastTabId: null })

export interface UsageClockAdvance {
  /** Segundos inteiros a somar, já divididos entre os dias de São Paulo. */
  readonly parcels: UsageParcel[]
  /** O relógio do perfil depois do batimento. */
  readonly next: UsageClock
}

/**
 * O próximo estado do relógio de um perfil. Puro: o repositório trava o perfil, chama esta função,
 * grava as parcelas e o relógio novo na mesma transação.
 * - Relógio parado (primeiro batimento, ou depois de uma pausa): não conta nada e liga o relógio.
 * - Com relógio: conta até `USAGE_GRANT_MS` desde ele, em segundos inteiros; a fração que sobra
 *   fica para o próximo batimento. Passada a concessão (aba fechada, rede fora), o relógio
 *   recomeça agora e o resto do intervalo não conta.
 * - Pausa (a aba ficou escondida): conta o que faltava e para o relógio, mas SÓ se o último
 *   batimento foi desta aba. Com outra aba em uso (ela bateu por último, dentro da concessão), o
 *   relógio segue dela: a pausa de uma aba escondida não pode parar a que a criança está usando.
 * Batimento com hora anterior ao relógio (relógios fora de ordem) não conta nada.
 */
export function advanceUsageClock(
  clock: UsageClock | null,
  now: Date,
  action: UsageBeatAction,
  tabId: string,
): UsageClockAdvance {
  if (!Number.isFinite(now.getTime())) throw new Error('Hora do batimento inválida')
  const lastBeatAt = clock?.lastBeatAt ?? null
  if (!lastBeatAt)
    return {
      parcels: [],
      next: action === 'pause' ? STOPPED_USAGE_CLOCK : { lastBeatAt: now, lastTabId: tabId },
    }
  const start = lastBeatAt.getTime()
  const end = Math.max(start, Math.min(now.getTime(), start + USAGE_GRANT_MS))
  const seconds = Math.floor((end - start) / 1000)
  const parcels = splitUsageSeconds(lastBeatAt, seconds)
  const expired = now.getTime() > start + USAGE_GRANT_MS
  const cursor = new Date(start + seconds * 1000)
  if (action === 'pause') {
    const otherTabInUse = !expired && clock?.lastTabId != null && clock.lastTabId !== tabId
    return {
      parcels,
      next: otherTabInUse
        ? { lastBeatAt: cursor, lastTabId: clock.lastTabId }
        : STOPPED_USAGE_CLOCK,
    }
  }
  return { parcels, next: { lastBeatAt: expired ? now : cursor, lastTabId: tabId } }
}

/** Divide `seconds` segundos a partir de `from` entre os dias civis de São Paulo. */
export function splitUsageSeconds(from: Date, seconds: number): UsageParcel[] {
  // Quase todo batimento cabe num único dia. Só divida segundo a segundo na virada.
  if (seconds > 0 && Number.isInteger(seconds)) {
    const day = saoPauloDayKey(from)
    if (seconds === 1 || day === saoPauloDayKey(new Date(from.getTime() + (seconds - 1) * 1000)))
      return [{ day, seconds }]
  }
  const parcels: UsageParcel[] = []
  for (let offset = 0; offset < seconds; offset++) {
    const day = saoPauloDayKey(new Date(from.getTime() + offset * 1000))
    const last = parcels.at(-1)
    if (last && last.day === day) parcels[parcels.length - 1] = { day, seconds: last.seconds + 1 }
    else parcels.push({ day, seconds: 1 })
  }
  return parcels
}

/** O que a área da criança precisa saber agora: quanto usou hoje e se o limite chegou. */
export interface UsageStatus {
  /** Segundos usados hoje (dia de São Paulo). */
  readonly todaySeconds: number
  /** Limite por dia em minutos; `null` = sem limite. */
  readonly limitMinutes: number | null
  /** Segundos que faltam hoje; `null` = sem limite. */
  readonly remainingSeconds: number | null
  /** Avisar a criança agora (faltam até `PARENT_LIMIT_WARNING_MINUTES` e os pais pediram o aviso). */
  readonly warn: boolean
  /** O tempo de hoje acabou: a área fecha até o dia seguinte. */
  readonly blocked: boolean
  /** Este batimento contou (só a criança na sessão dela conta; equipe e suporte, não). */
  readonly counted: boolean
}

export function usageStatus(
  todaySeconds: number,
  controls: Pick<ParentControls, 'dailyLimitMinutes' | 'limitWarning'>,
  counted: boolean,
): UsageStatus {
  const limitMinutes = controls.dailyLimitMinutes
  if (limitMinutes === null || !counted)
    return {
      todaySeconds,
      limitMinutes: counted ? limitMinutes : null,
      remainingSeconds: null,
      warn: false,
      blocked: false,
      counted,
    }
  const remainingSeconds = Math.max(0, limitMinutes * 60 - todaySeconds)
  const blocked = remainingSeconds === 0
  return {
    todaySeconds,
    limitMinutes,
    remainingSeconds,
    warn:
      controls.limitWarning && !blocked && remainingSeconds <= PARENT_LIMIT_WARNING_MINUTES * 60,
    blocked,
    counted,
  }
}

/** Os últimos `days` dias civis de São Paulo terminando em `now`, do mais antigo para hoje. */
export function lastUsageDays(now: Date, days: number): string[] {
  const today = saoPauloDayKey(now)
  const [y, m, d] = today.split('-').map(Number) as [number, number, number]
  const out: string[] = []
  for (let back = days - 1; back >= 0; back--) {
    // Meio-dia UTC do dia civil: subtrair dias inteiros nunca cruza a borda do dia em São Paulo.
    const date = new Date(Date.UTC(y, m - 1, d - back, 12))
    out.push(date.toISOString().slice(0, 10))
  }
  return out
}

/**
 * O tempo como a família fala: "4 h 10 min", "1 h", "35 min", "menos de 1 min". Arredonda para
 * baixo em minutos (nunca mostra mais do que foi usado).
 */
export function formatUsageDuration(seconds: number): string {
  const minutes = Math.floor(Math.max(0, seconds) / 60)
  if (minutes === 0) return 'menos de 1 min'
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} min`
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}

/** O tempo de uso de uma criança para a área dos pais (aba Limites). */
export interface ChildUsageView {
  /** Hoje, em segundos. */
  readonly todaySeconds: number
  /** Os últimos 7 dias (hoje incluso), do mais antigo para hoje. */
  readonly days: readonly UsageParcel[]
  /** Soma dos 7 dias. */
  readonly weekSeconds: number
  /** Em quantos dos 7 dias houve uso (pelo menos 1 minuto). */
  readonly activeDays: number
}

export function childUsageView(now: Date, rows: readonly UsageParcel[]): ChildUsageView {
  const byDay = new Map(rows.map((row) => [row.day, row.seconds]))
  const days = lastUsageDays(now, 7).map((day) => ({ day, seconds: byDay.get(day) ?? 0 }))
  const weekSeconds = days.reduce((sum, day) => sum + day.seconds, 0)
  return {
    todaySeconds: days.at(-1)?.seconds ?? 0,
    days,
    weekSeconds,
    activeDays: days.filter((day) => day.seconds >= 60).length,
  }
}
