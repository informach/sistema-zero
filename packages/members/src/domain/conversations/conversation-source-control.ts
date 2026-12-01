import { DomainError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'

export const CONVERSATION_SOURCE = 'teacher-conversations-v1' as const
export const FreezeConversationSourceSchema = z.strictObject({
  id: IdentityUuidSchema,
  action: z.literal('freeze'),
  expectedVersion: z.number().int().min(0).max(2_147_483_646),
  reason: z.string().trim().min(20).max(2000),
})
export type FreezeConversationSource = z.infer<typeof FreezeConversationSourceSchema>
export interface ConversationSourceState {
  mode: 'legacy' | 'frozen' | 'canonical'
  version: number
  operationId: string | null
}
export interface ConversationSourceFreezeReceipt {
  operationId: string
  source: ConversationSourceState
  performedBy: string
  createdAt: string
  state: 'recorded' | 'replayed'
}
export class ConversationSourceConflictError extends DomainError {
  readonly code = 'CONVERSATION_SOURCE_CONFLICT'
  constructor() {
    super('O estado da fonte de recados mudou. Confira a operação antes de continuar.')
  }
}
export class ConversationSourceUnavailableError extends DomainError {
  readonly code = 'CONVERSATION_SOURCE_UNAVAILABLE'
  constructor() {
    super('Os recados estão temporariamente indisponíveis para alterações. Tente novamente.')
  }
}
