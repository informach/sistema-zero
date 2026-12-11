import { describe, expect, test } from 'bun:test'
import { LearnerRemovalViewSchema } from '../src/account-removal/learner-view'
import {
  GuardianActionConsentSchema,
  guardianActionConsentComplete,
  guardianActionConsentSummary,
  guardianActionRosterMatches,
} from '../src/family-identity/guardian-action-consent'

const profileId = '11111111-1111-4111-8111-111111111111'
const userId = '22222222-2222-4222-8222-222222222222'
const authorityRef = '33333333-3333-4333-8333-333333333333'
const sessionId = '44444444-4444-4444-8444-444444444444'
const at = '2026-12-11T12:00:00.000Z'
const party = { profileId, userId, authorityRef, authorizationVersion: 1, approval: null }

describe('recibo de concordância específico da ação', () => {
  test('a mesma pessoa afetada nos dois perfis conta uma vez e precisa confirmar as duas relações', () => {
    const approval = { sessionId, consentedAt: at, scopeHash: 'a'.repeat(64) }
    const pending = GuardianActionConsentSchema.parse([
      { ...party, approval },
      { ...party, profileId: sessionId },
    ])
    expect(guardianActionConsentSummary(pending, userId)).toEqual({
      required: 1,
      confirmed: 0,
      canConfirm: true,
    })
    const complete = GuardianActionConsentSchema.parse(pending.map((row) => ({ ...row, approval })))
    expect(guardianActionConsentSummary(complete, userId)).toEqual({
      required: 1,
      confirmed: 1,
      canConfirm: false,
    })
  })
  test('cada relação afetada precisa confirmar e permanece presa à prova/versão', () => {
    const pending = GuardianActionConsentSchema.parse([party])
    const approved = GuardianActionConsentSchema.parse([
      { ...party, approval: { sessionId, consentedAt: at, scopeHash: 'a'.repeat(64) } },
    ])
    expect(guardianActionConsentComplete(pending)).toBe(false)
    expect(guardianActionConsentComplete(approved)).toBe(true)
    expect(guardianActionRosterMatches(pending, approved)).toBe(true)
    for (const changed of [
      { authorizationVersion: 2 },
      { authorityRef: sessionId },
      { profileId: sessionId },
      { userId: sessionId },
    ])
      expect(
        guardianActionRosterMatches(
          approved,
          GuardianActionConsentSchema.parse([{ ...party, ...changed }]),
        ),
      ).toBe(false)
    expect(guardianActionRosterMatches(approved, [])).toBe(false)
  })
  test('não aceita duas confirmações da mesma relação como se fossem duas pessoas', () => {
    expect(GuardianActionConsentSchema.safeParse([party, party]).success).toBe(false)
    expect(GuardianActionConsentSchema.safeParse([]).success).toBe(false)
    expect(
      GuardianActionConsentSchema.safeParse([{ ...party, ignoredFutureGrant: true }]).success,
    ).toBe(false)
  })
  test('pendência não fornece uma data de apagamento nem finge concordância completa', () => {
    const view = {
      operationId: authorityRef,
      target: { kind: 'learner_profile', profileId },
      state: 'awaiting_consents',
      requestedAt: at,
      eraseAfter: null,
      cancelledAt: null,
      finalizedAt: null,
      consent: { required: 2, confirmed: 1, canConfirm: true },
    }
    expect(LearnerRemovalViewSchema.safeParse(view).success).toBe(true)
    expect(LearnerRemovalViewSchema.safeParse({ ...view, eraseAfter: at }).success).toBe(false)
    expect(
      LearnerRemovalViewSchema.safeParse({ ...view, consent: { ...view.consent, confirmed: 2 } })
        .success,
    ).toBe(false)
  })
})
