import { describe, expect, test } from 'bun:test'
import { GuardianActivitySuggestionSchema } from '../src/activity-guidance'
import {
  GUARDIAN_INVITATION_MAX_PROFILES,
  GuardianInvitationAcceptedSchema,
  GuardianInvitationIssuedSchema,
  GuardianInvitationPreviewSchema,
  GuardianManagementViewSchema,
  guardianInvitationProfileIds,
  IssueGuardianInvitationSchema,
} from '../src/family-identity/guardian-management'

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const command = {
  recipientEmail: ' Rafael@Example.com ',
  permissions: ['read_progress'],
  requestId: id(99),
  replaces: null,
}

describe('convite de responsável para várias crianças (Mesa da família, lote 3)', () => {
  test('o pedido antigo com profileId continua igual', () => {
    const parsed = IssueGuardianInvitationSchema.safeParse({ ...command, profileId: id(1) })
    expect(parsed.success).toBe(true)
    if (!parsed.success) return
    expect(Object.keys(parsed.data)).toEqual([
      'profileId',
      'recipientEmail',
      'permissions',
      'requestId',
      'replaces',
    ])
    expect(parsed.data.recipientEmail).toBe('rafael@example.com')
    expect(guardianInvitationProfileIds(parsed.data)).toEqual([id(1)])
  })

  test('profileIds aceita de 1 ao teto, sem repetir, e exatamente um dos dois campos', () => {
    const two = IssueGuardianInvitationSchema.safeParse({ ...command, profileIds: [id(1), id(2)] })
    expect(two.success).toBe(true)
    if (two.success) expect(guardianInvitationProfileIds(two.data)).toEqual([id(1), id(2)])
    const all = Array.from({ length: GUARDIAN_INVITATION_MAX_PROFILES }, (_, i) => id(i + 1))
    expect(IssueGuardianInvitationSchema.safeParse({ ...command, profileIds: all }).success).toBe(
      true,
    )
    for (const invalid of [
      { ...command },
      { ...command, profileIds: [] },
      { ...command, profileIds: [id(1), id(1)] },
      { ...command, profileIds: [...all, id(50)] },
      { ...command, profileId: id(1), profileIds: [id(2)] },
    ])
      expect(IssueGuardianInvitationSchema.safeParse(invalid).success).toBe(false)
  })

  test('link novo (replaces) só vale para uma criança', () => {
    const replaces = { invitationId: id(7), expectedVersion: 1 }
    expect(
      IssueGuardianInvitationSchema.safeParse({ ...command, replaces, profileIds: [id(1)] })
        .success,
    ).toBe(true)
    expect(
      IssueGuardianInvitationSchema.safeParse({ ...command, replaces, profileIds: [id(1), id(2)] })
        .success,
    ).toBe(false)
  })

  test('respostas de emissão, aceite e prévia aceitam a forma antiga e a de várias crianças', () => {
    const issued = { invitationId: id(10), version: 1, delivery: { token: 'a'.repeat(43) } }
    expect(GuardianInvitationIssuedSchema.safeParse(issued).success).toBe(true)
    expect(
      GuardianInvitationIssuedSchema.safeParse({
        ...issued,
        invitations: [
          { profileId: id(1), invitationId: id(10), version: 1 },
          { profileId: id(2), invitationId: id(11), version: 1 },
        ],
      }).success,
    ).toBe(true)
    const accepted = { profileId: id(1), authorizationVersion: 1 }
    expect(GuardianInvitationAcceptedSchema.safeParse(accepted).success).toBe(true)
    expect(
      GuardianInvitationAcceptedSchema.safeParse({
        ...accepted,
        profiles: [accepted, { profileId: id(2), authorizationVersion: 3 }],
      }).success,
    ).toBe(true)
    const preview = {
      invitationId: id(10),
      profileId: id(1),
      profileLabel: 'Theo',
      inviterLabel: 'Mariana',
      permissions: ['read_progress'],
      expiresAt: '2026-12-22T12:00:00.000Z',
      state: 'pending',
    }
    expect(GuardianInvitationPreviewSchema.safeParse(preview).success).toBe(true)
    expect(
      GuardianInvitationPreviewSchema.safeParse({
        ...preview,
        profiles: [
          {
            invitationId: id(10),
            profileId: id(1),
            profileLabel: 'Theo',
            permissions: ['read_progress'],
          },
          {
            invitationId: id(11),
            profileId: id(2),
            profileLabel: 'Sofia',
            permissions: ['read_progress'],
          },
        ],
      }).success,
    ).toBe(true)
  })
})

describe('dados novos de Adultos da casa e Fazer junto', () => {
  const guardian = {
    userId: id(1),
    label: 'Rafael Souza',
    role: 'companion',
    state: 'active',
    current: true,
    permissions: ['read_progress'],
    authorizationVersion: 1,
  }
  const view = (guardians: unknown[]) => ({
    profileId: id(5),
    authorizationVersion: 1,
    guardians,
    guardiansNextCursor: null,
    invitations: [],
    invitationsNextCursor: null,
  })

  test('acceptedAt do adulto é opcional e anulável', () => {
    for (const acceptedAt of [undefined, null, '2026-12-10T13:00:00.000Z'])
      expect(
        GuardianManagementViewSchema.safeParse(view([{ ...guardian, acceptedAt }])).success,
      ).toBe(true)
    expect(
      GuardianManagementViewSchema.safeParse(view([{ ...guardian, acceptedAt: 'ontem' }])).success,
    ).toBe(false)
  })

  test('suggestedByName é opcional, anulável e curto', () => {
    const suggestion = {
      suggestionId: id(1),
      profileId: id(2),
      libraryId: id(3),
      activityId: id(4),
      revisionId: id(5),
      variantId: null,
      activityTitle: 'Gráficos',
      state: 'open',
      progress: 'not_started',
      mine: false,
      suggestedAt: '2026-12-15T12:00:00.000Z',
    }
    const base = GuardianActivitySuggestionSchema.safeParse(suggestion)
    if (!base.success) throw new Error(JSON.stringify(base.error.issues))
    for (const suggestedByName of [undefined, null, 'Rafael'])
      expect(
        GuardianActivitySuggestionSchema.safeParse({ ...suggestion, suggestedByName }).success,
      ).toBe(true)
    for (const suggestedByName of ['', 'x'.repeat(65)])
      expect(
        GuardianActivitySuggestionSchema.safeParse({ ...suggestion, suggestedByName }).success,
      ).toBe(false)
  })
})
