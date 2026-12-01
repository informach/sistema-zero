import { z } from 'zod'
import { AdultRemovalOperationReceiptSchema } from './confirmation'
import { AdultRemovalPreflightSchema } from './index'
import { AdultRemovalFinalizationReceiptSchema } from './peer'

/** Estado da orquestração composta no Auth; não é prova de limpeza de um alvo. */
export const AdultRemovalExecutionStateSchema = z.enum(['paused', 'enabled'])
export type AdultRemovalExecutionState = z.infer<typeof AdultRemovalExecutionStateSchema>
export const AdultRemovalAdminPreflightSchema = z.strictObject({
  preflight: AdultRemovalPreflightSchema,
  executionState: AdultRemovalExecutionStateSchema,
})
export const AdultRemovalAdminStatusSchema = z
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
