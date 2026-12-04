import type { BusinessStats } from '@sistemazero/core/business-metrics'
import { JOURNEY_LEVEL_SLUGS } from '@sistemazero/core/journey'
import type { LearningIndicators } from '@sistemazero/core/learning-indicators'
import { microUsdToBrl } from '@sistemazero/core/team-operations'
import type { CaixaItem, CaixaQueueSummary } from './caixa'

/**
 * Indicadores (proposta de melhoria do admin, Lote 13): as contas puras dos cartões. Cada cartão
 * responde uma pergunta, mostra a referência e a lista que forma o número.
 */

/** Pais que começam em até 7 dias: a referência da proposta. */
export const PARENT_ACTIVATION_REFERENCE = 0.6
/** Custo de uso por família por mês: a referência da proposta, em reais. */
export const FAMILY_COST_REFERENCE_BRL = 6

export type IndicatorTab = 'negocio' | 'aprendizagem' | 'operacao'
export const INDICATOR_TABS: readonly { key: IndicatorTab; label: string }[] = [
  { key: 'negocio', label: 'Negócio' },
  { key: 'aprendizagem', label: 'Aprendizagem' },
  { key: 'operacao', label: 'Operação' },
]

export function indicatorTab(value: string | null | undefined): IndicatorTab {
  return INDICATOR_TABS.some((tab) => tab.key === value) ? (value as IndicatorTab) : 'negocio'
}

/** Os períodos que a tela oferece (dias para trás, a partir de hoje). */
export const INDICATOR_PERIODS = [
  { days: 30, label: 'Últimos 30 dias' },
  { days: 90, label: 'Últimos 90 dias' },
  { days: 365, label: 'Últimos 12 meses' },
] as const

/** `?de=AAAA-MM-DD&ate=AAAA-MM-DD` do período, pelo calendário de São Paulo. */
export function periodQuery(days: number, now: Date = new Date()): string {
  const day = (date: Date) =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date)
  return `de=${day(new Date(now.getTime() - days * 86_400_000))}&ate=${day(now)}`
}

/** "60%"; `null` não declara uma quantidade oculta. */
export function percentLabel(rate: number | null): string {
  if (rate === null) return 'Não exibido'
  return `${Math.round(rate * 100)}%`
}

/** Um número com o piso: `null` diz que o grupo é pequeno demais para mostrar. */
export function countLabel(value: number | null): string {
  return value === null ? 'Não exibido por privacidade' : value.toLocaleString('pt-BR')
}

export function brl(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export function centsLabel(cents: number): string {
  return brl(cents / 100)
}

/** "01/12" a partir de "2026-12-01". */
export function shortDayLabel(day: string): string {
  const [, month, date] = day.split('-')
  return `${date}/${month}`
}

/** "dez/26" a partir de "2026-12". */
export function monthLabel(month: string): string {
  const names = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  const [year, value] = month.split('-')
  return `${names[Number(value) - 1] ?? value}/${(year ?? '').slice(2)}`
}

// ── Negócio ────────────────────────────────────────────────────────────────────────────────

/**
 * Famílias ativas (assinaturas mais os planos pagos à vista, cada família uma vez só, pelo número
 * do Payments) e a receita mensal equivalente. Sem o número do Payments (versão anterior), soma
 * as linhas.
 */
export function activeFamilies(
  stats: Pick<BusinessStats, 'activeByPlan' | 'prepaid'> & { activeFamilies?: number },
): {
  families: number
  monthlyCents: number
} {
  const rows = [...stats.activeByPlan, ...stats.prepaid]
  return {
    families: stats.activeFamilies ?? rows.reduce((sum, row) => sum + row.families, 0),
    monthlyCents: rows.reduce((sum, row) => sum + row.monthlyEquivalentCents, 0),
  }
}

/** Quanto da coorte segue ativa (só quem pagou o primeiro ciclo entra). */
export function cohortRetention(cohort: { started: number; active: number }): number | null {
  return cohort.started > 0 ? Math.min(1, cohort.active / cohort.started) : null
}

/** Compras ÷ visitas; sem visita registrada não há taxa. */
export function conversionRate(sessions: number, paid: number): number | null {
  return sessions > 0 ? Math.min(1, paid / sessions) : null
}

// ── Aprendizagem ───────────────────────────────────────────────────────────────────────────

/** O estado da ativação dos pais contra a referência de 60%. */
export function activationState(
  activation: LearningIndicators['parentActivation'],
): 'sem_dados' | 'abaixo' | 'na_referencia' {
  if (activation.rate === null) return 'sem_dados'
  return activation.rate >= PARENT_ACTIVATION_REFERENCE ? 'na_referencia' : 'abaixo'
}

/** Os níveis da Jornada na ordem dela (do primeiro ao último), com o nome por extenso. */
export function orderedJourneyLevels(
  levels: LearningIndicators['journeyLevels'],
): { level: string; label: string; children: number | null }[] {
  const order = (level: string) => {
    const index = (JOURNEY_LEVEL_SLUGS as readonly string[]).indexOf(level)
    return index === -1 ? JOURNEY_LEVEL_SLUGS.length : index
  }
  return [...levels]
    .sort((a, b) => order(a.level) - order(b.level))
    .map((row) => ({
      level: row.level,
      label: row.level.charAt(0).toUpperCase() + row.level.slice(1),
      children: row.children,
    }))
}

/** A queda em pontos: 0,17 vira "17 pontos". */
export function dropLabel(drop: number): string {
  const points = Math.round(drop * 100)
  return points === 1 ? '1 ponto' : `${points} pontos`
}

// ── Operação ───────────────────────────────────────────────────────────────────────────────

export interface QueueHealthRow {
  key: string
  label: string
  count: number
  overdue: number
  /** Alguma fonte da fila não respondeu: o número pode estar baixo. */
  partial: boolean
}

/** Por fila: quantos esperam e quantos já passaram do prazo (os vencidos). */
export function queueHealth(
  queues: readonly CaixaQueueSummary[],
  items: readonly CaixaItem[],
): QueueHealthRow[] {
  return queues.map((queue) => ({
    key: queue.key,
    label: queue.label,
    count: queue.count,
    overdue: items.filter((item) => item.queue === queue.key && item.deadlineState === 'vencido')
      .length,
    partial: queue.partial,
  }))
}

export interface StudioCostRow {
  source: string
  privileged: boolean
  confirmedMicroUsd: number
  uncertainMicroUsd: number
}

export type FamilyCost =
  | { state: 'incompleto'; microUsd: number; uncertainMicroUsd: number }
  | { state: 'sem_cotacao'; microUsd: number }
  | { state: 'sem_familias'; microUsd: number; rateCents: number }
  | {
      state: 'ok'
      microUsd: number
      rateCents: number
      families: number
      totalBrl: number
      perFamilyBrl: number
      withinReference: boolean
    }

/**
 * O custo de IA por família no mês: só o que a chave do Sistema Zero pagou (a chave do
 * responsável é paga por ele) e sem o uso da equipe, convertido pela cotação de Equipe e filas.
 */
export function familyCost(input: {
  studioCosts: readonly StudioCostRow[]
  families: number
  rateCents: number | null
}): FamilyCost {
  const microUsd = input.studioCosts
    .filter((row) => row.source === 'platform' && !row.privileged)
    .reduce((sum, row) => sum + row.confirmedMicroUsd, 0)
  const uncertainMicroUsd = input.studioCosts
    .filter((row) => row.source === 'platform' && !row.privileged)
    .reduce((sum, row) => sum + row.uncertainMicroUsd, 0)
  if (uncertainMicroUsd > 0) return { state: 'incompleto', microUsd, uncertainMicroUsd }
  if (input.rateCents === null) return { state: 'sem_cotacao', microUsd }
  if (input.families <= 0) return { state: 'sem_familias', microUsd, rateCents: input.rateCents }
  const totalBrl = microUsdToBrl(microUsd, input.rateCents)
  const perFamilyBrl = totalBrl / input.families
  return {
    state: 'ok',
    microUsd,
    rateCents: input.rateCents,
    families: input.families,
    totalBrl,
    perFamilyBrl,
    withinReference: perFamilyBrl <= FAMILY_COST_REFERENCE_BRL,
  }
}

/** Mês civil de São Paulo (`AAAA-MM`), o mesmo do Members para os custos. */
export function currentMonthSaoPaulo(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
  })
    .format(now)
    .slice(0, 7)
}
