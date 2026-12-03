import type { LearningSubject } from '@sistemazero/core/learning-identity'
import type { HubActorIdentityContext } from '../identity/hub-actor-identity'
import type { HubSubjectSnapshot } from '../identity/hub-general-context'
export type HubModerationTarget = Readonly<{
  subject: HubSubjectSnapshot
  active: boolean
  checkedAt: string
  validUntil: string
  assertCurrent(): number
}>
/** Fato atual de um alvo explícito para equipe própria; não é licença, Study ou aprovação de job. */
export interface HubModerationTargetSource {
  read(
    operator: HubActorIdentityContext,
    subject: LearningSubject,
    operationId: string,
  ): Promise<HubModerationTarget>
}
