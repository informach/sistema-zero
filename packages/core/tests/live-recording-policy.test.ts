import { describe, expect, test } from 'bun:test'
import {
  LIVE_RECORDING_RETENTION_DAYS_MAX,
  LIVE_RECORDING_TERMS_VERSION,
  type LiveRecordingConsent,
  LiveRecordingConsentDecisionSchema,
  type LiveRecordingPolicy,
  liveRecordingConsentText,
  liveRecordingConsentValid,
  liveRecordingGate,
  liveRecordingPolicyIssue,
  liveRecordingPolicyOf,
  liveRecordingRetainUntil,
  sameLiveRecordingPolicy,
} from '../src/live'

const policy: LiveRecordingPolicy = { purpose: 'cohort_replay', retentionDays: 30 }

function consent(overrides: Partial<LiveRecordingConsent> = {}): LiveRecordingConsent {
  return {
    granted: true,
    termsVersion: LIVE_RECORDING_TERMS_VERSION,
    policy,
    decidedAt: '2026-12-05T12:00:00.000Z',
    decidedBy: '00000000-0000-4000-8000-000000000001',
    ...overrides,
  }
}

describe('gravação do encontro online (proposta Família, Etapa 4)', () => {
  test('a decisão carrega a política exata lida sem alternativas ou campos de autoridade', () => {
    const decision = { granted: true, termsVersion: LIVE_RECORDING_TERMS_VERSION, policy }
    expect(LiveRecordingConsentDecisionSchema.parse(decision)).toEqual(decision)
    for (const invalid of [
      { granted: true, termsVersion: LIVE_RECORDING_TERMS_VERSION },
      { ...decision, granted: 'true' },
      { ...decision, actorId: 'forged' },
      { ...decision, policy: { ...policy, retentionDays: 91 } },
      { ...decision, policy: { ...policy, purpose: 'public_catalog' } },
      { ...decision, policy: { ...policy, granted: true } },
    ])
      expect(LiveRecordingConsentDecisionSchema.safeParse(invalid).success).toBe(false)
    expect(
      LiveRecordingConsentDecisionSchema.parse({ ...decision, termsVersion: 'old' }).termsVersion,
    ).toBe('old')
  })
  test('a política só aceita a finalidade conhecida e o prazo de 1 a 90 dias', () => {
    expect(liveRecordingPolicyIssue(policy)).toBeNull()
    expect(liveRecordingPolicyIssue({ purpose: 'cohort_replay', retentionDays: 1 })).toBeNull()
    expect(
      liveRecordingPolicyIssue({
        purpose: 'cohort_replay',
        retentionDays: LIVE_RECORDING_RETENTION_DAYS_MAX,
      }),
    ).toBeNull()
    expect(liveRecordingPolicyIssue(null)).toBe('Escolha a finalidade e o prazo da gravação.')
    expect(liveRecordingPolicyIssue([])).toBe('Escolha a finalidade e o prazo da gravação.')
    expect(liveRecordingPolicyIssue({ ...policy, public: true })).toBe(
      'Escolha a finalidade e o prazo da gravação.',
    )
    expect(liveRecordingPolicyIssue({ purpose: 'catalog', retentionDays: 30 })).toBe(
      'Escolha a finalidade da gravação.',
    )
    for (const retentionDays of [0, 91, 2.5, '30', Number.NaN]) {
      expect(liveRecordingPolicyIssue({ purpose: 'cohort_replay', retentionDays })).toBe(
        'A gravação fica guardada de 1 a 90 dias.',
      )
    }
  })

  test('a turma presencial nunca tem política, a online sem política não grava', () => {
    expect(liveRecordingPolicyOf({ deliveryMode: 'onsite', recordingPolicy: policy })).toBeNull()
    expect(liveRecordingPolicyOf({ recordingPolicy: policy })).toEqual(policy)
    expect(liveRecordingPolicyOf({ deliveryMode: 'online_live' })).toBeNull()
    expect(sameLiveRecordingPolicy(policy, { ...policy })).toBe(true)
    expect(sameLiveRecordingPolicy(policy, { ...policy, retentionDays: 31 })).toBe(false)
    expect(sameLiveRecordingPolicy(policy, null)).toBe(false)
  })

  test('a autorização vale só na versão atual do texto e na mesma política', () => {
    expect(liveRecordingConsentValid(consent(), policy)).toBe(true)
    expect(liveRecordingConsentValid(consent({ granted: false }), policy)).toBe(false)
    expect(liveRecordingConsentValid(consent({ termsVersion: 'antiga' }), policy)).toBe(false)
    expect(
      liveRecordingConsentValid(consent({ policy: { ...policy, retentionDays: 7 } }), policy),
    ).toBe(false)
    expect(liveRecordingConsentValid(null, policy)).toBe(false)
    expect(liveRecordingConsentValid(consent(), null)).toBe(false)
  })

  test('o portão tranca com qualquer assento ativo sem autorização válida', () => {
    const online = { recordingPolicy: policy }
    expect(liveRecordingGate({ deliveryMode: 'onsite', recordingPolicy: policy }, [])).toEqual({
      status: 'onsite',
    })
    expect(liveRecordingGate({}, [{ status: 'active', recordingConsent: consent() }])).toEqual({
      status: 'off',
    })
    expect(
      liveRecordingGate(online, [
        { status: 'active', recordingConsent: consent() },
        { status: 'revoked', recordingConsent: null },
      ]),
    ).toEqual({ status: 'allowed' })
    expect(
      liveRecordingGate(online, [
        { status: 'active', recordingConsent: consent() },
        { status: 'active' },
        { status: 'active', recordingConsent: consent({ granted: false }) },
        { status: 'active', recordingConsent: consent({ termsVersion: 'antiga' }) },
        {
          status: 'active',
          recordingConsent: consent({ policy: { ...policy, retentionDays: 7 } }),
        },
      ]),
    ).toEqual({ status: 'missing-consent', missing: 4 })
    expect(liveRecordingGate(online, [])).toEqual({ status: 'allowed' })
  })

  test('o replay fica até o fim marcado mais o prazo', () => {
    expect(liveRecordingRetainUntil('2026-12-10T15:00:00.000Z', policy)).toBe(
      '2027-01-09T15:00:00.000Z',
    )
    expect(() => liveRecordingRetainUntil('não é data', policy)).toThrow(RangeError)
  })

  test('o texto da autorização diz a finalidade e o prazo', () => {
    expect(liveRecordingConsentText(policy)).toContain('rever o encontro, só a turma')
    expect(liveRecordingConsentText(policy)).toContain('por 30 dias depois de cada encontro')
    expect(liveRecordingConsentText({ purpose: 'cohort_replay', retentionDays: 1 })).toContain(
      'por 1 dia depois',
    )
  })
})
