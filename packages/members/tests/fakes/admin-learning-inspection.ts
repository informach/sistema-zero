import { randomUUID } from 'node:crypto'
import {
  canonicalLearningEventDeliveryLifecycle,
  LearningEventDeliveryLifecycleSchema,
  type LearningSubject,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { AdminLearningInspectionFrameSchema } from '../../src/domain/learning/admin-learning-inspection'

/** Dublê declarado do Auth. A integração usa os produtores HTTP reais em prova separada. */
export function adminLearningInspectionFixture(subject?: LearningSubject) {
  const at = Date.parse('2027-01-10T15:00:00.000Z'),
    operatorId = randomUUID(),
    creator = randomUUID(),
    familyId = randomUUID(),
    target = subject ?? { kind: 'learner_profile' as const, profileId: randomUUID() },
    request = {
      actor: {
        userId: operatorId,
        sessionId: randomUUID(),
        jwtExpiresAt: new Date(at + 60_000).toISOString(),
      },
      subject: target,
      operationId: randomUUID(),
    },
    lifecycleRequest = {
      purpose: 'learning_event_delivery_lifecycle' as const,
      operationId: request.operationId,
      subjects: [target],
    },
    records =
      target.kind === 'adult_account'
        ? [
            {
              kind: 'adult_account',
              accountId: target.accountId,
              account: { active: true, createdAt: '2020-01-01T00:00:00.123456Z' },
            },
          ]
        : [
            {
              kind: 'learner_profile',
              profileId: target.profileId,
              profile: {
                profileId: target.profileId,
                creatorAccountSnapshotId: creator,
                status: 'active',
                admissionState: 'ready',
                detailsVersion: 1,
                createdAt: '2020-01-01T00:00:00.123456Z',
                custody: { kind: 'family_account', familyId },
                registrationKind: 'custody',
              },
            },
          ],
    lifecycle = LearningEventDeliveryLifecycleSchema.parse({
      source: 'auth-learning-event-delivery-lifecycle-v1',
      request: lifecycleRequest,
      records,
      checkedAt: new Date(at).toISOString(),
      validUntil: new Date(at + 2000).toISOString(),
      snapshotHash: sha256Hex(
        canonicalLearningEventDeliveryLifecycle({ request: lifecycleRequest, records }),
      ),
    }),
    frame = AdminLearningInspectionFrameSchema.parse({
      request,
      lifecycle,
      operator: {
        state: 'resolved',
        request: {
          purpose: 'own_regular_session',
          actor: { userId: operatorId, sessionId: request.actor.sessionId },
        },
        accountId: operatorId,
        role: 'admin',
        userVersion: 1,
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + 2000).toISOString(),
      },
      startedAt: new Date(at).toISOString(),
      receivedAt: new Date(at + 50).toISOString(),
      observedAt: new Date(at + 50).toISOString(),
      closed: false,
    })
  let now = at + 50
  return {
    at,
    frame,
    creator,
    clock: () => new Date(now),
    setTime: (value: number) => {
      now = value
    },
  }
}
