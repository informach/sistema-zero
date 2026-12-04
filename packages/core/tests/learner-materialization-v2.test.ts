import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { FamilyLearnerMaterializationCommandSchema } from '../src/profile-admission'
import {
  LearnerMaterializationV2CommandSchema,
  type LearnerMaterializationV2Source,
  learnerMaterializationV2RequestHash,
  learnerMaterializationV2SourceHash,
} from '../src/profile-admission/materialization-v2'

const source: LearnerMaterializationV2Source = {
  purpose: 'family_learner_materialization_v2',
  operationId: randomUUID(),
  admissionAttemptId: randomUUID(),
  creatorAccountSnapshotId: randomUUID(),
  authProfileCreatedAtUTC6: '2026-12-03T10:00:00.123456Z',
  creation: {
    requestId: randomUUID(),
    requestHash: 'a'.repeat(64),
    authorityRef: randomUUID(),
    createdAtUTC6: '2026-12-03T10:00:00.123456Z',
  },
  learner: {
    profileId: randomUUID(),
    admission: 'pending',
    custody: { kind: 'family_account', familyId: randomUUID() },
  },
}
const command = { ...source, sourceHash: learnerMaterializationV2SourceHash(source) }
test('V2 preserva UTC6 e correlaciona todos os campos da aceitação original', () => {
  expect(LearnerMaterializationV2CommandSchema.parse(command)).toEqual(command)
  const other = { ...source, admissionAttemptId: randomUUID() }
  expect(
    LearnerMaterializationV2CommandSchema.safeParse({ ...other, sourceHash: command.sourceHash })
      .success,
  ).toBe(false)
  expect(
    learnerMaterializationV2RequestHash({
      ...other,
      sourceHash: learnerMaterializationV2SourceHash(other),
    }),
  ).not.toBe(learnerMaterializationV2RequestHash(command))
})
test('hash válido não permite trocar geração original nem introduzir autoridade de sessão', () => {
  const changed = { ...source, authProfileCreatedAtUTC6: '2026-12-03T10:00:00.123457Z' }
  expect(
    LearnerMaterializationV2CommandSchema.safeParse({
      ...changed,
      sourceHash: learnerMaterializationV2SourceHash(changed),
    }).success,
  ).toBe(false)
  expect(
    LearnerMaterializationV2CommandSchema.safeParse({ ...command, sessionId: randomUUID() })
      .success,
  ).toBe(false)
  expect(
    LearnerMaterializationV2CommandSchema.safeParse({
      ...command,
      authProfileCreatedAtUTC6: '2026-12-03T10:00:00.123Z',
    }).success,
  ).toBe(false)
})
test('o contrato V1 permanece legível e não recebe geração por inferência', () => {
  const old = {
    operationId: source.operationId,
    creatorAccountSnapshotId: source.creatorAccountSnapshotId,
    learner: source.learner,
  }
  expect(FamilyLearnerMaterializationCommandSchema.parse(old)).toEqual(old)
  expect(LearnerMaterializationV2CommandSchema.safeParse(old).success).toBe(false)
})
