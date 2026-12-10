import { expect, test } from 'bun:test'
import {
  AdultLearnerDelegationCommandSchema,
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
