import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { LearningStorageIdentitySchema } from '../learning-identity/storage-identity'
import { sha256Hex } from '../security'
import { canonicalSubjectDomainOrigin, SubjectDomainOriginSchema } from '../subject-domain-origin'
import { canonicalJson } from './content-fingerprint'
import {
  type CreationHistoryKey,
  CreationHistoryKeySchema,
  creationHistoryKeyText,
} from './creation-history-key'

const count = z.number().int().min(0).max(2147483647)
const positive = count.refine((value) => value > 0)
export const CreationCutFreezeSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  version: z.literal(1),
})
export const CreationCutTargetSchema = z.strictObject({
  identity: LearningStorageIdentitySchema,
  generationCreatedAt: z.iso.datetime({ precision: 6 }),
  generationHash: Sha256Schema,
})
export type CreationCutTarget = z.infer<typeof CreationCutTargetSchema>
export const CreationCutItemSnapshotSchema = z
  .strictObject({
    revision: count,
    previousItemHash: Sha256Schema.nullable(),
    key: CreationHistoryKeySchema,
    keyHash: Sha256Schema,
    sourceHash: Sha256Schema,
    summaryHash: Sha256Schema,
    classification: z.discriminatedUnion('state', [
      z.strictObject({
        state: z.literal('anchored'),
        decisionId: IdentityUuidSchema,
        decisionHash: Sha256Schema,
        identityHash: Sha256Schema,
        bindingHash: Sha256Schema,
        target: CreationCutTargetSchema,
      }),
      z.strictObject({
        state: z.literal('needs_resolution'),
        decisionId: IdentityUuidSchema.nullable(),
        reason: z.enum([
          'unclassified',
          'retained_review',
          'generation_unclassified',
          'binding_unproven',
          'origin_unproven',
        ]),
      }),
    ]),
  })
  .superRefine((item, ctx) => {
    if (item.keyHash !== sha256Hex(creationHistoryKeyText(item.key)))
      ctx.addIssue({ code: 'custom', message: 'Hash da chave histórica divergente.' })
    if ((item.revision === 0) !== (item.previousItemHash === null))
      ctx.addIssue({ code: 'custom', message: 'Encadeamento da revisão histórica inválido.' })
    if (
      item.classification.state === 'needs_resolution' &&
      (item.classification.reason === 'unclassified') !== (item.classification.decisionId === null)
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Pendência não corresponde à existência de uma decisão.',
      })
    if (item.classification.state === 'anchored') {
      const identity = item.classification.target.identity,
        id = identity.kind === 'adult_account' ? identity.accountId : identity.profileId
      if (id !== item.key.userId)
        ctx.addIssue({
          code: 'custom',
          message: 'O destino não corresponde à chave histórica classificada.',
        })
    }
  })
export type CreationCutItemSnapshot = z.infer<typeof CreationCutItemSnapshotSchema>

export const CreationCutBeginSchema = z.strictObject({
  purpose: z.literal('creation_source_cut_v1'),
  action: z.literal('begin'),
  id: IdentityUuidSchema,
  freeze: CreationCutFreezeSchema,
})
const operation = {
  purpose: z.literal('creation_source_cut_v1'),
  id: IdentityUuidSchema,
  cutId: IdentityUuidSchema,
  expectedRevision: count,
}
export const CreationCutCaptureSchema = z.strictObject({
  ...operation,
  action: z.literal('capture'),
  after: CreationHistoryKeySchema.nullable(),
  limit: z.number().int().min(1).max(200),
})
export const CreationCutReconcileSchema = z
  .strictObject({
    ...operation,
    action: z.literal('reconcile'),
    items: z
      .array(z.strictObject({ key: CreationHistoryKeySchema, expectedItemHash: Sha256Schema }))
      .min(1)
      .max(200),
  })
  .refine(
    (command) =>
      new Set(command.items.map((item) => JSON.stringify(item.key))).size === command.items.length,
  )
/**
 * Virada, lote V7a: os itens que o selo registra como pulados (o sujeito fora da importação, com o
 * motivo, no livro `creation_source_cut_skips`). Só o sujeito pulado pode ficar com chave pendente.
 */
export const CreationCutSkipsSchema = z
  .strictObject({ items: count, unresolved: count, root: Sha256Schema })
  .refine((skips) => skips.unresolved <= skips.items)
export type CreationCutSkips = z.infer<typeof CreationCutSkipsSchema>
export const CreationCutSealSchema = z.strictObject({
  ...operation,
  action: z.literal('seal_manifest'),
  expectedChainHash: Sha256Schema,
  /** Lote V7a: os pulados da prévia do selo; o selo recalcula e recusa se mudou. */
  expectedSkips: CreationCutSkipsSchema.optional(),
})
export const CreationCutAbortSchema = z.strictObject({
  ...operation,
  action: z.literal('abort'),
  expectedChainHash: Sha256Schema,
})
export const CreationCutManifestCommandSchema = z.discriminatedUnion('action', [
  CreationCutBeginSchema,
  CreationCutCaptureSchema,
  CreationCutReconcileSchema,
  CreationCutSealSchema,
  CreationCutAbortSchema,
])
export type CreationCutManifestCommand = z.infer<typeof CreationCutManifestCommandSchema>

/** A historical import has no fabricated upload ticket or student SID. */
export const CreationCutImportAdmissionSchema = z
  .strictObject({
    ...operation,
    action: z.literal('import_admission'),
    keyHash: Sha256Schema,
    itemHash: Sha256Schema,
    sourceHash: Sha256Schema,
    decisionId: IdentityUuidSchema,
    decisionHash: Sha256Schema,
    target: CreationCutTargetSchema,
    domainOrigin: SubjectDomainOriginSchema,
    conversionPlanHash: Sha256Schema,
    objectPlanHash: Sha256Schema,
  })
  .superRefine((command, ctx) => {
    const origin = command.domainOrigin
    if (
      origin.key.domain !== 'creations' ||
      origin.key.authCreatedAtUTC6 !== command.target.generationCreatedAt ||
      JSON.stringify(origin.key.identity) !== JSON.stringify(command.target.identity) ||
      sha256Hex(canonicalSubjectDomainOrigin(origin)) !== origin.originHash
    )
      ctx.addIssue({
        code: 'custom',
        message: 'A origem do domínio creations não corresponde ao destino e à geração.',
      })
  })
export type CreationCutImportAdmission = z.infer<typeof CreationCutImportAdmissionSchema>
export const CreationCutImportCommitSchema = z.strictObject({
  ...operation,
  action: z.literal('import_commit'),
  admissionId: IdentityUuidSchema,
  admissionHash: Sha256Schema,
  objectReceiptsRoot: Sha256Schema,
  targetRecordHash: Sha256Schema,
  retirementPlanHash: Sha256Schema,
})
export const CreationSourceActivateSchema = z.strictObject({
  ...operation,
  action: z.literal('activate'),
  freeze: CreationCutFreezeSchema,
  manifestHash: Sha256Schema,
  importsRoot: Sha256Schema,
  objectsRoot: Sha256Schema,
  drainReceiptHash: Sha256Schema,
  retirementRoot: Sha256Schema,
  /**
   * Virada, lote V7a: os sujeitos pulados ativos, com histórico V1, que o operador aceitou
   * expressamente (a raiz da lista da prévia). Sem ela, a ativação recusa enquanto houver algum.
   * Só para a staging: em produção, cada um é resolvido antes.
   */
  acceptedSkipsRoot: Sha256Schema.optional(),
})
export type CreationSourceActivate = z.infer<typeof CreationSourceActivateSchema>
/**
 * Virada, lote V7a: a volta da ativação (canonical para frozen), só com a prova SQL de nenhuma
 * escrita nativa desde a ativação. O corte volta de `activated` para `manifest_sealed`.
 */
export const CreationSourceDeactivateSchema = z.strictObject({
  ...operation,
  action: z.literal('deactivate'),
  activationOperationId: IdentityUuidSchema,
  expectedChainHash: Sha256Schema,
})
export type CreationSourceDeactivate = z.infer<typeof CreationSourceDeactivateSchema>
export const CreationCutCommandSchema = z.discriminatedUnion('action', [
  CreationCutBeginSchema,
  CreationCutCaptureSchema,
  CreationCutReconcileSchema,
  CreationCutSealSchema,
  CreationCutAbortSchema,
  CreationCutImportAdmissionSchema,
  CreationCutImportCommitSchema,
  CreationSourceActivateSchema,
  CreationSourceDeactivateSchema,
])
export type CreationCutCommand = z.infer<typeof CreationCutCommandSchema>

export const CreationCutViewSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    freeze: CreationCutFreezeSchema,
    revision: count,
    state: z.enum(['capturing', 'captured', 'manifest_sealed', 'aborted', 'activated']),
    chainHash: Sha256Schema,
    manifestHash: Sha256Schema.nullable(),
    lastCursor: CreationHistoryKeySchema.nullable(),
    endReached: z.boolean(),
    pageCount: count,
    itemCount: count,
    unresolvedCount: count,
    /** Lote V7a: só depois do selo. Pendência só de sujeito pulado. */
    skipped: CreationCutSkipsSchema.optional(),
    createdAt: z.iso.datetime({ precision: 6 }),
    updatedAt: z.iso.datetime({ precision: 6 }),
  })
  .superRefine((view, ctx) => {
    const skipped = view.skipped
    if (
      (view.endReached && view.pageCount === 0) ||
      view.unresolvedCount > view.itemCount ||
      (skipped !== undefined &&
        (skipped.items > view.itemCount ||
          (view.state !== 'manifest_sealed' &&
            view.state !== 'activated' &&
            view.state !== 'aborted'))) ||
      ((view.state === 'manifest_sealed' || view.state === 'activated') &&
        (!view.endReached ||
          view.manifestHash === null ||
          view.unresolvedCount !== (skipped?.unresolved ?? 0))) ||
      (view.state === 'capturing' && view.endReached) ||
      (view.state === 'captured' && !view.endReached)
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Estado do manifesto incompatível com a captura completa.',
      })
  })
export type CreationCutView = z.infer<typeof CreationCutViewSchema>
/** This checkpoint never claims bytes, drain or retirement have been verified. */
export const PreparedCreationCutStatusSchema = z.strictObject({
  manifest: CreationCutViewSchema,
  closure: z.strictObject({
    bytes: z.literal('not_verified'),
    drain: z.literal('not_verified'),
    retirement: z.literal('not_verified'),
  }),
  activationAllowed: z.literal(false),
})
export type PreparedCreationCutStatus = z.infer<typeof PreparedCreationCutStatusSchema>
export const CreationCutOperationResultSchema = z.strictObject({
  view: CreationCutViewSchema,
  items: z.array(CreationCutItemSnapshotSchema).max(200),
})
export type CreationCutOperationResult = z.infer<typeof CreationCutOperationResultSchema>

export const CreationCutObjectReceiptSchema = z.strictObject({
  sourceKeyHash: Sha256Schema,
  targetKeyHash: Sha256Schema,
  sourceGzipSha256: Sha256Schema,
  targetGzipSha256: Sha256Schema,
  sourceJsonSha256: Sha256Schema,
  targetJsonSha256: Sha256Schema,
  sourceBytes: positive,
  targetBytes: positive,
  codec: z.enum([
    'pinta_legacy',
    'pinta_lesson8',
    'pinta_causal',
    'studio_legacy',
    'studio_parts',
    'studio_sealed',
    'molda',
    'sonora',
  ]),
  conversionPlanHash: Sha256Schema,
  closureHash: Sha256Schema,
  measuredAt: InstantSchema,
})
export type CreationCutObjectReceipt = z.infer<typeof CreationCutObjectReceiptSchema>
export const CREATION_CUT_OPERATION_KINDS = [
  'begin',
  'capture',
  'reconcile',
  'seal_manifest',
  'abort',
  'import_admission',
  'import_commit',
  'activate',
  'deactivate',
] as const

/** New namespace; V1 request/record hashes are unchanged. */
export function creationCutValueHash(purpose: string, value: unknown) {
  return sha256Hex(canonicalJson({ version: 'creation-source-cut-hash-v1', purpose, value }))
}
export function creationCutRequestHash(actorId: string, command: unknown) {
  return creationCutValueHash('request', {
    actorId: IdentityUuidSchema.parse(actorId),
    command: CreationCutCommandSchema.parse(command),
  })
}
export function creationCutInitialHash(
  id: string,
  freeze: z.infer<typeof CreationCutFreezeSchema>,
) {
  return creationCutValueHash('begin', { id, freeze })
}
export function creationCutPageHash(input: {
  previousHash: string
  cutId: string
  page: number
  after: CreationHistoryKey | null
  lastCursor: CreationHistoryKey | null
  endReached: boolean
  items: readonly CreationCutItemSnapshot[]
}) {
  return creationCutValueHash('page', input)
}
