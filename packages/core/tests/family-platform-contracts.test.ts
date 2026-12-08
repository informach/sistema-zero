import { describe, expect, test } from 'bun:test'
import { AccessDecisionSchema, AccessGrantSchema, ResourceRefSchema } from '../src/access-rights'
import { ApiErrorSchema, CentsSchema, OperationViewSchema } from '../src/contracts'
import {
  AgeAssuranceDecisionSchema,
  FamilyAccountSchema,
  FamilyMemberSchema,
  type LearnerIdentity,
  LearnerIdentitySchema,
  ProfileGuardianSchema,
  VerifiedActorSchema,
} from '../src/family-identity'
import {
  JourneyExecutionSchema,
  LearningContextSchema,
  ResolveJourneyExecutionCommandSchema,
} from '../src/learning-context'

const profileId = '11111111-1111-4111-8111-111111111111'
const familyId = '22222222-2222-4222-8222-222222222222'
const otherId = '33333333-3333-4333-8333-333333333333'
const start = '2026-11-29T12:00:00.000Z'
const end = '2026-12-29T12:00:00.000Z'

describe('contratos da família durável e da execução contextual', () => {
  test('custódia é exclusiva e a recuperação não inventa conta familiar', () => {
    const custodyCases: readonly LearnerIdentity['custody'][] = [
      { kind: 'family_account', familyId },
      { kind: 'institutional_provisional', institutionId: familyId, registrationId: otherId },
      { kind: 'recovery_pending', recoveryCaseId: otherId },
    ]
    for (const custody of custodyCases) {
      const input: LearnerIdentity = { profileId, admission: 'pending', custody }
      expect(LearnerIdentitySchema.parse(JSON.parse(JSON.stringify(input)))).toEqual(input)
    }
    expect(
      LearnerIdentitySchema.safeParse({
        profileId,
        admission: 'ready',
        custody: { kind: 'family_account', familyId, institutionId: otherId },
      }).success,
    ).toBe(false)
    expect(
      LearnerIdentitySchema.safeParse({
        profileId,
        admission: 'ready',
        custody: { kind: 'family_account' },
      }).success,
    ).toBe(false)
  })

  test('família em recuperação conserva identidade sem login principal', () => {
    const family = {
      id: familyId,
      state: 'recovery_pending',
      principalUserId: null,
      version: 1,
      createdAt: start,
      updatedAt: start,
    }
    expect(FamilyAccountSchema.safeParse(family).success).toBe(true)
    expect(FamilyAccountSchema.safeParse({ ...family, state: 'active' }).success).toBe(false)
    expect(
      FamilyAccountSchema.safeParse({ ...family, updatedAt: '2026-11-28T12:00:00Z' }).success,
    ).toBe(false)
  })

  test('poder financeiro e autoridade parental não são intercambiáveis', () => {
    const member = {
      familyId,
      userId: otherId,
      permissions: ['manage_billing'],
      startsAt: start,
      endsAt: null,
      version: 1,
    }
    const guardian = {
      profileId,
      userId: otherId,
      role: 'companion',
      state: 'active',
      permissions: ['read_progress'],
      authorityDecisionRef: familyId,
      activationBasis: 'accepted_invitation',
      acceptedAt: start,
      startsAt: start,
      endsAt: null,
      authorizationVersion: 1,
    }
    expect(FamilyMemberSchema.safeParse(member).success).toBe(true)
    expect(ProfileGuardianSchema.safeParse(guardian).success).toBe(true)
    expect(
      FamilyMemberSchema.safeParse({ ...member, permissions: ['manage_consents'] }).success,
    ).toBe(false)
    expect(
      ProfileGuardianSchema.safeParse({ ...guardian, permissions: ['manage_billing'] }).success,
    ).toBe(false)
    expect(ProfileGuardianSchema.safeParse({ ...guardian, acceptedAt: null }).success).toBe(false)
    expect(
      ProfileGuardianSchema.safeParse({
        ...guardian,
        activationBasis: 'preserved_legacy_owner',
        acceptedAt: null,
      }).success,
    ).toBe(true)
    expect(ProfileGuardianSchema.safeParse({ ...guardian, state: 'revoked' }).success).toBe(false)
    expect(
      FamilyMemberSchema.safeParse({ ...member, permissions: ['manage_billing', 'manage_billing'] })
        .success,
    ).toBe(false)
  })

  test('ator aprendiz exige perfil e só leva o suporte da própria sessão', () => {
    const actor = {
      actorId: profileId,
      sessionId: otherId,
      familyId,
      kind: 'learner',
      effectiveProfileId: profileId,
      supportCaseId: null,
      authorizationVersion: 1,
    }
    expect(VerifiedActorSchema.safeParse(actor).success).toBe(true)
    expect(VerifiedActorSchema.safeParse({ ...actor, effectiveProfileId: null }).success).toBe(
      false,
    )
    expect(VerifiedActorSchema.safeParse({ ...actor, supportCaseId: familyId }).success).toBe(false)
    // Suporte na área da criança: o caso é a própria sessão de suporte.
    expect(VerifiedActorSchema.safeParse({ ...actor, supportCaseId: otherId }).success).toBe(true)
    expect(
      VerifiedActorSchema.safeParse({ ...actor, kind: 'service', supportCaseId: otherId }).success,
    ).toBe(false)
    expect(VerifiedActorSchema.safeParse({ ...actor, authorizationVersion: 0 }).success).toBe(false)
  })

  test('aferição inconclusiva não pode ser serializada como confirmação suficiente', () => {
    const decision = {
      id: otherId,
      subject: { kind: 'profile', profileId },
      purpose: 'social',
      methodRef: otherId,
      evidenceRef: otherId,
      policyVersion: 'age-v1',
      state: 'inconclusive',
      ageBand: null,
      confidence: 'insufficient',
      assessedAt: start,
      expiresAt: end,
      guardianAuthorityDecisionRef: null,
    }
    expect(AgeAssuranceDecisionSchema.safeParse(decision).success).toBe(true)
    expect(AgeAssuranceDecisionSchema.safeParse({ ...decision, state: 'confirmed' }).success).toBe(
      false,
    )
    expect(
      AgeAssuranceDecisionSchema.safeParse({ ...decision, expiresAt: decision.assessedAt }).success,
    ).toBe(false)
    expect(
      AgeAssuranceDecisionSchema.safeParse({ ...decision, rawDocument: 'não deve sair do Auth' })
        .success,
    ).toBe(false)
  })

  test('avatar e quarto são recursos nativos, sem concessão comercial', () => {
    const grant = {
      id: otherId,
      beneficiary: { kind: 'profile', profileId },
      source: { kind: 'purchase', id: otherId, version: 1 },
      resource: { kind: 'course', courseId: otherId },
      actions: ['read', 'start'],
      startsAt: start,
      endsAt: end,
      policyVersion: 'grant-v1',
      status: 'active',
    }
    expect(AccessGrantSchema.safeParse(grant).success).toBe(true)
    for (const feature of ['avatar', 'personal_room']) {
      const resource = { kind: 'profile_native', profileId, feature }
      expect(ResourceRefSchema.safeParse(resource).success).toBe(true)
      expect(AccessGrantSchema.safeParse({ ...grant, resource }).success).toBe(false)
    }
    expect(AccessGrantSchema.safeParse({ ...grant, endsAt: start }).success).toBe(false)
    expect(AccessGrantSchema.safeParse({ ...grant, actions: ['read', 'read'] }).success).toBe(false)
    expect(
      AccessGrantSchema.safeParse({
        ...grant,
        beneficiary: { kind: 'family', familyId, profileId },
      }).success,
    ).toBe(false)
  })

  test('indisponibilidade é distinta de recusa e licença exige fonte comprovada', () => {
    const allowed = {
      status: 'allowed',
      authority: 'license',
      sourceGrantIds: [otherId],
      actions: ['read'],
      validUntil: end,
      authorizationVersion: 1,
    }
    expect(AccessDecisionSchema.safeParse(allowed).success).toBe(true)
    expect(AccessDecisionSchema.safeParse({ ...allowed, sourceGrantIds: [] }).success).toBe(false)
    expect(
      AccessDecisionSchema.safeParse({
        ...allowed,
        authority: 'institutional_delegation',
        sourceGrantIds: [],
      }).success,
    ).toBe(false)
    expect(
      AccessDecisionSchema.safeParse({ ...allowed, authority: 'native_profile' }).success,
    ).toBe(false)
    expect(
      AccessDecisionSchema.safeParse({
        status: 'temporarily_unavailable',
        reason: 'license_unavailable',
        retryAfterSeconds: 30,
      }).success,
    ).toBe(true)
    expect(
      AccessDecisionSchema.safeParse({ status: 'denied', reason: 'license_unavailable' }).success,
    ).toBe(false)
  })

  test('origem própria e revisão da atribuição devem coincidir com a execução', () => {
    const execution = {
      id: otherId,
      profileId,
      courseId: otherId,
      coursePublicationRevisionId: otherId,
      origin: { kind: 'self_directed', profileId },
      version: 1,
      createdAt: start,
    }
    expect(JourneyExecutionSchema.safeParse(execution).success).toBe(true)
    expect(
      JourneyExecutionSchema.safeParse({
        ...execution,
        origin: { kind: 'self_directed', profileId: familyId },
      }).success,
    ).toBe(false)
    expect(
      JourneyExecutionSchema.safeParse({
        ...execution,
        origin: {
          kind: 'course_assignment',
          institutionId: familyId,
          assignmentId: familyId,
          recipientId: profileId,
          coursePublicationRevisionId: familyId,
        },
      }).success,
    ).toBe(false)
  })

  test('comando não aceita autoridade ou origem forjada; bloco mantém chave editorial existente', () => {
    const command = { courseId: otherId, selection: { kind: 'self_directed' } }
    expect(ResolveJourneyExecutionCommandSchema.safeParse(command).success).toBe(true)
    expect(
      ResolveJourneyExecutionCommandSchema.safeParse({ ...command, familyId, actorId: otherId })
        .success,
    ).toBe(false)
    expect(
      LearningContextSchema.safeParse({
        kind: 'journey',
        executionId: otherId,
        origin: { kind: 'self_directed', profileId },
        coursePublicationRevisionId: otherId,
        lessonId: otherId,
        blockId: 'o-jogo-do-meu-jeito-estudio',
      }).success,
    ).toBe(true)
    expect(
      LearningContextSchema.safeParse({
        kind: 'journey',
        executionId: otherId,
        origin: {
          kind: 'course_assignment',
          institutionId: familyId,
          assignmentId: familyId,
          recipientId: profileId,
          coursePublicationRevisionId: familyId,
        },
        coursePublicationRevisionId: otherId,
        lessonId: otherId,
        blockId: 'o-jogo-do-meu-jeito-estudio',
      }).success,
    ).toBe(false)
    expect(
      LearningContextSchema.safeParse({
        kind: 'workshop',
        owner: { kind: 'platform', institutionId: familyId },
        offeringId: otherId,
        occurrenceId: otherId,
        workshopEnrollmentId: otherId,
        contentItemId: otherId,
        deliveryMode: 'onsite',
      }).success,
    ).toBe(false)
  })

  test('dinheiro recusa coerção e overflow; operação pendente não é sucesso', () => {
    for (const value of ['9700', -1, 0.1, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 53])
      expect(CentsSchema.safeParse(value).success).toBe(false)
    expect(CentsSchema.parse(9700)).toBe(9700)
    const operation = {
      id: otherId,
      state: 'pending',
      resultRef: null,
      retryable: true,
      requestId: otherId,
    }
    expect(OperationViewSchema.parse(operation).state).toBe('pending')
    expect(OperationViewSchema.safeParse({ ...operation, state: 'accepted' }).success).toBe(false)
    expect(
      ApiErrorSchema.safeParse({
        code: 'VERSION_CONFLICT',
        message: 'Atualize para continuar.',
        requestId: otherId,
        retryable: false,
        details: { currentVersion: 2 },
      }).success,
    ).toBe(true)
  })
})
