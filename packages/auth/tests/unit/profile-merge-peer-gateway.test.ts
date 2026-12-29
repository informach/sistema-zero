import { expect, test } from 'bun:test'
import { profileMergePeerReceiptHash } from '@sistemazero/core/profile-merge'
import {
  ProfileMergePeerPendingError,
  ProfileMergePeerRefusedError,
  ProfileMergePeerUnavailableError,
} from '../../src/domain/profile-merge/errors'
import { createProfileMergePeerHttpGateway } from '../../src/infrastructure/gateways/profile-merge-peer-http.gateway'

// Lote M do Sistema Zero Escola: o cliente S2S de um par da junção.

const RUN = '11111111-1111-4111-8111-111111111111'
const pair = {
  sourceProfileId: '22222222-2222-4222-8222-222222222222',
  targetProfileId: '33333333-3333-4333-8333-333333333333',
}
const consentHash = 'c'.repeat(64)

function client(reply: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const calls: { url: string; init?: RequestInit }[] = []
  const gateway = createProfileMergePeerHttpGateway({
    peer: 'members',
    baseUrl: 'http://members.test',
    internalToken: 'token-interno-0123456789',
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), init })
      return reply(String(url), init)
    },
  })
  return { gateway, calls }
}

const apply = {
  purpose: 'profile_merge_peer_v1' as const,
  action: 'apply' as const,
  peer: 'members' as const,
  runId: RUN,
  pair,
  consentHash,
  inventoryHash: 'a'.repeat(64),
  choices: {},
}

function receipt(over: Record<string, unknown> = {}) {
  const base = {
    peer: 'members' as const,
    runId: RUN,
    pair,
    action: 'apply' as const,
    state: 'applied' as const,
    consentHash,
    moved: { lesson_completions: 1 },
    swapped: {},
    kept: {},
    preserved: {},
    completedAt: '2026-12-08T12:00:00.000Z',
    ...over,
  }
  return { ...base, replay: false, receiptHash: profileMergePeerReceiptHash(base) }
}

test('manda o token interno do par e o pedido à rota da ação', async () => {
  const { gateway, calls } = client(() => Response.json(receipt()))
  const answer = await gateway.apply(apply)
  expect(answer.moved).toEqual({ lesson_completions: 1 })
  expect(calls[0]?.url).toBe('http://members.test/members/internal/profile-merge/apply')
  const headers = calls[0]?.init?.headers as Record<string, string>
  expect(headers['x-internal-token']).toBe('token-interno-0123456789')
  expect(JSON.parse(String(calls[0]?.init?.body)).inventoryHash).toBe('a'.repeat(64))
})

test('o recibo de outro pedido nunca vale: o passo fica pendente', async () => {
  const { gateway } = client(() => Response.json(receipt({ consentHash: 'd'.repeat(64) })))
  expect(await gateway.apply(apply).catch((error) => error)).toBeInstanceOf(
    ProfileMergePeerPendingError,
  )
})

test('o inventário que mudou recusa de vez', async () => {
  const { gateway } = client(() =>
    Response.json({ error: { code: 'PROFILE_MERGE_CHANGED', message: 'mudou' } }, { status: 409 }),
  )
  const error = await gateway.apply(apply).catch((caught) => caught)
  expect(error).toBeInstanceOf(ProfileMergePeerRefusedError)
  expect((error as ProfileMergePeerRefusedError).reason).toBe('changed')
})

test('rede e 5xx deixam o passo pendente', async () => {
  const { gateway } = client(() => {
    throw new Error('rede')
  })
  expect(await gateway.apply(apply).catch((error) => error)).toBeInstanceOf(
    ProfileMergePeerPendingError,
  )
  const second = client(() => new Response('', { status: 502 }))
  expect(await second.gateway.apply(apply).catch((error) => error)).toBeInstanceOf(
    ProfileMergePeerPendingError,
  )
})

test('a fonte fora de canonical fecha a prévia com o motivo', async () => {
  const { gateway } = client(() =>
    Response.json(
      { error: { code: 'PROFILE_MERGE_CREATION_SOURCE_REQUIRED', message: 'legado' } },
      { status: 409 },
    ),
  )
  const error = await gateway
    .preview({
      purpose: 'profile_merge_peer_v1',
      action: 'preview',
      peer: 'members',
      runId: RUN,
      pair,
    })
    .catch((caught) => caught)
  expect(error).toBeInstanceOf(ProfileMergePeerUnavailableError)
  expect((error as ProfileMergePeerUnavailableError).reason).toBe('creation_source_not_canonical')
})

test('a prévia com item de outro serviço não vale', async () => {
  const { gateway } = client(() =>
    Response.json({
      peer: 'members',
      runId: RUN,
      pair,
      moves: {},
      kept: {},
      items: [
        {
          key: 'hub:wall_post:a.b',
          kind: 'wall_post',
          label: 'Jogo',
          school: { at: null, summary: '' },
          family: { at: null, summary: '' },
        },
      ],
      inventoryHash: 'a'.repeat(64),
      previewedAt: '2026-12-08T12:00:00.000Z',
    }),
  )
  const error = await gateway
    .preview({
      purpose: 'profile_merge_peer_v1',
      action: 'preview',
      peer: 'members',
      runId: RUN,
      pair,
    })
    .catch((caught) => caught)
  expect((error as ProfileMergePeerUnavailableError).reason).toBe('peer_unavailable')
})
