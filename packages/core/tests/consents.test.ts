import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type AdultLearnerConsentDecision,
  AdultLearnerConsentDecisionSchema,
  type ConsentDecision,
  ConsentDecisionSchema,
  type ConsentPolicy,
  ConsentPolicyInspectionSchema,
  type ConsentSelection,
  type CurrentConsentGuardian,
  consentContextKey,
  type GuardianConsentDecision,
  ParentConsentReviewSchema,
  RecordConsentCommandSchema,
  resolveCurrentConsent,
} from '../src/consents'

const now = new Date('2026-11-30T12:00:00.000Z'),
  profileId = randomUUID(),
  userId = randomUUID(),
  proof = randomUUID()
const selection: ConsentSelection = {
  profileId,
  purpose: 'conversational_ai',
  context: { kind: 'platform' },
}
const policy: ConsentPolicy = {
  id: randomUUID(),
  purpose: 'conversational_ai',
  contextKind: 'platform',
  policyVersion: 'ai-v1',
  textVersion: 'ai-text-v1',
  textSha256: 'a'.repeat(64),
  state: 'published',
}
const guardian: CurrentConsentGuardian = {
  userId,
  authorizationVersion: 2,
  authorityDecisionRef: proof,
}
function record(change: Partial<GuardianConsentDecision> = {}): GuardianConsentDecision {
  return {
    id: randomUUID(),
    profileId,
    userId,
    purpose: selection.purpose,
    context: selection.context,
    decision: 'allow',
    sequence: 1,
    guardianAuthorizationVersion: 2,
    authorityDecisionRef: proof,
    policyId: policy.id,
    policyVersion: policy.policyVersion,
    textVersion: policy.textVersion,
    textSha256: policy.textSha256,
    replacesDecisionId: null,
    createdAt: '2026-11-30T11:00:00.000Z',
    expiresAt: null,
    ...change,
  }
}

describe('consentimento próprio do titular adulto, sem prova de guarda inventada', () => {
  const owner = { userId: randomUUID(), authorizationVersion: 3 }
  const ownPolicy: ConsentPolicy = {
    ...policy,
    id: randomUUID(),
    authorKind: 'adult_learner',
    policyVersion: 'ai-self-v1',
    textVersion: 'ai-self-text-v1',
    textSha256: 'b'.repeat(64),
  }
  const own = (change: Partial<AdultLearnerConsentDecision> = {}) =>
    AdultLearnerConsentDecisionSchema.parse({
      ...record(),
      userId: owner.userId,
      guardianAuthorizationVersion: null,
      authorityDecisionRef: null,
      ownerAuthorizationVersion: owner.authorizationVersion,
      policyId: ownPolicy.id,
      policyVersion: ownPolicy.policyVersion,
      textVersion: ownPolicy.textVersion,
      textSha256: ownPolicy.textSha256,
      ...change,
    })
  const current = (
    decisions: ConsentDecision[],
    change: Partial<Parameters<typeof resolveCurrentConsent>[0]> = {},
  ) => resolve(decisions, { owner, authorKind: 'adult_learner', policy: ownPolicy, ...change })

  test('o aceite do titular atual não herda guarda e uma negativa parental antiga não o veta', () => {
    const accepted = own()
    expect(current([record({ decision: 'deny' }), accepted])).toEqual({
      state: 'allowed',
      reason: 'current_consent',
      decisionRefs: [accepted.id],
    })
    expect(accepted.guardianAuthorizationVersion).toBeNull()
    expect(accepted.authorityDecisionRef).toBeNull()
    expect(
      ConsentDecisionSchema.safeParse({ ...record(), ownerAuthorizationVersion: 3 }).success,
    ).toBe(false)
  })
  test('sem vínculo próprio atual, versão correspondente e texto do titular não existe aceite adulto', () => {
    const accepted = own()
    expect(current([accepted], { owner: undefined }).state).toBe('pending')
    expect(current([accepted], { owner: { ...owner, authorizationVersion: 4 } }).state).toBe(
      'pending',
    )
    expect(current([accepted], { policy }).state).toBe('temporarily_unavailable')
  })
  test('a negativa própria persiste e a decisão de outra pessoa não interfere', () => {
    const denied = own({ decision: 'deny' })
    expect(current([denied], { policy: { ...ownPolicy, policyVersion: 'nova' } })).toMatchObject({
      state: 'denied',
      decisionRefs: [denied.id],
    })
    const accepted = own()
    expect(current([own({ decision: 'deny', userId: randomUUID() }), accepted])).toMatchObject({
      state: 'allowed',
      decisionRefs: [accepted.id],
    })
    expect(current([record()])).toMatchObject({ state: 'pending', decisionRefs: [] })
  })
})
function resolve(
  decisions: ConsentDecision[],
  change: Partial<Parameters<typeof resolveCurrentConsent>[0]> = {},
) {
  return resolveCurrentConsent({
    selection,
    policy,
    decisions,
    guardians: [guardian],
    now,
    ...change,
  })
}
describe('consentimento por finalidade/contexto, versão e autor', () => {
  test('licença, chave operacional ou ausência de decisão não inventam aceite', () => {
    expect(resolve([])).toEqual({ state: 'pending', reason: 'missing_consent', decisionRefs: [] })
  })
  test('aceite explícito com autoridade/texto atuais vale somente no próprio contexto', () => {
    const accepted = record()
    expect(resolve([accepted])).toEqual({
      state: 'allowed',
      reason: 'current_consent',
      decisionRefs: [accepted.id],
    })
    expect(
      resolve([accepted], {
        selection: { ...selection, context: { kind: 'workshop_session', sessionId: randomUUID() } },
        policy: { ...policy, contextKind: 'workshop_session' },
      }).state,
    ).toBe('pending')
  })
  test('negativa de um responsável prevalece sobre aceite de outro', () => {
    const denied = record({ decision: 'deny', userId: randomUUID() })
    expect(resolve([record(), denied])).toEqual({
      state: 'denied',
      reason: 'negative_decision',
      decisionRefs: [denied.id],
    })
  })
  test('revogar o autor invalida seu aceite mas preserva a negativa durante disputa', () => {
    expect(resolve([record()], { guardians: [] }).state).toBe('pending')
    const denied = record({ decision: 'deny' })
    expect(resolve([denied], { guardians: [] }).state).toBe('denied')
  })
  test('outra versão da guarda, outra prova ou outro texto exige novo aceite', () => {
    for (const accepted of [
      record({ guardianAuthorizationVersion: 1 }),
      record({ authorityDecisionRef: randomUUID() }),
      record({ policyId: randomUUID() }),
      record({ policyVersion: 'old' }),
      record({ textVersion: 'old' }),
      record({ textSha256: 'b'.repeat(64) }),
    ])
      expect(resolve([accepted]).state).toBe('pending')
  })
  test('trocar a política ou retirá-la não apaga negativas existentes', () => {
    expect(
      resolve([record({ decision: 'deny' })], {
        policy: { ...policy, id: randomUUID(), state: 'withdrawn' },
      }).state,
    ).toBe('denied')
    expect(resolve([record()], { policy: { ...policy, state: 'withdrawn' } }).state).toBe(
      'temporarily_unavailable',
    )
    expect(resolve([record()], { policy: null }).state).toBe('temporarily_unavailable')
  })
  test('retirada versionada encerra a decisão própria sem ressuscitar aceite anterior', () => {
    const allow = record(),
      deny = record({ decision: 'deny', sequence: 2, replacesDecisionId: allow.id })
    const withdrawn = record({ decision: 'withdraw', sequence: 3, replacesDecisionId: deny.id })
    expect(resolve([allow, deny, withdrawn]).state).toBe('pending')
    const other = record({ decision: 'deny', userId: randomUUID() })
    expect(resolve([allow, deny, withdrawn, other]).state).toBe('denied')
  })
  test('aceite válido de outro responsável continua após retirada própria', () => {
    const old = record(),
      withdrawn = record({ decision: 'withdraw', sequence: 2, replacesDecisionId: old.id })
    const other = record({ userId: randomUUID() })
    expect(
      resolve([old, withdrawn, other], {
        guardians: [guardian, { ...guardian, userId: other.userId }],
      }).state,
    ).toBe('allowed')
  })
  test('aceite expirado no limite semiaberto deixa de valer', () => {
    expect(resolve([record({ expiresAt: now.toISOString() })]).state).toBe('pending')
    expect(resolve([record({ expiresAt: new Date(now.getTime() + 1).toISOString() })]).state).toBe(
      'allowed',
    )
  })
  test('negativa geral bloqueia contexto específico sem permitir aceite geral no específico', () => {
    const sessionId = randomUUID(),
      contextual: ConsentSelection = {
        ...selection,
        context: { kind: 'workshop_session', sessionId },
      }
    const accepted = record({ context: contextual.context }),
      denied = record({ userId: randomUUID(), decision: 'deny' })
    expect(
      resolve([accepted, denied], {
        selection: contextual,
        policy: { ...policy, contextKind: 'workshop_session' },
      }).state,
    ).toBe('denied')
    expect(
      resolve([record()], {
        selection: contextual,
        policy: { ...policy, contextKind: 'workshop_session' },
      }).state,
    ).toBe('pending')
  })
  test('finalidade e contexto alheios são inconsistência da fonte, nunca autoridade', () => {
    for (const wrong of [
      record({ profileId: randomUUID() }),
      record({ purpose: 'live_recording' }),
      record({ context: { kind: 'institution', institutionId: randomUUID() } }),
    ])
      expect(() => resolve([wrong])).toThrow('fora do escopo')
    expect(() => resolve([record({ createdAt: '2027-01-01T00:00:00Z' })])).toThrow('futuro')
  })
  test('não aceita histórico conflitante nem negativas com expiração silenciosa', () => {
    expect(() => resolve([record(), record()])).toThrow('conflitante')
    expect(
      ConsentDecisionSchema.safeParse(
        record({ decision: 'deny', expiresAt: '2027-01-01T00:00:00Z' }),
      ).success,
    ).toBe(false)
    expect(ConsentDecisionSchema.safeParse(record({ decision: 'withdraw' })).success).toBe(false)
  })
  test('comando exige sequência/ref anteriores e identidade canônica, sem autor informado no corpo', () => {
    const input = {
      requestId: randomUUID(),
      profileId,
      purpose: 'voice_messages',
      context: { kind: 'platform' },
      decision: 'allow',
      expectedSequence: 0,
      replacesDecisionId: null,
      policyId: policy.id,
    }
    expect(RecordConsentCommandSchema.safeParse(input).success).toBe(true)
    for (const change of [
      { expectedSequence: 1 },
      { decision: 'withdraw' },
      { userId },
      { textSha256: 'a'.repeat(64) },
    ])
      expect(RecordConsentCommandSchema.safeParse({ ...input, ...change }).success).toBe(false)
    const sessionId = randomUUID()
    expect(
      consentContextKey({ kind: 'workshop_session', sessionId: sessionId.toUpperCase() }),
    ).toBe(`workshop_session:${sessionId}`)
  })
})

test('inspeção rejeita mistura entre versão exibida, publicação e retirada', () => {
  const publication = { id: randomUUID(), publishedBy: userId, publishedAt: now.toISOString() }
  const document = {
    policy,
    textBody: 'Texto para revisão.',
    createdBy: userId,
    createdAt: now.toISOString(),
    publication,
  }
  const valid = { document, currentPolicyId: policy.id, withdrawal: null }
  expect(ConsentPolicyInspectionSchema.safeParse(valid).success).toBe(true)
  expect(
    ConsentPolicyInspectionSchema.safeParse({ ...valid, currentPolicyId: randomUUID() }).success,
  ).toBe(false)
  const retired = {
    ...valid,
    document: { ...document, policy: { ...policy, state: 'withdrawn' } },
    currentPolicyId: null,
  }
  const withdrawal = {
    id: randomUUID(),
    requestId: randomUUID(),
    policyId: policy.id,
    textSha256: policy.textSha256,
    withdrawnBy: userId,
    withdrawnAt: now.toISOString(),
    reason: 'policy_change',
  }
  expect(ConsentPolicyInspectionSchema.safeParse({ ...retired, withdrawal }).success).toBe(true)
  for (const change of [{ policyId: randomUUID() }, { textSha256: 'b'.repeat(64) }])
    expect(
      ConsentPolicyInspectionSchema.safeParse({
        ...retired,
        withdrawal: { ...withdrawal, ...change },
      }).success,
    ).toBe(false)
  expect(ConsentPolicyInspectionSchema.safeParse({ ...valid, withdrawal }).success).toBe(false)
  expect(
    ConsentPolicyInspectionSchema.safeParse({ ...retired, currentPolicyId: policy.id }).success,
  ).toBe(false)
})

test('vista parental mantém texto no escopo, recência e decisão efetiva sem identidade alheia', () => {
  const review = {
    selection,
    policy: {
      id: policy.id,
      purpose: policy.purpose,
      contextKind: policy.contextKind,
      policyVersion: policy.policyVersion,
      textVersion: policy.textVersion,
      textSha256: policy.textSha256,
      textBody: 'Texto integral.',
    },
    ownDecision: null,
    effective: { state: 'pending', reason: 'missing_consent' },
    custody: 'family_account',
    blockedByGeneralDecision: false,
    reauthenticationRequired: false,
    canAllow: true,
  }
  expect(ParentConsentReviewSchema.safeParse(review).success).toBe(true)
  for (const change of [
    { policy: { ...review.policy, purpose: 'live_camera' } },
    { policy: { ...review.policy, contextKind: 'workshop_session' } },
    { effective: { state: 'allowed', reason: 'missing_consent' } },
    { custody: 'recovery_pending' },
    { reauthenticationRequired: true },
    { blockedByGeneralDecision: true },
    { userId: randomUUID() },
    { decisionRefs: [randomUUID()] },
  ])
    expect(ParentConsentReviewSchema.safeParse({ ...review, ...change }).success).toBe(false)
  expect(
    ParentConsentReviewSchema.safeParse({
      ...review,
      reauthenticationRequired: true,
      canAllow: false,
    }).success,
  ).toBe(true)
  expect(
    ParentConsentReviewSchema.safeParse({
      ...review,
      policy: null,
      canAllow: false,
      effective: { state: 'temporarily_unavailable', reason: 'policy_unavailable' },
    }).success,
  ).toBe(true)
})

describe('"O que mudou nesta versão" (Realizador, 12/12/2026)', () => {
  test('o resumo é opcional, aparado e vazio vira nulo; longo demais é recusado', async () => {
    const {
      CreateConsentPolicyCommandSchema,
      CONSENT_CHANGE_SUMMARY_MAX,
      ParentConsentChangesSchema,
    } = await import('../src/consents')
    const base = {
      requestId: randomUUID(),
      purpose: 'conversational_ai',
      contextKind: 'platform',
      policyVersion: '2',
      textVersion: '2',
      textBody: 'Texto completo.',
    }
    expect(CreateConsentPolicyCommandSchema.parse(base).changeSummary).toBeNull()
    expect(
      CreateConsentPolicyCommandSchema.parse({ ...base, changeSummary: '  Agora com voz.  ' })
        .changeSummary,
    ).toBe('Agora com voz.')
    expect(
      CreateConsentPolicyCommandSchema.parse({ ...base, changeSummary: '   ' }).changeSummary,
    ).toBeNull()
    expect(
      CreateConsentPolicyCommandSchema.safeParse({
        ...base,
        changeSummary: 'a'.repeat(CONSENT_CHANGE_SUMMARY_MAX + 1),
      }).success,
    ).toBe(false)
    const profileId = randomUUID()
    expect(
      ParentConsentChangesSchema.parse({
        profileId,
        changes: [
          {
            purpose: 'conversational_ai',
            previousPolicyVersion: '1',
            policyVersion: '2',
            changeSummary: null,
          },
        ],
      }).changes,
    ).toHaveLength(1)
  })
})
