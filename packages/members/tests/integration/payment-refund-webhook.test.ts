/**
 * Decisão 5 (24/12/2026), fluxo antigo: `POST /members/webhooks/refund` (funil → gateway →
 * members). O estorno total revoga só o que o pagamento concedeu, grava a marca antes e a
 * concessão que chega depois dele não vale.
 */
import { describe, expect, test } from 'bun:test'
import { buildApp, offerWithCourse, signedWebhookHeaders } from '../helpers'

const USER = '11111111-1111-1111-1111-111111111111'
const NOW = new Date('2026-09-20T12:00:00.000Z')

type App = ReturnType<typeof buildApp>['app']

async function webhook(app: App, path: string, body: unknown, deliveryId: string) {
  const raw = JSON.stringify(body)
  return app.handle(
    new Request(`http://localhost/members/webhooks/${path}`, {
      method: 'POST',
      headers: signedWebhookHeaders(`/members/webhooks/${path}`, raw, deliveryId),
      body: raw,
    }),
  )
}

const statuses = async (entitlements: ReturnType<typeof buildApp>['entitlements']) =>
  (await entitlements.listByUserId(USER)).map((item) => {
    const snapshot = item.toSnapshot()
    return { source: snapshot.sourceId, status: snapshot.status, expiresAt: snapshot.expiresAt }
  })

describe('estorno total no fluxo antigo (decisão 5)', () => {
  test('sem assinatura válida não entra; corpo fora do contrato é 4xx e nada muda', async () => {
    const { app, catalog, entitlements } = buildApp({ now: NOW })
    catalog.set('curso-avulso', offerWithCourse('curso-avulso', 'curso-a'))
    expect(
      (
        await webhook(
          app,
          'grant',
          {
            userId: USER,
            offerRef: 'curso-avulso',
            paymentId: 'pay-1',
            paidAt: '2026-09-18T10:00:00Z',
          },
          'd-grant',
        )
      ).status,
    ).toBe(200)
    const unsigned = await app.handle(
      new Request('http://localhost/members/webhooks/refund', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-delivery-id': 'd-x' },
        body: JSON.stringify({ paymentId: 'pay-1' }),
      }),
    )
    expect(unsigned.status).toBe(401)
    // (Campo a mais não é recusado: o Elysia o descarta, como em todos os webhooks daqui.)
    for (const body of [
      { paymentId: '' },
      { paymentId: 'pay-1', period: { startsAt: 'ontem', endsAt: 'hoje' } },
      {
        paymentId: 'pay-1',
        subscriptionId: 'sub-1',
        period: { startsAt: '2026-10-01T00:00:00Z', endsAt: '2026-09-01T00:00:00Z' },
      },
    ]) {
      const res = await webhook(app, 'refund', body, `d-bad-${JSON.stringify(body).length}`)
      expect({ body, refused: res.status >= 400 && res.status < 500 }).toEqual({
        body,
        refused: true,
      })
    }
    expect((await statuses(entitlements)).every((item) => item.status === 'active')).toBe(true)
  })

  test('compra única: revoga as matrículas do pagamento, só elas, e repetir não muda nada', async () => {
    const { app, catalog, entitlements } = buildApp({ now: NOW })
    catalog.set('curso-avulso', offerWithCourse('curso-avulso', 'curso-a'))
    catalog.set('outro-curso', offerWithCourse('outro-curso', 'curso-b'))
    for (const [offerRef, paymentId] of [
      ['curso-avulso', 'pay-1'],
      ['outro-curso', 'pay-2'],
    ] as const)
      expect(
        (
          await webhook(
            app,
            'grant',
            { userId: USER, offerRef, paymentId, paidAt: '2026-09-18T10:00:00Z' },
            `d-grant-${paymentId}`,
          )
        ).status,
      ).toBe(200)

    const refunded = await webhook(app, 'refund', { paymentId: 'pay-1' }, 'd-refund-1')
    expect(refunded.status).toBe(200)
    expect(await refunded.json()).toMatchObject({ ok: true, outcome: 'revoked' })
    const after = await statuses(entitlements)
    expect(after.filter((item) => item.source === 'pay-1').map((item) => item.status)).toEqual([
      'revoked',
    ])
    expect(after.filter((item) => item.source === 'pay-2').map((item) => item.status)).toEqual([
      'active',
    ])

    // Outra entrega do mesmo estorno (o id da entrega é outro): nada mais muda.
    const again = await webhook(app, 'refund', { paymentId: 'pay-1' }, 'd-refund-1-b')
    expect(await again.json()).toMatchObject({ ok: true, outcome: 'unchanged' })
    // A mesma entrega repetida é deduplicada.
    expect(
      await (await webhook(app, 'refund', { paymentId: 'pay-1' }, 'd-refund-1')).json(),
    ).toEqual({
      ok: true,
      deduped: true,
    })
  })

  test('estorno ANTES da concessão: a concessão que chega depois não concede nada', async () => {
    const { app, catalog, entitlements } = buildApp({ now: NOW })
    catalog.set('curso-avulso', offerWithCourse('curso-avulso', 'curso-a'))
    const early = await webhook(app, 'refund', { paymentId: 'pay-late' }, 'd-refund-early')
    expect(await early.json()).toMatchObject({ ok: true, outcome: 'not_found' })

    const late = await webhook(
      app,
      'grant',
      {
        userId: USER,
        offerRef: 'curso-avulso',
        paymentId: 'pay-late',
        paidAt: '2026-09-18T10:00:00Z',
      },
      'd-grant-late',
    )
    expect(late.status).toBe(200)
    expect(await late.json()).toMatchObject({ ok: true, granted: 0, refunded: true })
    expect(await statuses(entitlements)).toEqual([])
  })

  test('assinatura: ciclo sem período conferido fica para conferência; com período, o último ciclo é revogado', async () => {
    const { app, catalog, entitlements } = buildApp({ now: NOW })
    catalog.set('assinatura', offerWithCourse('assinatura', 'curso-a'))
    const period = { startsAt: '2026-09-15T00:00:00.000Z', endsAt: '2026-10-15T00:00:00.000Z' }
    const granted = await webhook(
      app,
      'grant',
      {
        userId: USER,
        offerRef: 'assinatura',
        paymentId: 'pay-c1',
        paidAt: '2026-09-15T00:00:00Z',
        subscription: { subscriptionId: 'sub-1', intervalMonths: 1, billingPeriod: period },
        accessPolicy: { mode: 'billing_cycle', durationValue: null, durationUnit: null },
      },
      'd-grant-c1',
    )
    expect(granted.status).toBe(200)

    const unknown = await webhook(
      app,
      'refund',
      { paymentId: 'pay-c1', subscriptionId: 'sub-1', period: null },
      'd-refund-c1-a',
    )
    expect(await unknown.json()).toMatchObject({ ok: true, outcome: 'review' })
    expect((await statuses(entitlements)).every((item) => item.status === 'active')).toBe(true)

    const known = await webhook(
      app,
      'refund',
      { paymentId: 'pay-c1', subscriptionId: 'sub-1', period },
      'd-refund-c1-b',
    )
    expect(await known.json()).toMatchObject({ ok: true, outcome: 'revoked' })
    expect((await statuses(entitlements)).map((item) => item.status)).toEqual(['revoked'])
  })

  test('assinatura com ciclo pago depois do estornado: nada muda, conferência', async () => {
    const { app, catalog, entitlements } = buildApp({ now: NOW })
    catalog.set('assinatura', offerWithCourse('assinatura', 'curso-a'))
    const c1 = { startsAt: '2026-08-15T00:00:00.000Z', endsAt: '2026-09-15T00:00:00.000Z' }
    const c2 = { startsAt: '2026-09-15T00:00:00.000Z', endsAt: '2026-10-15T00:00:00.000Z' }
    for (const [paymentId, period] of [
      ['pay-c1', c1],
      ['pay-c2', c2],
    ] as const)
      await webhook(
        app,
        'grant',
        {
          userId: USER,
          offerRef: 'assinatura',
          paymentId,
          paidAt: period.startsAt,
          subscription: { subscriptionId: 'sub-1', intervalMonths: 1, billingPeriod: period },
          accessPolicy: { mode: 'billing_cycle', durationValue: null, durationUnit: null },
        },
        `d-grant-${paymentId}`,
      )
    const before = await statuses(entitlements)
    const res = await webhook(
      app,
      'refund',
      { paymentId: 'pay-c1', subscriptionId: 'sub-1', period: c1 },
      'd-refund-old',
    )
    expect(await res.json()).toMatchObject({ ok: true, outcome: 'review' })
    expect(await statuses(entitlements)).toEqual(before)
  })
})
