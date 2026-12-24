/**
 * MP-56: contrato HTTP/HMAC da regra do jogo hospedado (MP-26) de ponta a ponta, sem dublê no meio:
 * o cliente do BFF (`createMembersClient(...).authorizeHostedPlay` e `authorizeHostedPlay`) assina
 * como o member-shell, passa pela BORDA de verdade (a rota real de `gateway.config.ts`, a estratégia
 * HMAC, o consumidor, a cota e a injeção do token interno) e chega à rota real do Members
 * (`studioHostedPlayRoutes` + `HostedPlayService`). Só as leituras do Members (Hub, registro e
 * matrículas) são de mentira.
 *
 * Achado da MP-56: a borda não tinha a rota; todo jogo do Mural recusava com 503 com a regra ligada.
 */
import { afterAll, beforeAll, describe, expect, mock, test } from 'bun:test'
import { HOSTED_PLAY_CONTRACT_VERSION } from '@sistemazero/core/multiplayer/hosted-play'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import gatewayConfig from '../../../api-gateway/gateway.config'
import { createApplication } from '../../../api-gateway/src/composition-root'
import { loadEnv } from '../../../api-gateway/src/infrastructure/config/env'
import type { CallOpts, GatewayResponse } from '../../../member-shell/src/server/gateway'
import { HostedPlayService } from '../../src/application/studio/hosted-play.service'
import type { EntitlementState } from '../../src/domain/entitlement/entitlement.aggregate'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { studioHostedPlayRoutes } from '../../src/interfaces/http/routes/studio-hosted-play.routes'

mock.module('server-only', () => ({}))
const { createMembersClient } = await import('../../../member-shell/src/server/clients')
const { authorizeHostedPlay } = await import('../../../member-shell/src/server/studio-hosted-play')
const { StudioPublicationError } = await import(
  '../../../member-shell/src/server/studio-publication'
)

const SECRET = 'mp56-member-shell-hmac-secret-0001'
const OTHER_SECRET = 'mp56-admin-hmac-secret-000000001'
const INTERNAL = 'mp56-members-internal-token-0001'
const coveredPlay = '11111111-1111-4111-8111-111111111111'
const dormantPlay = '22222222-2222-4222-8222-222222222222'
const coveredAuthor = '33333333-3333-4333-8333-333333333333'
const dormantAuthor = '44444444-4444-4444-8444-444444444444'
const revision = 'b'.repeat(64)
const NOW = new Date('2027-06-01T12:00:00.000Z')

function entitlement(userId: string, expiresAt: Date): { toSnapshot(): EntitlementState } {
  const grantedAt = new Date(expiresAt.getTime() - 365 * 86_400_000)
  const state: EntitlementState = {
    id: crypto.randomUUID(),
    version: 1,
    userId,
    productId: 'p',
    productKind: 'course',
    accessType: 'course',
    courseRef: 'estudio-completo',
    offerId: null,
    snapshot: {
      offerId: 'o',
      offerSlug: 'o',
      productId: 'p',
      sku: 's',
      name: 'n',
      kind: 'course',
      accessType: 'course',
      courseRef: 'estudio-completo',
      fulfillment: null,
      resolvedAt: grantedAt.toISOString(),
    },
    status: 'active',
    sourceKind: 'payment',
    sourceId: 'pay',
    subscriptionId: null,
    grantedAt,
    expiresAt,
    revokedAt: null,
    idempotencyKey: crypto.randomUUID(),
    createdAt: grantedAt,
    updatedAt: grantedAt,
  }
  return { toSnapshot: () => ({ ...state }) }
}

let members: ReturnType<typeof Bun.serve>
let gatewayServer: ReturnType<typeof Bun.serve>
let gatewayUrl = ''
const seen: { internalToken: string | null; consumer: string | null; signature: string | null }[] =
  []

beforeAll(async () => {
  const service = new HostedPlayService({
    hub: {
      async checkPlay(playId) {
        if (playId === coveredPlay)
          return { visible: true, authorId: coveredAuthor, authorAccountId: coveredAuthor }
        if (playId === dormantPlay)
          return { visible: true, authorId: dormantAuthor, authorAccountId: dormantAuthor }
        return { visible: false, authorId: null, authorAccountId: null }
      },
    },
    kidsRegistry: { owners: async () => [] },
    entitlements: {
      async listByUserId(userId) {
        if (userId === coveredAuthor) return [entitlement(userId, new Date('2027-12-01T00:00:00Z'))]
        // Acabou em T = 2026-01-01: T + 12 meses já passou em 2027-06-01.
        if (userId === dormantAuthor) return [entitlement(userId, new Date('2026-01-01T00:00:00Z'))]
        return []
      },
    },
    profileEvidence: async () => [],
    clock: () => NOW,
    rule: 'enforced',
  })
  const app = new Elysia()
    .onRequest(({ request }) => {
      seen.push({
        internalToken: request.headers.get('x-internal-token'),
        consumer: request.headers.get('x-consumer-id'),
        signature: request.headers.get('x-signature'),
      })
    })
    .onError(({ code, error, set }) => {
      const response = buildErrorResponse({
        code,
        error,
        logger: { debug() {}, info() {}, warn() {}, error() {} },
      })
      set.status = response.status
      return response.body
    })
    .use(studioHostedPlayRoutes({ service, internalToken: INTERNAL }))
  members = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: app.fetch })
  const route = gatewayConfig.routes.find((item) => item.id === 'members-studio-hosted-play')
  if (!route) throw new Error('A rota da regra do jogo hospedado não existe na borda.')
  const gateway = await createApplication(
    loadEnv({
      NODE_ENV: 'test',
      LOG_LEVEL: 'error',
      TRUST_PROXY: 'true',
      TRUSTED_PROXY_HOPS: '1',
      SHUTDOWN_DRAIN_MS: '0',
    }),
    {
      rawConfig: {
        consumers: [
          { id: 'member-shell', hmacSecret: SECRET, allowedCidrs: ['203.0.113.0/24'] },
          { id: 'admin', hmacSecret: OTHER_SECRET, allowedCidrs: ['203.0.113.0/24'] },
        ],
        services: {
          members: {
            name: 'members',
            upstreamGroups: {
              default: [{ id: 'members', url: `http://127.0.0.1:${members.port}` }],
            },
            retry: { maxRetries: 0 },
          },
        },
        routes: [
          {
            ...route,
            // As transformações reais injetam o MEMBERS_INTERNAL_TOKEN do ambiente; aqui, o do ensaio.
            transforms: [
              { type: 'header-inject', options: { headers: { 'x-internal-token': INTERNAL } } },
            ],
          },
        ],
      },
    },
  )
  gatewayServer = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: gateway.handle })
  gatewayUrl = `http://127.0.0.1:${gatewayServer.port}`
}, 60_000)

afterAll(() => {
  members?.stop(true)
  gatewayServer?.stop(true)
})

/** Assina como o `rawFetch` do member-shell (`gateway.ts`): método, caminho, chave e corpo. */
async function signedFetch(
  path: string,
  opts: CallOpts,
  signer: { consumer: string; secret: string } | null = {
    consumer: 'member-shell',
    secret: SECRET,
  },
): Promise<GatewayResponse<unknown>> {
  const url = new URL(path, gatewayUrl)
  const rawBody = opts.body === undefined ? '' : JSON.stringify(opts.body)
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    'x-forwarded-for': '203.0.113.7',
    // Um cliente tentando se passar pela borda: a borda sobrescreve.
    'x-internal-token': 'forjado-pelo-cliente',
  }
  if (signer) {
    const timestamp = Math.floor(Date.now() / 1000)
    headers['x-consumer-id'] = signer.consumer
    headers['x-signature'] = `t=${timestamp},v1=${signHmac(
      signer.secret,
      canonicalHmacMessage({
        method: opts.method ?? 'GET',
        path: url.pathname,
        idempotencyKey: null,
        body: rawBody,
      }),
      timestamp,
    )}`
  }
  const response = await fetch(url, { method: opts.method ?? 'GET', headers, body: rawBody })
  const text = await response.text()
  return {
    status: response.status,
    body: text ? JSON.parse(text) : null,
  } as GatewayResponse<unknown>
}

const client = (signer?: { consumer: string; secret: string } | null) =>
  createMembersClient(
    {
      gatewayFetch: async () => {
        throw new Error('a regra do jogo hospedado não usa a sessão do usuário')
      },
      gatewayFetchReadonly: async () => {
        throw new Error('a regra do jogo hospedado não usa a sessão do usuário')
      },
      gatewayFetchHmac: (path: string, opts: CallOpts) => signedFetch(path, opts, signer),
    } as unknown as Parameters<typeof createMembersClient>[0],
    { audience: 'kids' },
  )

describe('MP-56: regra do jogo hospedado, BFF → borda → Members', () => {
  test('jogo coberto: a decisão real atravessa a borda e chega ao player', async () => {
    seen.length = 0
    const gate = await authorizeHostedPlay({
      members: client(),
      playId: coveredPlay,
      audience: 'adult',
      revision,
      surface: 'play',
      mode: 'enforced',
    })
    expect(gate.kind).toBe('playable')
    if (gate.kind !== 'playable' || !gate.decision) throw new Error('sem decisão')
    expect(gate.decision.execution.state).toBe('covered')
    expect(gate.decision.binding.playId).toBe(coveredPlay)
    expect(gate.decision.artifactAccess?.revision).toBe(revision)
    // O Members recebeu o token da BORDA (nunca o do cliente), o consumidor e nenhuma assinatura.
    expect(seen).toEqual([{ internalToken: INTERNAL, consumer: 'member-shell', signature: null }])
  })

  test('jogo de quem ficou sem fonte além de T + 12 meses: guardado, nada executa', async () => {
    const gate = await authorizeHostedPlay({
      members: client(),
      playId: dormantPlay,
      audience: 'adult',
      revision,
      surface: 'play',
      mode: 'enforced',
    })
    expect(gate.kind).toBe('dormant')
  })

  test('negativas da borda: sem assinatura, segredo errado e outro consumidor', async () => {
    const body = {
      version: HOSTED_PLAY_CONTRACT_VERSION,
      playId: coveredPlay,
      audience: 'kids',
      revision,
      surface: 'play',
    }
    const path = '/members/internal/studio/hosted-play'
    seen.length = 0
    expect((await signedFetch(path, { method: 'POST', body }, null)).status).toBe(401)
    expect(
      (
        await signedFetch(
          path,
          { method: 'POST', body },
          {
            consumer: 'member-shell',
            secret: OTHER_SECRET,
          },
        )
      ).status,
    ).toBe(401)
    expect(
      (
        await signedFetch(
          path,
          { method: 'POST', body },
          { consumer: 'admin', secret: OTHER_SECRET },
        )
      ).status,
    ).toBe(403)
    // Nada chegou ao Members.
    expect(seen).toEqual([])
    // Corpo fora do contrato: passa pela borda e o Members recusa; o BFF nunca deixa jogar.
    expect((await signedFetch(path, { method: 'POST', body: { ...body, extra: 1 } })).status).toBe(
      400,
    )
  })

  test('sem a regra decidida, a recusa é 503 (nunca "pode jogar")', async () => {
    const error = await authorizeHostedPlay({
      members: client(null),
      playId: coveredPlay,
      audience: 'adult',
      revision,
      surface: 'play',
      mode: 'enforced',
    }).then(
      () => null,
      (caught: unknown) => caught,
    )
    expect(error).toBeInstanceOf(StudioPublicationError)
    expect((error as InstanceType<typeof StudioPublicationError>).status).toBe(503)
  })
})
