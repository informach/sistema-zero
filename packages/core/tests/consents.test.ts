import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type ConsentDecision,
  ConsentDecisionSchema,
  type ConsentPolicy,
  ConsentPolicyInspectionSchema,
  type ConsentSelection,
  type CurrentConsentGuardian,
  consentContextKey,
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
function record(change: Partial<ConsentDecision> = {}): ConsentDecision {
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

describe('Mesa da família, lote 3 (16/12/2026)', () => {
  const baseReview = {
    selection,
    policy: {
      id: policy.id,
      purpose: policy.purpose,
      contextKind: policy.contextKind,
      policyVersion: 'ai-v2',
      textVersion: 'ai-text-v2',
      textSha256: policy.textSha256,
      textBody: 'Texto novo.',
      changeSummary: 'Agora outras crianças podem copiar o jogo.',
    },
    ownDecision: null,
    effective: { state: 'pending', reason: 'missing_consent' },
    custody: 'family_account',
    blockedByGeneralDecision: false,
    reauthenticationRequired: false,
    canAllow: true,
  }
  const change = {
    previousPolicyVersion: 'ai-v1',
    previousTextVersion: 'ai-text-v1',
    changeSummary: 'Agora outras crianças podem copiar o jogo.',
  }

  test('o "antes e agora" é opcional: sem os campos novos continua valendo (Auth antigo)', async () => {
    const { ParentConsentReviewSchema: schema } = await import('../src/consents')
    expect(schema.safeParse({ ...baseReview, versionChange: change }).success).toBe(true)
    const full = schema.parse({
      ...baseReview,
      versionChange: {
        ...change,
        previousTextBody: '  Texto antigo.  ',
        previousPublishedAt: '2026-08-01T12:00:00.000Z',
        publishedAt: '2026-12-01T12:00:00.000Z',
      },
    })
    expect(full.versionChange?.previousTextBody).toBe('Texto antigo.')
    expect(
      schema.safeParse({
        ...baseReview,
        versionChange: { ...change, previousTextBody: null, previousPublishedAt: null },
      }).success,
    ).toBe(true)
    for (const extra of [
      { previousPublishedAt: 'ontem' },
      { previousTextBody: '' },
      { previousText: 'campo desconhecido' },
    ])
      expect(
        schema.safeParse({ ...baseReview, versionChange: { ...change, ...extra } }).success,
      ).toBe(false)
  })

  test('leitura agregada: linhas estritas, estado coerente e sem linha repetida', async () => {
    const { CONSENT_PURPOSE_LABELS, CONSENT_PURPOSES, ParentConsentOverviewSchema } = await import(
      '../src/consents'
    )
    expect(Object.keys(CONSENT_PURPOSE_LABELS).sort()).toEqual([...CONSENT_PURPOSES].sort())
    const item = {
      purpose: 'live_camera',
      purposeLabel: CONSENT_PURPOSE_LABELS.live_camera,
      context: { kind: 'workshop_session', sessionId: randomUUID() },
      contextName: null,
      state: 'withdrawn',
      effective: { state: 'pending', reason: 'missing_consent' },
      policy: {
        id: policy.id,
        policyVersion: 'v1',
        textVersion: 't1',
        publishedAt: '2026-08-01T12:00:00.000Z',
      },
      lastDecision: {
        decision: 'withdraw',
        decidedAt: '2026-12-01T12:00:00.000Z',
        decidedBy: 'you',
        policyVersion: 'v1',
        textVersion: 't1',
      },
      ownDecision: null,
      versionChanged: false,
      blockedByGeneralDecision: false,
    }
    const school = {
      ...item,
      purpose: 'learning_followup',
      purposeLabel: CONSENT_PURPOSE_LABELS.learning_followup,
      context: { kind: 'institution', institutionId: randomUUID() },
      contextName: 'Escola Sol Nascente',
      state: 'allowed',
      effective: { state: 'allowed', reason: 'current_consent' },
      lastDecision: { ...item.lastDecision, decision: 'allow', decidedBy: 'other_guardian' },
    }
    expect(
      ParentConsentOverviewSchema.safeParse({ profileId, items: [item, school] }).success,
    ).toBe(true)
    for (const broken of [
      { ...item, state: 'pending' },
      { ...item, contextName: 'Oficina' },
      { ...item, blockedByGeneralDecision: true },
      { ...item, versionChanged: true },
      { ...item, lastDecision: { ...item.lastDecision, decidedBy: randomUUID() } },
      { ...item, userId: randomUUID() },
      { ...school, effective: { state: 'allowed', reason: 'missing_consent' } },
    ])
      expect(ParentConsentOverviewSchema.safeParse({ profileId, items: [broken] }).success).toBe(
        false,
      )
    expect(ParentConsentOverviewSchema.safeParse({ profileId, items: [item, item] }).success).toBe(
      false,
    )
  })
})

describe('Mesa da família, lote 6 (16/12/2026)', () => {
  test('visitas da equipe: até 5, sem e-mail nem id da equipe, fim depois do começo', async () => {
    const { PARENT_SUPPORT_VIEWS_MAX, ParentSupportViewsSchema } = await import('../src/consents')
    const profileId = randomUUID()
    const view = {
      at: '2026-12-16T12:00:00.000Z',
      until: '2026-12-16T12:30:00.000Z',
      staffName: 'Ana',
    }
    expect(PARENT_SUPPORT_VIEWS_MAX).toBe(5)
    expect(
      ParentSupportViewsSchema.parse({ profileId, views: [view, { ...view, staffName: null }] })
        .views,
    ).toHaveLength(2)
    expect(ParentSupportViewsSchema.safeParse({ profileId, views: [] }).success).toBe(true)
    for (const views of [
      Array.from({ length: 6 }, () => view),
      [{ ...view, staffEmail: 'ana@example.com' }],
      [{ ...view, staffId: randomUUID() }],
      [{ ...view, until: '2026-12-16T11:59:00.000Z' }],
      [{ ...view, staffName: '' }],
      [{ ...view, at: 'ontem' }],
    ])
      expect(ParentSupportViewsSchema.safeParse({ profileId, views }).success).toBe(false)
  })
})
