/**
 * MP-56: o cliente do BFF pergunta a regra do jogo hospedado (MP-26) pela chamada ASSINADA, no
 * caminho que a borda de verdade tem como rota do member-shell. O resto do caminho (borda real e
 * rota real do Members) está em `members/tests/integration/hosted-play-gateway-contract.test.ts`.
 */
import { expect, mock, test } from 'bun:test'
import { HOSTED_PLAY_CONTRACT_VERSION } from '@sistemazero/core/multiplayer/hosted-play'
import gatewayConfig from '../../api-gateway/gateway.config'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

mock.module('server-only', () => ({}))
const { createMembersClient } = await import('../src/server/clients')

test('authorizeHostedPlay vai pela chamada assinada, no caminho que a borda expõe ao member-shell', async () => {
  const calls: { kind: string; path: string; method: string | undefined }[] = []
  const record =
    (kind: string) =>
    async (path: string, opts: CallOpts = {}): Promise<GatewayResponse<unknown>> => {
      calls.push({ kind, path, method: opts.method })
      return { status: 200, body: null } as GatewayResponse<unknown>
    }
  const members = createMembersClient(
    {
      gatewayFetch: record('sessão'),
      gatewayFetchReadonly: record('leitura'),
      gatewayFetchHmac: record('assinada'),
    } as Parameters<typeof createMembersClient>[0],
    { audience: 'kids' },
  )
  await members.authorizeHostedPlay({
    version: HOSTED_PLAY_CONTRACT_VERSION,
    playId: '11111111-1111-4111-8111-111111111111',
    audience: 'kids',
    revision: null,
    surface: 'play',
  })
  expect(calls).toEqual([
    { kind: 'assinada', path: '/members/internal/studio/hosted-play', method: 'POST' },
  ])
  const route = gatewayConfig.routes.find(
    (item) => item.pathPattern === calls[0]?.path && item.methods?.includes('POST'),
  )
  expect(route).toMatchObject({
    id: 'members-studio-hosted-play',
    auth: { strategies: ['hmac'], allowedConsumers: ['member-shell'] },
  })
})
