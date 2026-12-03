import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningPublicationAuthority } from '../../src/domain/showcase/learning-publication-authority'
import {
  captureLearningPublicationAuthority,
  learningPublicationIdentityKey,
  learningPublicationOrigin,
} from '../../src/domain/showcase/learning-publication-authority'
import { createMembersHttpGateway } from '../../src/infrastructure/gateways/members-http.gateway'

function fixture() {
  const at = Date.parse('2026-12-02T12:00:00.000Z')
  const profileId = randomUUID(),
    accountId = randomUUID()
  const authority: LearningPublicationAuthority = {
    transportStartedAt: new Date(at).toISOString(),
    receivedAt: new Date(at + 100).toISOString(),
    observedAt: new Date(at + 100).toISOString(),
    closed: false,
    source: {
      learnerProfileCreatedAt: '2026-01-01T00:00:00.000000Z',
      request: {
        actor: {
          kind: 'learner_profile',
          actor: { userId: accountId, profileId, sessionId: randomUUID() },
          sessionExpiresAt: new Date(at + 60_000).toISOString(),
        },
        lessonId: randomUUID(),
        blockId: randomUUID(),
      },
      identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: randomUUID() },
      checkedAt: new Date(at + 50).toISOString(),
      validUntil: new Date(at + 2_050).toISOString(),
      payload: {
        eligible: true,
        title: 'Jogo',
        summary: 'Meu projeto',
        defaultCoverUrl: null,
        chain: null,
        courseId: randomUUID(),
        audience: 'kids',
      },
    },
  }
  return {
    at,
    authority,
    expected: { authorId: profileId, accountId, courseId: authority.source.payload.courseId },
  }
}

describe('fonte privada da publicação de aula', () => {
  test('origem do perfil não muda para a conta do responsável atual', () => {
    const f = fixture()
    const identity = f.authority.source.identity
    if (identity.kind !== 'learner_profile') throw new Error('Invalid child fixture')
    expect(learningPublicationOrigin(f.authority)).toEqual({
      accountId: identity.creatorAccountSnapshotId,
      authorIdentity: 'profile',
    })
    expect(identity.creatorAccountSnapshotId).not.toBe(f.expected.accountId)
  })

  test('origem adulta preserva a conta autora e seu tipo, mesmo com UUID igual ao do perfil', () => {
    const f = fixture()
    const actor = f.authority.source.request.actor
    if (actor.kind !== 'learner_profile') throw new Error('Invalid child fixture')
    const accountId = actor.actor.profileId
    const authority: LearningPublicationAuthority = {
      ...f.authority,
      source: {
        ...f.authority.source,
        learnerProfileCreatedAt: null,
        identity: { kind: 'adult_account', accountId },
        request: {
          ...f.authority.source.request,
          actor: {
            kind: 'adult_account',
            accountId,
            sessionId: randomUUID(),
            sessionExpiresAt: actor.sessionExpiresAt,
          },
        },
        payload: { ...f.authority.source.payload, audience: 'adult' },
      },
    }
    expect(learningPublicationOrigin(authority)).toEqual({ accountId, authorIdentity: 'account' })
  })

  test('chave nativa mantém o perfil entre responsáveis e separa conta, origem e geração', () => {
    const f = fixture(),
      actor = f.authority.source.request.actor,
      identity = f.authority.source.identity
    if (actor.kind !== 'learner_profile' || identity.kind !== 'learner_profile')
      throw new Error('Invalid child fixture')
    const key = learningPublicationIdentityKey(f.authority)
    expect(
      learningPublicationIdentityKey({
        ...f.authority,
        source: {
          ...f.authority.source,
          request: {
            ...f.authority.source.request,
            actor: {
              ...actor,
              actor: { ...actor.actor, userId: randomUUID(), sessionId: randomUUID() },
            },
          },
        },
      }),
    ).toBe(key)
    expect(
      learningPublicationIdentityKey({
        ...f.authority,
        source: {
          ...f.authority.source,
          identity: { ...identity, creatorAccountSnapshotId: randomUUID() },
        },
      }),
    ).not.toBe(key)
    expect(
      learningPublicationIdentityKey({
        ...f.authority,
        source: { ...f.authority.source, learnerProfileCreatedAt: '2026-01-01T00:00:00.000001Z' },
      }),
    ).not.toBe(key)
    expect(
      learningPublicationIdentityKey({
        ...f.authority,
        source: {
          ...f.authority.source,
          learnerProfileCreatedAt: null,
          identity: { kind: 'adult_account', accountId: identity.profileId },
          request: {
            ...f.authority.source.request,
            actor: {
              kind: 'adult_account',
              accountId: identity.profileId,
              sessionId: randomUUID(),
              sessionExpiresAt: actor.sessionExpiresAt,
            },
          },
          payload: { ...f.authority.source.payload, audience: 'adult' },
        },
      }),
    ).not.toBe(key)
  })
  test('checkpoint e encerramento atravessam recaptura privada sem renovar o prazo', () => {
    const f = fixture()
    let now = f.at + 200
    const current = captureLearningPublicationAuthority(
      f.authority,
      f.expected,
      () => new Date(now),
    )
    now = f.at + 800
    current.assertCurrent()
    const frame = structuredClone(current.authority)
    expect(frame.observedAt).toBe(new Date(now).toISOString())
    now = f.at + 300
    expect(() =>
      captureLearningPublicationAuthority(frame, f.expected, () => new Date(now)),
    ).toThrow()
    now = f.at + 2_000
    expect(current.assertCurrent).toThrow()
    now = f.at + 1_000
    expect(() =>
      captureLearningPublicationAuthority(
        structuredClone(current.authority),
        f.expected,
        () => new Date(now),
      ),
    ).toThrow()
  })
  test('preserva criador A diferente do autorizador B e o prazo original durante o efeito', () => {
    const f = fixture()
    let now = f.at + 200
    const current = captureLearningPublicationAuthority(
      f.authority,
      f.expected,
      () => new Date(now),
    )
    expect(current.source.identity).toEqual(f.authority.source.identity)
    // Alterar o objeto do chamador não estende a prova já capturada.
    Object.assign(f.authority.source, { validUntil: new Date(f.at + 60_000).toISOString() })
    now = f.at + 1_999
    current.assertCurrent()
    now = f.at + 2_000
    expect(current.assertCurrent).toThrow()
    now = f.at + 1_000
    expect(current.assertCurrent).toThrow()
  })
  test('recusa relógio inválido ou regressivo, outro autor, outra conta e outro curso', () => {
    const f = fixture()
    let now = f.at + 200
    const current = captureLearningPublicationAuthority(
      f.authority,
      f.expected,
      () => new Date(now),
    )
    now = f.at + 199
    expect(current.assertCurrent).toThrow()
    now = Number.NaN
    expect(current.assertCurrent).toThrow()
    for (const expected of [
      { ...f.expected, authorId: randomUUID() },
      { ...f.expected, accountId: randomUUID() },
      { ...f.expected, courseId: randomUUID() },
    ])
      expect(() =>
        captureLearningPublicationAuthority(f.authority, expected, () => new Date(f.at + 200)),
      ).toThrow()
  })
  for (const change of [
    'actor',
    'lesson',
    'block',
    'identity',
    'expired',
    'transport_expired',
    'clock_backwards',
    'plain_payload',
  ] as const) {
    test(`RPC recusa ${change} sem aceitar payload desacompanhado da fonte`, async () => {
      const f = fixture()
      let now = f.at
      const gateway = createMembersHttpGateway({
        baseUrl: 'http://members.invalid',
        now: () => new Date(now),
        fetchImpl: Object.assign(
          async () => {
            const source = structuredClone(f.authority.source)
            now = f.at + 200
            if (change === 'actor' && source.request.actor.kind === 'learner_profile')
              Object.assign(source.request.actor.actor, { sessionId: randomUUID() })
            if (change === 'lesson') Object.assign(source.request, { lessonId: randomUUID() })
            if (change === 'block') Object.assign(source.request, { blockId: randomUUID() })
            if (change === 'identity' && source.identity.kind === 'learner_profile')
              Object.assign(source.identity, { profileId: randomUUID() })
            if (change === 'expired') now = f.at + 2_050
            if (change === 'transport_expired') now = f.at + 2_000
            if (change === 'clock_backwards') now = f.at - 1
            return Response.json(change === 'plain_payload' ? source.payload : source)
          },
          { preconnect() {} },
        ),
      })
      const result = await gateway
        .getShowcaseEligibility({
          actor: f.authority.source.request.actor,
          userId: f.expected.authorId,
          accountId: f.expected.accountId,
          lessonId: f.authority.source.request.lessonId,
          blockId: f.authority.source.request.blockId,
          privileged: false,
        })
        .then(
          () => null,
          (error: unknown) => error,
        )
      expect(result).toBeInstanceOf(Error)
    })
  }
  test('RPC conserva a janela da fonte; TTL de transporte não pode ampliá-la', async () => {
    const f = fixture()
    let now = f.at
    const source = structuredClone(f.authority.source)
    Object.assign(source, { validUntil: new Date(f.at + 350).toISOString() })
    const gateway = createMembersHttpGateway({
      baseUrl: 'http://members.invalid',
      now: () => new Date(now),
      fetchImpl: Object.assign(
        async () => {
          now = f.at + 200
          return Response.json(source)
        },
        { preconnect() {} },
      ),
    })
    const result = await gateway.getShowcaseEligibility({
      actor: source.request.actor,
      userId: f.expected.authorId,
      accountId: f.expected.accountId,
      lessonId: source.request.lessonId,
      blockId: source.request.blockId,
      privileged: false,
    })
    expect(result.authority).toBeDefined()
    const current = captureLearningPublicationAuthority(
      result.authority!,
      f.expected,
      () => new Date(now),
    )
    now = f.at + 350
    expect(current.assertCurrent).toThrow()
  })
})
