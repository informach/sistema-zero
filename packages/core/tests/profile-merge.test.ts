import { describe, expect, test } from 'bun:test'
import {
  PROFILE_MERGE_LIVE_STATES,
  PROFILE_MERGE_STEPS,
  type ProfileMergeChoices,
  ProfileMergePairSchema,
  type ProfileMergePeerApplyRequest,
  type ProfileMergePeerPreview,
  ProfileMergePeerReceiptSchema,
  ProfileMergePeerRequestSchema,
  ProfileMergePurposeSchema,
  type ProfileMergeView,
  ProfileMergeViewSchema,
  profileMergeChoicesCover,
  profileMergeChoicesHash,
  profileMergeChoicesOf,
  profileMergeConsentHash,
  profileMergeConsentScopeHash,
  profileMergeItemPeer,
  profileMergePeerReceiptHash,
  profileMergePeerReceiptMatches,
  profileMergePreviewHash,
  profileMergePurposeAllows,
} from '../src/profile-merge/index'

// Lote M do Sistema Zero Escola: o contrato da junção do perfil da escola no da família.

const RUN = '11111111-1111-4111-8111-111111111111'
const S = '22222222-2222-4222-8222-222222222222'
const F = '33333333-3333-4333-8333-333333333333'
const ACTOR = '44444444-4444-4444-8444-444444444444'
const SESSION = '55555555-5555-4555-8555-555555555555'
const pair = { sourceProfileId: S, targetProfileId: F }
const now = new Date('2026-12-08T12:00:00.000Z')

test('cada concordância permanece vinculada à ação, aos perfis, à prévia e às escolhas conferidas', () => {
  const choices: ProfileMergeChoices = { 'members:lesson:aula-1': 'school' }
  const scope = { runId: RUN, pair, previewHash: 'a'.repeat(64), choices }
  const record = {
    ...scope,
    origin: 'linked_archived',
    actorId: ACTOR,
    sessionId: SESSION,
    consentedAt: now.toISOString(),
    guardians: [
      {
        profileId: F,
        userId: ACTOR,
        authorityRef: S,
        authorizationVersion: 1,
        approval: {
          sessionId: SESSION,
          consentedAt: now.toISOString(),
          scopeHash: profileMergeConsentScopeHash(scope),
        },
      },
    ],
  }
  expect(profileMergeConsentHash(record)).toMatch(/^[a-f0-9]{64}$/)
  for (const changed of [
    { ...record, runId: SESSION },
    { ...record, pair: { sourceProfileId: F, targetProfileId: S } },
    { ...record, previewHash: 'b'.repeat(64) },
    { ...record, choices: { 'members:lesson:aula-1': 'family' } },
  ])
    expect(() => profileMergeConsentHash(changed)).toThrow()
})

function preview(over: Partial<ProfileMergePeerPreview> = {}): ProfileMergePeerPreview {
  return {
    peer: 'members',
    runId: RUN,
    pair,
    moves: { lesson_completions: 2, xp_events: 3 },
    kept: { xp_events: 1 },
    items: [
      {
        key: 'members:lesson:aula-1',
        kind: 'lesson',
        label: 'Aula 1',
        school: { at: '2026-12-01T10:00:00.000Z', summary: 'Concluída' },
        family: { at: '2026-12-02T10:00:00.000Z', summary: 'Parte 2 de 5' },
      },
    ],
    inventoryHash: 'a'.repeat(64),
    previewedAt: now.toISOString(),
    ...over,
  }
}

test('a visão pública recusa prévia de outro escopo e concordâncias incompatíveis', () => {
  const view: ProfileMergeView = {
    runId: RUN,
    origin: 'taken_provisional',
    state: 'preview',
    source: { profileId: S, name: 'Perfil da escola' },
    target: { profileId: F, name: 'Perfil da família' },
    institutionName: null,
    preview: {
      peers: [preview()],
      previewHash: 'b'.repeat(64),
      expiresAt: new Date(now.getTime() + 1800000).toISOString(),
    },
    consent: {
      required: 2,
      confirmed: 1,
      canConfirm: true,
      choices: { 'members:lesson:aula-1': 'family' },
    },
    steps: PROFILE_MERGE_STEPS.map((step) => ({ step, state: 'pending' })),
    reason: null,
    createdAt: now.toISOString(),
    consentedAt: null,
    finishedAt: null,
  }
  expect(ProfileMergeViewSchema.safeParse(view).success).toBe(true)
  for (const invalid of [
    { ...view, source: view.target },
    { ...view, preview: { ...view.preview, peers: [preview({ runId: SESSION })] } },
    {
      ...view,
      preview: {
        ...view.preview,
        peers: [preview({ pair: { sourceProfileId: F, targetProfileId: S } })],
      },
    },
    { ...view, preview: { ...view.preview, peers: [preview(), preview()] } },
    { ...view, consent: { ...view.consent, confirmed: 3 } },
    { ...view, consent: { ...view.consent, confirmed: 2 } },
    { ...view, state: 'consented', consent: { ...view.consent, confirmed: 2 } },
    { ...view, consent: { ...view.consent, choices: {} } },
    { ...view, consent: { ...view.consent, choices: { 'hub:game:foreign': 'school' } } },
  ])
    expect(ProfileMergeViewSchema.safeParse(invalid).success).toBe(false)
})

describe('profile-merge: o par e os passos', () => {
  test('o perfil da escola e o da família precisam ser diferentes', () => {
    expect(
      ProfileMergePairSchema.safeParse({ sourceProfileId: S, targetProfileId: S }).success,
    ).toBe(false)
    expect(ProfileMergePairSchema.parse(pair)).toEqual(pair)
  })

  test('o serviço das escolas vem depois do vínculo, e a cerca é o primeiro passo', () => {
    expect(PROFILE_MERGE_STEPS[0]).toBe('auth_fence')
    expect(PROFILE_MERGE_STEPS.indexOf('auth_link')).toBeLessThan(
      PROFILE_MERGE_STEPS.indexOf('institutions'),
    )
    expect(PROFILE_MERGE_LIVE_STATES).not.toContain('done')
  })

  test('a chave do item diz o serviço', () => {
    expect(profileMergeItemPeer('hub:wall_post:abc.def')).toBe('hub')
    expect(profileMergeItemPeer('institutions:activity:x')).toBe('institutions')
  })
})

describe('profile-merge: a prévia e as escolhas', () => {
  test('o hash da prévia não depende da ordem dos serviços nem dos itens', () => {
    const hub = preview({
      peer: 'hub',
      items: [],
      moves: { school_wall_posts: 1 },
      kept: {},
      inventoryHash: 'b'.repeat(64),
    })
    const a = profileMergePreviewHash({ runId: RUN, pair, peers: [preview(), hub] })
    const b = profileMergePreviewHash({ runId: RUN, pair, peers: [hub, preview()] })
    expect(a).toBe(b)
    const other = profileMergePreviewHash({
      runId: RUN,
      pair,
      peers: [preview({ moves: { lesson_completions: 3, xp_events: 3 } }), hub],
    })
    expect(other).not.toBe(a)
  })

  test('as escolhas cobrem exatamente os itens', () => {
    expect(profileMergeChoicesCover([preview()], {})).toEqual({
      missing: ['members:lesson:aula-1'],
      extra: [],
    })
    expect(
      profileMergeChoicesCover([preview()], {
        'members:lesson:aula-1': 'school',
        'hub:wall_post:x.y': 'family',
      }),
    ).toEqual({ missing: [], extra: ['hub:wall_post:x.y'] })
    expect(profileMergeChoicesCover([preview()], { 'members:lesson:aula-1': 'family' })).toEqual({
      missing: [],
      extra: [],
    })
  })

  test('cada serviço recebe só as escolhas dele', () => {
    expect(
      profileMergeChoicesOf(
        {
          'members:lesson:b': 'school',
          'hub:wall_post:x.y': 'family',
          'members:lesson:a': 'family',
        },
        'members',
      ),
    ).toEqual({ 'members:lesson:a': 'family', 'members:lesson:b': 'school' })
  })

  test('o hash do consentimento muda com uma escolha', () => {
    const record = {
      runId: RUN,
      pair,
      origin: 'school_ticket' as const,
      actorId: ACTOR,
      sessionId: SESSION,
      consentedAt: now.toISOString(),
      previewHash: 'c'.repeat(64),
      choices: { 'members:lesson:aula-1': 'school' as const },
    }
    expect(profileMergeConsentHash(record)).toBe(profileMergeConsentHash({ ...record }))
    expect(
      profileMergeConsentHash({ ...record, choices: { 'members:lesson:aula-1': 'family' } }),
    ).not.toBe(profileMergeConsentHash(record))
  })
})

describe('profile-merge: o pedido, o propósito e o recibo', () => {
  const consentHash = 'd'.repeat(64)
  const parsedApply = ProfileMergePeerRequestSchema.parse({
    purpose: 'profile_merge_peer_v1',
    action: 'apply',
    peer: 'members',
    runId: RUN,
    pair,
    consentHash,
    inventoryHash: 'a'.repeat(64),
    choices: { 'members:lesson:aula-1': 'school' },
  })
  // O esquema devolve a união das três ações; o recibo confere só a aplicação ou a volta.
  if (parsedApply.action !== 'apply') throw new Error('O pedido do teste é uma aplicação.')
  const apply: ProfileMergePeerApplyRequest = parsedApply
  const purpose = (over: Record<string, unknown> = {}) =>
    ProfileMergePurposeSchema.parse({
      source: 'auth-profile-merge-purpose-v1',
      request: { purpose: 'profile_merge_purpose_v1', runId: RUN, peer: 'members' },
      run: {
        pair,
        state: 'running',
        allows: 'apply',
        consentHash,
        inventoryHash: 'a'.repeat(64),
        choicesHash: profileMergeChoicesHash({ 'members:lesson:aula-1': 'school' }),
        target: { creatorAccountId: ACTOR, familyId: null, createdAt: now.toISOString() },
        ...over,
      },
      checkedAt: now.toISOString(),
      validUntil: new Date(now.getTime() + 2000).toISOString(),
    })

  test('o propósito autoriza só a ação, o par, o consentimento e as escolhas do pedido', () => {
    expect(profileMergePurposeAllows(purpose(), apply, now)).toBe(true)
    expect(profileMergePurposeAllows(purpose({ allows: 'revert' }), apply, now)).toBe(false)
    expect(profileMergePurposeAllows(purpose({ consentHash: 'e'.repeat(64) }), apply, now)).toBe(
      false,
    )
    expect(
      profileMergePurposeAllows(
        purpose({ choicesHash: profileMergeChoicesHash({ 'members:lesson:aula-1': 'family' }) }),
        apply,
        now,
      ),
    ).toBe(false)
    expect(
      profileMergePurposeAllows(
        purpose({ pair: { sourceProfileId: F, targetProfileId: S } }),
        apply,
        now,
      ),
    ).toBe(false)
    // A janela vencida não autoriza.
    expect(profileMergePurposeAllows(purpose(), apply, new Date(now.getTime() + 2000))).toBe(false)
  })

  test('a janela do propósito não passa de 2 segundos', () => {
    expect(() =>
      ProfileMergePurposeSchema.parse({
        source: 'auth-profile-merge-purpose-v1',
        request: { purpose: 'profile_merge_purpose_v1', runId: RUN, peer: 'members' },
        run: null,
        checkedAt: now.toISOString(),
        validUntil: new Date(now.getTime() + 2001).toISOString(),
      }),
    ).toThrow()
  })

  test('o recibo confere com o pedido e com o próprio hash', () => {
    const base = {
      peer: 'members' as const,
      runId: RUN,
      pair,
      action: 'apply' as const,
      state: 'applied' as const,
      consentHash,
      moved: { lesson_completions: 2 },
      swapped: {},
      kept: { xp_events: 1 },
      preserved: {},
      completedAt: now.toISOString(),
    }
    const receipt = ProfileMergePeerReceiptSchema.parse({
      ...base,
      replay: false,
      receiptHash: profileMergePeerReceiptHash(base),
    })
    expect(profileMergePeerReceiptMatches(receipt, apply)).toBe(true)
    // A repetição não muda o hash.
    expect(profileMergePeerReceiptMatches({ ...receipt, replay: true }, apply)).toBe(true)
    expect(
      profileMergePeerReceiptMatches({ ...receipt, moved: { lesson_completions: 3 } }, apply),
    ).toBe(false)
    expect(
      profileMergePeerReceiptMatches(receipt, {
        purpose: 'profile_merge_peer_v1',
        action: 'revert',
        peer: 'members',
        runId: RUN,
        pair,
        consentHash,
      }),
    ).toBe(false)
  })
})
