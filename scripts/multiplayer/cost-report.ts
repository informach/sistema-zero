/**
 * MP-54: o relatório de custo do Multiplayer. Junta a análise (`docs/operacao/multiplayer/custos-*.json`:
 * a medição do CI, a base medida no provedor e os cenários de simultaneidade, com datas e fontes) às
 * tarifas conferidas (`packages/multiplayer/src/infrastructure/observability/cost.ts`). Não consulta
 * nada na rede nem o financeiro: tudo o que entra está nos arquivos, com a origem escrita.
 *
 *   bun --no-env-file scripts/multiplayer/cost-report.ts docs/operacao/multiplayer/custos-20261224.json
 *
 * Imprime o relatório em Markdown (cenários, custo do mês e custo da hora de pico). Não é promessa
 * de três salas reservadas por perfil: cada cenário é uma simultaneidade escolhida.
 */
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { z } from 'zod'
import {
  COST_TARIFFS,
  costOf,
  type ScenarioCost,
  scenarioCost,
} from '../../packages/multiplayer/src/infrastructure/observability/cost'

const root = resolve(import.meta.dir, '../..')

const MeasurementSchema = z.object({
  formatVersion: z.literal(1),
  measuredAt: z.string(),
  sha: z.string().nullable(),
  run: z.string().nullable(),
  kernelHash: z.string(),
  machine: z.object({ cpu: z.string().nullable(), cores: z.number(), bun: z.string() }),
  settings: z.object({
    roomsPerScenario: z.number(),
    playersPerRoom: z.number(),
    durationSeconds: z.number(),
  }),
  scenarios: z.array(
    z.object({
      name: z.string(),
      ticks: z.number().int().min(0),
      stepMs: z.object({ p95: z.number().nullable(), p99: z.number().nullable() }),
      raw: z.object({ kernelCpuSeconds: z.number().min(0), serviceCpuSeconds: z.number().min(0) }),
      /** Ausente nas medições antigas (todas completas); falso quando uma sala ou processo caiu. */
      complete: z.boolean().default(true),
      /** Ticks por segundo de cada sala (a meta é 30); ausente nas medições antigas. */
      achievedHz: z.number().optional(),
      roomFailures: z.record(z.string(), z.number()).default({}),
      poolEvents: z.record(z.string(), z.number()).default({}),
      perRoomHour: z
        .object({
          cpuSeconds: z.number(),
          memoryGbSeconds: z.number(),
          egressBytes: z.number(),
          journalBytes: z.number(),
          journalWrites: z.number(),
        })
        .nullable(),
    }),
  ),
  unit: z.object({
    cpuSeconds: z.number().min(0),
    memoryGbSeconds: z.number().min(0),
    egressBytes: z.number().min(0),
    journalBytes: z.number().min(0),
    journalWrites: z.number().min(0),
  }),
})

const AnalysisSchema = z.object({
  data: z.iso.date(),
  medicao: z.string().min(1),
  baseProvedor: z.object({
    inicio: z.iso.datetime({ offset: true }),
    fim: z.iso.datetime({ offset: true }),
    fonte: z.string().min(10),
    servico: z.object({ cpuSeconds: z.number().min(0), memoryByteSeconds: z.number().min(0) }),
    redis: z.object({ cpuSeconds: z.number().min(0), memoryByteSeconds: z.number().min(0) }),
    saidaBytes: z.number().min(0),
  }),
  cenarios: z
    .array(
      z.object({
        nome: z.string().min(1),
        salasSimultaneas: z.number().int().min(0),
        horasPorDia: z.number().min(0).max(24),
        dias: z.number().int().min(1).max(31),
      }),
    )
    .min(1),
})

const reais = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 })
const num = (value: number, digits = 1) =>
  value.toLocaleString('pt-BR', { maximumFractionDigits: digits, minimumFractionDigits: 0 })

export async function buildCostReport(analysisPath: string): Promise<string> {
  const analysis = AnalysisSchema.parse(JSON.parse(await readFile(analysisPath, 'utf8')))
  const measurement = MeasurementSchema.parse(
    JSON.parse(await readFile(resolve(root, analysis.medicao), 'utf8')),
  )
  const base = analysis.baseProvedor
  const hours = (Date.parse(base.fim) - Date.parse(base.inicio)) / 3_600_000
  if (!(hours > 0)) throw new Error('O período da base do provedor está vazio.')
  const baseline = {
    serviceCpuSeconds: base.servico.cpuSeconds / hours,
    serviceMemoryGbSeconds: base.servico.memoryByteSeconds / 1e9 / hours,
    redisCpuSeconds: base.redis.cpuSeconds / hours,
    redisMemoryGbSeconds: base.redis.memoryByteSeconds / 1e9 / hours,
  }
  const results: ScenarioCost[] = analysis.cenarios.map((item) =>
    scenarioCost({
      unit: measurement.unit,
      baseline,
      scenario: {
        name: item.nome,
        simultaneousRooms: item.salasSimultaneas,
        hoursPerDay: item.horasPorDia,
        days: item.dias,
      },
    }),
  )
  const t = COST_TARIFFS
  const lines = [
    `# Custo do Multiplayer: cenários de ${analysis.data}`,
    '',
    'Gerado por `bun --no-env-file scripts/multiplayer/cost-report.ts` a partir de',
    `\`${analysis.medicao}\` e das tarifas de \`cost.ts\`. Nada aqui é promessa de salas reservadas.`,
    '',
    '## O que entrou',
    '',
    `- **Medição por sala (CI):** ${measurement.settings.roomsPerScenario} salas por cenário, ${measurement.settings.playersPerRoom} pessoas por sala, ${measurement.settings.durationSeconds} s medidos, ${measurement.machine.cores} núcleos (${measurement.machine.cpu ?? 'CPU não informada'}), Bun ${measurement.machine.bun}, kernel \`${measurement.kernelHash.slice(0, 12)}\`, SHA \`${measurement.sha?.slice(0, 10) ?? 'local'}\`${measurement.run ? `, run ${measurement.run}` : ''}.`,
    `- **Uma sala por hora (o pior cenário de cada grandeza):** ${num(measurement.unit.cpuSeconds)} s de CPU, ${num(measurement.unit.memoryGbSeconds)} GB-s de memória, ${num(measurement.unit.egressBytes / 1e6)} MB de saída, ${num(measurement.unit.journalBytes / 1e6)} MB de diário e ${num(measurement.unit.journalWrites, 0)} gravações.`,
    `- **Base do serviço parado e do Redis (provedor):** ${base.fonte}, de ${base.inicio} a ${base.fim} (${num(hours, 0)} h): serviço ${num(baseline.serviceCpuSeconds, 2)} s de CPU e ${num(baseline.serviceMemoryGbSeconds, 0)} GB-s por hora; Redis ${num(baseline.redisCpuSeconds, 2)} s e ${num(baseline.redisMemoryGbSeconds, 0)} GB-s por hora; saída pública ${num(base.saidaBytes / 1e6)} MB no período.`,
    `- **Tarifas conferidas em ${t.checkedOn}:** CPU US$ ${t.railway.vcpuMinuteUsd}/vCPU-min, memória US$ ${t.railway.gbMinuteUsd}/GB-min, saída US$ ${t.railway.egressGbUsd}/GB (${t.railway.source}); R2 US$ ${t.r2.classAPerMillionUsd}/milhão de gravações e US$ ${t.r2.storageGbMonthUsd}/GB-mês (${t.r2.source}); dólar a ${reais(t.usdBrl.value)} (PTAX de ${t.usdBrl.date}, ${t.usdBrl.source.split('/odata')[0]}).`,
    '',
    '## Passo do kernel medido',
    '',
    'O passo é a ida e volta ao processo do pool com as 8 salas do cenário na mesma fila; a CPU do',
    'kernel por tick é o tempo de CPU do processo do pool dividido pelos ticks de todas as salas.',
    '',
    '| Cenário | Ritmo por sala (Hz) | Passo p95 (ms) | Passo p99 (ms) | CPU do kernel por tick (ms) | CPU s por sala-hora | GB-s por sala-hora | Saída MB por sala-hora |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
    ...measurement.scenarios.map(
      (item) =>
        `| ${item.name} | ${item.achievedHz === undefined ? 'sem dado' : num(item.achievedHz, 1)} | ${item.stepMs.p95 ?? 'sem dado'} | ${item.stepMs.p99 ?? 'sem dado'} | ${item.ticks ? num((item.raw.kernelCpuSeconds * 1000) / item.ticks, 2) : 'sem dado'} | ${item.perRoomHour ? num(item.perRoomHour.cpuSeconds) : 'incompleto'} | ${item.perRoomHour ? num(item.perRoomHour.memoryGbSeconds) : 'incompleto'} | ${item.perRoomHour ? num(item.perRoomHour.egressBytes / 1e6) : 'incompleto'} |`,
    ),
    '',
    '## Uma sala por hora, por parte',
    '',
    '| Parte | US$ | R$ |',
    '| --- | --- | --- |',
    ...(() => {
      const hour = costOf({ ...measurement.unit, logBytes: 0 })
      return [
        ...hour.components.map(
          (row) => `| ${row.component} | ${num(row.usd, 4)} | ${num(row.brl, 4)} |`,
        ),
        `| total | ${num(hour.totalUsd, 4)} | ${num(hour.totalBrl, 4)} |`,
      ]
    })(),
    '',
    'A gravação das partidas (`journal`) vale só com a retomada ligada (o bucket privado do R2 e o',
    '`MP_JOURNAL_KEYS`): o R2 recebe os checkpoints (um a cada 5 s, cada um relido para conferir);',
    'desde a MP-58 o diário de cada tick vai ao banco (medições antigas contam um lote no R2 por tick).',
    '',
    '## Cenários de simultaneidade',
    '',
    '| Cenário | Salas ao mesmo tempo | Horas por dia | Horas de sala no mês | Salas no mês | Base no mês | Total no mês | Hora de pico |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
    ...results.map(
      (item) =>
        `| ${item.scenario.name} | ${item.scenario.simultaneousRooms} | ${num(item.scenario.hoursPerDay)} | ${num(item.roomHours, 0)} | ${reais(item.rooms.totalBrl)} | ${reais(item.baseline.totalBrl)} | ${reais(item.totalBrl)} | ${reais(item.peakHourBrl)} |`,
    ),
    '',
    '"Base no mês" é o serviço parado com as réplicas atuais e o Redis da presença, o mês inteiro;',
    'não cresce com as salas. O Postgres é compartilhado com os outros serviços e fica fora da conta.',
    '',
  ]
  return lines.join('\n')
}

if (import.meta.main) {
  const path = process.argv[2]
  if (!path)
    throw new Error('Informe o arquivo da análise (docs/operacao/multiplayer/custos-*.json).')
  console.log(await buildCostReport(resolve(path)))
}
