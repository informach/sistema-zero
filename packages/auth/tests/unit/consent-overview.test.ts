import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type ConsentContext,
  type ConsentDecision,
  type ConsentPurpose,
  ParentConsentOverviewSchema,
} from '@sistemazero/core/consents'
import {
  buildConsentOverview,
  type ConsentOverviewFacts,
  type PublishedConsentPolicy,
} from '../../src/domain/consents/consent-overview'

const now = new Date('2026-12-16T12:00:00.000Z')
const profileId = randomUUID(),
  viewer = randomUUID(),
  other = randomUUID(),
  sessionId = randomUUID(),
  schoolId = randomUUID(),
  linkedOnlySchoolId = randomUUID()
const authority = (userId: string) => ({
  userId,
  authorizationVersion: 1,
  authorityDecisionRef: randomUUID(),
})
const viewerAuthority = authority(viewer)
const guardians = [viewerAuthority, authority(other)]

function policy(
  purpose: ConsentPurpose,
  contextKind: ConsentContext['kind'],
  version = '1',
): PublishedConsentPolicy {
  return {
    id: randomUUID(),
    purpose,
    contextKind,
    policyVersion: `p-${version}`,
    textVersion: `t-${version}`,
    textSha256: 'a'.repeat(64),
    state: 'published',
    publishedAt: '2026-08-01T12:00:00.000Z',
  }
}
function decision(
  userId: string,
  target: PublishedConsentPolicy,
  context: ConsentContext,
  value: ConsentDecision['decision'],
  createdAt = '2026-12-01T12:00:00.000Z',
): ConsentDecision {
  const guardian = guardians.find((item) => item.userId === userId)
  return {
    id: randomUUID(),
    profileId,
    userId,
    purpose: target.purpose,
    context,
    decision: value,
    sequence: 1,
    guardianAuthorizationVersion: 1,
    authorityDecisionRef: guardian?.authorityDecisionRef ?? randomUUID(),
    policyId: target.id,
    policyVersion: target.policyVersion,
    textVersion: target.textVersion,
    textSha256: target.textSha256,
    replacesDecisionId: value === 'withdraw' ? randomUUID() : null,
    createdAt,
    expiresAt: null,
  }
}

const platform: ConsentContext = { kind: 'platform' }
const workshop: ConsentContext = { kind: 'workshop_session', sessionId }
const school: ConsentContext = { kind: 'institution', institutionId: schoolId }

function facts(overrides: Partial<ConsentOverviewFacts> = {}): ConsentOverviewFacts {
  return {
    profileId,
    viewerUserId: viewer,
    policies: [],
    decisions: [],
    supportDecisionIds: new Set(),
    guardians,
    linkedInstitutionIds: [],
    institutionNames: new Map(),
    now,
    ...overrides,
  }
}

describe('leitura agregada das autorizações (Mesa da família, lote 3)', () => {
  test('junta plataforma, oficina e escola, cada linha com estado, data, autor e versão', () => {
    const learning = policy('learning_followup', 'platform'),
      ai = policy('conversational_ai', 'platform', '2'),
      aiOld = { ...policy('conversational_ai', 'platform', '1'), id: randomUUID() },
      camera = policy('live_camera', 'workshop_session'),
      recording = policy('live_recording', 'workshop_session'),
      schoolFollowup = policy('learning_followup', 'institution'),
      support = policy('support_access', 'platform')
    const allowLearning = decision(viewer, learning, platform, 'allow'),
      allowAiOld = decision(viewer, aiOld, platform, 'allow'),
      denyCamera = decision(other, camera, workshop, 'deny', '2026-12-10T12:00:00.000Z'),
      allowSchool = decision(other, schoolFollowup, school, 'allow'),
      withdrawSupport = decision(viewer, support, platform, 'withdraw')
    const view = buildConsentOverview(
      facts({
        policies: [learning, ai, camera, recording, schoolFollowup, support],
        decisions: [allowLearning, allowAiOld, denyCamera, allowSchool, withdrawSupport],
        supportDecisionIds: new Set([withdrawSupport.id]),
        linkedInstitutionIds: [schoolId, linkedOnlySchoolId],
        institutionNames: new Map([[schoolId, 'Escola Sol Nascente']]),
      }),
    )
    expect(ParentConsentOverviewSchema.safeParse(view).success).toBe(true)
    const row = (purpose: ConsentPurpose, context: ConsentContext) =>
      view.items.find(
        (item) =>
          item.purpose === purpose && JSON.stringify(item.context) === JSON.stringify(context),
      )
    expect(view.items.map((item) => item.context.kind)).toEqual([
      'platform',
      'platform',
      'platform',
      'workshop_session',
      'workshop_session',
      'institution',
      'institution',
    ])
    expect(row('learning_followup', platform)).toMatchObject({
      purposeLabel: 'Acompanhamento da aprendizagem',
      contextName: null,
      state: 'allowed',
      policy: { id: learning.id, publishedAt: learning.publishedAt },
      lastDecision: {
        decision: 'allow',
        decidedBy: 'you',
        decidedAt: allowLearning.createdAt,
        textVersion: learning.textVersion,
      },
      ownDecision: { id: allowLearning.id, sequence: 1 },
      versionChanged: false,
    })
    // Permitiu na versão antiga: pendente de novo, com a mudança marcada.
    expect(row('conversational_ai', platform)).toMatchObject({
      purposeLabel: 'Conversa com o Zappy',
      state: 'pending',
      versionChanged: true,
      lastDecision: { decision: 'allow', textVersion: aiOld.textVersion },
    })
    // Retirada vira "withdrawn", e a decisão do suporte não diz quem é o operador.
    expect(row('support_access', platform)).toMatchObject({
      state: 'withdrawn',
      effective: { state: 'pending', reason: 'missing_consent' },
      lastDecision: { decision: 'withdraw', decidedBy: 'support' },
    })
    // Oficina: a negativa do outro responsável vale e aparece sem a identidade dele.
    expect(row('live_camera', workshop)).toMatchObject({
      purposeLabel: 'Câmera na oficina',
      contextName: null,
      state: 'denied',
      lastDecision: { decision: 'deny', decidedBy: 'other_guardian' },
      ownDecision: null,
      blockedByGeneralDecision: false,
    })
    expect(row('live_recording', workshop)).toMatchObject({
      state: 'pending',
      lastDecision: null,
    })
    // Escola com nome conhecido e escola só pelo vínculo (sem decisão, sem nome).
    expect(row('learning_followup', school)).toMatchObject({
      contextName: 'Escola Sol Nascente',
      state: 'allowed',
      lastDecision: { decidedBy: 'other_guardian' },
    })
    expect(
      row('learning_followup', { kind: 'institution', institutionId: linkedOnlySchoolId }),
    ).toMatchObject({ contextName: null, state: 'pending' })
    expect(JSON.stringify(view)).not.toContain(other)
    expect(JSON.stringify(view)).not.toContain(denyCamera.id)
  })

  test('negativa geral da plataforma decide a oficina e marca a linha', () => {
    const microphone = policy('live_microphone', 'platform'),
      sessionMicrophone = policy('live_microphone', 'workshop_session')
    const view = buildConsentOverview(
      facts({
        policies: [microphone, sessionMicrophone],
        decisions: [
          decision(viewer, microphone, platform, 'deny'),
          decision(viewer, sessionMicrophone, workshop, 'allow'),
        ],
      }),
    )
    expect(view.items.find((item) => item.context.kind === 'workshop_session')).toMatchObject({
      state: 'denied',
      blockedByGeneralDecision: true,
      lastDecision: { decision: 'allow' },
    })
  })

  test('sem texto publicado nem decisão a finalidade não aparece; sem texto com decisão, aparece indisponível', () => {
    const voice = policy('voice_messages', 'platform'),
      oldVoice = { ...voice, id: randomUUID() }
    expect(buildConsentOverview(facts()).items).toEqual([])
    const view = buildConsentOverview(
      facts({ decisions: [decision(viewer, oldVoice, platform, 'allow')] }),
    )
    expect(view.items).toHaveLength(1)
    expect(view.items[0]).toMatchObject({
      purpose: 'voice_messages',
      state: 'temporarily_unavailable',
      policy: null,
      versionChanged: false,
    })
  })

  test('aceite de quem já não é responsável não vale', () => {
    const learning = policy('learning_followup', 'platform')
    const view = buildConsentOverview(
      facts({
        guardians: [viewerAuthority],
        decisions: [decision(other, learning, platform, 'allow')],
        policies: [learning],
      }),
    )
    expect(view.items[0]).toMatchObject({
      state: 'pending',
      lastDecision: { decidedBy: 'other_guardian' },
    })
  })
})
