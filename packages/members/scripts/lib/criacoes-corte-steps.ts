import { CreationCutSkipsSchema } from '@sistemazero/core/creations/creation-source-cut'
import { z } from 'zod'
import type {
  CreationActivationExpected,
  CreationSourceCutService,
} from '../../src/application/creations/creation-source-cut.service'
import type { CreationHistoryImportRepository } from '../../src/domain/ports/creation-history-import.port'
import type { CriacoesCorteStep } from './criacoes-corte-cli'

/**
 * Lote V4 (escuro): um passo do corte (precopy, freeze, capture, classify, import, abort, unfreeze;
 * no lote V7a também seal, activate e deactivate) em prévia ou aplicação. A prévia só lê e guarda a impressão do banco e as contagens; a aplicação confere a
 * prévia (passo, rodada, ambiente e impressão do banco) e grava pelo serviço do corte. O arquivo
 * tem os ids (só para o operador); a tela recebe só as contagens.
 */
export const CREATION_CUT_STEP_FILE_VERSION = 'criacoes-corte-passo-v1'
const counts = z.record(z.string(), z.union([z.number(), z.record(z.string(), z.number())]))
export const CreationCutStepFileSchema = z.object({
  version: z.literal(CREATION_CUT_STEP_FILE_VERSION),
  command: z.enum([
    'precopy',
    'freeze',
    'capture',
    'classify',
    'import',
    'abort',
    'unfreeze',
    'seal',
    'activate',
    'deactivate',
  ]),
  phase: z.enum(['preview', 'apply']),
  operation: z.uuid(),
  environment: z.enum(['staging', 'local']),
  database: z.string(),
  databaseFingerprint: z.string().regex(/^[0-9a-f]{64}$/),
  takenAt: z.string(),
  sourceMode: z.enum(['legacy', 'frozen', 'canonical']).nullable(),
  cutId: z.uuid().nullable(),
  summary: counts,
  report: z.unknown(),
})
export type CreationCutStepFile = z.infer<typeof CreationCutStepFileSchema>

export class CreationCutStepRefusedError extends Error {}

/** Lote V7a: o comando da prévia da ativação, guardado no arquivo do operador. */
const sha = z.string().regex(/^[0-9a-f]{64}$/)
export const CreationActivationExpectedSchema = z.strictObject({
  cutId: z.uuid(),
  expectedRevision: z.number().int().min(0),
  freeze: z.strictObject({ operationId: z.uuid(), version: z.literal(1) }),
  manifestHash: sha,
  importsRoot: sha,
  objectsRoot: sha,
  drainReceiptHash: sha,
  retirementRoot: sha,
})

type Actor = { userId: string; sessionId: string }

function flatten(report: Record<string, unknown>): CreationCutStepFile['summary'] {
  const summary: CreationCutStepFile['summary'] = {}
  for (const [name, value] of Object.entries(report)) {
    if (typeof value === 'number') summary[name] = value
    else if (
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.values(value).every((entry) => typeof entry === 'number')
    )
      summary[name] = value as Record<string, number>
  }
  return summary
}

export async function runCreationCutStep(
  input: {
    command: CriacoesCorteStep
    phase: 'preview' | 'apply'
    /** Só `unfreeze`: apaga também as linhas mudadas da prévia (o hash delas). */
    force?: boolean
    /** Só `activate` (lote V7a): aceita a lista de sujeitos pulados ativos da prévia. */
    acceptSkips?: boolean
    operation: string
    environment: 'staging' | 'local'
    actor: Actor
    preview?: CreationCutStepFile
  },
  deps: { service: CreationSourceCutService; imports: CreationHistoryImportRepository },
): Promise<CreationCutStepFile> {
  const selection = await deps.imports.select()
  if (input.phase === 'apply') {
    const preview = input.preview
    if (
      preview?.phase !== 'preview' ||
      preview.command !== input.command ||
      preview.operation !== input.operation ||
      preview.environment !== input.environment
    )
      throw new CreationCutStepRefusedError(
        'A prévia é de outro passo, rodada ou ambiente. Nada foi feito.',
      )
    if (preview.databaseFingerprint !== selection.databaseFingerprint)
      throw new CreationCutStepRefusedError('A prévia foi feita em outro banco. Nada foi feito.')
  }
  const apply = input.phase === 'apply'
  const run = input.operation
  let cutId = selection.openCut?.id ?? null
  let report: Record<string, unknown>
  switch (input.command) {
    case 'precopy':
      report = { ...(await deps.service.precopy(input.actor, { run, apply })) }
      break
    case 'freeze': {
      if (selection.sourceMode !== 'legacy' && !apply)
        throw new CreationCutStepRefusedError(
          `A fonte não está no legado (${selection.sourceMode ?? 'sem controle'}). Nada foi feito.`,
        )
      const skipped: Record<string, number> = {}
      for (const entry of selection.subjects)
        if (entry.skip) skipped[entry.skip] = (skipped[entry.skip] ?? 0) + 1
      report = {
        subjects: selection.subjects.length,
        importable: selection.subjects.filter((entry) => !entry.skip).length,
        skipped,
        frozen: 0,
      }
      if (apply) {
        const result = await deps.service.freeze(input.actor, { run })
        report.frozen = result.state === 'recorded' ? 1 : 0
        report.replayed = result.state === 'replayed' ? 1 : 0
      }
      break
    }
    case 'capture': {
      if (selection.sourceMode !== 'frozen')
        throw new CreationCutStepRefusedError('A fonte não está pausada (freeze). Nada foi feito.')
      if (!apply) {
        report = {
          openCut: selection.openCut ? 1 : 0,
          openCutRevision: selection.openCut?.revision ?? 0,
        }
        break
      }
      const result = await deps.service.capture(input.actor, { run })
      cutId = result.cut.id
      report = {
        begun: result.begun ? 1 : 0,
        pages: result.pages,
        items: result.cut.itemCount,
        unresolved: result.cut.unresolvedCount,
        revision: result.cut.revision,
      }
      break
    }
    case 'classify':
    case 'import': {
      if (!cutId)
        throw new CreationCutStepRefusedError('Não há corte aberto deste freeze. Nada foi feito.')
      if (input.preview?.cutId && input.preview.cutId !== cutId)
        throw new CreationCutStepRefusedError('O corte mudou desde a prévia. Nada foi feito.')
      report =
        input.command === 'classify'
          ? { ...(await deps.service.classify(input.actor, { run, cutId, apply })) }
          : { ...(await deps.service.import(input.actor, { run, cutId, apply })) }
      break
    }
    case 'abort': {
      if (!cutId)
        throw new CreationCutStepRefusedError('Não há corte aberto deste freeze. Nada foi feito.')
      if (input.preview?.cutId && input.preview.cutId !== cutId)
        throw new CreationCutStepRefusedError('O corte mudou desde a prévia. Nada foi feito.')
      report = { openCut: 1, openCutRevision: selection.openCut?.revision ?? 0, aborted: 0 }
      if (apply) {
        const view = await deps.service.abort(input.actor, { run, cutId })
        report.aborted = view.state === 'aborted' ? 1 : 0
      }
      break
    }
    case 'unfreeze': {
      if (selection.sourceMode !== 'frozen')
        throw new CreationCutStepRefusedError('A fonte não está pausada (freeze). Nada foi feito.')
      const now = await deps.service.unfreezePreview(input.actor)
      report = {
        openCuts: now.openCuts,
        abortedCuts: now.abortedCuts,
        purge: now.purge,
        changed: now.changed,
        changedRows: now.changedRows,
        changedHash: now.changedHash,
      }
      if (!apply) break
      let force: { changedHash: string } | undefined
      if (input.force) {
        const seen = z
          .object({ changedHash: z.string().nullable() })
          .safeParse(input.preview?.report)
        if (!seen.success || !seen.data.changedHash)
          throw new CreationCutStepRefusedError(
            'A prévia não tem linha mudada: não há o que forçar. Nada foi feito.',
          )
        force = { changedHash: seen.data.changedHash }
      }
      const result = await deps.service.unfreeze(input.actor, {
        run,
        ...(force ? { force } : {}),
      })
      report.unfrozen = result.state === 'recorded' ? 1 : 0
      report.replayed = result.state === 'replayed' ? 1 : 0
      report.purged = result.purged
      report.forced = result.forced ? 1 : 0
      break
    }
    case 'seal': {
      if (selection.sourceMode !== 'frozen')
        throw new CreationCutStepRefusedError('A fonte não está pausada (freeze). Nada foi feito.')
      if (!cutId)
        throw new CreationCutStepRefusedError('Não há corte aberto deste freeze. Nada foi feito.')
      if (input.preview?.cutId && input.preview.cutId !== cutId)
        throw new CreationCutStepRefusedError('O corte mudou desde a prévia. Nada foi feito.')
      let expected: z.infer<typeof CreationCutSkipsSchema> | undefined
      let expectedManifest: { revision: number; chainHash: string } | undefined
      if (apply) {
        // A prévia guarda os pulados e o estado do corte que ela viu (a revisão e a cadeia): a
        // aplicação sela exatamente esse estado, ou recusa se o corte andou.
        const seen = z
          .object({
            skips: CreationCutSkipsSchema,
            manifest: z.object({
              revision: z.number().int().min(0),
              chainHash: z.string().regex(/^[0-9a-f]{64}$/),
            }),
          })
          .safeParse(input.preview?.report)
        if (!seen.success)
          throw new CreationCutStepRefusedError(
            'A prévia não tem os pulados nem o estado do corte. Faça a prévia de novo. Nada foi feito.',
          )
        expected = seen.data.skips
        expectedManifest = seen.data.manifest
      }
      report = {
        ...(await deps.service.seal(input.actor, {
          run,
          cutId,
          apply,
          ...(expected ? { expected } : {}),
          ...(expectedManifest ? { expectedManifest } : {}),
        })),
      }
      break
    }
    case 'activate': {
      if (selection.sourceMode !== 'frozen')
        throw new CreationCutStepRefusedError('A fonte não está pausada (freeze). Nada foi feito.')
      if (!cutId)
        throw new CreationCutStepRefusedError('Não há corte selado deste freeze. Nada foi feito.')
      if (input.preview?.cutId && input.preview.cutId !== cutId)
        throw new CreationCutStepRefusedError('O corte mudou desde a prévia. Nada foi feito.')
      let expected: CreationActivationExpected | undefined
      if (apply) {
        const seen = z
          .object({ command: CreationActivationExpectedSchema })
          .safeParse(input.preview?.report)
        if (!seen.success)
          throw new CreationCutStepRefusedError(
            'A prévia não tem o comando da ativação. Faça a prévia de novo. Nada foi feito.',
          )
        expected = seen.data.command
      }
      let acceptedSkipsRoot: string | undefined
      if (apply && input.acceptSkips) {
        const seen = z
          .object({ activeSkipped: z.object({ root: z.string().regex(/^[0-9a-f]{64}$/) }) })
          .safeParse(input.preview?.report)
        if (!seen.success)
          throw new CreationCutStepRefusedError(
            'A prévia não tem a lista dos sujeitos pulados. Faça a prévia de novo. Nada foi feito.',
          )
        acceptedSkipsRoot = seen.data.activeSkipped.root
      }
      const result = await deps.service.activate(input.actor, {
        run,
        cutId,
        apply,
        ...(expected ? { expected } : {}),
        ...(acceptedSkipsRoot ? { acceptedSkipsRoot } : {}),
      })
      const preview = result.preview
      report = {
        keys: preview.imports.keys,
        commits: preview.imports.commits,
        itemsWithoutCommit: preview.itemsWithoutCommit,
        admissionsWithoutCommit: preview.admissionsWithoutCommit,
        objects: { measured: preview.objects.measured, planned: preview.objects.planned },
        objectsUnequal: preview.objects.unequal,
        rows: preview.rows,
        nativeRows: preview.native.rows,
        skipped: preview.cut.skipped?.items ?? 0,
        // Os sujeitos pulados ativos com histórico, por motivo (a lista com ids só no arquivo).
        activeSkippedSubjects: preview.activeSkipped.subjects,
        activeSkippedReasons: { ...preview.activeSkipped.reasons },
        activeSkippedAccepted: acceptedSkipsRoot ? 1 : 0,
        drainPending: preview.blockers.drain_pending ?? 0,
        blockers: { ...preview.blockers },
        activated: result.state === 'recorded' ? 1 : 0,
        replayed: result.state === 'replayed' ? 1 : 0,
        drainReadyAt: preview.drainReadyAt,
        command: preview.command,
        activeSkipped: preview.activeSkipped,
      }
      break
    }
    case 'deactivate': {
      if (selection.sourceMode !== 'canonical')
        throw new CreationCutStepRefusedError(
          'A fonte não está virada (canonical). Nada foi feito.',
        )
      const result = await deps.service.deactivate(input.actor, { run, apply })
      const proof = result.preview.proof
      cutId = result.preview.cut.id
      report = {
        nativeRows: proof.nativeRows,
        nativeIntents: proof.nativeIntents,
        baselineRows: proof.baselineRows,
        baselineIntents: proof.baselineIntents,
        changedSubjects: proof.changedSubjects,
        importedRows: proof.importedRows,
        importedRowsChanged: proof.importedRowsChanged,
        importedRowsMissing: proof.importedRowsMissing,
        erasedDuringFreeze: proof.erasedDuringFreeze,
        zeroNativeWrites: proof.zeroNativeWrites ? 1 : 0,
        deactivated: result.state === 'recorded' ? 1 : 0,
        replayed: result.state === 'replayed' ? 1 : 0,
      }
      break
    }
  }
  return CreationCutStepFileSchema.parse({
    version: CREATION_CUT_STEP_FILE_VERSION,
    command: input.command,
    phase: input.phase,
    operation: input.operation,
    environment: input.environment,
    database: selection.database,
    databaseFingerprint: selection.databaseFingerprint,
    takenAt: selection.takenAt,
    sourceMode: selection.sourceMode,
    cutId,
    summary: flatten(report),
    report,
  })
}

const STEP_TITLES: Record<CriacoesCorteStep, string> = {
  precopy: 'Pré-cópia dos arquivos (o legado segue vivo)',
  freeze: 'Pausa da fonte (freeze)',
  capture: 'Captura do corte',
  classify: 'Classificação automática (só fatos exatos do Auth)',
  import: 'Importação no escuro (admissão e commit por chave)',
  abort: 'Abort do corte aberto',
  unfreeze: 'Volta ao legado (apaga a cópia importada; o V1 nunca muda)',
  seal: 'Selo do manifesto (os pulados ficam registrados, com o motivo)',
  activate: 'Ativação da fonte canônica (CAS da pausa com o corte selado)',
  deactivate: 'Desativação (de volta à pausa, só sem escrita nativa)',
}

const V7A_STEPS = new Set<CriacoesCorteStep>(['seal', 'activate', 'deactivate'])

/** O resumo da tela: só contagens, nunca ids. */
export function formatCreationCutStepSummary(file: CreationCutStepFile, path: string): string {
  const lines = [
    `${STEP_TITLES[file.command]} · lote ${V7A_STEPS.has(file.command) ? 'V7a' : 'V4'} · ${file.phase === 'preview' ? 'prévia, nada foi gravado' : 'aplicado'}`,
    `Banco: ${file.database} · fonte ${file.sourceMode ?? 'sem controle'} · corte ${file.cutId ? 'aberto' : 'nenhum'}`,
  ]
  for (const [name, value] of Object.entries(file.summary)) {
    if (typeof value === 'number') lines.push(`  ${name}: ${value}`)
    else {
      const entries = Object.entries(value)
      lines.push(
        `  ${name}: ${entries.length ? entries.map(([key, n]) => `${key} ${n}`).join(' · ') : 'nenhum'}`,
      )
    }
  }
  lines.push(`${file.phase === 'preview' ? 'Prévia' : 'Resultado'} em ${path}`)
  return lines.join('\n')
}
