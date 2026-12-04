import { describe, expect, test } from 'bun:test'
import {
  canonicalGuardianSubjectContext,
  GuardianSubjectContextRequestSchema,
  GuardianSubjectContextSchema,
} from '../src/guardian-subject-context'

const id = (digit: string) =>
  `${digit.repeat(8)}-${digit.repeat(4)}-${digit.repeat(4)}-${digit.repeat(4)}-${digit.repeat(12)}`
const request = {
  purpose: 'guardian_subject_context_v1',
  operationId: id('1'),
  actor: { userId: id('2'), sessionId: id('3') },
  profileId: id('4'),
  action: 'write_controls',
  sessionExpiresAt: '2026-12-03T12:01:00.000Z',
  checkedAt: '2026-12-03T12:00:00.000Z',
  validUntil: '2026-12-03T12:00:02.000Z',
}
const profile = {
  profileId: id('4'),
  creatorAccountSnapshotId: id('5'),
  status: 'active',
  admissionState: 'pending',
  detailsVersion: 1,
  createdAt: '2026-12-01T12:00:00.123456Z',
  custody: { kind: 'family_account', familyId: id('6') },
  registrationKind: 'custody',
}
const payload = {
  source: 'auth-guardian-subject-context-v1',
  request,
  decision: {
    state: 'resolved',
    profile,
    authority: {
      kind: 'guardianship',
      permission: 'manage_consents',
      role: 'companion',
      authorizationVersion: 1,
      authorityDecisionRef: id('7'),
    },
  },
  checkedAt: request.checkedAt,
  validUntil: request.validUntil,
}

describe('contexto parental para controles antes da admissão', () => {
  test('guarda com consentimento pode configurar perfil pending sem Study ou dados financeiros', () => {
    const frame = GuardianSubjectContextSchema.parse({ ...payload, snapshotHash: 'a'.repeat(64) })
    expect(frame.decision.state).toBe('resolved')
    expect(canonicalGuardianSubjectContext(payload)).toContain('"admissionState":"pending"')
    expect(
      GuardianSubjectContextSchema.safeParse({ ...frame, studySessionId: id('9') }).success,
    ).toBe(false)
  })
  test('papel sem a permissão exata não forma a declaração', () => {
    const decision = {
      ...payload.decision,
      authority: { ...payload.decision.authority, permission: 'read_progress' },
    }
    expect(
      GuardianSubjectContextSchema.safeParse({ ...payload, decision, snapshotHash: 'a'.repeat(64) })
        .success,
    ).toBe(false)
  })
  test('legado privado exige criador próprio, ready e custódia ausente', () => {
    const decision = {
      state: 'resolved',
      profile: {
        ...profile,
        admissionState: 'ready',
        custody: null,
        registrationKind: 'legacy_private',
        creatorAccountSnapshotId: request.actor.userId,
      },
      authority: { kind: 'legacy_private', userVersion: 0 },
    }
    const frame = { ...payload, decision, snapshotHash: 'a'.repeat(64) }
    expect(GuardianSubjectContextSchema.safeParse(frame).success).toBe(true)
    expect(
      GuardianSubjectContextSchema.safeParse({
        ...frame,
        decision: { ...decision, profile: { ...decision.profile, admissionState: 'pending' } },
      }).success,
    ).toBe(false)
    expect(
      GuardianSubjectContextSchema.safeParse({
        ...frame,
        decision: {
          ...decision,
          profile: { ...decision.profile, creatorAccountSnapshotId: id('9') },
        },
      }).success,
    ).toBe(false)
  })
  test('eco, geração UTC6 e janela original não admitem expansão', () => {
    expect(
      GuardianSubjectContextRequestSchema.safeParse({
        ...request,
        validUntil: '2026-12-03T12:00:02.001Z',
      }).success,
    ).toBe(false)
    expect(
      GuardianSubjectContextSchema.safeParse({
        ...payload,
        snapshotHash: 'a'.repeat(64),
        validUntil: '2026-12-03T12:00:02.001Z',
      }).success,
    ).toBe(false)
    expect(
      GuardianSubjectContextSchema.safeParse({
        ...payload,
        snapshotHash: 'a'.repeat(64),
        decision: { ...payload.decision, profile: { ...profile, profileId: id('9') } },
      }).success,
    ).toBe(false)
    expect(
      GuardianSubjectContextSchema.safeParse({
        ...payload,
        snapshotHash: 'a'.repeat(64),
        decision: {
          ...payload.decision,
          profile: { ...profile, createdAt: '2026-12-01T12:00:00.123Z' },
        },
      }).success,
    ).toBe(false)
  })
})
