import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { attemptProjectKey } from './index'
import {
  ATTEMPT_OBJECT_PURPOSE,
  AttemptObjectJobSchema,
  AttemptObjectPermitSchema,
  AttemptObjectRetirementPermitSchema,
  attemptObjectKey,
  attemptObjectLegacyKey,
  attemptObjectTombstone,
} from './private-objects'

const ids = () => ({
  permitId: randomUUID(),
  ownerId: randomUUID(),
  stepId: randomUUID(),
  sha256: 'a'.repeat(64),
})

describe('P1-11 F2: licença do arquivo da tentativa', () => {
  test('o endereço v2 leva dono, licença, etapa e conteúdo; outro endereço não passa', () => {
    const value = ids()
    const key = attemptObjectKey(value)
    expect(key).toBe(
      `activity-attempts/v2/${value.ownerId}/${value.permitId}/${value.stepId}/${value.sha256}.json`,
    )
    const permit = { ...value, ownerKind: 'attempt', writerProfileId: randomUUID() }
    expect(AttemptObjectPermitSchema.safeParse({ ...permit, storageKey: key }).success).toBe(true)
    expect(
      AttemptObjectPermitSchema.safeParse({
        ...permit,
        storageKey: `activity-attempts/${value.ownerId}/${value.stepId}/${value.sha256}.json`,
      }).success,
    ).toBe(false)
    expect(() => attemptObjectKey({ ...value, ownerId: '../x' })).toThrow()
  })

  test('a lápide é determinística e o lease passa de 10 minutos é recusado', () => {
    const value = ids()
    const base = {
      purpose: ATTEMPT_OBJECT_PURPOSE,
      reason: 'abandoned',
      intentHash: 'b'.repeat(64),
      permit: {
        ...value,
        ownerKind: 'shared',
        writerProfileId: randomUUID(),
        storageKey: attemptObjectKey(value),
      },
    }
    const at = Date.parse('2026-12-06T12:00:00.000Z')
    const job = AttemptObjectJobSchema.parse({
      ...base,
      lease: {
        attempt: 1,
        token: randomUUID(),
        claimedAt: new Date(at).toISOString(),
        expiresAt: new Date(at + 600_000).toISOString(),
      },
    })
    expect(attemptObjectTombstone(job)).toBe(attemptObjectTombstone(structuredClone(job)))
    expect(JSON.parse(attemptObjectTombstone(job))).toMatchObject({
      state: 'retired',
      storageKey: base.permit.storageKey,
    })
    expect(
      AttemptObjectJobSchema.safeParse({
        ...base,
        lease: { ...job.lease, expiresAt: new Date(at + 600_001).toISOString() },
      }).success,
    ).toBe(false)
  })

  test('F2c: o endereço v1 só passa na fila de retirada, nunca no commit', () => {
    const value = ids()
    const legacy = attemptObjectLegacyKey(value)
    expect(legacy).toBe(attemptProjectKey(value.ownerId, value.stepId, value.sha256))
    const permit = {
      ...value,
      ownerKind: 'attempt',
      writerProfileId: randomUUID(),
      storageKey: legacy,
    }
    expect(AttemptObjectRetirementPermitSchema.safeParse(permit).success).toBe(true)
    expect(AttemptObjectPermitSchema.safeParse(permit).success).toBe(false)
    // O v1 de outro dono, etapa ou conteúdo não passa.
    expect(
      AttemptObjectRetirementPermitSchema.safeParse({ ...permit, stepId: randomUUID() }).success,
    ).toBe(false)
    expect(
      AttemptObjectRetirementPermitSchema.safeParse({
        ...permit,
        storageKey: `activity-attempts/${value.ownerId}/../${value.sha256}.json`,
      }).success,
    ).toBe(false)
    const job = AttemptObjectJobSchema.safeParse({
      purpose: ATTEMPT_OBJECT_PURPOSE,
      reason: 'removal',
      intentHash: 'b'.repeat(64),
      permit,
      lease: {
        attempt: 1,
        token: randomUUID(),
        claimedAt: '2026-12-07T12:00:00.000Z',
        expiresAt: '2026-12-07T12:10:00.000Z',
      },
    })
    expect(job.success).toBe(true)
  })
})
