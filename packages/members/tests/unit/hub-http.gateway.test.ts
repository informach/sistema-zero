import { describe, expect, test } from 'bun:test'
import { canonicalHmacMessage, verifyHmacSignature } from '@sistemazero/core/security'
import { createHubHttpGateway } from '../../src/infrastructure/gateways/hub-http.gateway'

const SECRET = 'hub-gateway-secret-0123456789ab'

describe('createHubHttpGateway', () => {
  test('listShowcaseByAuthor mapeia o nome de WIRE coverImageUrl para coverUrl', async () => {
    // O hub chama o campo de `coverImageUrl`; o contrato do members (PublicGameItem)
    // chama de `coverUrl`. Este teste PINA o nome do wire: se o hub renomear o campo,
    // a falha aparece AQUI (e não como capa null silenciosa no perfil público).
    const hub = createHubHttpGateway({
      baseUrl: 'http://hub.internal:3010',
      hmacSecret: SECRET,
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            items: [
              {
                title: 'Meu jogo',
                playId: 'play-1',
                coverImageUrl: 'https://cdn.example/capa.png',
                createdAt: '2026-07-01T00:00:00.000Z',
              },
              // Sem capa: o campo ausente degrada para null (nunca undefined).
              { title: 'Sem capa', playId: 'play-2', createdAt: '2026-07-02T00:00:00.000Z' },
            ],
          }),
          { status: 200 },
        ),
    })
    const games = await hub.listShowcaseByAuthor('profile-1', 24)
    expect(games).toEqual([
      {
        title: 'Meu jogo',
        playId: 'play-1',
        coverUrl: 'https://cdn.example/capa.png',
        publishedAt: '2026-07-01T00:00:00.000Z',
      },
      {
        title: 'Sem capa',
        playId: 'play-2',
        coverUrl: null,
        publishedAt: '2026-07-02T00:00:00.000Z',
      },
    ])
  })

  test('a consulta da Mostra adulta leva a sessão da conta no corpo assinado (achado 3 do Hub)', async () => {
    const pedidos: { body: string; signature: string | null }[] = []
    const hub = createHubHttpGateway({
      baseUrl: 'http://hub.internal:3010',
      hmacSecret: SECRET,
      fetchImpl: async (_url, init) => {
        pedidos.push({
          body: String(init?.body),
          signature: new Headers(init?.headers).get('x-signature'),
        })
        return new Response(JSON.stringify({ audience: 'adult', available: true }))
      },
    })
    const conta = '00000000-0000-4000-8000-000000000001'
    const sessao = {
      kind: 'adult_account' as const,
      accountId: conta,
      sessionId: '00000000-0000-4000-8000-000000000002',
      sessionExpiresAt: '2099-01-01T00:00:00.000Z',
    }
    expect(await hub.canUseAdultShowcase?.(conta, conta, undefined, sessao)).toBe(true)
    expect(await hub.canUseAdultShowcase?.(conta, conta)).toBe(true)
    expect(JSON.parse(pedidos[0]?.body ?? '{}')).toEqual({
      userId: conta,
      accountId: conta,
      learningActor: sessao,
    })
    expect(JSON.parse(pedidos[1]?.body ?? '{}')).toEqual({ userId: conta, accountId: conta })
    const verificada = verifyHmacSignature({
      secret: SECRET,
      body: canonicalHmacMessage({
        method: 'POST',
        path: '/hub/internal/adult-community-access',
        body: pedidos[0]?.body ?? '',
      }),
      signatureHeader: pedidos[0]?.signature ?? undefined,
      nowSeconds: Math.floor(Date.now() / 1000),
      toleranceSeconds: 300,
    })
    expect(verificada.valid).toBe(true)
  })
})
