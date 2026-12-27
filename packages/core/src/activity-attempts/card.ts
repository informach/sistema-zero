import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
export const ACTIVITY_ATTEMPT_STATES = [
  'created',
  'in_progress',
  'paused',
  'ready_for_review',
  'completed',
  'closed_pending_validation',
  'abandoned',
  'blocked_by_policy',
] as const
export const ActivityAttemptStateSchema = z.enum(ACTIVITY_ATTEMPT_STATES)
export type ActivityAttemptState = z.infer<typeof ActivityAttemptStateSchema>
export const ActivityAttemptCardSchema = z
  .strictObject({
    attemptId: IdentityUuidSchema,
    activityId: IdentityUuidSchema,
    libraryId: IdentityUuidSchema,
    activityTitle: z.string(),
    state: ActivityAttemptStateSchema,
    sharedSessionId: IdentityUuidSchema.nullable(),
    updatedAt: InstantSchema,
    /**
     * A forma que a pessoa fez. Só vem no histórico de uma atividade (`history=true`), que quem
     * pede já sabe ler: esta ficha é fechada, e um app antigo recusaria o campo novo.
     */
    variantId: IdentityUuidSchema.optional(),
  })
  .readonly()
export type ActivityAttemptCard = z.infer<typeof ActivityAttemptCardSchema>

/** Estados em que a criança ainda trabalha (retomar, salvar, conferir, declarar). */
export const OPEN_ATTEMPT_STATES = ['created', 'in_progress', 'paused', 'ready_for_review'] as const
export const isOpenAttemptState = (state: ActivityAttemptState) =>
  (OPEN_ATTEMPT_STATES as readonly string[]).includes(state)
