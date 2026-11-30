import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  CreateGuardianshipPolicyCommandSchema,
  GuardianCreationDeclarationCommandSchema,
  type GuardianshipPolicyBody,
  GuardianshipPolicyDocumentSchema,
  GuardianshipPolicyInspectionSchema,
  GuardianshipPolicyRulesSchema,
} from '@sistemazero/core/guardianship'
import {
  canonicalGuardianshipPolicy,
  evaluateInitialDeclaration,
  guardianshipPolicyHash,
} from '../../src/domain/family/guardianship-policy'

const now = new Date('2026-11-30T12:00:00.000Z')
const body: GuardianshipPolicyBody = {
  policyVersion: 'test-v1',
  textVersion: 'text-v1',
  textBody: 'Declaração sintética para prova. Nenhuma política operacional aprovada neste teste.',
  rules: {
    declarationResult: 'accept_scoped_declaration',
    permissions: ['read_progress', 'organize_activities'],
    validitySeconds: 3600,
  },
}
function fixture(value = body) {
  const id = randomUUID(),
    hash = guardianshipPolicyHash(value)
  const policy = GuardianshipPolicyDocumentSchema.parse({
    ...value,
    id,
    bodySha256: hash,
    state: 'published',
    createdBy: randomUUID(),
    createdAt: '2026-11-29T12:00:00.000Z',
    publication: {
      id: randomUUID(),
      requestId: randomUUID(),
      policyId: id,
      bodySha256: hash,
      reviewedBy: randomUUID(),
      reviewedAt: '2026-11-29T13:00:00.000Z',
      previousPolicyId: null,
    },
  })
  const declaration = GuardianCreationDeclarationCommandSchema.parse({
    policyId: id,
    policyVersion: value.policyVersion,
    textVersion: value.textVersion,
    reviewedBodySha256: hash,
    confirmation: 'i_accept_responsibility_for_this_child',
  })
  return { policy, declaration, now }
}
test('responsabilidade inicial tem escopo explícito e não fabrica prova etária ou consentimento', () => {
  const result = evaluateInitialDeclaration(fixture())
  expect(result).toEqual({
    state: 'confirmed',
    method: 'parental_declaration',
    activationBasis: 'accepted_creation_declaration',
    purpose: 'initial_profile_guardianship',
    permissions: ['read_progress', 'organize_activities'],
    expiresAt: '2026-11-30T13:00:00.000Z',
  })
  expect('ageBand' in result).toBe(false)
  expect('guardianAuthorityDecisionRef' in result).toBe(false)
  expect('consent' in result).toBe(false)
})
test('política de regularização registra inconclusivo sem conceder permissões', () => {
  const f = fixture({
    ...body,
    rules: { declarationResult: 'regularization_required', permissions: [], validitySeconds: null },
  })
  expect(evaluateInitialDeclaration(f)).toMatchObject({
    state: 'inconclusive',
    permissions: [],
    expiresAt: null,
  })
  expect(
    GuardianshipPolicyRulesSchema.safeParse({ ...f.policy.rules, permissions: ['manage_consents'] })
      .success,
  ).toBe(false)
  expect(GuardianshipPolicyRulesSchema.safeParse({ ...body.rules, permissions: [] }).success).toBe(
    false,
  )
  expect(
    GuardianshipPolicyRulesSchema.safeParse({
      ...body.rules,
      permissions: ['read_progress', 'read_progress'],
    }).success,
  ).toBe(false)
})
test('aceite exige texto/hash/versões e publicação atuais, nunca UUID avulso ou legado', () => {
  const f = fixture()
  for (const policy of [
    { ...f.policy, state: 'draft', publication: null },
    { ...f.policy, state: 'superseded' },
    { ...f.policy, state: 'withdrawn' },
  ])
    expect(() =>
      evaluateInitialDeclaration({ ...f, policy: GuardianshipPolicyDocumentSchema.parse(policy) }),
    ).toThrow()
  for (const patch of [
    { policyId: randomUUID() },
    { textVersion: 'other' },
    { policyVersion: 'other' },
    { reviewedBodySha256: 'b'.repeat(64) },
  ])
    expect(() =>
      evaluateInitialDeclaration({ ...f, declaration: { ...f.declaration, ...patch } }),
    ).toThrow()
  expect(
    GuardianCreationDeclarationCommandSchema.safeParse({
      ...f.declaration,
      verifiedBy: randomUUID(),
    }).success,
  ).toBe(false)
})
test('hash compreende texto e todas as regras; permissões são conjunto e corpo é canônico', () => {
  expect(guardianshipPolicyHash(body)).toBe(
    guardianshipPolicyHash({
      ...body,
      rules: { ...body.rules, permissions: [...body.rules.permissions].reverse() },
    }),
  )
  const candidates: GuardianshipPolicyBody[] = [
    { ...body, textBody: `${body.textBody} Outro trecho.` },
    { ...body, textVersion: 'new' },
    { ...body, policyVersion: 'new' },
    { ...body, rules: { ...body.rules, validitySeconds: null } },
    { ...body, rules: { ...body.rules, permissions: ['read_progress'] } },
  ]
  for (const candidate of candidates)
    expect(guardianshipPolicyHash(candidate)).not.toBe(guardianshipPolicyHash(body))
  expect(JSON.parse(canonicalGuardianshipPolicy(body)).rules.permissions).toEqual([
    'organize_activities',
    'read_progress',
  ])
  const f = fixture(),
    changed = { ...f.policy, textBody: `${body.textBody} Adulterado.` }
  expect(() => evaluateInitialDeclaration({ ...f, policy: changed })).toThrow()
})
test('recibo e inspeção não aceitam publicação ausente ou estado corrente contraditório', () => {
  const f = fixture()
  expect(
    GuardianshipPolicyDocumentSchema.safeParse({ ...f.policy, publication: null }).success,
  ).toBe(false)
  expect(
    GuardianshipPolicyInspectionSchema.safeParse({ document: f.policy, currentPolicyId: null })
      .success,
  ).toBe(false)
  expect(
    GuardianshipPolicyInspectionSchema.safeParse({
      document: f.policy,
      currentPolicyId: f.policy.id,
    }).success,
  ).toBe(true)
  expect(
    CreateGuardianshipPolicyCommandSchema.safeParse({
      ...body,
      requestId: randomUUID(),
      approved: true,
    }).success,
  ).toBe(false)
  expect(() =>
    evaluateInitialDeclaration({ ...f, now: new Date('2026-11-29T12:30:00Z') }),
  ).toThrow()
})

test('limite de texto considera os bytes do JSON e evita falha de persistência por escapes', () => {
  expect(
    CreateGuardianshipPolicyCommandSchema.safeParse({
      ...body,
      requestId: randomUUID(),
      textBody: '"'.repeat(16000),
    }).success,
  ).toBe(false)
  expect(
    CreateGuardianshipPolicyCommandSchema.safeParse({
      ...body,
      requestId: randomUUID(),
      textBody: 'A'.repeat(16000),
    }).success,
  ).toBe(true)
})
