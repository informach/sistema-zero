import type { CostComponent } from '@sistemazero/core/multiplayer/admin-rooms'

/**
 * Custo do Multiplayer (MP-54): o que foi MEDIDO (CPU, memória, saída, diário, logs) vezes as
 * tarifas conferidas na data abaixo, com a fonte de cada uma. Nada aqui consulta o financeiro nem
 * cobra alguém: é a estimativa de quem opera. Mudou a tarifa, mude esta tabela com a data e a fonte
 * novas (o teste confere que cada tarifa tem as duas).
 *
 * Gigabyte aqui é 10^9 bytes, como o provedor mede a memória cobrada (`railway.memory.byte_seconds`).
 */
export const COST_TARIFFS = {
  checkedOn: '2026-12-24',
  usdBrl: {
    value: 5.6568,
    date: '2026-12-23',
    source:
      'https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoDolarPeriodo(dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)',
    note: 'PTAX de venda do Banco Central em 23/12/2026.',
  },
  railway: {
    vcpuMinuteUsd: 0.000463,
    gbMinuteUsd: 0.000231,
    egressGbUsd: 0.05,
    source: 'https://docs.railway.com/reference/pricing/plans',
    note: 'US$ 20 por vCPU/mês, US$ 10 por GB/mês, US$ 0,05 por GB de saída. A tabela não cobra logs.',
  },
  r2: {
    storageGbMonthUsd: 0.0185,
    classAPerMillionUsd: 4.5,
    classBPerMillionUsd: 0.36,
    source: 'https://developers.cloudflare.com/r2/pricing/',
    note: 'Armazenamento padrão (a tarifa nova; contas anteriores a 2027 mantêm US$ 0,015 até 15/03/2027). Saída grátis.',
  },
  logs: {
    gbUsd: 0,
    source: 'https://docs.railway.com/reference/pricing/plans',
    note: 'O provedor não cobra log à parte; os bytes são medidos para quando cobrar.',
  },
} as const
export type CostTariffs = typeof COST_TARIFFS

/** As fontes das tarifas (o painel mostra). */
export function tariffSources(tariffs: CostTariffs = COST_TARIFFS): string[] {
  return [
    ...new Set([
      tariffs.usdBrl.source,
      tariffs.railway.source,
      tariffs.r2.source,
      tariffs.logs.source,
    ]),
  ]
}

/**
 * Quanto um byte do diário fica guardado: a sala aberta guarda só os dois checkpoints mais novos e
 * o diário depois deles, e a fechada é limpa depois de 24 h (6.5b). Um dia de 30 é o teto.
 */
export const JOURNAL_RETENTION_MONTHS = 1 / 30

export interface MeasuredUsage {
  cpuSeconds: number
  memoryGbSeconds: number
  egressBytes: number
  journalBytes: number
  journalWrites: number
  logBytes: number
}

export interface CostBreakdown {
  components: { component: CostComponent; usd: number; brl: number }[]
  totalUsd: number
  totalBrl: number
}

const GB = 1e9
const round = (value: number, places: number) => {
  const factor = 10 ** places
  return Math.round(value * factor) / factor
}

export function costOf(usage: MeasuredUsage, tariffs: CostTariffs = COST_TARIFFS): CostBreakdown {
  const positive = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0)
  const usd: Record<CostComponent, number> = {
    cpu: (positive(usage.cpuSeconds) / 60) * tariffs.railway.vcpuMinuteUsd,
    memory: (positive(usage.memoryGbSeconds) / 60) * tariffs.railway.gbMinuteUsd,
    egress: (positive(usage.egressBytes) / GB) * tariffs.railway.egressGbUsd,
    // Cada gravação do diário é relida logo depois para conferência (6.5): uma operação classe A
    // e uma classe B por gravação.
    journal:
      (positive(usage.journalWrites) / 1e6) *
        (tariffs.r2.classAPerMillionUsd + tariffs.r2.classBPerMillionUsd) +
      (positive(usage.journalBytes) / GB) * tariffs.r2.storageGbMonthUsd * JOURNAL_RETENTION_MONTHS,
    logs: (positive(usage.logBytes) / GB) * tariffs.logs.gbUsd,
  }
  const components = (Object.keys(usd) as CostComponent[]).map((component) => ({
    component,
    usd: round(usd[component], 6),
    brl: round(usd[component] * tariffs.usdBrl.value, 4),
  }))
  const totalUsd = Object.values(usd).reduce((total, value) => total + value, 0)
  return {
    components,
    totalUsd: round(totalUsd, 6),
    totalBrl: round(totalUsd * tariffs.usdBrl.value, 4),
  }
}

/** O que UMA sala acrescenta por hora (medido no CI, `scripts/multiplayer/measure-capacity.ts`). */
export interface RoomHourUnit {
  cpuSeconds: number
  memoryGbSeconds: number
  egressBytes: number
  journalBytes: number
  journalWrites: number
}

/** O que o serviço gasta parado, por hora (medido no provedor), e o Redis da presença. */
export interface BaselineHour {
  serviceCpuSeconds: number
  serviceMemoryGbSeconds: number
  redisCpuSeconds: number
  redisMemoryGbSeconds: number
}

export interface Scenario {
  name: string
  /** Salas abertas ao mesmo tempo nas horas de uso. */
  simultaneousRooms: number
  /** Horas por dia com essa simultaneidade. */
  hoursPerDay: number
  days: number
}

export interface ScenarioCost {
  scenario: Scenario
  roomHours: number
  /** As salas (o que cresce com o uso). */
  rooms: CostBreakdown
  /** O serviço parado e o Redis, o mês inteiro (não cresce com o uso). */
  baseline: CostBreakdown
  totalBrl: number
  /** Uma hora de pico: as salas simultâneas e a base daquela hora. */
  peakHourBrl: number
}

const scale = (unit: RoomHourUnit, roomHours: number): MeasuredUsage => ({
  cpuSeconds: unit.cpuSeconds * roomHours,
  memoryGbSeconds: unit.memoryGbSeconds * roomHours,
  egressBytes: unit.egressBytes * roomHours,
  journalBytes: unit.journalBytes * roomHours,
  journalWrites: unit.journalWrites * roomHours,
  logBytes: 0,
})

const baselineUsage = (baseline: BaselineHour, hours: number): MeasuredUsage => ({
  cpuSeconds: (baseline.serviceCpuSeconds + baseline.redisCpuSeconds) * hours,
  memoryGbSeconds: (baseline.serviceMemoryGbSeconds + baseline.redisMemoryGbSeconds) * hours,
  egressBytes: 0,
  journalBytes: 0,
  journalWrites: 0,
  logBytes: 0,
})

/**
 * Um cenário de simultaneidade (não uma promessa de três salas reservadas por perfil): o mês com
 * `simultaneousRooms` abertas `hoursPerDay` horas por dia, mais a base do serviço o mês inteiro.
 */
export function scenarioCost(
  input: { unit: RoomHourUnit; baseline: BaselineHour; scenario: Scenario },
  tariffs: CostTariffs = COST_TARIFFS,
): ScenarioCost {
  const { unit, baseline, scenario } = input
  const roomHours = scenario.simultaneousRooms * scenario.hoursPerDay * scenario.days
  const rooms = costOf(scale(unit, roomHours), tariffs)
  const base = costOf(baselineUsage(baseline, 24 * scenario.days), tariffs)
  const peak =
    costOf(scale(unit, scenario.simultaneousRooms), tariffs).totalBrl +
    costOf(baselineUsage(baseline, 1), tariffs).totalBrl
  return {
    scenario,
    roomHours,
    rooms,
    baseline: base,
    totalBrl: round(rooms.totalBrl + base.totalBrl, 2),
    peakHourBrl: round(peak, 4),
  }
}
