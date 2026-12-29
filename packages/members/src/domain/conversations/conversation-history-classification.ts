import { Sha256Schema } from '@sistemazero/core/contracts'
import { DomainError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { z } from 'zod'

/** Explicit historical review. Neither a namespace default nor current guardian/payer authority. */
export const ClassifyConversationHistorySchema = z.strictObject({
  id: IdentityUuidSchema,
  planId: IdentityUuidSchema,
  conversationId: IdentityUuidSchema,
  subjectId: IdentityUuidSchema,
  expectedPlanHash: Sha256Schema,
  expectedSourceHash: Sha256Schema,
  expectedIdentityHash: Sha256Schema,
  replaces: IdentityUuidSchema.nullable(),
  reason: z.string().trim().min(20).max(2000),
  decision: z.discriminatedUnion('state', [
    z.strictObject({
      state: z.literal('classified'),
      basis: z.literal('reviewed_personal_history'),
      subjectKind: z.enum(['adult_account', 'learner_profile']),
    }),
    z.strictObject({ state: z.literal('needs_review') }),
  ]),
})
export type ClassifyConversationHistory = z.infer<typeof ClassifyConversationHistorySchema>

export class HistoryClassificationReviewRequiredError extends DomainError {
  readonly code = 'HISTORY_CLASSIFICATION_REVIEW_REQUIRED'
  constructor() {
    super('As fontes não permitem confirmar esta classificação. Mantenha o item em revisão.')
  }
}

export class HistoryClassificationConflictError extends DomainError {
  readonly code = 'HISTORY_CLASSIFICATION_CONFLICT'
  constructor() {
    super('A captura ou revisão mudou. Confira o histórico antes de tentar novamente.')
  }
}

export interface ConversationHistoryClassificationView {
  id: string
  planId: string
  conversationId: string
  sourceUserId: string
  sourceHash: string
  identityHash: string
  decision:
    | { state: 'classified'; identity: LearningStorageIdentity; scopeKey: 'profile' }
    | { state: 'needs_review' }
  replaces: string | null
  reviewedBy: string
  createdAt: string
}
