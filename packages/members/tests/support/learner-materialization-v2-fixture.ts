import { randomUUID } from 'node:crypto'
import {
  LearnerMaterializationV2CommandSchema,
  type LearnerMaterializationV2Source,
  learnerMaterializationV2SourceHash,
} from '@sistemazero/core/profile-admission/materialization-v2'

/** Fonte aceita sintética declarada; não substitui a prova de criação pelo Auth real. */
export function learnerMaterializationV2Fixture(
  overrides: Partial<LearnerMaterializationV2Source> = {},
) {
  const source: LearnerMaterializationV2Source = {
    purpose: 'family_learner_materialization_v2',
    operationId: randomUUID(),
    admissionAttemptId: randomUUID(),
    creatorAccountSnapshotId: randomUUID(),
    learner: {
      profileId: randomUUID(),
      admission: 'pending',
      custody: { kind: 'family_account', familyId: randomUUID() },
    },
    authProfileCreatedAtUTC6: '2026-12-03T12:00:00.123456Z',
    creation: {
      requestId: randomUUID(),
      requestHash: 'a'.repeat(64),
      authorityRef: randomUUID(),
      createdAtUTC6: '2026-12-03T12:00:00.123456Z',
    },
    ...overrides,
  }
  return LearnerMaterializationV2CommandSchema.parse({
    ...source,
    sourceHash: learnerMaterializationV2SourceHash(source),
  })
}
