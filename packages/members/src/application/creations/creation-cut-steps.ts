import { CreationCutSkipsSchema } from '@sistemazero/core/creations/creation-source-cut'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { creationHistoryImportNonce } from '../../domain/creations/creation-history-import'
import type {
  CreationHistoryImportRepository,
  CreationImportSelection,
} from '../../domain/ports/creation-history-import.port'
import type {
  CreationActivationExpected,
  CreationDeactivationExpected,
  CreationSourceCutService,
} from './creation-source-cut.service'

/**
 * Virada das criações: os passos do corte, cada um com prévia e aplicação, pelo serviço do corte do
 * Members (`CreationSourceCutService`), nunca pelo banco direto. O CLI do operador
 * (`scripts/criacoes-corte.ts`) e as rotas de administração (lote V7b-admin) usam este mesmo
 * executor, as mesmas palavras e as mesmas conferências.
 */
export const CREATION_CUT_STEP_COMMANDS = [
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
] as const
export type CreationCutStep = (typeof CREATION_CUT_STEP_COMMANDS)[number]
/** A palavra que o operador digita para gravar cada passo. */
export const CREATION_CUT_STEP_CONFIRMATIONS: Record<CreationCutStep, string> = {
  precopy: 'PRECOPIAR',
  freeze: 'CONGELAR',
  capture: 'CAPTURAR',
  classify: 'CLASSIFICAR',
  import: 'IMPORTAR',
  abort: 'ABORTAR',
  unfreeze: 'VOLTAR',
  seal: 'SELAR',
  activate: 'ATIVAR',
  deactivate: 'DESATIVAR',
}
/**
 * A volta forçada (só no `unfreeze` aplicado): apaga também as linhas importadas que mudaram
 * depois da importação, as mesmas da prévia (o hash delas). Fica gravada no livro da volta.
 */
export const CREATION_CUT_UNFREEZE_FORCE_CONFIRMATION = 'FORCAR-VOLTA'
/**
 * Lote V7a: a segunda palavra da ativação com sujeitos pulados ativos com histórico (só na
 * ativação aplicada). Aceita a lista da prévia (a raiz dela); só na staging.
 */
export const CREATION_CUT_ACCEPT_SKIPS_CONFIRMATION = 'ACEITAR-PULADOS'
/**
 * A palavra da ancoragem (lote V3), a mesma em qualquer modo. Depois da virada (`canonical`), a
 * ancoragem roda pela mesma prévia e aplicação (`CreationSubjectAnchoringService`) só para quem tem
 * histórico sem âncora e nenhuma linha V1; sem login recente, como antes da virada.
 */
export const CREATION_CUT_QUALIFY_CONFIRMATION = 'ANCORAR'

/**
 * Lote V4 (escuro): um passo do corte (precopy, freeze, capture, classify, import, abort, unfreeze;
 * no lote V7a também seal, activate e deactivate) em prévia ou aplicação. A prévia só lê e guarda a impressão do banco e as contagens; a aplicação confere a
 * prévia (passo, rodada, ambiente e impressão do banco) e grava pelo serviço do corte. O arquivo
 * tem os ids (só para o operador); a tela recebe só as contagens.
 *
 * Versão 2 (revisão de segurança, 08/12/2026): o arquivo leva o vínculo (`binding`) com o estado
 * que a prévia viu, e a aplicação recusa quando ele não é mais o de agora. A versão 1 (sem o
 * vínculo) recusa com o recado de refazer a prévia (`parseCreationCutStepPreview`).
 */
export const CREATION_CUT_STEP_FILE_VERSION = 'criacoes-corte-passo-v2'
const PREVIOUS_STEP_FILE_VERSIONS: ReadonlySet<unknown> = new Set(['criacoes-corte-passo-v1'])
const counts = z.record(z.string(), z.union([z.number(), z.record(z.string(), z.number())]))
const sha = z.string().regex(/^[0-9a-f]{64}$/)
/**
 * O que a prévia viu, em todo passo, e a aplicação exige igual:
 * - `freezeOperationId`: a operação na linha de controle da fonte (o freeze em `frozen`; em
 *   `canonical`, a ativação; null no legado). Outro freeze, a volta ao legado ou uma virada
 *   recusam;
 * - `openCut`: o corte aberto desse freeze (o id e a revisão), conferido onde conta;
 * - `activation`: só na desativação, a ativação e o corte ativado (id, revisão e cadeia) que a
 *   prévia mostrou. Outra ativação recusa.
 */
export const CreationCutStepBindingSchema = z.strictObject({
  freezeOperationId: IdentityUuidSchema.nullable(),
  openCut: z.strictObject({ id: IdentityUuidSchema, revision: z.number().int().min(0) }).nullable(),
  activation: z
    .strictObject({
      operationId: IdentityUuidSchema,
      cutId: IdentityUuidSchema,
      revision: z.number().int().min(0),
      chainHash: sha,
    })
    .nullable(),
})
export type CreationCutStepBinding = z.infer<typeof CreationCutStepBindingSchema>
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
  binding: CreationCutStepBindingSchema,
  summary: counts,
  report: z.unknown(),
})
export type CreationCutStepFile = z.infer<typeof CreationCutStepFileSchema>

export class CreationCutStepRefusedError extends Error {}

/**
 * Lê a prévia guardada (o arquivo do CLI ou o selo da página). A versão anterior, sem o vínculo
 * com o estado que a prévia viu, recusa com o recado de refazer a prévia.
 */
export function parseCreationCutStepPreview(raw: unknown): CreationCutStepFile {
  const version =
    raw && typeof raw === 'object' ? (raw as { version?: unknown }).version : undefined
  if (PREVIOUS_STEP_FILE_VERSIONS.has(version))
    throw new CreationCutStepRefusedError(
      `A prévia é da versão anterior (${String(version)}), sem o vínculo com a pausa e o corte que ela viu. Faça a prévia de novo. Nada foi feito.`,
    )
  const parsed = CreationCutStepFileSchema.safeParse(raw)
  if (!parsed.success)
    throw new CreationCutStepRefusedError(
      'A prévia não pôde ser lida ou não é uma prévia do corte. Nada foi feito.',
    )
  return parsed.data
}

const STALE_FREEZE =
  'A pausa da fonte mudou desde a prévia (um freeze novo, a volta ao legado ou a virada). Faça a prévia de novo. Nada foi feito.'
const STALE_ACTIVATION =
  'A ativação que a prévia mostrou não é mais a de agora (a fonte foi desativada, ou desativada e ativada de novo). Faça a prévia de novo. Nada foi feito.'

function liveBinding(selection: CreationImportSelection): CreationCutStepBinding {
  return {
    freezeOperationId: selection.freezeOperationId,
    openCut: selection.openCut
      ? { id: selection.openCut.id, revision: selection.openCut.revision }
      : null,
    activation: null,
  }
}

const sameOpenCut = (a: CreationCutStepBinding['openCut'], b: CreationCutStepBinding['openCut']) =>
  a?.id === b?.id && a?.revision === b?.revision

/**
 * A operação da fonte que a prévia viu ainda é a de agora. A exceção é o freeze desta mesma rodada
 * (a prévia viu o legado e o freeze já foi gravado): aplicar de novo devolve `replayed`.
 */
function assertSameSourceOperation(
  command: CreationCutStep,
  run: string,
  seen: CreationCutStepBinding,
  live: CreationCutStepBinding,
) {
  if (seen.freezeOperationId === live.freezeOperationId) return
  if (
    command === 'freeze' &&
    seen.freezeOperationId === null &&
    live.freezeOperationId === creationHistoryImportNonce(run, 'freeze')
  )
    return
  throw new CreationCutStepRefusedError(command === 'deactivate' ? STALE_ACTIVATION : STALE_FREEZE)
}

/** Lote V7a: o comando da prévia da ativação, guardado no arquivo do operador. */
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
    command: CreationCutStep
    phase: 'preview' | 'apply'
    /** Só `unfreeze`: apaga também as linhas mudadas da prévia (o hash delas). */
    force?: boolean
    /** Só `activate` (lote V7a): aceita a lista de sujeitos pulados ativos da prévia. */
    acceptSkips?: boolean
    operation: string
    environment: 'staging' | 'local'
    actor: Actor
    preview?: CreationCutStepFile
    /**
     * Lote V7b-admin: o tempo que a aplicação pode gastar (pré-cópia, classificação e importação).
     * Acabou: o relatório vem com `partial: 1`, e repetir a mesma rodada continua de onde parou.
     */
    budgetMs?: number
  },
  deps: { service: CreationSourceCutService; imports: CreationHistoryImportRepository },
): Promise<CreationCutStepFile> {
  const selection = await deps.imports.select()
  const binding = liveBinding(selection)
  let seen: CreationCutStepBinding | null = null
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
    seen = preview.binding
    assertSameSourceOperation(input.command, input.operation, seen, binding)
  }
  const apply = input.phase === 'apply'
  const run = input.operation
  let cutId = selection.openCut?.id ?? null
  let report: Record<string, unknown>
  switch (input.command) {
    case 'precopy':
      report = {
        ...(await deps.service.precopy(input.actor, {
          run,
          apply,
          ...(apply && input.budgetMs ? { budgetMs: input.budgetMs } : {}),
        })),
      }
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
      // A captura abre o corte que falta (a revisão anda nela mesma): só o corte visto conta.
      if (seen?.openCut && seen.openCut.id !== binding.openCut?.id)
        throw new CreationCutStepRefusedError('O corte mudou desde a prévia. Nada foi feito.')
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
      const budget = apply && input.budgetMs ? { budgetMs: input.budgetMs } : {}
      report =
        input.command === 'classify'
          ? { ...(await deps.service.classify(input.actor, { run, cutId, apply, ...budget })) }
          : { ...(await deps.service.import(input.actor, { run, cutId, apply, ...budget })) }
      break
    }
    case 'abort': {
      if (!cutId)
        throw new CreationCutStepRefusedError('Não há corte aberto deste freeze. Nada foi feito.')
      if (input.preview?.cutId && input.preview.cutId !== cutId)
        throw new CreationCutStepRefusedError('O corte mudou desde a prévia. Nada foi feito.')
      if (seen && !sameOpenCut(seen.openCut, binding.openCut))
        throw new CreationCutStepRefusedError(
          'O corte andou desde a prévia (outra revisão). Faça a prévia de novo. Nada foi feito.',
        )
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
      // O que a volta apaga depende dos cortes do freeze: um corte aberto ou abortado depois da
      // prévia muda a conta, então a prévia vale só com os mesmos cortes.
      if (seen && !sameOpenCut(seen.openCut, binding.openCut))
        throw new CreationCutStepRefusedError(
          'Os cortes deste freeze mudaram desde a prévia. Faça a prévia de novo. Nada foi feito.',
        )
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
      // O freeze da prévia vai junto: o serviço recusa outro, e o repositório confere sob a trava.
      const result = await deps.service.unfreeze(input.actor, {
        run,
        ...(seen?.freezeOperationId ? { expectedFreezeOperationId: seen.freezeOperationId } : {}),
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
      // A aplicação desativa a ativação que a prévia mostrou (o serviço recusa outra, e o
      // repositório confere a ativação, o corte, a revisão e a cadeia sob a trava).
      let expected: CreationDeactivationExpected | undefined
      if (apply) {
        if (!seen?.activation)
          throw new CreationCutStepRefusedError(
            'A prévia não tem a ativação que ela mostrou. Faça a prévia de novo. Nada foi feito.',
          )
        expected = {
          activationOperationId: seen.activation.operationId,
          cutId: seen.activation.cutId,
          expectedRevision: seen.activation.revision,
          expectedChainHash: seen.activation.chainHash,
        }
      }
      const result = await deps.service.deactivate(input.actor, {
        run,
        apply,
        ...(expected ? { expected } : {}),
      })
      const proof = result.preview.proof
      cutId = result.preview.cut.id
      binding.activation = {
        operationId: result.preview.activation.command.id,
        cutId: result.preview.cut.id,
        revision: result.preview.cut.revision,
        chainHash: result.preview.cut.chainHash,
      }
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
    binding,
    summary: flatten(report),
    report,
  })
}
