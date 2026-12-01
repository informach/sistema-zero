import { z } from 'zod'
import {
  type AdultRemovalOperationReceipt,
  AdultRemovalOperationReceiptSchema,
} from './confirmation'
import { type AdultRemovalPreflight, AdultRemovalPreflightSchema } from './index'
import { type AdultRemovalFinalizationReceipt, AdultRemovalFinalizationReceiptSchema } from './peer'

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
