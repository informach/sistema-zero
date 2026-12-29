import { Sha256Schema } from '@sistemazero/core/contracts'
import {
  compareCreationHistoryKeys,
  creationHistoryKeyText,
} from '@sistemazero/core/creations/creation-history-key'
import {
  CreationCutCommandSchema,
  type CreationCutImportAdmissionSchema,
  type CreationCutImportCommitSchema,
  CreationCutOperationResultSchema,
  type CreationCutSkips,
  CreationCutSkipsSchema,
  type CreationCutView,
  CreationCutViewSchema,
  type CreationSourceActivate,
  CreationSourceActivateSchema,
  type CreationSourceDeactivate,
  creationCutInitialHash,
  creationCutPageHash,
  creationCutRequestHash,
  creationCutValueHash,
} from '@sistemazero/core/creations/creation-source-cut'
import { DomainError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { CreationHistoryAuditSchema } from './creation-history'

/** An immutable administrative receipt. No student SID or document belongs in this ledger. */
export const CreationCutOperationRecordSchema = z
  .strictObject({
    version: z.literal('creation-source-cut-operation-v1'),
    actorId: IdentityUuidSchema,
    command: CreationCutCommandSchema,
    requestHash: Sha256Schema,
    beforeView: CreationCutViewSchema.nullable(),
    result: CreationCutOperationResultSchema,
    createdAt: z.iso.datetime({ precision: 6 }),
  })
  .superRefine((record, ctx) => {
    const command = record.command,
      before = record.beforeView,
      after = record.result.view
    if (
      creationCutRequestHash(record.actorId, command) !== record.requestHash ||
      record.result.view.id !== (command.action === 'begin' ? command.id : command.cutId) ||
      record.result.view.updatedAt !== record.createdAt ||
      (command.action === 'begin' && record.result.view.revision !== 0) ||
      (command.action !== 'begin' && record.result.view.revision !== command.expectedRevision + 1)
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Recibo do manifesto não correlacionado ao comando.',
      })
    if (command.action === 'begin') {
      if (
        before !== null ||
        after.state !== 'capturing' ||
        after.pageCount !== 0 ||
        after.itemCount !== 0 ||
        after.unresolvedCount !== 0 ||
        after.lastCursor !== null ||
        after.endReached ||
        record.result.items.length !== 0 ||
        after.freeze.operationId !== command.freeze.operationId ||
        after.freeze.version !== command.freeze.version ||
        after.createdAt !== record.createdAt ||
        after.chainHash !== creationCutInitialHash(command.id, command.freeze)
      )
        ctx.addIssue({ code: 'custom', message: 'Abertura do manifesto divergente.' })
    } else if (
      !before ||
      before.id !== command.cutId ||
      before.revision !== command.expectedRevision ||
      before.freeze.operationId !== after.freeze.operationId ||
      before.freeze.version !== after.freeze.version ||
      before.createdAt !== after.createdAt ||
      before.state === 'aborted' ||
      (before.state === 'activated' && command.action !== 'deactivate')
    )
      ctx.addIssue({ code: 'custom', message: 'Transição sem estado anterior correlacionado.' })
    else if (
      (command.action === 'capture' &&
        (before.state !== 'capturing' ||
          (after.state !== 'capturing' && after.state !== 'captured'))) ||
      (command.action === 'reconcile' &&
        (before.state !== after.state ||
          (before.state !== 'capturing' && before.state !== 'captured'))) ||
      (command.action === 'seal_manifest' &&
        (before.state !== 'captured' ||
          after.state !== 'manifest_sealed' ||
          command.expectedChainHash !== before.chainHash)) ||
      (command.action === 'abort' &&
        (after.state !== 'aborted' || command.expectedChainHash !== before.chainHash)) ||
      ((command.action === 'import_admission' || command.action === 'import_commit') &&
        (before.state !== 'captured' || after.state !== 'captured')) ||
      // Virada, lote V7a: a ativação sai do manifesto selado; a desativação volta a ele.
      (command.action === 'activate' &&
        (before.state !== 'manifest_sealed' ||
          after.state !== 'activated' ||
          command.manifestHash !== before.manifestHash ||
          command.freeze.operationId !== before.freeze.operationId ||
          command.freeze.version !== before.freeze.version)) ||
      (command.action === 'deactivate' &&
        (before.state !== 'activated' ||
          after.state !== 'manifest_sealed' ||
          command.expectedChainHash !== before.chainHash))
    )
      ctx.addIssue({ code: 'custom', message: 'Ação incompatível com os estados do manifesto.' })
    // Lote V7a: os pulados nascem só no selo e não mudam depois dele.
    if (
      before &&
      command.action !== 'begin' &&
      command.action !== 'seal_manifest' &&
      creationCutValueHash('skips', before.skipped ?? null) !==
        creationCutValueHash('skips', after.skipped ?? null)
    )
      ctx.addIssue({ code: 'custom', message: 'Os pulados do selo mudaram depois do selo.' })
    if (before && command.action !== 'begin') {
      const keyText = (key: typeof before.lastCursor) => (key ? creationHistoryKeyText(key) : null)
      const resultItems = record.result.items
      if (command.action === 'capture') {
        const last = resultItems.at(-1)?.key ?? before.lastCursor
        if (
          keyText(command.after) !== keyText(before.lastCursor) ||
          keyText(after.lastCursor) !== keyText(last) ||
          after.pageCount !== before.pageCount + 1 ||
          after.itemCount !== before.itemCount + resultItems.length ||
          after.unresolvedCount !==
            before.unresolvedCount +
              resultItems.filter((item) => item.classification.state === 'needs_resolution')
                .length ||
          resultItems.length > command.limit ||
          (resultItems.length < command.limit && !after.endReached) ||
          resultItems.some((item, index) => {
            const previous = resultItems[index - 1]?.key ?? command.after
            return (
              item.revision !== 0 ||
              item.previousItemHash !== null ||
              (previous !== null && compareCreationHistoryKeys(previous, item.key) >= 0)
            )
          }) ||
          after.chainHash !==
            creationCutPageHash({
              previousHash: before.chainHash,
              cutId: before.id,
              page: before.pageCount,
              after: command.after,
              lastCursor: last,
              endReached: after.endReached,
              items: resultItems,
            })
        )
          ctx.addIssue({ code: 'custom', message: 'Página do manifesto divergente da captura.' })
      } else if (command.action === 'import_admission' || command.action === 'import_commit') {
        if (
          resultItems.length ||
          after.pageCount !== before.pageCount ||
          after.itemCount !== before.itemCount ||
          after.unresolvedCount !== before.unresolvedCount ||
          after.manifestHash !== before.manifestHash ||
          keyText(after.lastCursor) !== keyText(before.lastCursor) ||
          after.endReached !== before.endReached ||
          after.chainHash !== creationCutImportChainHash(command, before.chainHash)
        )
          ctx.addIssue({ code: 'custom', message: 'Importação sem cadeia correspondente.' })
      } else if (
        command.action === 'reconcile' ||
        command.action === 'seal_manifest' ||
        command.action === 'abort'
      ) {
        if (
          after.pageCount !== before.pageCount ||
          after.itemCount !== before.itemCount ||
          keyText(after.lastCursor) !== keyText(before.lastCursor) ||
          after.endReached !== before.endReached
        )
          ctx.addIssue({ code: 'custom', message: 'Transição altera a coorte capturada.' })
        if (command.action === 'reconcile') {
          const requested = new Map(
            command.items.map((item) => [creationHistoryKeyText(item.key), item.expectedItemHash]),
          )
          if (
            resultItems.length !== requested.size ||
            resultItems.some(
              (item) => item.previousItemHash !== requested.get(creationHistoryKeyText(item.key)),
            ) ||
            after.chainHash !==
              creationCutValueHash('reconcile', {
                previousHash: before.chainHash,
                operationId: command.id,
                items: resultItems.map((item) => creationCutValueHash('item', item)),
              })
          )
            ctx.addIssue({
              code: 'custom',
              message: 'Reconciliação sem cadeia de itens correspondente.',
            })
        } else if (
          resultItems.length ||
          after.unresolvedCount !== before.unresolvedCount ||
          (command.action === 'seal_manifest' &&
            // Lote V7a: só a chave de sujeito pulado (registrado no selo) pode seguir pendente.
            (before.unresolvedCount !== (after.skipped?.unresolved ?? 0) ||
              creationCutValueHash('skips', command.expectedSkips ?? null) !==
                creationCutValueHash('skips', after.skipped ?? null) ||
              after.chainHash !==
                creationCutValueHash('seal', {
                  previousHash: before.chainHash,
                  operationId: command.id,
                  manifestHash: after.manifestHash,
                }))) ||
          (command.action === 'abort' &&
            (after.manifestHash !== before.manifestHash ||
              after.chainHash !==
                creationCutValueHash('abort', {
                  previousHash: before.chainHash,
                  operationId: command.id,
                })))
        )
          ctx.addIssue({ code: 'custom', message: 'Fechamento sem cadeia correspondente.' })
      } else if (command.action === 'activate' || command.action === 'deactivate') {
        if (
          resultItems.length ||
          after.pageCount !== before.pageCount ||
          after.itemCount !== before.itemCount ||
          after.unresolvedCount !== before.unresolvedCount ||
          after.manifestHash !== before.manifestHash ||
          keyText(after.lastCursor) !== keyText(before.lastCursor) ||
          after.endReached !== before.endReached ||
          after.chainHash !== creationSourceActivationChainHash(command, before.chainHash)
        )
          ctx.addIssue({ code: 'custom', message: 'Ativação sem cadeia correspondente.' })
      }
    }
  })
export type CreationCutOperationRecord = z.infer<typeof CreationCutOperationRecordSchema>

/** Virada, lote V7a: a cadeia do manifesto na ativação e na desativação (a coorte não muda). */
export function creationSourceActivationChainHash(
  command: CreationSourceActivate | CreationSourceDeactivate,
  previousHash: string,
) {
  return command.action === 'activate'
    ? creationCutValueHash('activate', {
        previousHash,
        operationId: command.id,
        manifestHash: command.manifestHash,
      })
    : creationCutValueHash('deactivate', {
        previousHash,
        operationId: command.id,
        activationOperationId: command.activationOperationId,
      })
}

/** O hash do manifesto selado (os pulados entram só quando o selo os registra, lote V7a). */
export function creationCutManifestHash(input: {
  freeze: CreationCutView['freeze']
  chainHash: string
  itemCount: number
  itemsRoot: string
  skipped?: CreationCutSkips
}) {
  return creationCutValueHash('manifest', {
    freeze: input.freeze,
    chainHash: input.chainHash,
    itemCount: input.itemCount,
    itemsRoot: input.itemsRoot,
    ...(input.skipped ? { skipped: input.skipped } : {}),
  })
}

/** Virada, lote V7a: por que a importação pula o sujeito de um item do selo. */
export const CREATION_CUT_SKIP_REASONS = [
  'fenced',
  'erased',
  'school_origin',
  'conflicting_origin',
  'same_uuid',
  'native_canonical',
  'not_anchored',
] as const
export type CreationCutSkipReason = (typeof CREATION_CUT_SKIP_REASONS)[number]
/**
 * Os motivos da lista dos pulados ativos da ativação: os do livro do selo e, depois da virada
 * (09/12/2026), `unanchored_history`: o sujeito com histórico sem âncora e sem nenhuma linha V1 (o
 * corte não o vê, e o primeiro acesso dele recusa em `canonical`). Fora do livro do selo.
 */
export type CreationActiveSkipReason = CreationCutSkipReason | 'unanchored_history'
export interface CreationCutSkipEntry {
  keyHash: string
  itemHash: string
  subjectKind: 'adult_account' | 'learner_profile'
  subjectId: string
  reason: CreationCutSkipReason
  classification: 'anchored' | 'needs_resolution'
}
/** A raiz dos pulados, na ordem da chave (o livro do selo e o manifesto usam a mesma). */
export function creationCutSkipsSummary(
  entries: readonly CreationCutSkipEntry[],
): CreationCutSkips {
  const sorted = [...entries].sort((a, b) =>
    a.keyHash < b.keyHash ? -1 : a.keyHash > b.keyHash ? 1 : 0,
  )
  return {
    items: sorted.length,
    unresolved: sorted.filter((entry) => entry.classification === 'needs_resolution').length,
    root: creationCutValueHash(
      'skips_root',
      sorted.map((entry) => ({
        keyHash: entry.keyHash,
        itemHash: entry.itemHash,
        subjectKind: entry.subjectKind,
        subjectId: entry.subjectId,
        reason: entry.reason,
        classification: entry.classification,
      })),
    ),
  }
}

/**
 * Virada, lote V7a: o recibo da drenagem. Na pausa o gatilho 0219 recusa toda escrita V1; o que
 * sobra é um envio já assinado (URL de até 600 s). A ativação espera a folga da retirada (20 min)
 * desde o freeze, e o recibo guarda esses fatos.
 */
export const CREATION_SOURCE_DRAIN_GRACE_MS = 20 * 60_000
export const CreationSourceDrainReceiptSchema = z.strictObject({
  freezeOperationId: IdentityUuidSchema,
  frozenAt: z.iso.datetime({ precision: 6 }),
  graceMs: z.literal(CREATION_SOURCE_DRAIN_GRACE_MS),
  uploadUrlTtlSeconds: z.number().int().positive(),
  guard: z.literal('guard_legacy_creation_source'),
})
export type CreationSourceDrainReceipt = z.infer<typeof CreationSourceDrainReceiptSchema>
export const creationSourceDrainReceiptHash = (receipt: CreationSourceDrainReceipt) =>
  creationCutValueHash('drain_receipt', CreationSourceDrainReceiptSchema.parse(receipt))

const count = z.number().int().min(0).max(2147483647)
/**
 * Virada, lote V7a: a projeção das linhas e intenções nativas de família e adulto (todas as tabelas
 * canônicas nativas: as seis da importação, os objetos do Molda e da aula, as intenções numeradas
 * e as da aula), por colunas fixas: uma coluna acrescentada depois não muda o hash. O sujeito
 * fechado (apagado ou cercado) fica fora, na linha de base e na conferência.
 */
export const CREATION_SOURCE_NATIVE_PROJECTION = 'native-canonical-v1'
export const CreationSourceNativeBaselineEntrySchema = z.strictObject({
  subject: z.string().min(1).max(80),
  rows: count,
  intents: count,
  hash: Sha256Schema,
})
export type CreationSourceNativeBaselineEntry = z.infer<
  typeof CreationSourceNativeBaselineEntrySchema
>
export const creationSourceNativeBaselineHash = (
  entries: readonly CreationSourceNativeBaselineEntry[],
) => creationCutValueHash('native_baseline', entries)
/** O que a ativação provou no SQL, dentro da transação dela (lote V7a). */
export const CreationSourceActivationProofSchema = z.strictObject({
  drain: CreationSourceDrainReceiptSchema,
  imports: z.strictObject({ keys: count, commits: count, root: Sha256Schema }),
  objects: z.strictObject({ measured: count, root: Sha256Schema }),
  retirementRoot: Sha256Schema,
  skipped: CreationCutSkipsSchema.nullable(),
  /** Os sujeitos pulados ativos com histórico V1 aceitos expressamente (só na staging). */
  acceptedSkips: z.strictObject({ subjects: count, root: Sha256Schema }).nullable(),
  importedRows: count,
  erasedDuringFreeze: count,
  /**
   * A linha de base nativa (a lista por sujeito fica na coluna `native_baseline` da operação; aqui
   * o hash dela e os totais), para a prova da desativação.
   */
  native: z.strictObject({
    projection: z.literal(CREATION_SOURCE_NATIVE_PROJECTION),
    subjects: count,
    rows: count,
    intents: count,
    baselineHash: Sha256Schema,
  }),
})
export type CreationSourceActivationProof = z.infer<typeof CreationSourceActivationProofSchema>

/**
 * Virada, lote V7a: o registro da ativação (V2). O freeze segue no V1, byte a byte. A prova
 * (`proof`) é o que a transação da ativação conferiu no SQL; a desativação compara com ela.
 */
export const CreationSourceActivationRecordSchema = z
  .strictObject({
    version: z.literal('creation-source-operation-v2'),
    command: CreationSourceActivateSchema,
    audit: CreationHistoryAuditSchema,
    manifest: CreationCutViewSchema,
    proof: CreationSourceActivationProofSchema,
    before: z.strictObject({
      mode: z.literal('frozen'),
      version: z.literal(1),
      operationId: IdentityUuidSchema,
    }),
    after: z.strictObject({
      mode: z.literal('canonical'),
      version: z.literal(2),
      operationId: IdentityUuidSchema,
    }),
    createdAt: z.iso.datetime({ precision: 6 }),
  })
  .superRefine((record, ctx) => {
    const { command, manifest } = record
    if (
      command.freeze.operationId !== record.before.operationId ||
      command.freeze.version !== record.before.version ||
      record.after.operationId !== command.id ||
      manifest.id !== command.cutId ||
      manifest.freeze.operationId !== command.freeze.operationId ||
      manifest.manifestHash !== command.manifestHash ||
      manifest.state !== 'activated' ||
      manifest.revision !== command.expectedRevision + 1 ||
      manifest.updatedAt !== record.createdAt ||
      record.proof.drain.freezeOperationId !== command.freeze.operationId ||
      creationSourceDrainReceiptHash(record.proof.drain) !== command.drainReceiptHash ||
      record.proof.imports.root !== command.importsRoot ||
      record.proof.objects.root !== command.objectsRoot ||
      record.proof.retirementRoot !== command.retirementRoot ||
      creationCutValueHash('skips', record.proof.skipped) !==
        creationCutValueHash('skips', manifest.skipped ?? null) ||
      (command.acceptedSkipsRoot ?? null) !== (record.proof.acceptedSkips?.root ?? null)
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Ativação não corresponde ao manifesto e à fonte congelada.',
      })
  })
export type CreationSourceActivationRecord = z.infer<typeof CreationSourceActivationRecordSchema>

/**
 * Virada, lote V4: a cadeia do manifesto também passa pela admissão e pelo commit de cada chave
 * (de `captured` para `captured`), sem mudar a coorte capturada.
 */
export function creationCutImportChainHash(
  command:
    | z.infer<typeof CreationCutImportAdmissionSchema>
    | z.infer<typeof CreationCutImportCommitSchema>,
  previousHash: string,
) {
  return command.action === 'import_admission'
    ? creationCutValueHash('import_admission', {
        previousHash,
        operationId: command.id,
        keyHash: command.keyHash,
        itemHash: command.itemHash,
        objectPlanHash: command.objectPlanHash,
      })
    : creationCutValueHash('import_commit', {
        previousHash,
        operationId: command.id,
        admissionId: command.admissionId,
        targetRecordHash: command.targetRecordHash,
        objectReceiptsRoot: command.objectReceiptsRoot,
      })
}

export const creationCutOperationRecordHash = (record: unknown) =>
  creationCutValueHash('operation_record', record)
export class CreationCutConflictError extends DomainError {
  readonly code = 'CREATION_SOURCE_CUT_CONFLICT'
  constructor() {
    super(
      'O manifesto, a fonte ou a classificação mudou. Confira a captura antes de tentar novamente.',
    )
  }
}
export class CreationCutIncompleteError extends DomainError {
  readonly code = 'CREATION_SOURCE_CUT_INCOMPLETE'
  constructor() {
    super('A captura integral e a classificação de geração ainda não estão comprovadas.')
  }
}
/** Virada, lote V7a: o selo recusa enquanto um sujeito ativo tem chave pendente. */
export class CreationCutActiveUnresolvedError extends DomainError {
  readonly code = 'CREATION_SOURCE_CUT_ACTIVE_UNRESOLVED'
  constructor(readonly count: number) {
    super(
      `Há ${count} chave(s) pendente(s) de sujeito ativo. Classifique ou resolva antes de selar. Nada foi feito.`,
    )
  }
}
/** Virada, lote V7a: a ativação recusa sem gravar nada, com o motivo. */
export class CreationSourceActivationRefusedError extends DomainError {
  readonly code = 'CREATION_SOURCE_ACTIVATION_REFUSED'
}

/** Virada, lote V7a: o que ainda impede a ativação, cada um com a contagem (só a prévia mostra). */
export const CREATION_SOURCE_ACTIVATION_BLOCKERS = {
  cut_not_sealed: 'o corte não está selado',
  drain_pending: 'a folga da drenagem (20 min desde o freeze) ainda não passou',
  items_without_commit: 'chave de sujeito ativo sem importação confirmada',
  admissions_without_commit: 'admissão sem commit',
  objects_unmeasured: 'arquivo sem recibo medido',
  objects_unequal: 'arquivo medido diferente da origem',
  imported_rows_changed: 'linha importada diferente do livro',
  imported_rows_missing: 'linha importada sumida sem apagamento legítimo',
  imported_rows_outside_cut: 'linha importada fora deste corte',
  active_skipped_subjects:
    'sujeito pulado ativo com histórico V1, ou com histórico sem âncora e sem V1 (resolver antes de ativar)',
} as const
export type CreationSourceActivationBlocker = keyof typeof CREATION_SOURCE_ACTIVATION_BLOCKERS

/** A prévia da ativação, só lendo: as provas e o comando que a ativação vai conferir de novo. */
export interface CreationSourceActivationPreview {
  cut: CreationCutView
  drain: CreationSourceDrainReceipt
  drainReadyAt: string
  imports: { keys: number; commits: number; root: string }
  itemsWithoutCommit: number
  admissionsWithoutCommit: number
  objects: { measured: number; planned: number; unequal: number; root: string }
  retirementRoot: string
  rows: { importedRows: number; changed: number; outside: number; missing: number; erased: number }
  /**
   * Os sujeitos do livro do selo, nem cercados nem apagados, que ainda têm linhas V1: depois da
   * ativação o V1 deles some da tela e salvar falha (o qualify recusa sujeito com histórico).
   * Depois da virada (09/12/2026), também os ativos com histórico sem âncora e sem nenhuma linha V1
   * (`unanchored_history`, fora da origem escola): a gamificação, as missões e a persona deles
   * recusam em `canonical` até o qualify. A lista tem ids e fica só no arquivo do operador.
   */
  activeSkipped: {
    subjects: number
    reasons: Partial<Record<CreationActiveSkipReason, number>>
    root: string
    list: { subjectKind: string; subjectId: string; reason: CreationActiveSkipReason }[]
  }
  native: { subjects: number; rows: number; intents: number; baselineHash: string }
  blockers: Partial<Record<CreationSourceActivationBlocker, number>>
  command: Omit<CreationSourceActivate, 'purpose' | 'action' | 'id'>
}
