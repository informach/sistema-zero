import { resolve } from 'node:path'
import { resolveCreationCutEnvironment } from '../../src/application/creations/creation-cut-environment'
import {
  CREATION_CUT_ACCEPT_SKIPS_CONFIRMATION,
  CREATION_CUT_QUALIFY_CONFIRMATION,
  CREATION_CUT_STEP_COMMANDS,
  CREATION_CUT_STEP_CONFIRMATIONS,
  CREATION_CUT_UNFREEZE_FORCE_CONFIRMATION,
  type CreationCutStep,
} from '../../src/application/creations/creation-cut-steps'
import type { CreationCutInventory } from '../../src/domain/creations/creation-cut-inventory'
import {
  CREATION_ANCHORING_OUTCOMES,
  CREATION_ANCHORING_REVIEW_REASONS,
  CREATION_ANCHORING_SKIPS,
  type CreationAnchoringPreview,
  type CreationAnchoringResult,
  type CreationAnchoringReviewReason,
  type CreationAnchoringSkip,
  countBy,
  median,
  splitByKind,
} from '../../src/domain/creations/creation-subject-anchoring'

/** Argumentos e resumo do `criacoes-corte.ts` (puros: o teste de unidade cobre sem banco). */
export const CRIACOES_CORTE_USAGE = [
  'Uso (de packages/members):',
  '  CRIACOES_CORTE_DATABASE_URL=... bun scripts/criacoes-corte.ts inventory \\',
  '    [--json <arquivo>] [--lista <arquivo>]',
  '',
  'inventory só lê, numa transação READ ONLY. O resumo sai na tela; --json grava o objeto',
  'inteiro e --lista grava a lista por sujeito (ids e estado), só em arquivo novo.',
  '',
  '  DATABASE_URL=... AUTH_BASE_URL=... AUTH_INTERNAL_TOKEN=... CRIACOES_CORTE_SESSAO=... \\',
  '    bun scripts/criacoes-corte.ts qualify --previa <arquivo> --operacao <uuid> \\',
  '    --actor <uuid> --expect-environment <staging|local>',
  '  ... qualify --aplicar <prévia> --resultado <arquivo> --operacao <uuid> --actor <uuid> \\',
  '    --expect-environment <staging|local> --confirmar ANCORAR [--pausa-ms 200] [--espera-trava-ms 300]',
  '',
  'qualify (lote V3) ancora os sujeitos V1 das criações pela revisão da Jornada: a prévia só lê',
  'e grava a seleção e os hashes esperados; a aplicação grava âncora, recibo e origem por sujeito.',
  'Também ancora quem tem histórico sem âncora e nenhuma linha V1; depois da virada (canonical),',
  'só esses: o dono V1 sem a origem creations fica pulado (canonical_v1_history).',
  'CRIACOES_CORTE_SESSAO é a sessão atual do operador (--actor), conferida pelo Auth.',
  '',
  '  ... <precopy|freeze|capture|classify|import|abort|unfreeze|seal|activate|deactivate> \\',
  '    --previa <arquivo> --operacao <uuid> \\',
  '    --actor <uuid> --expect-environment <staging|local>',
  '  ... <passo> --aplicar <prévia> --resultado <arquivo> --operacao <uuid> --actor <uuid> \\',
  '    --expect-environment <staging|local> \\',
  '    --confirmar <PRECOPIAR|CONGELAR|CAPTURAR|CLASSIFICAR|IMPORTAR|ABORTAR|VOLTAR|SELAR|ATIVAR|DESATIVAR> \\',
  '    [--forcar FORCAR-VOLTA] [--aceitar-pulados ACEITAR-PULADOS]',
  '',
  'Lote V4 (escuro): precopy planeja a cópia dos arquivos com o legado vivo; freeze pausa a fonte;',
  'capture abre o corte e captura as chaves; classify decide só pelos fatos exatos do Auth;',
  'import admite e confirma cada chave com os recibos dos bytes; abort aborta o corte aberto;',
  'unfreeze volta ao legado e apaga a cópia importada. Se uma linha importada mudou, a prévia do',
  'unfreeze lista as contagens e os hashes, e só --forcar FORCAR-VOLTA (com essa prévia) apaga',
  'também essas linhas. O V1 nunca é tocado.',
  '',
  'Lote V7a: seal sela o manifesto (os sujeitos pulados ficam no livro do selo, com o motivo;',
  'chave pendente de sujeito ativo recusa); activate vira a fonte para o canônico (CAS de frozen',
  'com o corte selado, com as provas de novo sob a trava); deactivate volta à pausa só com a',
  'prova de nenhuma escrita nativa desde a ativação. A prévia mostra os bloqueios e as provas.',
  'Sujeitos pulados ativos com histórico V1 bloqueiam a ativação; só na staging, e depois de ler',
  'a lista no arquivo da prévia, --aceitar-pulados ACEITAR-PULADOS aceita exatamente essa lista.',
].join('\n')

/** Subcomandos ainda por vir (nenhum desde o lote V7a: seal, activate e deactivate chegaram). */
export const CRIACOES_CORTE_LATER_COMMANDS: readonly string[] = []

/**
 * Lote V4 (escuro): os passos da importação, cada um com prévia e aplicação, pelo serviço do
 * corte do Members (`CreationSourceCutService`), nunca pelo banco direto. As listas e as palavras
 * moram no executor (`src/application/creations/creation-cut-steps.ts`), o mesmo das rotas de
 * administração (lote V7b-admin).
 */
export const CRIACOES_CORTE_STEP_COMMANDS = CREATION_CUT_STEP_COMMANDS
export type CriacoesCorteStep = CreationCutStep
/** A palavra que o operador digita para gravar cada passo. */
export const CRIACOES_CORTE_STEP_CONFIRMATIONS = CREATION_CUT_STEP_CONFIRMATIONS
export const CRIACOES_CORTE_UNFREEZE_FORCE_CONFIRMATION = CREATION_CUT_UNFREEZE_FORCE_CONFIRMATION
export const CRIACOES_CORTE_ACCEPT_SKIPS_CONFIRMATION = CREATION_CUT_ACCEPT_SKIPS_CONFIRMATION

export class CriacoesCorteUsageError extends Error {}

/** A palavra que o operador digita para gravar (lote V3). */
export const CRIACOES_CORTE_QUALIFY_CONFIRMATION = CREATION_CUT_QUALIFY_CONFIRMATION
export const CRIACOES_CORTE_PAUSE_DEFAULT_MS = 200
export const CRIACOES_CORTE_LOCK_TIMEOUT_DEFAULT_MS = 300
/**
 * Abaixo do `deadlock_timeout` padrão (1 s): a ancoragem desiste antes de o Postgres escolher uma
 * vítima, então quem cai é ela, nunca o salvamento da criança. A aplicação confere de novo com o
 * valor do banco.
 */
export const CRIACOES_CORTE_LOCK_TIMEOUT_MAX_MS = 900

interface QualifyCommon {
  command: 'qualify'
  operation: string
  actor: { userId: string; sessionId: string }
  environment: 'staging' | 'local'
  databaseUrl: string
  authBaseUrl: string
  authInternalToken: string
}
interface StepCommon {
  command: CriacoesCorteStep
  /** Só `unfreeze --aplicar --forcar FORCAR-VOLTA`. */
  force: boolean
  /**
   * Só `activate --aplicar --aceitar-pulados ACEITAR-PULADOS` (lote V7a): aceita a lista de sujeitos
   * pulados ativos com histórico da prévia. Só na staging; em produção cada um é resolvido antes.
   */
  acceptSkips: boolean
  operation: string
  actor: { userId: string; sessionId: string }
  environment: 'staging' | 'local'
  databaseUrl: string
  authBaseUrl: string
  authInternalToken: string
}
export type CriacoesCorteStepCommand =
  | (StepCommon & { step: 'preview'; previewFile: string })
  | (StepCommon & { step: 'apply'; previewFile: string; resultFile: string })
export type CriacoesCorteCommand =
  | CriacoesCorteStepCommand
  | { command: 'help' }
  | {
      command: 'inventory'
      databaseUrl: string
      json: string | null
      list: string | null
    }
  | (QualifyCommon & { step: 'preview'; previewFile: string })
  | (QualifyCommon & {
      step: 'apply'
      previewFile: string
      resultFile: string
      pauseMs: number
      lockTimeoutMs: number
    })

export function parseCriacoesCorteArgs(
  argv: readonly string[],
  env: Readonly<Record<string, string | undefined>>,
): CriacoesCorteCommand {
  const args = [...argv]
  const command = args.shift()
  if (command === undefined) throw new CriacoesCorteUsageError(CRIACOES_CORTE_USAGE)
  if (command === '--help' || command === '-h' || command === 'ajuda') return { command: 'help' }
  if (CRIACOES_CORTE_LATER_COMMANDS.includes(command))
    throw new CriacoesCorteUsageError(
      `"${command}" é um subcomando futuro: chega com o lote V7 e vai passar pelo serviço administrativo do Members, nunca pelo banco direto. Hoje existem inventory, qualify, ${CRIACOES_CORTE_STEP_COMMANDS.join(', ')}.`,
    )
  if (command === 'qualify') return parseQualifyArgs(args, env)
  const step = CRIACOES_CORTE_STEP_COMMANDS.find((name) => name === command)
  if (step) return parseStepArgs(step, args, env)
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

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const QUALIFY_FLAGS = [
  '--previa',
  '--aplicar',
  '--resultado',
  '--operacao',
  '--actor',
  '--expect-environment',
  '--confirmar',
  '--pausa-ms',
  '--espera-trava-ms',
] as const
type QualifyFlag = (typeof QUALIFY_FLAGS)[number]

function integerFlag(
  value: string | undefined,
  name: string,
  fallback: number,
  min: number,
  max: number,
) {
  if (value === undefined) return fallback
  if (!/^\d+$/.test(value) || Number(value) < min || Number(value) > max)
    throw new CriacoesCorteUsageError(`${name} deve ser um número inteiro de ${min} a ${max}.`)
  return Number(value)
}

/**
 * Onde o operador diz que roda, conferido com o ambiente de verdade pela régua única da página e
 * do CLI (`resolveCreationCutEnvironment`): `local` exige o banco e o Auth em localhost, nenhum
 * ambiente Railway e `NODE_ENV` fora de produção; `staging` exige `RAILWAY_ENVIRONMENT_NAME`
 * exatamente `staging` (a variável que o Railway põe em todo serviço). Produção não roda.
 */
export function assertCriacoesCorteEnvironment(
  expected: 'staging' | 'local',
  env: Readonly<Record<string, string | undefined>>,
  urls: { databaseUrl: string; authBaseUrl: string },
) {
  const actual = resolveCreationCutEnvironment({
    RAILWAY_ENVIRONMENT_NAME: env.RAILWAY_ENVIRONMENT_NAME,
    NODE_ENV: env.NODE_ENV,
    DATABASE_URL: urls.databaseUrl,
    AUTH_BASE_URL: urls.authBaseUrl,
  })
  if (actual === expected) return
  throw new CriacoesCorteUsageError(
    expected === 'staging'
      ? 'O ambiente declarado é staging, mas RAILWAY_ENVIRONMENT_NAME não é staging. Nada foi feito.'
      : 'O ambiente declarado é local: o banco e o Auth precisam estar em localhost, fora do Railway e fora de NODE_ENV=production. Nada foi feito.',
  )
}

const STEP_FLAGS = [
  '--previa',
  '--aplicar',
  '--resultado',
  '--operacao',
  '--actor',
  '--expect-environment',
  '--confirmar',
  '--forcar',
  '--aceitar-pulados',
] as const
type StepFlag = (typeof STEP_FLAGS)[number]

/** As fontes explícitas e o ambiente conferido, iguais às do qualify (lote V3). */
function explicitSources(env: Readonly<Record<string, string | undefined>>) {
  const sessionId = env.CRIACOES_CORTE_SESSAO?.trim() ?? ''
  if (!UUID.test(sessionId))
    throw new CriacoesCorteUsageError(
      'Defina CRIACOES_CORTE_SESSAO com a sessão atual do operador. Nada foi feito.',
    )
  const databaseUrl = env.DATABASE_URL?.trim(),
    authBaseUrl = env.AUTH_BASE_URL?.trim(),
    authInternalToken = env.AUTH_INTERNAL_TOKEN?.trim()
  if (!databaseUrl || !authBaseUrl || !authInternalToken)
    throw new CriacoesCorteUsageError(
      'Defina DATABASE_URL, AUTH_BASE_URL e AUTH_INTERNAL_TOKEN explicitamente. Nada foi feito.',
    )
  let databaseProtocol: string, authProtocol: string
  try {
    databaseProtocol = new URL(databaseUrl).protocol
    authProtocol = new URL(authBaseUrl).protocol
  } catch {
    throw new CriacoesCorteUsageError('DATABASE_URL ou AUTH_BASE_URL não é uma URL.')
  }
  if (databaseProtocol !== 'postgres:' && databaseProtocol !== 'postgresql:')
    throw new CriacoesCorteUsageError('A URL do banco deve ser PostgreSQL.')
  if (authProtocol !== 'http:' && authProtocol !== 'https:')
    throw new CriacoesCorteUsageError('AUTH_BASE_URL deve ser http ou https.')
  return { sessionId, databaseUrl, authBaseUrl, authInternalToken }
}

/** Lote V4: `<passo> --previa <arquivo>` ou `<passo> --aplicar <prévia> --resultado <arquivo> --confirmar <PALAVRA>`. */
function parseStepArgs(
  command: CriacoesCorteStep,
  args: string[],
  env: Readonly<Record<string, string | undefined>>,
): CriacoesCorteStepCommand {
  const flags = new Map<StepFlag, string>()
  while (args.length) {
    const name = args.shift() ?? ''
    if (!(STEP_FLAGS as readonly string[]).includes(name))
      throw new CriacoesCorteUsageError(`Argumento inválido: ${name}`)
    const flag = name as StepFlag
    if (flags.has(flag)) throw new CriacoesCorteUsageError(`${flag} repetido.`)
    const value = args.shift()
    if (!value?.trim() || value.startsWith('--'))
      throw new CriacoesCorteUsageError(`Falta o valor de ${flag}.`)
    flags.set(flag, value)
  }
  const preview = flags.get('--previa'),
    apply = flags.get('--aplicar')
  if (Boolean(preview) === Boolean(apply))
    throw new CriacoesCorteUsageError('Use --previa <arquivo> ou --aplicar <arquivo da prévia>.')
  if (preview)
    for (const only of ['--resultado', '--confirmar', '--forcar', '--aceitar-pulados'] as const)
      if (flags.has(only)) throw new CriacoesCorteUsageError(`${only} só vale com --aplicar.`)
  const accept = flags.get('--aceitar-pulados')
  if (accept !== undefined) {
    if (command !== 'activate')
      throw new CriacoesCorteUsageError('--aceitar-pulados só vale com activate. Nada foi feito.')
    if (accept !== CRIACOES_CORTE_ACCEPT_SKIPS_CONFIRMATION)
      throw new CriacoesCorteUsageError(
        `Para aceitar os sujeitos pulados, confirme com --aceitar-pulados ${CRIACOES_CORTE_ACCEPT_SKIPS_CONFIRMATION}. Nada foi feito.`,
      )
  }
  const force = flags.get('--forcar')
  if (force !== undefined) {
    if (command !== 'unfreeze')
      throw new CriacoesCorteUsageError('--forcar só vale com unfreeze. Nada foi feito.')
    if (force !== CRIACOES_CORTE_UNFREEZE_FORCE_CONFIRMATION)
      throw new CriacoesCorteUsageError(
        `Para forçar a volta, confirme com --forcar ${CRIACOES_CORTE_UNFREEZE_FORCE_CONFIRMATION}. Nada foi feito.`,
      )
  }
  const operation = flags.get('--operacao') ?? ''
  if (!UUID.test(operation))
    throw new CriacoesCorteUsageError('--operacao precisa de um UUID (o número da rodada).')
  const userId = flags.get('--actor') ?? ''
  if (!UUID.test(userId))
    throw new CriacoesCorteUsageError('--actor precisa do UUID da conta do operador.')
  const environment = flags.get('--expect-environment')
  if (environment !== 'staging' && environment !== 'local')
    throw new CriacoesCorteUsageError('--expect-environment deve ser staging ou local.')
  const sources = explicitSources(env)
  assertCriacoesCorteEnvironment(environment, env, sources)
  const common: StepCommon = {
    command,
    force: force !== undefined,
    acceptSkips: accept !== undefined,
    operation: operation.toLowerCase(),
    actor: { userId: userId.toLowerCase(), sessionId: sources.sessionId.toLowerCase() },
    environment,
    databaseUrl: sources.databaseUrl,
    authBaseUrl: sources.authBaseUrl,
    authInternalToken: sources.authInternalToken,
  }
  if (preview) return { ...common, step: 'preview', previewFile: preview }
  const resultFile = flags.get('--resultado')
  if (!resultFile)
    throw new CriacoesCorteUsageError('--aplicar precisa de --resultado <arquivo novo>.')
  if (resolve(resultFile) === resolve(apply ?? ''))
    throw new CriacoesCorteUsageError('A prévia e o resultado precisam de arquivos diferentes.')
  const word = CRIACOES_CORTE_STEP_CONFIRMATIONS[command]
  if (flags.get('--confirmar') !== word)
    throw new CriacoesCorteUsageError(
      `Para gravar, confirme com --confirmar ${word}. Nada foi feito.`,
    )
  return { ...common, step: 'apply', previewFile: apply ?? '', resultFile }
}

function parseQualifyArgs(
  args: string[],
  env: Readonly<Record<string, string | undefined>>,
): CriacoesCorteCommand {
  const flags = new Map<QualifyFlag, string>()
  while (args.length) {
    const name = args.shift() ?? ''
    if (!(QUALIFY_FLAGS as readonly string[]).includes(name))
      throw new CriacoesCorteUsageError(`Argumento inválido: ${name}`)
    const flag = name as QualifyFlag
    if (flags.has(flag)) throw new CriacoesCorteUsageError(`${flag} repetido.`)
    const value = args.shift()
    if (!value?.trim() || value.startsWith('--'))
      throw new CriacoesCorteUsageError(`Falta o valor de ${flag}.`)
    flags.set(flag, value)
  }
  const preview = flags.get('--previa'),
    apply = flags.get('--aplicar')
  if (Boolean(preview) === Boolean(apply))
    throw new CriacoesCorteUsageError('Use --previa <arquivo> ou --aplicar <arquivo da prévia>.')
  if (preview)
    for (const only of ['--resultado', '--confirmar', '--pausa-ms', '--espera-trava-ms'] as const)
      if (flags.has(only)) throw new CriacoesCorteUsageError(`${only} só vale com --aplicar.`)
  const operation = flags.get('--operacao') ?? ''
  if (!UUID.test(operation))
    throw new CriacoesCorteUsageError('--operacao precisa de um UUID (o número da rodada).')
  const userId = flags.get('--actor') ?? ''
  if (!UUID.test(userId))
    throw new CriacoesCorteUsageError('--actor precisa do UUID da conta do operador.')
  const environment = flags.get('--expect-environment')
  if (environment !== 'staging' && environment !== 'local')
    throw new CriacoesCorteUsageError('--expect-environment deve ser staging ou local.')
  const sessionId = env.CRIACOES_CORTE_SESSAO?.trim() ?? ''
  if (!UUID.test(sessionId))
    throw new CriacoesCorteUsageError(
      'Defina CRIACOES_CORTE_SESSAO com a sessão atual do operador. Nada foi feito.',
    )
  const databaseUrl = env.DATABASE_URL?.trim(),
    authBaseUrl = env.AUTH_BASE_URL?.trim(),
    authInternalToken = env.AUTH_INTERNAL_TOKEN?.trim()
  if (!databaseUrl || !authBaseUrl || !authInternalToken)
    throw new CriacoesCorteUsageError(
      'Defina DATABASE_URL, AUTH_BASE_URL e AUTH_INTERNAL_TOKEN explicitamente. Nada foi feito.',
    )
  let databaseProtocol: string, authProtocol: string
  try {
    databaseProtocol = new URL(databaseUrl).protocol
    authProtocol = new URL(authBaseUrl).protocol
  } catch {
    throw new CriacoesCorteUsageError('DATABASE_URL ou AUTH_BASE_URL não é uma URL.')
  }
  if (databaseProtocol !== 'postgres:' && databaseProtocol !== 'postgresql:')
    throw new CriacoesCorteUsageError('A URL do banco deve ser PostgreSQL.')
  if (authProtocol !== 'http:' && authProtocol !== 'https:')
    throw new CriacoesCorteUsageError('AUTH_BASE_URL deve ser http ou https.')
  assertCriacoesCorteEnvironment(environment, env, { databaseUrl, authBaseUrl })
  const common: QualifyCommon = {
    command: 'qualify',
    operation: operation.toLowerCase(),
    actor: { userId: userId.toLowerCase(), sessionId: sessionId.toLowerCase() },
    environment,
    databaseUrl,
    authBaseUrl,
    authInternalToken,
  }
  if (preview) return { ...common, step: 'preview', previewFile: preview }
  const resultFile = flags.get('--resultado')
  if (!resultFile)
    throw new CriacoesCorteUsageError('--aplicar precisa de --resultado <arquivo novo>.')
  if (resolve(resultFile) === resolve(apply ?? ''))
    throw new CriacoesCorteUsageError('A prévia e o resultado precisam de arquivos diferentes.')
  if (flags.get('--confirmar') !== CRIACOES_CORTE_QUALIFY_CONFIRMATION)
    throw new CriacoesCorteUsageError(
      `Para gravar, confirme com --confirmar ${CRIACOES_CORTE_QUALIFY_CONFIRMATION}. Nada foi feito.`,
    )
  return {
    ...common,
    step: 'apply',
    previewFile: apply ?? '',
    resultFile,
    pauseMs: integerFlag(
      flags.get('--pausa-ms'),
      '--pausa-ms',
      CRIACOES_CORTE_PAUSE_DEFAULT_MS,
      0,
      5000,
    ),
    lockTimeoutMs: integerFlag(
      flags.get('--espera-trava-ms'),
      '--espera-trava-ms',
      CRIACOES_CORTE_LOCK_TIMEOUT_DEFAULT_MS,
      50,
      CRIACOES_CORTE_LOCK_TIMEOUT_MAX_MS,
    ),
  }
}

function countLines<K extends string>(values: readonly K[], labels: Record<K, string>): string[] {
  const counts = countBy(values)
  return (Object.keys(labels) as K[])
    .filter((key) => (counts[key] ?? 0) > 0)
    .map((key) => `  - ${counts[key]} · ${labels[key]}`)
}

/** Resumo da prévia do qualify: só contagens, nunca ids. */
export function formatCreationAnchoringPreviewSummary(
  preview: CreationAnchoringPreview,
  file: string,
): string {
  const pair = (value: { learnerProfile: number; adultAccount: number }) =>
    `${value.learnerProfile} | ${value.adultAccount}`
  const planned = preview.batches.flat()
  const domainCount = (domain: string) =>
    planned.filter((item) => item.domains.includes(domain as never)).length
  const lines = [
    'Prévia da ancoragem das criações (lote V3, nada foi gravado)',
    `Banco: ${preview.database} · fotografia ${preview.takenAt} · fonte ${preview.sourceMode}`,
    `Sujeitos V1 (perfis | adultos): ${pair(preview.owners)} · já com origem creations ${pair(preview.alreadyAnchored)}`,
    `Com histórico e sem âncora, sem V1 (perfis | adultos): ${pair(preview.historyOnly)}`,
    `Para ancorar: ${pair(splitByKind(planned.map((item) => item.subject)))} em ${preview.batches.length} lote(s) de até 200`,
    `  domínios a revisar: creations ${domainCount('creations')} · gamification ${domainCount('gamification')} · curriculum ${domainCount('curriculum')} · persona ${domainCount('persona')}`,
  ]
  const skipped = countLines<CreationAnchoringSkip>(
    preview.skipped.map((entry) => entry.reason),
    CREATION_ANCHORING_SKIPS,
  )
  lines.push(skipped.length ? 'Pulados:' : 'Pulados: nenhum', ...skipped)
  const review = countLines<CreationAnchoringReviewReason>(
    preview.needsReview.map((entry) => entry.reason),
    CREATION_ANCHORING_REVIEW_REASONS,
  )
  lines.push(review.length ? 'Não ancorados (só relatório):' : 'Não ancorados: nenhum', ...review)
  lines.push(
    `Auth: ${preview.stats.inspections} inspeção(ões), ${preview.stats.inspectionSplits} divisão(ões), ${preview.stats.lifecycleReads} leitura(s) do ciclo de vida · ${preview.stats.subjectsPerMinute} sujeitos por minuto`,
    `Prévia em ${file}`,
  )
  return lines.join('\n')
}

/** Resumo da aplicação do qualify: só contagens e tempos, nunca ids. */
export function formatCreationAnchoringResultSummary(
  result: CreationAnchoringResult,
  file: string,
): string {
  const lines = [
    'Ancoragem das criações (lote V3)',
    `Banco: ${result.database} · pausa entre sujeitos ${result.pauseMs} ms · espera por trava ${result.lockTimeoutMs} ms`,
  ]
  const states = countLines(
    result.outcomes.map((outcome) => outcome.state),
    CREATION_ANCHORING_OUTCOMES,
  )
  lines.push(states.length ? 'Sujeitos:' : 'Sujeitos: nenhum', ...states)
  const reasons = countLines<CreationAnchoringReviewReason>(
    result.outcomes.flatMap((outcome) => (outcome.reason ? [outcome.reason] : [])),
    CREATION_ANCHORING_REVIEW_REASONS,
  )
  if (reasons.length) lines.push('Motivos da revisão:', ...reasons.map((line) => `  ${line}`))
  const timing = (count: 'one' | 'more') => {
    const applied = result.outcomes.filter(
      (outcome) =>
        outcome.state === 'applied' &&
        (count === 'one' ? outcome.domains.length === 1 : outcome.domains.length > 1),
    )
    const tx = median(applied.flatMap((outcome) => outcome.transactionMs ?? [])),
      share = median(applied.flatMap((outcome) => outcome.shareHeldMs ?? []))
    return tx === null
      ? null
      : `${applied.length} sujeito(s): transação ${Math.round(tx)} ms, tabelas em SHARE ${share === null ? '-' : Math.round(share)} ms (medianas)`
  }
  const one = timing('one'),
    more = timing('more')
  if (one) lines.push(`Só creations: ${one}`)
  if (more) lines.push(`creations e domínios da Jornada: ${more}`)
  lines.push(
    `Auth: ${result.stats.inspections} inspeção(ões), ${result.stats.inspectionSplits} divisão(ões) · ${result.stats.subjectsPerMinute} sujeitos por minuto`,
  )
  if (result.stoppedBy)
    lines.push(`A rodada parou (${result.stoppedBy}). O parcial está no arquivo.`)
  lines.push(`Resultado em ${file}`)
  return lines.join('\n')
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
