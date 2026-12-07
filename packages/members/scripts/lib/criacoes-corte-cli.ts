import { resolve } from 'node:path'
import type { CreationCutInventory } from '../../src/domain/creations/creation-cut-inventory'

/** Argumentos e resumo do `criacoes-corte.ts` (puros: o teste de unidade cobre sem banco). */
export const CRIACOES_CORTE_USAGE = [
  'Uso (de packages/members):',
  '  CRIACOES_CORTE_DATABASE_URL=... bun scripts/criacoes-corte.ts inventory \\',
  '    [--json <arquivo>] [--lista <arquivo>]',
  '',
  'inventory só lê, numa transação READ ONLY. O resumo sai na tela; --json grava o objeto',
  'inteiro e --lista grava a lista por sujeito (ids e estado), só em arquivo novo.',
].join('\n')

/** Chegam com os lotes V3, V4 e V7, pelo serviço administrativo do Members. */
export const CRIACOES_CORTE_LATER_COMMANDS = [
  'qualify',
  'precopy',
  'freeze',
  'capture',
  'classify',
  'import',
  'seal',
  'activate',
] as const

export class CriacoesCorteUsageError extends Error {}

export type CriacoesCorteCommand =
  | { command: 'help' }
  | {
      command: 'inventory'
      databaseUrl: string
      json: string | null
      list: string | null
    }

export function parseCriacoesCorteArgs(
  argv: readonly string[],
  env: Readonly<Record<string, string | undefined>>,
): CriacoesCorteCommand {
  const args = [...argv]
  const command = args.shift()
  if (command === undefined) throw new CriacoesCorteUsageError(CRIACOES_CORTE_USAGE)
  if (command === '--help' || command === '-h' || command === 'ajuda') return { command: 'help' }
  if ((CRIACOES_CORTE_LATER_COMMANDS as readonly string[]).includes(command))
    throw new CriacoesCorteUsageError(
      `"${command}" chega com os lotes V3, V4 e V7 e vai passar pelo serviço administrativo do Members, nunca pelo banco direto. Hoje só existe "inventory".`,
    )
  if (command !== 'inventory')
    throw new CriacoesCorteUsageError(
      `Subcomando desconhecido: ${command}\n\n${CRIACOES_CORTE_USAGE}`,
    )
  const files = new Map<'--json' | '--lista', string>()
  while (args.length) {
    const name = args.shift() ?? ''
    if (name !== '--json' && name !== '--lista')
      throw new CriacoesCorteUsageError(`Argumento inválido: ${name}`)
    if (files.has(name)) throw new CriacoesCorteUsageError(`${name} repetido.`)
    const value = args.shift()
    if (!value?.trim() || value.startsWith('--'))
      throw new CriacoesCorteUsageError(`Falta o arquivo de ${name}.`)
    files.set(name, value)
  }
  const json = files.get('--json') ?? null,
    list = files.get('--lista') ?? null
  if (json && list && resolve(json) === resolve(list))
    throw new CriacoesCorteUsageError('--json e --lista precisam de arquivos diferentes.')
  const databaseUrl = env.CRIACOES_CORTE_DATABASE_URL?.trim()
  if (!databaseUrl)
    throw new CriacoesCorteUsageError(
      'Defina CRIACOES_CORTE_DATABASE_URL explicitamente. Nada foi lido.',
    )
  let protocol: string
  try {
    protocol = new URL(databaseUrl).protocol
  } catch {
    throw new CriacoesCorteUsageError('CRIACOES_CORTE_DATABASE_URL não é uma URL.')
  }
  if (protocol !== 'postgres:' && protocol !== 'postgresql:')
    throw new CriacoesCorteUsageError('A URL deve ser PostgreSQL.')
  return { command: 'inventory', databaseUrl, json, list }
}

/** Resumo curto em português: só contagens, nunca ids. */
export function formatCreationCutInventorySummary(
  inventory: CreationCutInventory,
  files: { json: string | null; list: string | null } = { json: null, list: null },
): string {
  const lines: string[] = []
  const { source, cut, subjects, history } = inventory
  const pair = (a: number, b: number) => `${a} | ${b}`
  lines.push('Inventário da virada das criações (só leitura, uma fotografia)')
  lines.push(`Banco: ${inventory.database} · fotografia ${inventory.takenAt}`)
  lines.push(
    `Fonte: ${source.mode ?? 'sem linha de controle'}, versão ${source.version ?? '-'}, ${
      source.operationId ? 'com operação' : 'sem operação'
    } · operações de fonte: ${source.operations}`,
  )
  lines.push(
    `Corte: ${cut.open} aberto(s) de ${sum(Object.values(cut.cuts))} · itens atuais ${
      cut.items.current
    } (âncora ${cut.items.anchored}, pendentes ${sum(Object.values(cut.items.needsResolution))}) · objetos ${pair(
      cut.importObjects.planned,
      cut.importObjects.measured,
    )} (planejados | medidos)`,
  )
  lines.push('V1 por tabela (kids | adulto):')
  const width = Math.max(...inventory.v1.tables.map((entry) => entry.table.length))
  for (const entry of inventory.v1.tables) {
    const parts = [`${pair(entry.kids.rows, entry.adult.rows)} linhas`]
    const optional = (
      label: string,
      a: number | null,
      b: number | null,
      show: (value: number) => string = String,
    ) => {
      if (a !== null && b !== null) parts.push(`${label} ${show(a)} | ${show(b)}`)
    }
    optional('lápides', entry.kids.tombstones, entry.adult.tombstones)
    optional('em voo', entry.kids.inFlight, entry.adult.inFlight)
    optional('reservado à frente', entry.kids.reservedAhead, entry.adult.reservedAhead)
    optional('bytes', entry.kids.storedBytes, entry.adult.storedBytes, formatBytes)
    lines.push(`  ${entry.table.padEnd(width)}  ${parts.join(' · ')}`)
  }
  lines.push(
    `Chaves do histórico V1 (unidades da conversão): ${pair(inventory.v1.historyKeys.kids, inventory.v1.historyKeys.adult)}`,
  )
  const split = (value: { learnerProfile: number; adultAccount: number }) =>
    pair(value.learnerProfile, value.adultAccount)
  lines.push(
    `Sujeitos V1 (perfis | adultos): ${split(subjects.owners)} · com âncora ${split(
      subjects.anchored,
    )} · origem creations ${split(subjects.creationsDomainOrigin)}`,
  )
  lines.push(
    `  sem âncora com histórico ${split(subjects.unanchoredWithHistory)} · sem âncora e sem histórico ${split(
      subjects.unanchoredWithoutHistory,
    )}`,
  )
  lines.push(
    `  cercados ${split(subjects.fenced)} · apagamento registrado ${split(
      subjects.erased,
    )} · com reserva em voo ${split(subjects.withInFlightReservations)} · em conflito ${split(
      subjects.conflictingNamespace,
    )}`,
  )
  const profiles = subjects.profiles
  lines.push(
    `  perfis: origem escola ${profiles.schoolOrigin} · com linha canônica ${profiles.withCanonicalRow} · sem ${profiles.withoutCanonicalRow} · mesmo UUID de um adulto ${profiles.sameUuidAsAdultOwner}`,
  )
  lines.push('  perfis arquivados: o Members não sabe (fica no Auth); a decisão é converter')
  const canonical = inventory.canonical.filter(
    (entry) =>
      entry.adultAccount.rows + entry.familyProfile.rows + entry.institutionalProfile.rows > 0,
  )
  if (!canonical.length) lines.push('Canônico: nenhuma linha')
  else {
    lines.push('Canônico (adulto | família | escola):')
    const canonicalWidth = Math.max(...canonical.map((entry) => entry.table.length))
    for (const entry of canonical)
      lines.push(
        `  ${entry.table.padEnd(canonicalWidth)}  ${entry.adultAccount.rows} | ${entry.familyProfile.rows} | ${entry.institutionalProfile.rows}`,
      )
  }
  lines.push(
    `Histórico: planos ${history.plans} · itens ${pair(history.items.kids, history.items.adult)} · decisões atribuídas ${split(
      history.decisions.assigned,
    )} · em revisão ${sum(Object.values(history.decisions.retainedReview))} · cabeças ${pair(
      history.heads.assigned,
      history.heads.retainedReview,
    )} (atribuídas | em revisão) · vínculos ${pair(
      history.bindings.nativeReservation,
      history.bindings.reviewedHistory,
    )} (reserva | revisados)`,
  )
  const blockers = inventory.blockers.filter((blocker) => blocker.count > 0)
  if (!blockers.length) lines.push('Bloqueios: nenhum')
  else {
    lines.push('Bloqueios:')
    for (const blocker of blockers) lines.push(`  - ${blocker.count} · ${blocker.label}`)
  }
  const notices = inventory.notices.filter((notice) => notice.count > 0)
  if (notices.length) {
    lines.push('Avisos:')
    for (const notice of notices) lines.push(`  - ${notice.count} · ${notice.label}`)
  }
  if (files.json) lines.push(`Objeto inteiro em ${files.json}`)
  if (files.list) lines.push(`Lista por sujeito em ${files.list}`)
  lines.push(inventory.blocked ? 'Situação: com bloqueios' : 'Situação: sem bloqueios')
  return lines.join('\n')
}

function sum(values: readonly number[]) {
  return values.reduce((total, value) => total + value, 0)
}

/** Bytes legíveis, com vírgula decimal (pt-BR). */
export function formatBytes(value: number): string {
  if (value < 1024) return `${value} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let amount = value / 1024
  let unit = 0
  while (amount >= 1024 && unit < units.length - 1) {
    amount /= 1024
    unit++
  }
  return `${amount.toFixed(1).replace('.', ',')} ${units[unit]}`
}
