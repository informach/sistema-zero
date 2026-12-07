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
export const ActivateConversationSourceSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    action: z.literal('activate'),
    expectedVersion: z.number().int().min(1).max(2_147_483_646),
    plans: z
      .array(
        z.strictObject({
          planId: IdentityUuidSchema,
          expectedPlanHash: z.string().regex(/^[a-f0-9]{64}$/),
        }),
      )
      .min(1)
      .max(1000),
    reason: z.string().trim().min(20).max(2000),
  })
  .superRefine((command, ctx) => {
    if (new Set(command.plans.map((plan) => plan.planId)).size !== command.plans.length)
      ctx.addIssue({ code: 'custom', message: 'O manifesto repete uma captura.' })
  })
export type ActivateConversationSource = z.infer<typeof ActivateConversationSourceSchema>
export type ConversationSourceCommand = FreezeConversationSource | ActivateConversationSource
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
export interface ConversationSourceActivationReceipt extends ConversationSourceFreezeReceipt {
  source: ConversationSourceState & { mode: 'canonical' }
  manifestHash: string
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
/**
 * Virada, lote V3b: a purga legada da conta apaga `teacher_threads`. O gatilho por comando
 * (`guard_legacy_conversation_source`, 0194/0213) só deixa passar no `legacy`, ou no `canonical`
 * com a intenção da remoção adulta, que a purga nunca grava. Sem a linha de controle, também recusa.
 */
export function legacyConversationPurgeRefused(mode: string | null): boolean {
  return mode !== 'legacy'
}
