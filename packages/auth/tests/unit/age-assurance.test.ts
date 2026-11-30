import { expect, test } from 'bun:test'
import {
  type AssurancePolicyDocument,
  AssurancePolicyDocumentSchema,
  AssuranceQualificationSchema,
  CreateAssurancePolicyCommandSchema,
  type RecordAgeAssessmentCommand,
} from '@sistemazero/core/assurance'
import { buildAgeAssessment } from '../../src/domain/assurance/age-assessment'
import {
  type AgeQualificationFacts,
  qualifyAge,
} from '../../src/domain/assurance/age-qualification'

const at = new Date('2026-11-30T12:00:00.000Z'),
  policyId = crypto.randomUUID(),
  manualId = crypto.randomUUID(),
  declaredId = crypto.randomUUID(),
  profileId = crypto.randomUUID()
function policy(overrides: Partial<AssurancePolicyDocument> = {}): AssurancePolicyDocument {
  return AssurancePolicyDocumentSchema.parse({
    id: policyId,
    purpose: 'educational_access',
    subjectKind: 'profile',
    policyVersion: 'test-v1',
    rules: {
      methods: ['declared_age', 'manual_age_review'],
      allowedAgeBands: ['under_13', '13_to_15', '16_to_17'],
      maxValiditySeconds: 3600,
      onInconclusive: 'restricted_education',
      rationale: 'Política sintética de teste, sem aprovação operacional real.',
    },
    bodySha256: 'a'.repeat(64),
    state: 'published',
    methods: [
      { id: manualId, kind: 'manual_age_review' },
      { id: declaredId, kind: 'declared_age' },
    ],
    createdBy: crypto.randomUUID(),
    createdAt: '2026-11-29T00:00:00.000Z',
    publication: {
      id: crypto.randomUUID(),
      requestId: crypto.randomUUID(),
      policyId,
      bodySha256: 'a'.repeat(64),
      reviewedBy: crypto.randomUUID(),
      reviewedAt: '2026-11-29T01:00:00.000Z',
      previousPolicyId: null,
    },
    ...overrides,
  })
}
function command(overrides: Partial<RecordAgeAssessmentCommand> = {}): RecordAgeAssessmentCommand {
  return {
    requestId: crypto.randomUUID(),
    subject: { kind: 'profile', profileId },
    expectedProfileDetailsVersion: 3,
    policyId,
    methodRef: manualId,
    outcome: 'verified',
    ageBand: 'under_13',
    expiresAt: new Date(at.getTime() + 60_000).toISOString(),
    reviewNote: 'Avaliação sintética usada somente neste teste.',
    ...overrides,
  }
}
function facts(
  options: { declared?: boolean; policy?: AssurancePolicyDocument } = {},
): AgeQualificationFacts {
  const current = options.policy ?? policy(),
    cmd = command(options.declared ? { methodRef: declaredId, outcome: 'declared' } : {})
  return {
    purpose: current.purpose,
    subject: cmd.subject,
    policy: current,
    assessment: buildAgeAssessment({
      command: cmd,
      policy: current,
      assessmentId: crypto.randomUUID(),
      evidenceId: crypto.randomUUID(),
      now: at,
    }),
    currentProfileDetailsVersion: 3,
    assessedProfileDetailsVersion: 3,
    currentProfileAgeBand: 'under_13',
    revoked: false,
    now: new Date(at.getTime() + 10_000),
  }
}

test('avaliação etária confirmada não fabrica guarda ou consentimento e respeita lease curto', () => {
  const f = facts(),
    result = qualifyAge(f)
  expect(result.status).toBe('confirmed')
  expect(f.assessment?.guardianAuthorityDecisionRef).toBeNull()
  if (result.status !== 'confirmed') throw new Error('Qualificação esperada')
  expect(result.validUntil).toBe(new Date(f.now.getTime() + 2000).toISOString())
  expect(result.assessment.confidence).toBe('sufficient')
})

test('declaração conserva insuficiência e só admite educação restrita por política explícita', () => {
  const f = facts({ declared: true })
  expect(f.assessment).toMatchObject({ state: 'inconclusive', confidence: 'insufficient' })
  expect(qualifyAge(f).status).toBe('restricted_education')
  if (!f.policy) throw new Error('Política esperada')
  const reviewedPolicy = f.policy
  expect(
    qualifyAge({ ...f, policy: policy({ rules: { ...f.policy.rules, onInconclusive: 'deny' } }) }),
  ).toEqual({ status: 'regularization_required', reason: 'inconclusive' })
  expect(() =>
    buildAgeAssessment({
      command: command({ methodRef: declaredId, outcome: 'verified' }),
      policy: reviewedPolicy,
      assessmentId: crypto.randomUUID(),
      evidenceId: crypto.randomUUID(),
      now: at,
    }),
  ).toThrow('declaração')
})

test.each([
  'social_publication',
  'voice_messages',
  'live_camera',
  'live_recording',
  'guardian_transfer',
] as const)('inconclusivo não pode liberar %s por troca de finalidade na política', (purpose) => {
  const p = policy()
  expect(
    CreateAssurancePolicyCommandSchema.safeParse({
      requestId: crypto.randomUUID(),
      purpose,
      subjectKind: 'profile',
      policyVersion: 'test-v2',
      rules: p.rules,
    }).success,
  ).toBe(false)
})

test('verificação declarada corrompida não vira confirmação por ter DTO bem formado', () => {
  const f = facts({ declared: true })
  if (!f.assessment) throw new Error('Avaliação esperada')
  expect(
    qualifyAge({
      ...f,
      assessment: { ...f.assessment, state: 'confirmed', confidence: 'sufficient' },
    }),
  ).toEqual({ status: 'temporarily_unavailable', reason: 'assessment_unavailable' })
})

test('política ausente, rascunho e retirada não fabricam qualificação nem falta de licença', () => {
  const f = facts()
  for (const current of [
    null,
    policy({ state: 'draft', publication: null }),
    policy({ state: 'withdrawn' }),
  ])
    expect(qualifyAge({ ...f, policy: current })).toEqual({
      status: 'temporarily_unavailable',
      reason: 'policy_unavailable',
    })
  expect(qualifyAge({ ...f, assessment: null })).toEqual({
    status: 'regularization_required',
    reason: 'missing',
  })
})

test('mudança de cadastro ou faixa invalida a avaliação anterior sem alterar o fato guardado', () => {
  const f = facts(),
    original = JSON.stringify(f.assessment)
  expect(qualifyAge({ ...f, currentProfileDetailsVersion: 4 })).toEqual({
    status: 'regularization_required',
    reason: 'subject_changed',
  })
  expect(qualifyAge({ ...f, currentProfileAgeBand: '13_to_15' })).toEqual({
    status: 'regularization_required',
    reason: 'subject_changed',
  })
  expect(JSON.stringify(f.assessment)).toBe(original)
})

test('perfil divergente, relógio inválido e avaliação futura são indisponibilidade', () => {
  const f = facts()
  expect(
    qualifyAge({ ...f, subject: { kind: 'profile', profileId: crypto.randomUUID() } }),
  ).toEqual({ status: 'temporarily_unavailable', reason: 'assessment_unavailable' })
  expect(qualifyAge({ ...f, now: new Date(Number.NaN) })).toEqual({
    status: 'temporarily_unavailable',
    reason: 'assessment_unavailable',
  })
  expect(qualifyAge({ ...f, now: new Date(at.getTime() - 1) })).toEqual({
    status: 'temporarily_unavailable',
    reason: 'assessment_unavailable',
  })
})

test('revogação e prazo são reavaliados e o lease não ultrapassa o último milissegundo', () => {
  const f = facts()
  expect(qualifyAge({ ...f, revoked: true })).toEqual({
    status: 'regularization_required',
    reason: 'revoked',
  })
  expect(qualifyAge({ ...f, now: new Date(at.getTime() + 60_000) })).toEqual({
    status: 'regularization_required',
    reason: 'expired',
  })
  const result = qualifyAge({ ...f, now: new Date(at.getTime() + 59_999) })
  if (!f.assessment) throw new Error('Avaliação esperada')
  expect(result.status).toBe('confirmed')
  if (result.status === 'confirmed') expect(result.validUntil).toBe(f.assessment.expiresAt)
})

test('política nova e método fora da revisão não reaproveitam confirmação antiga', () => {
  const f = facts()
  if (!f.assessment) throw new Error('Avaliação esperada')
  expect(qualifyAge({ ...f, assessment: { ...f.assessment, policyVersion: 'other' } })).toEqual({
    status: 'regularization_required',
    reason: 'policy_changed',
  })
  expect(
    qualifyAge({ ...f, assessment: { ...f.assessment, methodRef: crypto.randomUUID() } }),
  ).toEqual({ status: 'regularization_required', reason: 'policy_changed' })
})

test('idade confirmada fora da faixa da finalidade continua sem qualificação', () => {
  const f = facts()
  if (!f.policy) throw new Error('Política esperada')
  expect(
    qualifyAge({
      ...f,
      policy: policy({ rules: { ...f.policy.rules, allowedAgeBands: ['16_to_17'] } }),
    }),
  ).toEqual({ status: 'regularization_required', reason: 'age_band_not_covered' })
})

test('registro recusa prazo além da política e não aceita revisão futura', () => {
  const input = {
    policy: policy(),
    assessmentId: crypto.randomUUID(),
    evidenceId: crypto.randomUUID(),
    now: at,
  }
  expect(() =>
    buildAgeAssessment({
      ...input,
      command: command({ expiresAt: new Date(at.getTime() + 3_600_001).toISOString() }),
    }),
  ).toThrow('validade')
  const publication = input.policy.publication
  if (!publication) throw new Error('Revisão esperada')
  const future = policy({
    createdAt: new Date(at.getTime() + 1000).toISOString(),
    publication: { ...publication, reviewedAt: new Date(at.getTime() + 2000).toISOString() },
  })
  expect(() => buildAgeAssessment({ ...input, policy: future, command: command() })).toThrow(
    'política',
  )
})

test('DTO de consumidor rejeita qualificação que contradiz o fato ou amplia sua validade', () => {
  const f = facts({ declared: true }),
    validUntil = new Date(f.now.getTime() + 2000).toISOString()
  expect(
    AssuranceQualificationSchema.safeParse({
      status: 'confirmed',
      assessment: f.assessment,
      validUntil,
    }).success,
  ).toBe(false)
  expect(
    AssuranceQualificationSchema.safeParse({
      status: 'restricted_education',
      assessment: f.assessment,
      validUntil: new Date(at.getTime() + 60_001).toISOString(),
    }).success,
  ).toBe(false)
})
