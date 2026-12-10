import {
  type AccountSessionLearningStorageContext,
  canonicalLearningEventDeliveryLifecycle,
  type LearningEventDeliveryLifecycle,
  LearningEventDeliveryLifecycleSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import type { LearningEventDeliveryLifecycleSource } from '../../src/domain/ports/learning-event-delivery-lifecycle.port'

/** Dublê de protocolo: só conhece sujeitos observados no contexto explícito da fixture. */
export class LearningEventLifecycleFixture implements LearningEventDeliveryLifecycleSource {
  readonly contexts = new Map<string, AccountSessionLearningStorageContext>()
  readonly createdAt = '2020-01-01T00:00:00.123456Z'
  constructor(private readonly clock: () => Date) {}

  observe(context: AccountSessionLearningStorageContext) {
    this.contexts.set(
      context.kind === 'adult_account'
        ? `${context.kind}:${context.accountId}`
        : `${context.kind}:${context.scope.identity.profileId}`,
      context,
    )
  }

  read: LearningEventDeliveryLifecycleSource['read'] = async (request) => {
    const records: LearningEventDeliveryLifecycle['records'] = request.subjects.map((subject) => {
        const id = subject.kind === 'adult_account' ? subject.accountId : subject.profileId,
          context = this.contexts.get(`${subject.kind}:${id}`)
        if (subject.kind === 'adult_account')
          return {
            ...subject,
            account:
              context?.kind === 'adult_account'
                ? { active: true, createdAt: this.createdAt }
                : null,
          }
        return {
          ...subject,
          profile:
            context?.kind === 'learner_profile'
              ? {
                  profileId: subject.profileId,
                  creatorAccountSnapshotId: context.scope.identity.creatorAccountSnapshotId,
                  status: 'active',
                  admissionState: 'ready',
                  detailsVersion: 1,
                  registrationKind: context.scope.verifiedActor.familyId ? 'custody' : 'unproven',
                  createdAt: this.createdAt,
                  custody: context.scope.verifiedActor.familyId
                    ? {
                        kind: 'family_account',
                        familyId: context.scope.verifiedActor.familyId,
                      }
                    : null,
                }
              : null,
        }
      }),
      facts = {
        source: 'auth-learning-event-delivery-lifecycle-v1' as const,
        request,
        records,
        checkedAt: this.clock().toISOString(),
        validUntil: new Date(this.clock().getTime() + 2000).toISOString(),
      }
    return LearningEventDeliveryLifecycleSchema.parse({
      ...facts,
      snapshotHash: sha256Hex(canonicalLearningEventDeliveryLifecycle(facts)),
    })
  }
}
