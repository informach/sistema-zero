import { describe, expect, test } from 'bun:test'
import {
  type DeclareExistingProfileAgeCommand,
  DeclareExistingProfileAgeCommandSchema,
  ParentAgeDeclarationReceiptSchema,
  type ParentAgeRegularizationView,
  ParentAgeRegularizationViewSchema,
} from '../src/assurance/parent-age-declaration'

const profileId = '11111111-1111-4111-8111-111111111111'
const terms = {
  policyId: '22222222-2222-4222-8222-222222222222',
  policyVersion: 'v2',
  methodRef: '33333333-3333-4333-8333-333333333333',
  bodySha256: 'a'.repeat(64),
  rationale: 'Declaração do nascimento para participação educativa restrita.',
}
const command: DeclareExistingProfileAgeCommand = {
  requestId: '44444444-4444-4444-8444-444444444444',
  expectedProfileAgeVersion: 3,
  expectedGuardianVersion: 4,
  declaration: {
    policyId: terms.policyId,
    policyVersion: terms.policyVersion,
    methodRef: terms.methodRef,
    reviewedBodySha256: terms.bodySha256,
    confirmation: 'i_declare_birth_date_for_this_child',
  },
}
const view: ParentAgeRegularizationView = {
  profileId,
  label: 'Lua',
  birthDate: '2016-04-10',
  profileAgeVersion: 3,
  guardianAuthorizationVersion: 4,
  status: { state: 'declaration_available', terms },
}

describe('declaração parental para perfil existente', () => {
  test('comando só expressa a confirmação/versionamento, sem construir resultado ou autoridade', () => {
    expect(DeclareExistingProfileAgeCommandSchema.parse(command)).toEqual(command)
    for (const key of [
      'actor',
      'sessionId',
      'birthDate',
      'ageBand',
      'outcome',
      'confidence',
      'expiresAt',
    ])
      expect(
        DeclareExistingProfileAgeCommandSchema.safeParse({ ...command, [key]: 'forjado' }).success,
      ).toBe(false)
    expect(
      DeclareExistingProfileAgeCommandSchema.safeParse({
        ...command,
        declaration: { ...command.declaration, confirmation: 'verified' },
      }).success,
    ).toBe(false)
    expect(
      DeclareExistingProfileAgeCommandSchema.safeParse({ ...command, expectedProfileAgeVersion: 0 })
        .success,
    ).toBe(false)
  })
  test('view é explícita e não inventa nascimento nem admite notas administrativas', () => {
    expect(ParentAgeRegularizationViewSchema.parse(view)).toEqual(view)
    expect(ParentAgeRegularizationViewSchema.safeParse({ ...view, birthDate: null }).success).toBe(
      false,
    )
    expect(
      ParentAgeRegularizationViewSchema.safeParse({
        ...view,
        status: { state: 'birth_date_required' },
      }).success,
    ).toBe(false)
    expect(
      ParentAgeRegularizationViewSchema.safeParse({
        ...view,
        birthDate: null,
        status: { state: 'birth_date_required' },
      }).success,
    ).toBe(true)
    expect(
      ParentAgeRegularizationViewSchema.safeParse({ ...view, reviewNote: 'privada' }).success,
    ).toBe(false)
    for (const status of [
      { state: 'not_required', basis: 'human_verification' },
      { state: 'not_required', basis: 'restricted_education' },
      { state: 'manual_review_required', reason: 'revoked_evidence' },
      { state: 'temporarily_unavailable', reason: 'assessment_unavailable' },
    ])
      expect(ParentAgeRegularizationViewSchema.safeParse({ ...view, status }).success).toBe(true)
  })
  test('recibo não declara acesso atual e conserva a versão etária avaliada', () => {
    const receipt = {
      requestId: command.requestId,
      profileId,
      profileAgeVersion: 3,
      assessmentId: terms.methodRef,
      recordedAt: '2026-12-02T04:00:00.000Z',
    }
    expect(ParentAgeDeclarationReceiptSchema.parse(receipt)).toEqual(receipt)
    expect(ParentAgeDeclarationReceiptSchema.safeParse({ ...receipt, allowed: true }).success).toBe(
      false,
    )
    expect(
      ParentAgeDeclarationReceiptSchema.safeParse({ ...receipt, profileAgeVersion: 0 }).success,
    ).toBe(false)
  })
})
