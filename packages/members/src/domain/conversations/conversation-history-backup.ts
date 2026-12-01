import { Sha256Schema } from '@sistemazero/core/contracts'
import { DomainError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'

export const BackupConversationHistorySchema = z.strictObject({
  id: IdentityUuidSchema,
  planId: IdentityUuidSchema,
  conversationId: IdentityUuidSchema,
  subjectId: IdentityUuidSchema,
  classificationId: IdentityUuidSchema,
  expectedPlanHash: Sha256Schema,
  expectedSourceHash: Sha256Schema,
  expectedFreezeVersion: z.number().int().positive().max(2_147_483_647),
  retentionDays: z.number().int().min(1).max(30),
  reason: z.string().trim().min(20).max(2000),
})
export type BackupConversationHistory = z.infer<typeof BackupConversationHistorySchema>
export interface ConversationHistoryBackupReceipt {
  id: string
  planId: string
  conversationId: string
  sourceHash: string
  messageCount: number
  staffReadCount: number
  createdAt: string
  expiresAt: string
  purgedAt: string | null
  availability: 'retained' | 'expired' | 'purged'
  state: 'recorded' | 'replayed'
}
export class ConversationHistoryBackupConflictError extends DomainError {
  readonly code = 'CONVERSATION_HISTORY_BACKUP_CONFLICT'
  constructor() {
    super('O backup ou sua revisão divergiu. Confira a fonte e a operação antes de continuar.')
  }
}
export class ConversationHistoryBackupUnavailableError extends DomainError {
  readonly code = 'CONVERSATION_HISTORY_BACKUP_UNAVAILABLE'
  constructor() {
    super('A cópia de segurança não está disponível para esta importação.')
  }
}
