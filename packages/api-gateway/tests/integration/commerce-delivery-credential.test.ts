import { expect, test } from 'bun:test'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { createApplication } from '../../src/composition-root'
import { loadEnv } from '../../src/infrastructure/config/env'
import { familyOrderGatewayRoutes } from '../../src/infrastructure/config/family-order-routes'
import { fakeForwarder } from '../helpers'

const dedicated = 'commerce-only-test-credential-0123456789'
const general = 'generic-only-test-credential-0123456789'
const funnelSecret = 'test-only-funnel-hmac-secret'
const otherSecret = 'test-only-unrelated-hmac-secret'

test('configuração comercial recusa segredo curto, vazio e reutilizado, sem fallback', () => {
  // Sete rotas da entrega comercial (com o estorno, decisão 5), a reserva da vaga e a da turma
  // exclusiva (duas cada), a desistência da turma exclusiva e a lista das turmas canceladas por
  // não formar.
  expect(familyOrderGatewayRoutes().filter((route) => route.service === 'members')).toHaveLength(13)
  for (const deliveryToken of ['', 'short', ' '.repeat(40), general]) {
    expect(() =>
      familyOrderGatewayRoutes({ deliveryToken, membersInternalToken: general }),
    ).toThrow()
    expect(() =>
      loadEnv({ MEMBERS_COMMERCE_DELIVERY_TOKEN: deliveryToken, MEMBERS_INTERNAL_TOKEN: general }),
    ).toThrow()
  }
})

for (const deliveryToken of [dedicated, undefined])
  test(`pipeline real: HMAC Funnel, segredo comercial ${deliveryToken ? 'configurado' : 'ausente'} e remoção de forjados`, async () => {
    const seen: {
      token: string | null
      consumer: string | null
      actor: string | null
      auth: string | null
      signature: string | null
    }[] = []
    const routes = familyOrderGatewayRoutes({
      deliveryToken,
      membersInternalToken: general,
    }).filter((route) => route.service === 'members')
    const app = await createApplication(loadEnv({ TRUST_PROXY: 'true', TRUSTED_PROXY_HOPS: '1' }), {
      rawConfig: {
        consumers: [
          { id: 'funnel', hmacSecret: funnelSecret, allowedCidrs: ['203.0.113.0/24'] },
          { id: 'other-service', hmacSecret: otherSecret, allowedCidrs: ['203.0.113.0/24'] },
        ],
        services: {
          members: {
            name: 'members',
            upstreamGroups: { default: [{ id: 'a', url: 'http://members.test' }] },
          },
        },
        routes,
      },
      forwarder: fakeForwarder((request) => {
        seen.push({
          token: request.headers.get('x-internal-token'),
          consumer: request.headers.get('x-consumer-id'),
          actor: request.headers.get('x-auth-user-id'),
          auth: request.headers.get('authorization'),
          signature: request.headers.get('x-signature'),
        })
        return new Response(null, { status: 204 })
      }),
    })
    try {
      for (const route of routes) {
        const body = '{}'
        const call = (consumer?: 'funnel' | 'other-service') => {
          const ts = Math.floor(Date.now() / 1000)
          const signature = consumer
            ? signHmac(
                consumer === 'funnel' ? funnelSecret : otherSecret,
                canonicalHmacMessage({ method: 'POST', path: route.pathPattern, body }),
                ts,
              )
            : null
          return app.handle(
            new Request(`http://gateway.test${route.pathPattern}`, {
              method: 'POST',
              body,
              headers: {
                'content-type': 'application/json',
                'x-forwarded-for': '203.0.113.40',
                'x-internal-token': deliveryToken ? general : dedicated,
                'x-auth-user-id': 'forged-admin',
                authorization: 'Bearer forged',
                ...(consumer ? { 'x-consumer-id': consumer } : {}),
                ...(signature ? { 'x-signature': `t=${ts},v1=${signature}` } : {}),
              },
            }),
          )
        }
        const before = seen.length
        expect((await call()).status).toBe(401)
        expect((await call('other-service')).status).toBe(403)
        expect(seen.length).toBe(before)
        expect((await call('funnel')).status).toBe(204)
        expect(seen.at(-1)).toEqual({
          token: deliveryToken ?? null,
          consumer: 'funnel',
          actor: null,
          auth: null,
          signature: null,
        })
      }
    } finally {
      await app.stop()
    }
  })
