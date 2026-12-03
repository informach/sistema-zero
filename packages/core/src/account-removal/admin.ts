import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { type AdultRemovalCaseReceipt, AdultRemovalCaseReceiptSchema } from './case'
import {
  type AdultRemovalOperationReceipt,
  AdultRemovalOperationReceiptSchema,
} from './confirmation'
import {
  type AdultRemovalPreflight,
  AdultRemovalPreflightRequestSchema,
  AdultRemovalPreflightSchema,
} from './index'
import {
  type AdultRemovalFinalizationReceipt,
  AdultRemovalFinalizationReceiptSchema,
} from './peer-contract'

/** Estado da orquestração composta no Auth; não é prova de limpeza de um alvo. */
export const AdultRemovalExecutionStateSchema = z.enum(['paused', 'enabled'])
export type AdultRemovalExecutionState = z.infer<typeof AdultRemovalExecutionStateSchema>
export type AdultRemovalAdminPreflight = Readonly<{
  preflight: AdultRemovalPreflight
  executionState: AdultRemovalExecutionState
}>
export type AdultRemovalAdminStatus = Readonly<{
  operation: AdultRemovalOperationReceipt
  finalization: AdultRemovalFinalizationReceipt | null
  executionState: AdultRemovalExecutionState
}>
// Expose the data contract, not the full nested validator AST. This boundary
// keeps consumer inference bounded; the runtime validators remain identical.
export const AdultRemovalAdminPreflightSchema: z.ZodType<AdultRemovalAdminPreflight> =
  z.strictObject({
    preflight: AdultRemovalPreflightSchema,
    executionState: AdultRemovalExecutionStateSchema,
  })
export const AdultRemovalAdminStatusSchema: z.ZodType<AdultRemovalAdminStatus> = z
  .strictObject({
    operation: AdultRemovalOperationReceiptSchema,
    finalization: AdultRemovalFinalizationReceiptSchema.nullable(),
    executionState: AdultRemovalExecutionStateSchema,
  })
  .superRefine(({ operation, finalization }, ctx) => {
    if (
      finalization &&
      (finalization.operationId !== operation.operationId ||
        finalization.target.accountId !== operation.target.accountId ||
        finalization.purposeHash !== operation.purposeHash)
    )
      ctx.addIssue({ code: 'custom', message: 'Finalização fora da operação consultada.' })
  })

export const ReadAdultRemovalRecoveryRequestSchema = z
  .strictObject({
    actor: AdultRemovalPreflightRequestSchema.unwrap().shape.actor,
    target: AdultRemovalPreflightRequestSchema.unwrap().shape.target,
    cursor: IdentityUuidSchema.nullable().default(null),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .readonly()
export type ReadAdultRemovalRecoveryRequest = z.infer<typeof ReadAdultRemovalRecoveryRequestSchema>
export type AdultRemovalRecoveryCase = Readonly<{
  receipt: AdultRemovalCaseReceipt
  reason: string | null
  canConfirm: boolean
}>
export type AdultRemovalRecoveryFacts =
  | Readonly<{ state: 'operation'; operation: AdultRemovalOperationReceipt }>
  | Readonly<{
      state: 'cases'
      cases: readonly AdultRemovalRecoveryCase[]
      page: Readonly<{ limit: number; nextCursor: string | null }>
    }>
export const AdultRemovalRecoveryFactsSchema: z.ZodType<AdultRemovalRecoveryFacts> = z.union([
  z.strictObject({ state: z.literal('operation'), operation: AdultRemovalOperationReceiptSchema }),
  z
    .strictObject({
      state: z.literal('cases'),
      cases: z
        .array(
          z.strictObject({
            receipt: AdultRemovalCaseReceiptSchema,
            reason: z.string().trim().min(20).max(2000).nullable(),
            canConfirm: z.boolean(),
          }),
        )
        .max(50),
      page: z.strictObject({
        limit: z.number().int().min(1).max(50),
        nextCursor: IdentityUuidSchema.nullable(),
      }),
    })
    .superRefine((value, ctx) => {
      if (
        value.cases.length > value.page.limit ||
        new Set(value.cases.map((item) => item.receipt.id)).size !== value.cases.length ||
        (value.page.nextCursor !== null &&
          value.page.nextCursor !== value.cases.at(-1)?.receipt.id) ||
        value.cases.some(
          (item) =>
            item.receipt.state !== 'draft' ||
            (item.receipt.snapshotState !== 'retained' && item.reason !== null) ||
            item.canConfirm !== (item.receipt.snapshotState === 'retained' && item.reason !== null),
        )
      )
        ctx.addIssue({ code: 'custom', message: 'Página de análises inconsistente.' })
    }),
])
export type AdultRemovalAdminRecovery = Readonly<{
  operatorId: string
  target: ReadAdultRemovalRecoveryRequest['target']
  executionState: AdultRemovalExecutionState
  result: AdultRemovalRecoveryFacts
}>
export const AdultRemovalAdminRecoverySchema: z.ZodType<AdultRemovalAdminRecovery> = z
  .strictObject({
    operatorId: IdentityUuidSchema,
    target: AdultRemovalPreflightRequestSchema.unwrap().shape.target,
    executionState: AdultRemovalExecutionStateSchema,
    result: AdultRemovalRecoveryFactsSchema,
  })
  .superRefine((value, ctx) => {
    const targets =
      value.result.state === 'operation'
        ? [value.result.operation.target]
        : value.result.cases.map((item) => item.receipt.target)
    if (targets.some((target) => target.accountId !== value.target.accountId))
      ctx.addIssue({ code: 'custom', message: 'Recuperação fora da conta consultada.' })
  })
