import { shiftWeek, type WeeklySignals } from '@sistemazero/core/team-operations'

/**
 * Revisão da semana (proposta de melhoria do admin, Lote 14): as contas puras da tela. Os sinais
 * são os mesmos dos Indicadores, lidos na semana e guardados quando ela fecha.
 */

type NumericSignal = Exclude<keyof WeeklySignals, 'topics' | 'missing'>

export interface SignalRow {
  key: NumericSignal
  label: string
  kind: 'count' | 'money' | 'rate' | 'minutes' | 'hours'
  /** Para que lado é melhor: subir, descer, ou nenhum (só informa). */
  better: 'up' | 'down' | null
  /**
   * Soma o que acontece ao longo da semana (saídas, minutos, perguntas, horas): com a semana em
   * andamento, ainda vai crescer e não se compara com a semana inteira anterior.
   */
  flow?: boolean
}

export const SIGNAL_ROWS: readonly SignalRow[] = [
  { key: 'activeFamilies', label: 'Famílias ativas', kind: 'count', better: 'up' },
  { key: 'monthlyRevenueCents', label: 'Receita mensal equivalente', kind: 'money', better: 'up' },
  { key: 'exits', label: 'Saídas na semana', kind: 'count', better: 'down', flow: true },
  {
    key: 'openRecoveryCases',
    label: 'Casos de regularização abertos',
    kind: 'count',
    better: 'down',
  },
  {
    key: 'parentActivationRate',
    label: 'Pais com acesso legado que começaram em 7 dias (30 dias)',
    kind: 'rate',
    better: 'up',
  },
  {
    key: 'childMinutes',
    label: 'Minutos das crianças na semana',
    kind: 'minutes',
    better: 'up',
    flow: true,
  },
  {
    key: 'questions',
    label: 'Perguntas nas aulas na semana',
    kind: 'count',
    better: null,
    flow: true,
  },
  {
    key: 'waitingItems',
    label: 'Itens esperando na Caixa (sem casos protegidos)',
    kind: 'count',
    better: 'down',
  },
  {
    key: 'overdueItems',
    label: 'Itens vencidos na Caixa (sem casos protegidos)',
    kind: 'count',
    better: 'down',
  },
  {
    key: 'familyCostCents',
    label: 'Custo de IA por família no mês',
    kind: 'money',
    better: 'down',
  },
  { key: 'teamHours', label: 'Horas da equipe na semana', kind: 'hours', better: null, flow: true },
]

export function formatSignal(row: SignalRow, value: number | null): string {
  if (value === null) return 'Sem leitura'
  if (row.kind === 'money')
    return (value / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  if (row.kind === 'rate') return `${Math.round(value * 100)}%`
  if (row.kind === 'minutes') return `${value.toLocaleString('pt-BR')} min`
  if (row.kind === 'hours') return `${value.toLocaleString('pt-BR')} h`
  return value.toLocaleString('pt-BR')
}

export interface SignalChange {
  text: string
  /** Melhor, pior ou neutro: sempre escrito, nunca só a cor. */
  tone: 'melhor' | 'pior' | 'neutro'
}

/**
 * "Subiu 3", "Caiu 5 pontos", "Igual" ou "Sem comparação". Com a semana em andamento, o que soma
 * ao longo da semana diz "Semana em andamento" em vez de comparar com a semana inteira anterior.
 */
export function signalChange(
  row: SignalRow,
  current: number | null,
  previous: number | null,
  inProgress = false,
): SignalChange {
  if (inProgress && row.flow) return { text: 'Semana em andamento', tone: 'neutro' }
  if (current === null || previous === null) return { text: 'Sem comparação', tone: 'neutro' }
  // A taxa compara em pontos inteiros, como a tela mostra (60% e 60% são iguais).
  const diff =
    row.kind === 'rate'
      ? Math.round(current * 100) - Math.round(previous * 100)
      : current - previous
  if (diff === 0) return { text: 'Igual', tone: 'neutro' }
  const amount =
    row.kind === 'rate' ? `${Math.abs(diff)} pontos` : formatSignal(row, Math.abs(diff))
  const text = `${diff > 0 ? 'Subiu' : 'Caiu'} ${amount}`
  if (row.better === null) return { text, tone: 'neutro' }
  const improved = row.better === 'up' ? diff > 0 : diff < 0
  return { text, tone: improved ? 'melhor' : 'pior' }
}

/** "30/11 a 06/12" a partir da segunda-feira. */
export function weekRangeLabel(weekStart: string): string {
  const short = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`
  const sunday = new Date(new Date(`${weekStart}T12:00:00.000Z`).getTime() + 6 * 86_400_000)
    .toISOString()
    .slice(0, 10)
  return `${short(weekStart)} a ${short(sunday)}`
}

/** As semanas que a tela oferece, da atual (a do servidor) para trás. */
export function recentWeeks(
  current: string,
  count: number,
): { weekStart: string; label: string }[] {
  return Array.from({ length: count }, (_, index) => {
    const weekStart = shiftWeek(current, -index)
    const range = weekRangeLabel(weekStart)
    return {
      weekStart,
      label:
        index === 0 ? `Esta semana (${range})` : index === 1 ? `Semana passada (${range})` : range,
    }
  })
}

/** O nome das leituras que faltaram, numa frase. */
export function missingSentence(missing: readonly string[]): string | null {
  if (!missing.length) return null
  const list =
    missing.length === 1
      ? missing[0]
      : `${missing.slice(0, -1).join(', ')} e ${missing[missing.length - 1]}`
  return `Não deu para ler: ${list}. Esses sinais ficam sem número.`
}
