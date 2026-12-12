import { beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AccessConfig } from '../../src/domain/access/access-config'
import type { PublicationConsentState } from '../../src/domain/ports/publication-consent.port'
import { createPublicationConsentHttpGateway } from '../../src/infrastructure/gateways/publication-consent-http.gateway'
import { buildApp, jsonRequest, studentHeaders } from '../helpers'

const PUBLIC: AccessConfig = { visibility: 'public', courses: [], roles: [] }
const INTERNAL = 'showcase-consent-internal-token'

/**
 * P1-14: no Mural dos Criadores (espaço do Sistema Zero) a criança publica como hoje, a menos que
 * o responsável tenha recusado a publicação de criações; Auth fora não publica. Dublê do Auth
 * `consent-state` rotulado; a regra de destino e o repositório são os reais do Hub.
 */
describe('P1-14: publicação no Mural e escolha do responsável', () => {
  const states = new Map<string, PublicationConsentState>()
  const asked: string[] = []
  let ctx: ReturnType<typeof buildApp>
  beforeEach(async () => {
    states.clear()
    asked.length = 0
    ctx = buildApp({
      internalToken: INTERNAL,
      publicationConsent: {
        current: async (profileId) => {
          asked.push(profileId)
          return states.get(profileId) ?? 'pending'
        },
      },
    })
    ctx.members.fixturePersonalBand = 'construtor'
    const space = await ctx.repo.createSpace({
      slug: 'mural-dos-criadores',
      wallKind: 'criadores',
      name: 'Mural dos Criadores',
      description: null,
      iconUrl: null,
      audience: 'kids',
      accessConfig: PUBLIC,
      requiresApproval: true,
      teaserWhenLocked: true,
      status: 'active',
    })
    await ctx.repo.createChannel(space.id, {
      slug: 'parede',
      name: 'Parede',
      topic: null,
      accessConfig: null,
      postingPolicy: 'staff_only',
      requiresApproval: null,
      status: 'active',
    })
  })
  const publish = (profileId: string) => {
    ctx.members.publicIdentities.set(profileId, {
      publicNickname: 'Sofia',
      publicProfileEnabled: false,
    })
    return ctx.app.handle(
      jsonRequest('POST', '/hub/internal/showcase-thread', {
        headers: studentHeaders(profileId, {
          'x-internal-token': INTERNAL,
          'x-auth-profile-name': 'Sofia',
          'x-auth-kids-context': 'student',
          'x-auth-account-id': profileId,
        }),
        body: {
          spaceSlug: 'mural-dos-criadores',
          lessonId: '11111111-1111-1111-1111-111111111111',
          blockId: '22222222-2222-2222-2222-222222222222',
          coverImageUrl: 'https://cdn.example.com/capa.png',
        },
      }),
    )
  }

  test('sem decisão ou com autorização: publica como hoje', async () => {
    const pending = randomUUID()
    expect((await publish(pending)).status).toBe(200)
    const allowed = randomUUID()
    states.set(allowed, 'allowed')
    expect((await publish(allowed)).status).toBe(200)
    expect(asked).toEqual([pending, allowed])
  })

  test('responsável recusou: 403 com a entrega privada como alternativa e nada publicado', async () => {
    const refused = randomUUID()
    states.set(refused, 'denied')
    const response = await publish(refused)
    expect(response.status).toBe(403)
    const body = (await response.json()) as { error: { code: string; message: string } }
    expect(body.error.code).toBe('SOCIAL_PUBLICATION_REFUSED')
    expect(body.error.message).toContain('enviar o projeto só para a equipe')
    expect(ctx.threadRepo.threads.some((thread) => thread.authorId === refused)).toBe(false)
    expect(ctx.members.showcaseNotifications).toHaveLength(0)
  })

  test('Auth fora: 503 e nada publicado', async () => {
    const child = randomUUID()
    states.set(child, 'temporarily_unavailable')
    const response = await publish(child)
    expect(response.status).toBe(503)
    expect(ctx.threadRepo.threads.some((thread) => thread.authorId === child)).toBe(false)
  })
})

describe('P1-14: cliente do consent-state', () => {
  const profileId = '33333333-3333-4333-8333-333333333333'
  const decision = '44444444-4444-4444-8444-444444444444'
  const now = new Date('2027-03-01T12:00:00.000Z')
  const answer = (body: unknown, status = 200) =>
    createPublicationConsentHttpGateway({
      baseUrl: 'http://auth.test',
      internalToken: 'token-interno-0123456789',
      clock: () => now,
      fetchImpl: async () => Response.json(body, { status }),
    })
  const valid = (state: 'allowed' | 'denied' | 'pending', reason: string, refs: string[]) => ({
    selection: { profileId, purpose: 'social_publication', context: { kind: 'platform' } },
    state,
    reason,
    decisionRefs: refs,
    validUntil: new Date(now.getTime() + 1_000).toISOString(),
  })

  test('lê recusa, autorização e ausência de decisão do contrato do Core', async () => {
    expect(await answer(valid('denied', 'negative_decision', [decision])).current(profileId)).toBe(
      'denied',
    )
    expect(await answer(valid('allowed', 'current_consent', [decision])).current(profileId)).toBe(
      'allowed',
    )
    expect(await answer(valid('pending', 'missing_consent', [])).current(profileId)).toBe('pending')
  })

  test('falha, outro perfil, outra finalidade ou janela vencida viram indisponível', async () => {
    expect(await answer({}, 503).current(profileId)).toBe('temporarily_unavailable')
    expect(await answer({ nada: true }).current(profileId)).toBe('temporarily_unavailable')
    const other = valid('allowed', 'current_consent', [decision])
    expect(
      await answer({ ...other, selection: { ...other.selection, profileId: decision } }).current(
        profileId,
      ),
    ).toBe('temporarily_unavailable')
    expect(
      await answer({
        ...other,
        selection: { ...other.selection, purpose: 'community_participation' },
      }).current(profileId),
    ).toBe('temporarily_unavailable')
    expect(await answer({ ...other, validUntil: now.toISOString() }).current(profileId)).toBe(
      'temporarily_unavailable',
    )
  })
})
