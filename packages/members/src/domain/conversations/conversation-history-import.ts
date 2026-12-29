import { Sha256Schema } from '@sistemazero/core/contracts'
import { DomainError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { z } from 'zod'

export const ImportConversationHistorySchema = z.strictObject({
  id: IdentityUuidSchema,
  planId: IdentityUuidSchema,
  conversationId: IdentityUuidSchema,
  subjectId: IdentityUuidSchema,
  classificationId: IdentityUuidSchema,
  backupId: IdentityUuidSchema,
  expectedPlanHash: Sha256Schema,
  expectedSourceHash: Sha256Schema,
  expectedFreezeVersion: z.number().int().positive().max(2_147_483_647),
  reason: z.string().trim().min(20).max(2000),
})
export type ImportConversationHistory = z.infer<typeof ImportConversationHistorySchema>
export interface ConversationHistoryImportReceipt {
  id: string
  planId: string
  conversationId: string
  identity: LearningStorageIdentity
  audience: 'kids' | 'adult'
  scopeKey: 'profile'
  sourceHash: string
  targetHash: string
  resultHash: string
  messageCount: number
  staffReadCount: number
  importedAt: string
  state: 'recorded' | 'replayed'
}
export class ConversationHistoryImportConflictError extends DomainError {
  readonly code = 'CONVERSATION_HISTORY_IMPORT_CONFLICT'
  constructor() {
    super('A fonte, o destino ou a revisão divergiu. Reconcilie a conversa antes de importar.')
  }
}
