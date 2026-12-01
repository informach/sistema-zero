import { describe, expect, test } from 'bun:test'
import type { FinancialPurchaseDelivery } from '@sistemazero/core/commerce'
import { canonicalHmacMessage, verifyHmacSignature } from '@sistemazero/core/security'
import {
  CODE_PLAN_ELIGIBILITY_TIMEOUT_MS,
  createGatewayClient,
  INSTITUTION_CONFIRM_TIMEOUT_MS,
  PLAN_CHANGE_CANCEL_REQUEST_TIMEOUT_MS,
  PLAN_CHANGE_CANCEL_TIMEOUT_MS,
} from '../../src/lib/gateway-client'
import { createPurchasedOfferSnapshot } from '../../src/server/purchased-offer-snapshot'
import { fakePurchaseFulfillment } from '../fakes/purchase-fulfillment'

const SECRET = 'segredo-de-borda-do-funil'

describe('createGatewayClient (assinatura HMAC de borda)', () => {
  test('paginação de campanhas preserva a assinatura do pathname e envia offset na query', async () => {
    let captured: Request | undefined
    const fetchImpl: typeof fetch = Object.assign(
      async (input: string | URL | Request, init?: RequestInit) => {
        captured = new Request(input, init)
        return Response.json({ campaigns: { items: [], total: 0, limit: 20, offset: 20 } })
      },
      { preconnect: () => {} },
    )
    const gateway = createGatewayClient({
      baseUrl: 'https://gateway.example',
      consumerId: 'funnel',
      hmacSecret: SECRET,
      fetchImpl,
    })
    await gateway.getAmbassadorByToken('token-teste', 20)
    if (!captured) throw new Error('Faltou a requisição')
    expect(captured.url).toBe(
      'https://gateway.example/referrals/internal/ambassadors/by-token/token-teste?campaignOffset=20',
    )
    expect(
      verifyHmacSignature({
        secret: SECRET,
        body: canonicalHmacMessage({
          method: 'GET',
          path: new URL(captured.url).pathname,
          body: '',
        }),
        signatureHeader: captured.headers.get('x-signature') ?? '',
        nowSeconds: Math.floor(Date.now() / 1000),
        toleranceSeconds: 300,
      }).valid,
    ).toBe(true)
  })
  test('consulta interna de acesso assina o pathname e transmite a conta na query', async () => {
    let captured: Request | undefined
    const fetchImpl: typeof fetch = Object.assign(
      async (input: string | URL | Request, init?: RequestInit) => {
        captured = new Request(input, init)
        return Response.json({ items: [] })
      },
      { preconnect: () => {} },
    )
    const gateway = createGatewayClient({
      baseUrl: 'https://gateway.example',
      consumerId: 'funnel',
      hmacSecret: SECRET,
      fetchImpl,
    })
    await gateway.getCommerceAccess('10000000-0000-4000-8000-000000000001')
    if (!captured) throw new Error('Faltou a requisição')
    expect(new URL(captured.url).searchParams.get('userId')).toBe(
      '10000000-0000-4000-8000-000000000001',
    )
    expect(
      verifyHmacSignature({
        secret: SECRET,
        body: canonicalHmacMessage({
          method: 'GET',
          path: '/members/internal/commerce/access',
          body: '',
        }),
        signatureHeader: captured.headers.get('x-signature') ?? '',
        nowSeconds: Math.floor(Date.now() / 1000),
        toleranceSeconds: 300,
      }).valid,
    ).toBe(true)
  })
  test('POST assina o canônico "<ts>.POST.<path>.<idempotencyKey>.<corpo>" que o gateway verifica', async () => {
    let captured: { url: string; init: RequestInit } | undefined
    const fetchImpl = (async (url: string, init: RequestInit) => {
      captured = { url, init }
      return new Response(JSON.stringify({ id: 'p1', status: 'PENDING' }), {
        status: 201,
        headers: { 'content-type': 'application/json' },
      })
    }) as unknown as typeof fetch

    const gw = createGatewayClient({
      baseUrl: 'http://gateway',
      consumerId: 'funnel',
      hmacSecret: SECRET,
      fetchImpl,
    })

    const idem = 'funil-lead-1'
    const res = await gw.createPayment({ amountInCents: 3700, method: 'PIX' }, idem)
    expect(res.status).toBe(201)

    const headers = captured?.init.headers as Record<string, string>
    const rawBody = captured?.init.body as string
    expect(headers['x-consumer-id']).toBe('funnel')
    expect(headers['idempotency-key']).toBe(idem)
    expect(captured?.url).toBe('http://gateway/payments')

    const verdict = verifyHmacSignature({
      secret: SECRET,
      body: canonicalHmacMessage({
        method: 'POST',
        path: '/payments',
        idempotencyKey: idem,
        body: rawBody,
      }),
      signatureHeader: headers['x-signature'],
      nowSeconds: Math.floor(Date.now() / 1000),
      toleranceSeconds: 300,
    })
    expect(verdict.valid).toBe(true)
  })

  test('redeemCoupon assina POST /catalog/coupons/:code/redeem com idempotency-key', async () => {
    let captured: { url: string; init: RequestInit } | undefined
    const fetchImpl = (async (url: string, init: RequestInit) => {
      captured = { url, init }
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }) as unknown as typeof fetch

    const gw = createGatewayClient({
      baseUrl: 'http://gateway',
      consumerId: 'funnel',
      hmacSecret: SECRET,
      fetchImpl,
    })

    await gw.redeemCoupon('PROMO10', 'redeem-pay-123')
    const headers = captured?.init.headers as Record<string, string>
    const rawBody = captured?.init.body as string
    expect(headers['idempotency-key']).toBe('redeem-pay-123')
    expect(captured?.url).toBe('http://gateway/catalog/coupons/PROMO10/redeem')

    const verdict = verifyHmacSignature({
      secret: SECRET,
      body: canonicalHmacMessage({
        method: 'POST',
        path: '/catalog/coupons/PROMO10/redeem',
        idempotencyKey: 'redeem-pay-123',
        body: rawBody,
      }),
      signatureHeader: headers['x-signature'],
      nowSeconds: Math.floor(Date.now() / 1000),
      toleranceSeconds: 300,
    })
    expect(verdict.valid).toBe(true)
  })

  test('GET assina "<ts>.GET.<path>." (corpo vazio, sem idempotency-key)', async () => {
    let captured: { url: string; init: RequestInit } | undefined
    const fetchImpl = (async (url: string, init: RequestInit) => {
      captured = { url, init }
      return new Response(JSON.stringify({ id: 'p1', status: 'PAID' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }) as unknown as typeof fetch

    const gw = createGatewayClient({
      baseUrl: 'http://gateway',
      consumerId: 'funnel',
      hmacSecret: SECRET,
      fetchImpl,
    })

    await gw.getPayment('pay-9')
    const headers = captured?.init.headers as Record<string, string>
    expect(headers['idempotency-key']).toBeUndefined()
    expect(captured?.url).toBe('http://gateway/payments/pay-9')

    const verdict = verifyHmacSignature({
      secret: SECRET,
      body: canonicalHmacMessage({ method: 'GET', path: '/payments/pay-9', body: '' }),
      signatureHeader: headers['x-signature'],
      nowSeconds: Math.floor(Date.now() / 1000),
      toleranceSeconds: 300,
    })
    expect(verdict.valid).toBe(true)
  })

  test('ensureBuyer faz POST /auth/internal/ensure-buyer COM HMAC de borda (rota S2S)', async () => {
    let captured: { url: string; init: RequestInit } | undefined
    const fetchImpl = (async (url: string, init: RequestInit) => {
      captured = { url, init }
      return new Response(JSON.stringify({ userId: 'u1', created: true }), {
        status: 201,
        headers: { 'content-type': 'application/json' },
      })
    }) as unknown as typeof fetch

    const gw = createGatewayClient({
      baseUrl: 'http://gateway',
      consumerId: 'funnel',
      hmacSecret: SECRET,
      fetchImpl,
    })

    const res = await gw.ensureBuyer({
      email: 'ana@example.com',
      password: 'senha-temporaria-1234',
      firstName: 'Ana',
      lastName: 'Souza',
      source: 'funnel',
    })
    expect(res.status).toBe(201)
    expect(res.body as { userId: string; created: boolean }).toEqual({
      userId: 'u1',
      created: true,
    })

    const headers = captured?.init.headers as Record<string, string>
    const rawBody = captured?.init.body as string
    expect(captured?.url).toBe('http://gateway/auth/internal/ensure-buyer')
    expect(headers['x-consumer-id']).toBe('funnel')
    // Rota interna S2S: o funil assina HMAC de borda (corpo sem idempotency-key).
    expect(headers['idempotency-key']).toBeUndefined()
    const verdict = verifyHmacSignature({
      secret: SECRET,
      body: canonicalHmacMessage({
        method: 'POST',
        path: '/auth/internal/ensure-buyer',
        body: rawBody,
      }),
      signatureHeader: headers['x-signature'],
      nowSeconds: Math.floor(Date.now() / 1000),
      toleranceSeconds: 300,
    })
    expect(verdict.valid).toBe(true)
  })

  test('grantMembersAccess assina e envia o delivery id determinístico da compra', async () => {
    let captured: { url: string; init: RequestInit } | undefined
    const fetchImpl = (async (url: string, init: RequestInit) => {
      captured = { url, init }
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }) as unknown as typeof fetch
    const gw = createGatewayClient({
      baseUrl: 'http://gateway',
      consumerId: 'funnel',
      hmacSecret: SECRET,
      fetchImpl,
    })

    await gw.grantMembersAccess({ userId: 'u1', offerRef: 'oferta', paymentId: 'pay_123' })

    const headers = captured?.init.headers as Record<string, string>
    const rawBody = captured?.init.body as string
    expect(captured?.url).toBe('http://gateway/members/webhooks/grant')
    expect(headers['x-delivery-id']).toBe('grant:pay_123')
    expect(
      verifyHmacSignature({
        secret: SECRET,
        body: canonicalHmacMessage({
          method: 'POST',
          path: '/members/webhooks/grant',
          deliveryId: 'grant:pay_123',
          body: rawBody,
        }),
        signatureHeader: headers['x-signature'],
        nowSeconds: Math.floor(Date.now() / 1000),
        toleranceSeconds: 300,
      }).valid,
    ).toBe(true)
  })

  test('grant financeiro assina o recibo completo e deduplica por pagamento e evento real da fonte', async () => {
    const requests: Request[] = [],
      fulfillment = fakePurchaseFulfillment('financial-delivery'),
      paymentId = crypto.randomUUID(),
      accountId = crypto.randomUUID(),
      firstEvent = crypto.randomUUID(),
      nextEvent = crypto.randomUUID(),
      commercial = createPurchasedOfferSnapshot(
        {
          purchaseFulfillment: fulfillment,
          offerId: fulfillment.offerId,
          offerSlug: fulfillment.offerSlug,
          amountInCents: 9700,
          listPriceCents: 9700,
          discountCents: 0,
          couponCode: null,
          currency: 'BRL',
          guaranteeDays: 7,
          pricingMode: 'one_time',
          billingIntervalMonths: null,
          accessMode: 'fixed',
          accessDurationValue: 6,
          accessDurationUnit: 'months',
        },
        { termsVersion: 'original-financial-delivery' },
      ),
      financial: FinancialPurchaseDelivery = {
        version: 1,
        contractId: crypto.randomUUID(),
        initialPaymentId: paymentId,
        commercial,
        reference: {
          version: 1,
          eventId: firstEvent,
          source: { kind: 'payment', id: paymentId },
          consumerId: 'actual-money-owner',
          sourceVersion: 1,
          snapshotHash: 'a'.repeat(64),
        },
      }
    const fetchImpl: typeof fetch = Object.assign(
      async (input: string | URL | Request, init?: RequestInit) => {
        requests.push(new Request(input, init))
        return Response.json({ ok: true })
      },
      { preconnect: () => {} },
    )
    const gw = createGatewayClient({
      baseUrl: 'https://gateway.example',
      consumerId: 'funnel',
      hmacSecret: SECRET,
      fetchImpl,
    })
    for (const eventId of [firstEvent, firstEvent, nextEvent])
      await gw.grantMembersAccess({
        userId: accountId,
        paymentId,
        offerRef: commercial.offerSlug,
        financialPurchase: { ...financial, reference: { ...financial.reference, eventId } },
      })
    let aborted = false
    const stalledFetch: typeof fetch = Object.assign(
      async (_input: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            aborted = true
            reject(init.signal?.reason)
          })
        }),
      { preconnect: () => {} },
    )
    const bounded = createGatewayClient({
      baseUrl: 'https://gateway.example',
      consumerId: 'funnel',
      hmacSecret: SECRET,
      timeoutMs: 10_000,
      financialGrantTimeoutMs: 5,
      fetchImpl: stalledFetch,
    })
    expect(
      (
        await bounded.grantMembersAccess({
          userId: accountId,
          paymentId,
          offerRef: commercial.offerSlug,
          financialPurchase: financial,
        })
      ).status,
    ).toBe(504)
    expect(aborted).toBe(true)
    const ids = requests.map((request) => request.headers.get('x-delivery-id'))
    expect(ids).toEqual([
      `grant:${paymentId}:${firstEvent}`,
      `grant:${paymentId}:${firstEvent}`,
      `grant:${paymentId}:${nextEvent}`,
    ])
    for (const request of requests) {
      const body = await request.text(),
        deliveryId = request.headers.get('x-delivery-id')!
      expect(JSON.parse(body).financialPurchase.commercial).toEqual(commercial)
      expect(JSON.parse(body).financialPurchase.reference.consumerId).toBe('actual-money-owner')
      expect(request.headers.get('x-consumer-id')).toBe('funnel')
      const check = (id: string) =>
        verifyHmacSignature({
          secret: SECRET,
          body: canonicalHmacMessage({
            method: 'POST',
            path: '/members/webhooks/grant',
            deliveryId: id,
            body,
          }),
          signatureHeader: request.headers.get('x-signature')!,
          nowSeconds: Math.floor(Date.now() / 1000),
          toleranceSeconds: 300,
        }).valid
      expect(check(deliveryId)).toBe(true)
      expect(check(`grant:${paymentId}`)).toBe(false)
    }
  })
})

describe('timeout/falha de rede (nunca pendura o handler nem lança)', () => {
  test('gateway pendurado → aborta no timeout e devolve 504 GATEWAY_TIMEOUT', async () => {
    // fetch falso que só "responde" quando o AbortSignal dispara — simula o
    // gateway segurando a conexão p/ sempre.
    const fetchImpl = ((_url: string, init: RequestInit) =>
      new Promise((_, reject) => {
        init.signal?.addEventListener('abort', () => reject(init.signal?.reason))
      })) as unknown as typeof fetch

    const gw = createGatewayClient({
      baseUrl: 'http://gateway',
      consumerId: 'funnel',
      hmacSecret: SECRET,
      fetchImpl,
      timeoutMs: 20,
    })
    const res = await gw.getPayment('p1')
    expect(res.status).toBe(504)
    expect((res.body as { error: { code: string } }).error.code).toBe('GATEWAY_TIMEOUT')
  })

  test('rede fora (fetch rejeita) → 502 GATEWAY_UNREACHABLE, sem exceção', async () => {
    const fetchImpl = (async () => {
      throw new TypeError('fetch failed')
    }) as unknown as typeof fetch

    const gw = createGatewayClient({
      baseUrl: 'http://gateway',
      consumerId: 'funnel',
      hmacSecret: SECRET,
      fetchImpl,
    })
    const res = await gw.createPayment({ amountInCents: 3700, method: 'PIX' }, 'k1')
    expect(res.status).toBe(502)
    expect((res.body as { error: { code: string } }).error.code).toBe('GATEWAY_UNREACHABLE')
  })
})

describe('lote 14: as rotas das instituições (HMAC funnel)', () => {
  test('consulta do código, conferência e confirmação: POST assinado no pathname, rede vira status', async () => {
    const captured: Request[] = []
    const fetchImpl: typeof fetch = Object.assign(
      async (input: string | URL | Request, init?: RequestInit) => {
        const request = new Request(input, init)
        captured.push(request)
        if (request.url.endsWith('/confirm')) throw new Error('rede fora')
        return Response.json({ ok: true })
      },
      { preconnect: () => {} },
    )
    const gateway = createGatewayClient({
      baseUrl: 'https://gateway.example',
      consumerId: 'funnel',
      hmacSecret: SECRET,
      fetchImpl,
    })
    await gateway.lookupInstitutionCode('GIRASSOL-CRIAR')
    await gateway.checkInstitutionEnrollment({
      enrollmentId: '40000000-0000-4000-8000-0000000000e1',
      accountId: '10000000-0000-4000-8000-000000000001',
    })
    const confirmed = await gateway.confirmInstitutionEnrollment({
      enrollmentId: '40000000-0000-4000-8000-0000000000e1',
      accountId: '10000000-0000-4000-8000-000000000001',
      planSource: 'pagamento',
      planSku: 'plano-familia-codigo',
      offerSlug: 'plano-familia-codigo-mensal',
      leadId: '60000000-0000-4000-8000-000000000001',
    })
    // Revisão do lote 14: 15 s por inscrição (elas são confirmadas em paralelo, e o status do
    // mini checkout cabe nos 45 s da rota member-commerce da borda).
    expect(INSTITUTION_CONFIRM_TIMEOUT_MS).toBe(15_000)
    // Rede fora não lança: vira 502 (o afterGrant trata como falha passageira).
    expect(confirmed.status).toBe(502)
    expect(captured.map((r) => new URL(r.url).pathname)).toEqual([
      '/institutions/internal/codes/lookup',
      '/institutions/internal/enrollments/check',
      '/institutions/internal/enrollments/confirm',
    ])
    for (const request of captured) {
      expect(request.method).toBe('POST')
      expect(request.headers.get('x-consumer-id')).toBe('funnel')
      const body = await request.text()
      expect(
        verifyHmacSignature({
          secret: SECRET,
          body: canonicalHmacMessage({ method: 'POST', path: new URL(request.url).pathname, body }),
          signatureHeader: request.headers.get('x-signature') ?? '',
          nowSeconds: Math.floor(Date.now() / 1000),
          toleranceSeconds: 300,
        }).valid,
      ).toBe(true)
    }
  })
})

describe('lote 15: a elegibilidade ao código e o cancelamento da troca (HMAC funnel)', () => {
  test('POST assinado no pathname, com o corpo do contrato; prazos de 5 s e 35 s; rede vira status', async () => {
    const captured: Request[] = []
    const fetchImpl: typeof fetch = Object.assign(
      async (input: string | URL | Request, init?: RequestInit) => {
        const request = new Request(input, init)
        captured.push(request)
        if (request.url.endsWith('/cancel')) throw new Error('rede fora')
        return Response.json({ eligible: true, institutions: [], enrollments: [] })
      },
      { preconnect: () => {} },
    )
    const gateway = createGatewayClient({
      baseUrl: 'https://gateway.example',
      consumerId: 'funnel',
      hmacSecret: SECRET,
      fetchImpl,
    })
    const eligibility = await gateway.getCodePlanEligibility('10000000-0000-4000-8000-000000000001')
    expect(eligibility.status).toBe(200)
    const canceled = await gateway.cancelSubscriptionForPlanChange(
      '50000000-0000-4000-8000-0000000000a1',
      {
        accountId: '10000000-0000-4000-8000-000000000001',
        planChangeId: '60000000-0000-4000-8000-000000000001',
      },
    )
    // Rede fora não lança: vira 502 (o ciclo da troca repete).
    expect(canceled.status).toBe(502)
    expect(CODE_PLAN_ELIGIBILITY_TIMEOUT_MS).toBe(5_000)
    expect(PLAN_CHANGE_CANCEL_TIMEOUT_MS).toBe(35_000)
    expect(PLAN_CHANGE_CANCEL_REQUEST_TIMEOUT_MS).toBe(12_000)
    expect(captured.map((r) => new URL(r.url).pathname)).toEqual([
      '/institutions/internal/families/code-plan-eligibility',
      '/subscriptions/50000000-0000-4000-8000-0000000000a1/cancel',
    ])
    const bodies: unknown[] = []
    for (const request of captured) {
      expect(request.method).toBe('POST')
      expect(request.headers.get('x-consumer-id')).toBe('funnel')
      const body = await request.text()
      bodies.push(JSON.parse(body))
      expect(
        verifyHmacSignature({
          secret: SECRET,
          body: canonicalHmacMessage({ method: 'POST', path: new URL(request.url).pathname, body }),
          signatureHeader: request.headers.get('x-signature') ?? '',
          nowSeconds: Math.floor(Date.now() / 1000),
          toleranceSeconds: 300,
        }).valid,
      ).toBe(true)
    }
    expect(bodies).toEqual([
      { accountId: '10000000-0000-4000-8000-000000000001' },
      {
        origin: 'PLAN_CHANGE',
        accountId: '10000000-0000-4000-8000-000000000001',
        planChangeId: '60000000-0000-4000-8000-000000000001',
      },
    ])
  })
})

describe('lote 15: o prazo curto do cancelar da troca dentro de uma requisição', () => {
  test('o prazo pedido pela chamada vale: gateway pendurado vira 504 nele, sem lançar', async () => {
    const fetchImpl: typeof fetch = Object.assign(
      (_input: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
        }),
      { preconnect: () => {} },
    )
    const gateway = createGatewayClient({
      baseUrl: 'https://gateway.example',
      consumerId: 'funnel',
      hmacSecret: SECRET,
      fetchImpl,
    })
    const started = Date.now()
    const result = await gateway.cancelSubscriptionForPlanChange(
      '50000000-0000-4000-8000-0000000000a1',
      {
        accountId: '10000000-0000-4000-8000-000000000001',
        planChangeId: '60000000-0000-4000-8000-000000000001',
      },
      { timeoutMs: 30 },
    )
    expect(result.status).toBe(504)
    expect(Date.now() - started).toBeLessThan(5_000)
  })
})
