import { expect, test } from 'bun:test'
import {
  AdultLearnerDelegationCommandSchema,
  AdultLearnerPreferencesSchema,
  AdultLearnerRevokeStudyGrantCommandSchema,
  AdultLearnerStudyGrantsPageSchema,
  AdultLearnerStudyGrantsQuerySchema,
  FAMILY_CONTINUITY_POLICY_VERSION,
  FamilyContinuityClaimCommandSchema,
  FamilyContinuityInvitationCommandSchema,
  FamilyContinuityWithdrawCommandSchema,
} from './index'

const profileId = '11111111-1111-4111-8111-111111111111'
const guardianUserId = '22222222-2222-4222-8222-222222222222'
const claim = {
  token: 'a'.repeat(64),
  code: '012345',
  policyVersion: FAMILY_CONTINUITY_POLICY_VERSION,
  acknowledgeOwnProfile: true,
}

test('acessos próprios têm página limitada, prazo factual e nenhum ator informado pelo formulário', () => {
  const page = {
    profileId,
    grants: [
      {
        id: guardianUserId,
        label: 'Meu computador',
        createdAt: '2026-12-10T11:00:00Z',
        expiresAt: '2026-12-11T12:00:00Z',
        lastUsedAt: null,
      },
    ],
    nextCursor: null,
    checkedAt: '2026-12-10T12:00:00Z',
    validUntil: '2026-12-10T12:00:02Z',
  }
  expect(AdultLearnerStudyGrantsPageSchema.safeParse(page).success).toBe(true)
  for (const invalid of [
    { ...page, grants: [...page.grants, ...page.grants] },
    { ...page, nextCursor: profileId },
    { ...page, validUntil: '2026-12-10T12:00:03Z' },
    { ...page, grants: [{ ...page.grants[0], expiresAt: '2026-12-10T12:00:01Z' }] },
    { ...page, grants: [{ ...page.grants[0], createdAt: '2026-12-11T12:00:00Z' }] },
    { ...page, grants: [{ ...page.grants[0], deviceId: profileId }] },
  ])
    expect(AdultLearnerStudyGrantsPageSchema.safeParse(invalid).success).toBe(false)
  expect(AdultLearnerStudyGrantsQuerySchema.safeParse({ profileId, limit: 26 }).success).toBe(false)
  expect(
    AdultLearnerRevokeStudyGrantCommandSchema.safeParse({
      profileId,
      grantId: guardianUserId,
      accountUserId: profileId,
    }).success,
  ).toBe(false)
})

test('preferências não anunciam acompanhamento ativo fora da janela, do próprio vínculo ou dos25', () => {
  const view = {
    ownership: { profileId, userId: profileId, confirmedAt: '2026-12-10T12:00:00Z', version: 1 },
    label: 'Meu perfil',
    stage: 'adult_dependent',
    dependentUntil: '2030-01-01T03:00:00Z',
    guardians: [
      {
        userId: guardianUserId,
        label: 'Responsável',
        version: 1,
        permissions: ['read_progress'],
        canDelegate: true,
        canWithdraw: true,
        expiresAt: '2030-01-01T03:00:00Z',
      },
    ],
    nextCursor: null,
    checkedAt: '2026-12-10T12:00:00Z',
    validUntil: '2026-12-10T12:00:01Z',
  }
  expect(AdultLearnerPreferencesSchema.safeParse(view).success).toBe(true)
  for (const changed of [
    { ...view, stage: 'independent' },
    { ...view, dependentUntil: '2026-12-10T12:00:00.500Z' },
    { ...view, nextCursor: profileId },
    { ...view, guardians: [...view.guardians, ...view.guardians] },
    { ...view, guardians: [{ ...view.guardians[0], version: 0 }] },
    { ...view, guardians: [{ ...view.guardians[0], userId: profileId }] },
    { ...view, guardians: [{ ...view.guardians[0], canWithdraw: false }] },
    { ...view, guardians: [{ ...view.guardians[0], expiresAt: '2031-01-01T03:00:00Z' }] },
    { ...view, guardians: [{ ...view.guardians[0], expiresAt: '2026-12-10T12:00:00.500Z' }] },
  ])
    expect(AdultLearnerPreferencesSchema.safeParse(changed).success).toBe(false)
  expect(
    AdultLearnerPreferencesSchema.safeParse({
      ...view,
      stage: 'independent',
      dependentUntil: '2025-01-01T03:00:00Z',
      guardians: [{ ...view.guardians[0], permissions: [], canDelegate: false }],
    }).success,
  ).toBe(true)
})

test('confirmação do responsável é nominal e não aceita identidade ou consentimento do titular no formulário', () => {
  const command = { requestId: profileId, profileId, recipientEmail: '  TITULAR@EXAMPLE.COM ' }
  expect(FamilyContinuityInvitationCommandSchema.parse(command).recipientEmail).toBe(
    'titular@example.com',
  )
  expect(
    FamilyContinuityInvitationCommandSchema.safeParse({ ...command, identityConfirmed: true })
      .success,
  ).toBe(false)
})

test('o titular confirma expressamente o próprio perfil e apresenta o código do contato', () => {
  expect(FamilyContinuityClaimCommandSchema.safeParse(claim).success).toBe(true)
  for (const changed of [
    { acknowledgeOwnProfile: false },
    { acknowledgeOwnProfile: undefined },
    { code: undefined },
    { code: '12345' },
    { policyVersion: 'outra' },
    { confirmedByParent: true },
  ])
    expect(FamilyContinuityClaimCommandSchema.safeParse({ ...claim, ...changed }).success).toBe(
      false,
    )
})

test('delegação pode ser retirada e não transfere consentimentos, exclusão ou titularidade', () => {
  const command = { profileId, guardianUserId, expectedVersion: 0, permissions: [] }
  expect(AdultLearnerDelegationCommandSchema.safeParse(command).success).toBe(true)
  for (const permissions of [
    ['manage_consents'],
    ['read_progress', 'read_progress'],
    ['delete_account'],
    ['ownership'],
  ])
    expect(AdultLearnerDelegationCommandSchema.safeParse({ ...command, permissions }).success).toBe(
      false,
    )
})

test('retirar convite seleciona perfil e convite sem aceitar uma identidade informada pelo navegador', () => {
  const command = { profileId, invitationId: guardianUserId }
  expect(FamilyContinuityWithdrawCommandSchema.safeParse(command).success).toBe(true)
  expect(
    FamilyContinuityWithdrawCommandSchema.safeParse({ ...command, confirmerUserId: guardianUserId })
      .success,
  ).toBe(false)
  expect(
    FamilyContinuityWithdrawCommandSchema.safeParse({ ...command, invitationId: '' }).success,
  ).toBe(false)
})
