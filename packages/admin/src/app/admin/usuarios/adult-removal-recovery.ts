import {
  AdultRemovalAdminRecoverySchema,
  type AdultRemovalExecutionState,
  type AdultRemovalRecoveryCase,
} from '@sistemazero/core/account-removal/admin'
import type { AdultRemovalOperationReceipt } from '@sistemazero/core/account-removal/confirmation'
import { IdentityUuidSchema } from '@sistemazero/core/identity'

export type RecoveredAdultRemoval =
  | {
      state: 'operation'
      operation: AdultRemovalOperationReceipt
      executionState: AdultRemovalExecutionState
    }
  | {
      state: 'cases'
      cases: AdultRemovalRecoveryCase[]
      executionState: AdultRemovalExecutionState
    }

/** Publish only a complete, correlated inventory from the current operator and target. */
export async function collectAdultRemovalRecovery(input: {
  targetId: string
  operatorId: string
  signal: AbortSignal
  read: (cursor: string | null) => Promise<unknown>
}): Promise<RecoveredAdultRemoval> {
  const targetId = IdentityUuidSchema.parse(input.targetId),
    operatorId = IdentityUuidSchema.parse(input.operatorId),
    cases = new Map<string, AdultRemovalRecoveryCase>(),
    cursors = new Set<string>()
  let cursor: string | null = null,
    executionState: AdultRemovalExecutionState | null = null
  do {
    input.signal.throwIfAborted()
    const view = AdultRemovalAdminRecoverySchema.parse(await input.read(cursor))
    input.signal.throwIfAborted()
    if (view.target.accountId !== targetId || view.operatorId !== operatorId)
      throw new Error('A conta ou a sessão mudou. Reabra a tela para continuar.')
    if (executionState !== null && executionState !== view.executionState)
      throw new Error('A configuração mudou durante a consulta. Confira novamente.')
    executionState = view.executionState
    if (view.result.state === 'operation')
      return { state: 'operation', operation: view.result.operation, executionState }
    if (view.result.page.limit !== 20) throw new Error('A consulta de análises ficou incompleta.')
    for (const item of view.result.cases) {
      if (cases.has(item.receipt.id) || (cursor !== null && item.receipt.id <= cursor))
        throw new Error('A consulta de análises não avançou.')
      cases.set(item.receipt.id, item)
    }
    cursor = view.result.page.nextCursor
    if (cursor !== null) {
      if (cursors.has(cursor)) throw new Error('A consulta de análises não avançou.')
      cursors.add(cursor)
    }
  } while (cursor !== null)
  if (executionState === null) throw new Error('Não foi possível conferir a execução.')
  return { state: 'cases', cases: [...cases.values()], executionState }
}
