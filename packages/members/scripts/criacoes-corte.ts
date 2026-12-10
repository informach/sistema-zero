/**
 * Virada geral do armazenamento das criações: a ferramenta do operador.
 *
 *   CRIACOES_CORTE_DATABASE_URL=... bun scripts/criacoes-corte.ts inventory \
 *     [--json <arquivo>] [--lista <arquivo>]
 *
 * `inventory` (lote V0) só lê, numa transação READ ONLY em REPEATABLE READ (uma fotografia só):
 * o modo da fonte e os cortes abertos, as linhas V1 por tabela e público (lápides, reservas em voo,
 * bytes guardados), os sujeitos V1 por classe (com âncora, com origem `creations`, sem âncora com
 * histórico, perfil da escola, cercado, com apagamento registrado, em conflito), as linhas
 * canônicas por classe do sujeito, os livros do histórico e do corte, e a lista de bloqueios. A
 * tela recebe só um resumo com contagens. `--json` grava o objeto inteiro e `--lista` grava a lista
 * por sujeito (ids e estado, nunca nome, e-mail ou conteúdo), sempre em arquivo novo (não
 * sobrescreve), nunca na tela. Nada lista o R2.
 *
 * Sem a URL explícita não roda.
 *
 * `qualify` (lote V3) ancora os sujeitos V1 pela revisão da Jornada (serviço
 * `CreationSubjectAnchoringService`), em dois passos: `--previa` só lê e grava a seleção, os
 * pulados e os hashes esperados; `--aplicar` grava âncora, recibo e origem por sujeito e escreve o
 * resultado. Fontes explícitas (DATABASE_URL, AUTH_BASE_URL, AUTH_INTERNAL_TOKEN e a sessão do
 * operador em CRIACOES_CORTE_SESSAO), `--expect-environment` conferido com o ambiente de verdade.
 * Ids só nos arquivos (novos, 0600); a tela recebe contagens.
 *
 * Lote V4 (escuro): `precopy`, `freeze`, `capture`, `classify`, `import`, `abort` e `unfreeze`, cada um com
 * `--previa <arquivo>` (só lê) e `--aplicar <prévia> --resultado <arquivo> --confirmar <PALAVRA>`,
 * as mesmas fontes explícitas e o mesmo `--expect-environment` do qualify, pelo serviço do corte
 * (`CreationSourceCutService`). Lote V7a: `seal` (SELAR), `activate` (ATIVAR) e `deactivate`
 * (DESATIVAR), no mesmo molde.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { DomainError } from '@sistemazero/core/errors'
import { CreationSourceCutService } from '../src/application/creations/creation-source-cut.service'
import { CreationSubjectAnchoringService } from '../src/application/creations/creation-subject-anchoring.service'
import {
  type CreationAnchoringPreview,
  CreationAnchoringPreviewSchema,
} from '../src/domain/creations/creation-subject-anchoring'
import { createHistoryIdentitySourceHttpGateway } from '../src/infrastructure/gateways/history-identity-source-http.gateway'
import { createLearningEventDeliveryLifecycleHttpGateway } from '../src/infrastructure/gateways/learning-event-delivery-lifecycle-http.gateway'
import { readCreationCutInventory } from '../src/infrastructure/persistence/drizzle/creation-cut-inventory'
import { DrizzleCreationHistoryClassificationRepository } from '../src/infrastructure/persistence/drizzle/creation-history-classification.repository'
import { DrizzleCreationHistoryImportRepository } from '../src/infrastructure/persistence/drizzle/creation-history-import.repository'
import { DrizzleCreationSourceRepository } from '../src/infrastructure/persistence/drizzle/creation-source.repository'
import { DrizzleCreationSourceActivationRepository } from '../src/infrastructure/persistence/drizzle/creation-source-activation.repository'
import { DrizzleCreationSourceCutRepository } from '../src/infrastructure/persistence/drizzle/creation-source-cut.repository'
import { DrizzleCreationSubjectAnchoringStore } from '../src/infrastructure/persistence/drizzle/creation-subject-anchoring'
import { createDbConnection } from '../src/infrastructure/persistence/drizzle/db'
import { DrizzleJourneyHistoryReviewRepository } from '../src/infrastructure/persistence/drizzle/journey-history-review.repository'
import {
  CRIACOES_CORTE_USAGE,
  type CriacoesCorteCommand,
  type CriacoesCorteStepCommand,
  CriacoesCorteUsageError,
  formatCreationAnchoringPreviewSummary,
  formatCreationAnchoringResultSummary,
  formatCreationCutInventorySummary,
  parseCriacoesCorteArgs,
} from './lib/criacoes-corte-cli'
import {
  type CreationCutStepFile,
  CreationCutStepRefusedError,
  formatCreationCutStepSummary,
  parseCreationCutStepPreview,
  runCreationCutStep,
} from './lib/criacoes-corte-steps'

/** Arquivo novo, só para quem roda (a lista tem ids de sujeitos). */
function writePrivate(file: string, value: unknown) {
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, { flag: 'wx', mode: 0o600 })
}

async function main(): Promise<number> {
  let options: ReturnType<typeof parseCriacoesCorteArgs>
  try {
    options = parseCriacoesCorteArgs(process.argv.slice(2), process.env)
  } catch (error) {
    if (!(error instanceof CriacoesCorteUsageError)) throw error
    console.error(error.message)
    return 2
  }
  if (options.command === 'help') {
    console.log(CRIACOES_CORTE_USAGE)
    return 0
  }
  if (options.command === 'qualify') return qualify(options)
  if (options.command !== 'inventory') return step(options)
  for (const file of [options.json, options.list])
    if (file && existsSync(file)) {
      console.error(`O arquivo ${file} já existe. Escolha um arquivo novo. Nada foi lido.`)
      return 2
    }
  const connection = createDbConnection(options.databaseUrl, {
    max: 1,
    statementTimeoutMs: 120_000,
  })
  try {
    const { inventory, subjects } = await readCreationCutInventory(connection.db, {
      subjects: options.list !== null,
    })
    if (options.json) writePrivate(options.json, inventory)
    if (options.list)
      writePrivate(options.list, {
        version: inventory.version,
        database: inventory.database,
        takenAt: inventory.takenAt,
        subjects: subjects ?? [],
      })
    console.log(formatCreationCutInventorySummary(inventory, options))
    return 0
  } finally {
    await connection.close()
  }
}

type QualifyCommand = Extract<CriacoesCorteCommand, { command: 'qualify' }>

/** Lote V3: prévia ou aplicação. Erro sem ids nem SQL na tela; o resultado parcial fica no arquivo. */
async function qualify(options: QualifyCommand): Promise<number> {
  const output = options.step === 'preview' ? options.previewFile : options.resultFile
  if (existsSync(output)) {
    console.error(`O arquivo ${output} já existe. Escolha um arquivo novo. Nada foi feito.`)
    return 2
  }
  let preview: CreationAnchoringPreview | null = null
  if (options.step === 'apply') {
    try {
      preview = CreationAnchoringPreviewSchema.parse(
        JSON.parse(readFileSync(options.previewFile, 'utf8')),
      )
    } catch {
      console.error('A prévia não pôde ser lida ou não é uma prévia do qualify. Nada foi feito.')
      return 2
    }
    // O resultado é reservado antes de conectar: uma falha ao gravar depois nunca some com ele.
    try {
      writePrivate(options.resultFile, { reservado: true })
    } catch {
      console.error(`O arquivo ${options.resultFile} não pôde ser criado. Nada foi feito.`)
      return 2
    }
  }
  const connection = createDbConnection(options.databaseUrl, {
    max: 1,
    statementTimeoutMs: 120_000,
  })
  const clock = () => new Date()
  const service = new CreationSubjectAnchoringService({
    identities: createHistoryIdentitySourceHttpGateway({
      baseUrl: options.authBaseUrl,
      internalToken: options.authInternalToken,
      clock,
    }),
    lifecycle: createLearningEventDeliveryLifecycleHttpGateway({
      baseUrl: options.authBaseUrl,
      internalToken: options.authInternalToken,
      clock,
    }),
    reviews: new DrizzleJourneyHistoryReviewRepository(connection.db, clock),
    store: new DrizzleCreationSubjectAnchoringStore(connection.db),
    clock,
  })
  try {
    if (options.step === 'preview' || !preview) {
      try {
        const result = await service.preview(options.actor, {
          operation: options.operation,
          environment: options.environment,
        })
        writePrivate(output, result)
        console.log(formatCreationAnchoringPreviewSummary(result, output))
        return 0
      } catch (error) {
        console.error(
          error instanceof DomainError || error instanceof RangeError
            ? `Nada foi feito: ${error.message}`
            : 'Nada foi feito: confira as fontes, a sessão do operador e o banco antes de repetir.',
        )
        return 1
      }
    }
    const result = CreationSubjectAnchoringService.emptyResult({
      operation: options.operation,
      database: preview.database,
      previewSha256: CreationSubjectAnchoringService.previewSha256(preview),
      pauseMs: options.pauseMs,
      lockTimeoutMs: options.lockTimeoutMs,
      startedAt: clock().toISOString(),
    })
    let code = 0
    try {
      await service.apply(options.actor, preview, options, result)
    } catch (error) {
      code = 1
      console.error(
        error instanceof DomainError || error instanceof RangeError
          ? `A rodada parou: ${error.message}`
          : 'A rodada parou por um erro inesperado.',
      )
    }
    let saved = true
    try {
      writeFileSync(options.resultFile, `${JSON.stringify(result, null, 2)}\n`, {
        flag: 'w',
        mode: 0o600,
      })
    } catch {
      saved = false
      code = 1
    }
    console.log(formatCreationAnchoringResultSummary(result, options.resultFile))
    if (!saved)
      console.error(
        `O resultado não pôde ser gravado em ${options.resultFile}. As contagens acima valem; repetir a mesma prévia com a mesma operação devolve os aplicados como repetidos.`,
      )
    else if (code !== 0)
      console.error(
        'Repetir a mesma prévia com a mesma operação devolve os aplicados como repetidos e continua o resto.',
      )
    return code
  } finally {
    await connection.close()
  }
}

/** Lote V4: um passo do corte. Erro sem ids nem SQL na tela; o arquivo tem o relatório inteiro. */
async function step(options: CriacoesCorteStepCommand): Promise<number> {
  const output = options.step === 'preview' ? options.previewFile : options.resultFile
  if (existsSync(output)) {
    console.error(`O arquivo ${output} já existe. Escolha um arquivo novo. Nada foi feito.`)
    return 2
  }
  let preview: CreationCutStepFile | undefined
  if (options.step === 'apply') {
    try {
      // A prévia da versão anterior (sem o vínculo com a pausa e o corte) recusa com o recado.
      preview = parseCreationCutStepPreview(JSON.parse(readFileSync(options.previewFile, 'utf8')))
    } catch (error) {
      console.error(
        error instanceof CreationCutStepRefusedError
          ? error.message
          : 'A prévia não pôde ser lida ou não é uma prévia do corte. Nada foi feito.',
      )
      return 2
    }
    try {
      writePrivate(options.resultFile, { reservado: true })
    } catch {
      console.error(`O arquivo ${options.resultFile} não pôde ser criado. Nada foi feito.`)
      return 2
    }
  }
  const connection = createDbConnection(options.databaseUrl, {
    max: 1,
    statementTimeoutMs: 120_000,
  })
  const clock = () => new Date()
  const imports = new DrizzleCreationHistoryImportRepository(connection.db, clock)
  const service = new CreationSourceCutService({
    source: createHistoryIdentitySourceHttpGateway({
      baseUrl: options.authBaseUrl,
      internalToken: options.authInternalToken,
      clock,
    }),
    controls: new DrizzleCreationSourceRepository(connection.db, clock),
    cuts: new DrizzleCreationSourceCutRepository(connection.db, clock),
    classifier: new DrizzleCreationHistoryClassificationRepository(connection.db, clock),
    imports,
    activation: new DrizzleCreationSourceActivationRepository(connection.db, clock),
    clock,
  })
  try {
    const file = await runCreationCutStep(
      {
        command: options.command,
        phase: options.step,
        force: options.force,
        acceptSkips: options.acceptSkips,
        operation: options.operation,
        environment: options.environment,
        actor: options.actor,
        ...(preview ? { preview } : {}),
      },
      { service, imports },
    )
    writeFileSync(output, `${JSON.stringify(file, null, 2)}\n`, {
      flag: options.step === 'preview' ? 'wx' : 'w',
      mode: 0o600,
    })
    console.log(formatCreationCutStepSummary(file, output))
    return 0
  } catch (error) {
    const known =
      error instanceof DomainError ||
      error instanceof RangeError ||
      error instanceof CreationCutStepRefusedError
    console.error(
      options.step === 'preview'
        ? `Nada foi feito: ${known ? error.message : 'confira as fontes, a sessão do operador e o banco antes de repetir.'}`
        : `O passo parou: ${known ? error.message : 'erro inesperado.'} Repetir a mesma prévia com a mesma operação devolve o já feito como repetido e continua o resto.`,
    )
    return 1
  } finally {
    await connection.close()
  }
}

process.exitCode = await main()
