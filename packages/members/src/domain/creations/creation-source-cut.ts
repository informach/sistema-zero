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
  CreationCutViewSchema,
  CreationSourceActivateSchema,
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
      before.state === 'activated'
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
        (before.state !== 'captured' || after.state !== 'captured'))
    )
      ctx.addIssue({ code: 'custom', message: 'Ação incompatível com os estados do manifesto.' })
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
            (before.unresolvedCount !== 0 ||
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
      }
    }
  })
export type CreationCutOperationRecord = z.infer<typeof CreationCutOperationRecordSchema>

/** Prepared reader contract only; V1 frozen records and hashes remain unchanged. */
export const CreationSourceActivationRecordSchema = z
  .strictObject({
    version: z.literal('creation-source-operation-v2'),
    command: CreationSourceActivateSchema,
    audit: CreationHistoryAuditSchema,
    manifest: CreationCutViewSchema,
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
      manifest.updatedAt !== record.createdAt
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
