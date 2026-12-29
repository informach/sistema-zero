import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { GrantEntitlementService } from '../../src/application/grant-entitlement/grant-entitlement.service'
import { FakeCatalogGateway, InMemoryEntitlementRepository, silentLogger } from '../fakes/in-memory'
import { buildApp, offerWithCourse, offerWithMural, signedWebhookHeaders } from '../helpers'

// Lote 15 (Conta e Planos): a renovação antecipada dos 6 meses do plano pelo código. Com
// `stackOnActiveSameOffer`, o período novo começa no FIM do atual da mesma oferta (nenhum dia
// pago se perde, regra 7); nunca ancora numa assinatura; sem ele, tudo como antes.
// Contrato em docs/familias-e-escolas/contratos/lote-15-planos.md (seção 8.4, item 3).
const USER = '11111111-1111-4111-8111-111111111111'
const C6 = 'plano-familia-codigo-6-meses'
const SIX_MONTHS = { mode: 'fixed', durationValue: 6, durationUnit: 'months' } as const
const T = (iso: string) => new Date(iso)

function setup() {
  const catalog = new FakeCatalogGateway()
  const entitlements = new InMemoryEntitlementRepository()
  const grant = new GrantEntitlementService({
    catalog,
    entitlements,
    graceDays: 3,
    newId: () => randomUUID(),
    logger: silentLogger,
  })
  return { catalog, entitlements, grant }
}

async function expiriesOf(
  entitlements: InMemoryEntitlementRepository,
  paymentId: string,
): Promise<string[]> {
  return (await entitlements.listByUserId(USER))
    .filter((e) => e.toSnapshot().sourceId === paymentId)
    .map((e) => e.expiresAt?.toISOString() ?? 'null')
}

describe('período que começa no fim do atual (stackOnActiveSameOffer)', () => {
  test('renovar os 6 meses antes de vencer ancora no fim do período atual', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set(C6, offerWithCourse(C6, 'plano-familia'))
    await grant.execute({
      userId: USER,
      offerRef: C6,
      paymentId: 'pix-1',
      grantedAt: T('2026-09-03T15:00:00Z'),
      accessPolicy: SIX_MONTHS,
    })
    expect(await expiriesOf(entitlements, 'pix-1')).toEqual(['2027-03-03T15:00:00.000Z'])

    // Nos últimos 30 dias: a renovação começa em 3/3, não em 10/2.
    const result = await grant.execute({
      userId: USER,
      offerRef: C6,
      paymentId: 'pix-2',
      grantedAt: T('2027-02-10T12:00:00Z'),
      accessPolicy: SIX_MONTHS,
      stackOnActiveSameOffer: true,
    })
    expect(result).toEqual({ offerFound: true, granted: 1, itemsResolved: 1 })
    const renewed = (await entitlements.listByUserId(USER)).find(
      (e) => e.toSnapshot().sourceId === 'pix-2',
    )
    expect(renewed?.expiresAt?.toISOString()).toBe('2027-09-03T15:00:00.000Z')
    expect(renewed?.toSnapshot().snapshot.accessStartsAt).toBe('2027-03-03T15:00:00.000Z')
    // O acesso já vale desde a compra (as duas matrículas se sobrepõem até 3/3).
    expect(renewed?.toSnapshot().grantedAt.toISOString()).toBe('2027-02-10T12:00:00.000Z')
    // O período antigo continua intacto.
    expect(await expiriesOf(entitlements, 'pix-1')).toEqual(['2027-03-03T15:00:00.000Z'])
  })

  test('sem o pedido, a compra conta da hora do pagamento, como antes', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set(C6, offerWithCourse(C6, 'plano-familia'))
    await grant.execute({
      userId: USER,
      offerRef: C6,
      paymentId: 'pix-1',
      grantedAt: T('2026-09-03T15:00:00Z'),
      accessPolicy: SIX_MONTHS,
    })
    await grant.execute({
      userId: USER,
      offerRef: C6,
      paymentId: 'pix-2',
      grantedAt: T('2027-02-10T12:00:00Z'),
      accessPolicy: SIX_MONTHS,
    })
    const renewed = (await entitlements.listByUserId(USER)).find(
      (e) => e.toSnapshot().sourceId === 'pix-2',
    )
    expect(renewed?.expiresAt?.toISOString()).toBe('2027-08-10T12:00:00.000Z')
    expect(renewed?.toSnapshot().snapshot.accessStartsAt).toBeUndefined()
  })

  test('todos os itens da compra ancoram no mesmo fim (a âncora é calculada uma vez)', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set(C6, offerWithMural(C6, 'plano-familia'))
    await grant.execute({
      userId: USER,
      offerRef: C6,
      paymentId: 'pix-1',
      grantedAt: T('2026-09-03T15:00:00Z'),
      accessPolicy: SIX_MONTHS,
    })
    await grant.execute({
      userId: USER,
      offerRef: C6,
      paymentId: 'pix-2',
      grantedAt: T('2027-02-10T12:00:00Z'),
      accessPolicy: SIX_MONTHS,
      stackOnActiveSameOffer: true,
    })
    // Os dois itens da oferta (o curso e o Mural) terminam juntos; o visitante permanente do
    // Mural (prazo fixo com o Mural completo) segue vitalício.
    const renewal = (await expiriesOf(entitlements, 'pix-2')).sort()
    expect(renewal).toEqual(['2027-09-03T15:00:00.000Z', '2027-09-03T15:00:00.000Z', 'null'])
  })

  test('a reentrega do mesmo pagamento não empilha sobre si mesma', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set(C6, offerWithCourse(C6, 'plano-familia'))
    const first = {
      userId: USER,
      offerRef: C6,
      paymentId: 'pix-1',
      grantedAt: T('2026-09-03T15:00:00Z'),
      accessPolicy: SIX_MONTHS,
      stackOnActiveSameOffer: true,
    }
    await grant.execute(first)
    expect(await grant.execute(first)).toEqual({ offerFound: true, granted: 0, itemsResolved: 1 })
    expect(await expiriesOf(entitlements, 'pix-1')).toEqual(['2027-03-03T15:00:00.000Z'])
    // A âncora ignora as matrículas do próprio pagamento: a próxima compra empilha uma vez só.
    expect(
      (
        await entitlements.latestActiveFixedExpiry(USER, C6, T('2027-02-10T12:00:00Z'), 'pix-1')
      )?.toISOString() ?? null,
    ).toBeNull()
  })

  test('nunca ancora numa assinatura, numa matrícula vencida ou revogada, nem em outra oferta', async () => {
    const { catalog, entitlements, grant } = setup()
    const annual = 'comunidade-dos-criadores-anual'
    catalog.set(annual, offerWithCourse(annual, 'comunidade'))
    catalog.set(C6, offerWithCourse(C6, 'plano-familia'))
    // A assinatura anual no cartão (mesma oferta, validade longa) não é âncora da compra no Pix.
    await grant.execute({
      userId: USER,
      offerRef: annual,
      paymentId: 'card-1',
      grantedAt: T('2026-09-03T15:00:00Z'),
      subscription: { subscriptionId: 'sub-anual', intervalMonths: 12 },
      accessPolicy: { mode: 'billing_cycle', durationValue: null, durationUnit: null },
    })
    await grant.execute({
      userId: USER,
      offerRef: annual,
      paymentId: 'pix-anual',
      grantedAt: T('2027-02-10T12:00:00Z'),
      accessPolicy: { mode: 'fixed', durationValue: 12, durationUnit: 'months' },
      stackOnActiveSameOffer: true,
    })
    expect(await expiriesOf(entitlements, 'pix-anual')).toEqual(['2027-08-10T12:00:00.000Z'])

    // Os 6 meses que já venceram: a compra nova conta da hora do pagamento.
    await grant.execute({
      userId: USER,
      offerRef: C6,
      paymentId: 'pix-velho',
      grantedAt: T('2026-01-01T12:00:00Z'),
      accessPolicy: SIX_MONTHS,
    })
    await grant.execute({
      userId: USER,
      offerRef: C6,
      paymentId: 'pix-depois',
      grantedAt: T('2026-08-01T12:00:00Z'),
      accessPolicy: SIX_MONTHS,
      stackOnActiveSameOffer: true,
    })
    expect(await expiriesOf(entitlements, 'pix-depois')).toEqual(['2027-02-01T12:00:00.000Z'])

    // Revogada (estorno) não segura o período: a próxima compra conta da hora dela.
    const revoked = (await entitlements.listByUserId(USER)).find(
      (e) => e.toSnapshot().sourceId === 'pix-depois',
    )
    if (!revoked) throw new Error('seed')
    revoked.revoke(T('2026-09-01T12:00:00Z'))
    expect(await entitlements.update(revoked)).toBe(true)
    await grant.execute({
      userId: USER,
      offerRef: C6,
      paymentId: 'pix-apos-estorno',
      grantedAt: T('2026-10-01T12:00:00Z'),
      accessPolicy: SIX_MONTHS,
      stackOnActiveSameOffer: true,
    })
    expect(await expiriesOf(entitlements, 'pix-apos-estorno')).toEqual(['2027-04-01T12:00:00.000Z'])
  })

  test('assinatura e vitalícia ignoram o pedido (só o prazo fixo empilha)', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set('vitalicia', offerWithCourse('vitalicia', 'curso'))
    await grant.execute({
      userId: USER,
      offerRef: 'vitalicia',
      paymentId: 'pay-vitalicia',
      grantedAt: T('2026-09-03T15:00:00Z'),
      stackOnActiveSameOffer: true,
    })
    const lifetime = (await entitlements.listByUserId(USER))[0]
    expect(lifetime?.expiresAt).toEqual(T('2027-03-03T15:00:00Z'))
    expect(lifetime?.toSnapshot().snapshot.accessStartsAt).toBeUndefined()
  })
})

describe('a rota de grant repassa o pedido (o Elysia descartaria o campo sem o DTO)', () => {
  test('POST /members/webhooks/grant com stackOnActiveSameOffer ancora no fim do atual', async () => {
    const { app, catalog, entitlements } = buildApp()
    catalog.set(C6, offerWithCourse(C6, 'plano-familia'))
    const call = async (body: string, deliveryId: string) =>
      app.handle(
        new Request('http://localhost/members/webhooks/grant', {
          method: 'POST',
          headers: signedWebhookHeaders('/members/webhooks/grant', body, deliveryId),
          body,
        }),
      )
    const first = JSON.stringify({
      userId: USER,
      offerRef: C6,
      paymentId: 'pix-1',
      paidAt: '2026-09-03T15:00:00Z',
      accessPolicy: SIX_MONTHS,
    })
    expect((await call(first, 'd-pix-1')).status).toBe(200)
    const renewal = JSON.stringify({
      userId: USER,
      offerRef: C6,
      paymentId: 'pix-2',
      paidAt: '2027-02-10T12:00:00Z',
      accessPolicy: SIX_MONTHS,
      stackOnActiveSameOffer: true,
    })
    expect((await call(renewal, 'd-pix-2')).status).toBe(200)
    const renewed = (await entitlements.listByUserId(USER)).find(
      (e) => e.toSnapshot().sourceId === 'pix-2',
    )
    expect(renewed?.expiresAt?.toISOString()).toBe('2027-09-03T15:00:00.000Z')
    const invalid = JSON.stringify({
      userId: USER,
      offerRef: C6,
      paymentId: 'pix-3',
      accessPolicy: SIX_MONTHS,
      stackOnActiveSameOffer: 'sim',
    })
    expect((await call(invalid, 'd-pix-3')).status).toBe(400)
  })
})
