import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AccessCheckService } from '../../src/application/access-check/access-check.service'
import {
  computeSubscriptionExpiry,
  GrantEntitlementService,
} from '../../src/application/grant-entitlement/grant-entitlement.service'
import {
  MURAL_VISITOR_PRODUCT_ID,
  MURAL_VISITOR_REF,
} from '../../src/application/grant-manual-entitlement/grant-manual-entitlement.service'
import { RevokeEntitlementService } from '../../src/application/revoke-entitlement/revoke-entitlement.service'
import {
  ADULT_MURAL_FULL_REF,
  ADULT_MURAL_VISITOR_PRODUCT_ID,
  ADULT_MURAL_VISITOR_REF,
} from '../../src/domain/entitlement/mural-visitor'
import { computeFixedExpiry } from '../../src/domain/entitlement/purchase-expiry'
import { FakeCatalogGateway, InMemoryEntitlementRepository, silentLogger } from '../fakes/in-memory'
import { offerWithAllCourses, offerWithCourse, offerWithMural } from '../helpers'

const T = (s: string) => new Date(s)
const DESAFIO_30_DIAS = 'desafio-primeiro-jogo-30-dias'
const MURAL_FULL_REF = 'mural-dos-criadores'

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

describe('GrantEntitlementService', () => {
  test('renovação paga atrasada respeita período original e não acrescenta mês a partir do pagamento', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set('offer-sub', offerWithCourse('offer-sub', 'curso-demo'))
    await grant.execute({
      userId: 'u1',
      offerRef: 'offer-sub',
      paymentId: 'qa-late',
      grantedAt: T('2026-11-02T12:00:00Z'),
      subscription: {
        subscriptionId: 'sub1',
        intervalMonths: 1,
        billingPeriod: { startsAt: '2026-09-16T12:00:00.000Z', endsAt: '2026-10-16T12:00:00.000Z' },
      },
    })
    const list = await entitlements.listByUserId('u1')
    expect(list[0]?.expiresAt?.toISOString()).toBe('2026-10-19T12:00:00.000Z')
    expect(await entitlements.listActiveByUser('u1', T('2026-11-02T12:00:00Z'))).toHaveLength(0)
  })
  test('período antigo não reduz acesso mais recente já conquistado', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set('offer-sub', offerWithCourse('offer-sub', 'curso-demo'))
    await grant.execute({
      userId: 'u1',
      offerRef: 'offer-sub',
      paymentId: 'qa-current',
      grantedAt: T('2026-10-16T12:00:00Z'),
      subscription: { subscriptionId: 'sub1', intervalMonths: 1 },
    })
    await grant.execute({
      userId: 'u1',
      offerRef: 'offer-sub',
      paymentId: 'qa-late',
      grantedAt: T('2026-11-02T12:00:00Z'),
      subscription: {
        subscriptionId: 'sub1',
        intervalMonths: 1,
        billingPeriod: { startsAt: '2026-09-16T12:00:00.000Z', endsAt: '2026-10-16T12:00:00.000Z' },
      },
    })
    expect((await entitlements.listByUserId('u1'))[0]?.expiresAt?.toISOString()).toBe(
      '2026-11-19T12:00:00.000Z',
    )
  })
  test('período incoerente com o contrato é recusado antes de conceder qualquer item', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set('offer-sub', offerWithMural('offer-sub', 'curso-demo'))
    await expect(
      grant.execute({
        userId: 'u1',
        offerRef: 'offer-sub',
        paymentId: 'qa-bad',
        grantedAt: T('2026-11-02T12:00:00Z'),
        subscription: {
          subscriptionId: 'sub1',
          intervalMonths: 1,
          billingPeriod: {
            startsAt: '2026-09-16T12:00:00.000Z',
            endsAt: '2026-12-16T12:00:00.000Z',
          },
        },
      }),
    ).rejects.toThrow('incoerente')
    expect(await entitlements.listByUserId('u1')).toHaveLength(0)
  })
  test('assinatura com Mural concede visitante permanente uma vez, preservado no cancelamento', async () => {
    const { catalog, entitlements, grant } = setup()
    const offerSlug = 'comunidade-dos-criadores-mensal'
    catalog.set(offerSlug, offerWithMural(offerSlug, 'desafio-primeiro-jogo'))
    const first = {
      userId: 'u1',
      offerRef: offerSlug,
      paymentId: 'pay1',
      grantedAt: T('2026-06-01T00:00:00Z'),
      subscription: { subscriptionId: 'sub1', intervalMonths: 1 },
      accessPolicy: { mode: 'billing_cycle', durationValue: null, durationUnit: null } as const,
    }

    expect(await grant.execute(first)).toEqual({ offerFound: true, granted: 3, itemsResolved: 2 })
    const visitor = (await entitlements.listByUserId('u1')).find(
      (e) => e.toSnapshot().productId === MURAL_VISITOR_PRODUCT_ID,
    )
    expect(visitor?.toSnapshot()).toMatchObject({
      sourceKind: 'payment',
      sourceId: 'pay1',
      subscriptionId: null,
      idempotencyKey: `subscription-visitor:sub1:${MURAL_VISITOR_PRODUCT_ID}`,
    })
    expect(visitor?.expiresAt).toBeNull()
    expect(visitor?.snapshot.accessPolicy).toEqual({
      mode: 'lifetime',
      durationValue: null,
      durationUnit: null,
    })

    const second = { ...first, paymentId: 'pay2', grantedAt: T('2026-07-01T00:00:00Z') }
    expect((await grant.execute(second)).granted).toBe(2)
    expect((await grant.execute(second)).granted).toBe(0)
    expect(entitlements.byId.size).toBe(3)
    expect(
      (await entitlements.listByUserId('u1')).filter((e) => e.subscriptionId === 'sub1'),
    ).toHaveLength(2)

    const revoke = new RevokeEntitlementService({
      entitlements,
      clock: () => T('2026-07-10T00:00:00Z'),
      logger: silentLogger,
    })
    expect((await revoke.cancel('sub1')).affected).toBe(2)
    const active = await entitlements.listActiveByUser('u1', T('2026-07-10T00:00:00Z'))
    expect(active.map((e) => e.courseRef)).toEqual([MURAL_VISITOR_REF])
    const access = new AccessCheckService(entitlements, () => T('2026-07-10T00:00:00Z'))
    expect((await access.execute('u1', ['desafio-primeiro-jogo'])).communities).toEqual([
      MURAL_VISITOR_REF,
    ])
  })

  test('expiração natural da assinatura mantém visitante; oferta sem Mural não o concede', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set(
      'comunidade-dos-criadores-anual',
      offerWithMural('comunidade-dos-criadores-anual', 'desafio-primeiro-jogo'),
    )
    catalog.set('assinatura-sem-mural', offerWithCourse('assinatura-sem-mural', 'curso-demo'))
    const at = T('2026-06-01T00:00:00Z')
    await grant.execute({
      userId: 'u1',
      offerRef: 'comunidade-dos-criadores-anual',
      paymentId: 'pay1',
      grantedAt: at,
      subscription: { subscriptionId: 'sub1', intervalMonths: 12 },
    })
    await grant.execute({
      userId: 'u2',
      offerRef: 'assinatura-sem-mural',
      paymentId: 'pay2',
      grantedAt: at,
      subscription: { subscriptionId: 'sub2', intervalMonths: 1 },
    })
    const revoke = new RevokeEntitlementService({
      entitlements,
      clock: () => T('2027-07-01'),
      logger: silentLogger,
    })
    expect((await revoke.expire('sub1')).affected).toBe(2)
    expect(
      (await entitlements.listActiveByUser('u1', T('2027-07-01'))).map((e) => e.courseRef),
    ).toEqual([MURAL_VISITOR_REF])
    expect(
      (await entitlements.listByUserId('u2')).some((e) => e.courseRef === MURAL_VISITOR_REF),
    ).toBe(false)
  })

  test('reentrega de assinatura completa o visitante após falha parcial', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set(
      'comunidade-dos-criadores-mensal',
      offerWithMural('comunidade-dos-criadores-mensal', 'desafio-primeiro-jogo'),
    )
    const originalSave = entitlements.save.bind(entitlements)
    let failVisitorOnce = true
    entitlements.save = async (entitlement) => {
      if (entitlement.toSnapshot().productId === MURAL_VISITOR_PRODUCT_ID && failVisitorOnce) {
        failVisitorOnce = false
        throw new Error('falha transitória')
      }
      return originalSave(entitlement)
    }
    const cmd = {
      userId: 'u1',
      offerRef: 'comunidade-dos-criadores-mensal',
      paymentId: 'pay1',
      grantedAt: T('2026-06-01T00:00:00Z'),
      subscription: { subscriptionId: 'sub1', intervalMonths: 1 },
    }
    await expect(grant.execute(cmd)).rejects.toThrow('falha transitória')
    expect(entitlements.byId.size).toBe(2)
    expect((await grant.execute(cmd)).granted).toBe(1)
    expect(entitlements.byId.size).toBe(3)
  })

  test('Desafio de 30 dias mantém Mural visitante após o vencimento do acesso pleno', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set(DESAFIO_30_DIAS, offerWithMural(DESAFIO_30_DIAS, 'desafio-primeiro-jogo'))
    const grantedAt = T('2026-09-16T15:00:00Z')
    const cmd = {
      userId: 'u1',
      offerRef: DESAFIO_30_DIAS,
      paymentId: 'pay1',
      grantedAt,
      accessPolicy: { mode: 'fixed', durationValue: 30, durationUnit: 'days' } as const,
    }
    const result = await grant.execute(cmd)
    expect(result).toEqual({ offerFound: true, granted: 3, itemsResolved: 2 })

    const all = await entitlements.listByUserId('u1')
    expect(all).toHaveLength(3)
    const visitor = all.find((e) => e.toSnapshot().productId === MURAL_VISITOR_PRODUCT_ID)
    expect(visitor?.toSnapshot().sourceKind).toBe('payment')
    expect(visitor?.toSnapshot().sourceId).toBe('pay1')
    expect(visitor?.expiresAt).toBeNull()
    expect(visitor?.snapshot.accessPolicy).toEqual({
      mode: 'lifetime',
      durationValue: null,
      durationUnit: null,
    })
    expect(visitor?.snapshot.offerSlug).toBe(DESAFIO_30_DIAS)
    expect(
      all
        .filter((e) => e.toSnapshot().productId !== MURAL_VISITOR_PRODUCT_ID)
        .map((e) => e.expiresAt?.toISOString()),
    ).toEqual(['2026-10-16T15:00:00.000Z', '2026-10-16T15:00:00.000Z'])

    let now = T('2026-10-16T14:59:59Z')
    const access = new AccessCheckService(entitlements, () => now)
    expect((await access.execute('u1', ['desafio-primeiro-jogo'])).communities).toEqual(
      expect.arrayContaining([MURAL_FULL_REF, MURAL_VISITOR_REF]),
    )
    now = T('2026-10-16T15:00:00Z')
    expect(await access.execute('u1', ['desafio-primeiro-jogo'])).toMatchObject({
      grants: [],
      communities: [MURAL_VISITOR_REF],
    })
    expect(await grant.execute(cmd)).toEqual({ offerFound: true, granted: 0, itemsResolved: 2 })
    expect(entitlements.byId.size).toBe(3)
  })

  test('Desafio adulto de 30 dias deixa a visita permanente ao Mural ADULTO, nunca ao Kids', async () => {
    const { catalog, entitlements, grant } = setup()
    const offerSlug = 'desafio-primeiro-jogo-adulto-30-dias'
    const offer = offerWithCourse(offerSlug, 'desafio-primeiro-jogo-adulto')
    offer.items.push({
      productId: randomUUID(),
      sku: 'adult-mural-dos-criadores',
      name: 'Mural dos Criadores (adultos)',
      kind: 'community',
      isPrimary: false,
      fulfillment: { accessType: 'community', courseRef: ADULT_MURAL_FULL_REF },
    })
    catalog.set(offerSlug, offer)
    const cmd = {
      userId: 'u-adulto',
      offerRef: offerSlug,
      paymentId: 'pay-adulto',
      grantedAt: T('2026-10-21T12:00:00Z'),
      accessPolicy: { mode: 'fixed', durationValue: 30, durationUnit: 'days' } as const,
    }
    expect(await grant.execute(cmd)).toEqual({ offerFound: true, granted: 3, itemsResolved: 2 })

    const all = await entitlements.listByUserId('u-adulto')
    const visitor = all.find((e) => e.toSnapshot().productId === ADULT_MURAL_VISITOR_PRODUCT_ID)
    expect(visitor?.courseRef).toBe(ADULT_MURAL_VISITOR_REF)
    expect(visitor?.expiresAt).toBeNull()
    expect(visitor?.toSnapshot().idempotencyKey).toBe(
      `payment:pay-adulto:${ADULT_MURAL_VISITOR_PRODUCT_ID}`,
    )
    expect(all.some((e) => e.toSnapshot().productId === MURAL_VISITOR_PRODUCT_ID)).toBe(false)

    const access = new AccessCheckService(entitlements, () => T('2026-11-21T12:00:00Z'))
    expect(await access.execute('u-adulto', ['desafio-primeiro-jogo-adulto'])).toMatchObject({
      grants: [],
      communities: [ADULT_MURAL_VISITOR_REF],
    })
    expect(await grant.execute(cmd)).toEqual({ offerFound: true, granted: 0, itemsResolved: 2 })
  })

  test('a visita é a do Mural que a oferta inclui (o público vem do item, não do nome da oferta)', async () => {
    const { catalog, entitlements, grant } = setup()
    const offerSlug = 'desafio-primeiro-jogo-adulto-30-dias'
    catalog.set(offerSlug, offerWithMural(offerSlug, 'desafio-primeiro-jogo-adulto'))
    await grant.execute({
      userId: 'u-misto',
      offerRef: offerSlug,
      paymentId: 'pay-misto',
      grantedAt: T('2026-10-21T12:00:00Z'),
      accessPolicy: { mode: 'fixed', durationValue: 30, durationUnit: 'days' } as const,
    })
    const ids = (await entitlements.listByUserId('u-misto')).map((e) => e.toSnapshot().productId)
    expect(ids).toContain(MURAL_VISITOR_PRODUCT_ID)
    expect(ids).not.toContain(ADULT_MURAL_VISITOR_PRODUCT_ID)
  })

  // Regra geral (15/11/2026, no lugar do mapa fixo do Desafio): prazo fixo + Mural completo = visita
  // permanente, em qualquer oferta e qualquer duração. Sem prazo fixo gravado ou sem Mural, não.
  test('o visitante permanente segue a regra geral: prazo fixo com o Mural completo', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set(
      'desafio-primeiro-jogo',
      offerWithMural('desafio-primeiro-jogo', 'desafio-primeiro-jogo'),
    )
    catalog.set('outra-oferta', offerWithMural('outra-oferta', 'desafio-primeiro-jogo'))
    catalog.set(DESAFIO_30_DIAS, offerWithCourse(DESAFIO_30_DIAS, 'desafio-primeiro-jogo'))
    const fixed = { mode: 'fixed', durationValue: 30, durationUnit: 'days' } as const
    const at = T('2026-09-16T15:00:00Z')

    await grant.execute({
      userId: 'legacy',
      offerRef: 'desafio-primeiro-jogo',
      paymentId: 'p1',
      grantedAt: at,
    })
    await grant.execute({
      userId: 'other',
      offerRef: 'outra-oferta',
      paymentId: 'p2',
      grantedAt: at,
      accessPolicy: fixed,
    })
    await grant.execute({
      userId: 'no-mural',
      offerRef: DESAFIO_30_DIAS,
      paymentId: 'p3',
      grantedAt: at,
      accessPolicy: fixed,
    })
    catalog.set(DESAFIO_30_DIAS, offerWithMural(DESAFIO_30_DIAS, 'desafio-primeiro-jogo'))
    await grant.execute({
      userId: 'legacy-event',
      offerRef: DESAFIO_30_DIAS,
      paymentId: 'p4',
      grantedAt: at,
    })
    await grant.execute({
      userId: 'wrong-duration',
      offerRef: DESAFIO_30_DIAS,
      paymentId: 'p5',
      grantedAt: at,
      accessPolicy: { mode: 'fixed', durationValue: 31, durationUnit: 'days' },
    })
    const temVisita = async (userId: string) =>
      (await entitlements.listByUserId(userId)).some(
        (e) => e.toSnapshot().productId === MURAL_VISITOR_PRODUCT_ID,
      )
    for (const userId of ['legacy', 'no-mural', 'legacy-event'])
      expect({ userId, visita: await temVisita(userId) }).toEqual({ userId, visita: false })
    for (const userId of ['other', 'wrong-duration'])
      expect({ userId, visita: await temVisita(userId) }).toEqual({ userId, visita: true })
  })

  test('reentrega completa o visitante quando o primeiro grant falha depois dos itens da oferta', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set(DESAFIO_30_DIAS, offerWithMural(DESAFIO_30_DIAS, 'desafio-primeiro-jogo'))
    const originalSave = entitlements.save.bind(entitlements)
    let failVisitorOnce = true
    entitlements.save = async (entitlement) => {
      if (entitlement.toSnapshot().productId === MURAL_VISITOR_PRODUCT_ID && failVisitorOnce) {
        failVisitorOnce = false
        throw new Error('falha transitória')
      }
      return originalSave(entitlement)
    }
    const cmd = {
      userId: 'u1',
      offerRef: DESAFIO_30_DIAS,
      paymentId: 'pay1',
      grantedAt: T('2026-09-16T15:00:00Z'),
      accessPolicy: { mode: 'fixed', durationValue: 30, durationUnit: 'days' } as const,
    }
    await expect(grant.execute(cmd)).rejects.toThrow('falha transitória')
    expect(entitlements.byId.size).toBe(2)
    expect((await grant.execute(cmd)).granted).toBe(1)
    expect(entitlements.byId.size).toBe(3)
  })

  test('curso avulso e assinatura vencem independentemente, inclusive em ano bissexto', async () => {
    const { catalog, entitlements, grant } = setup()
    const policy = { mode: 'fixed', durationValue: 6, durationUnit: 'months' } as const
    catalog.set('curso', { ...offerWithCourse('curso', 'pistas'), accessPolicy: policy })
    catalog.set('assinatura', offerWithAllCourses('assinatura'))
    for (const userId of ['nova', 'anterior']) {
      const cmd = {
        userId,
        offerRef: 'curso',
        paymentId: `curso-${userId}`,
        grantedAt: T('2027-08-31T15:00:00Z'),
        accessPolicy:
          userId === 'nova'
            ? policy
            : ({ mode: 'lifetime', durationValue: null, durationUnit: null } as const),
      }
      await grant.execute(cmd)
      expect((await grant.execute(cmd)).granted).toBe(0)
      const [course] = await entitlements.listByUserId(userId)
      expect(course?.expiresAt?.toISOString()).toBe('2028-02-29T15:00:00.000Z')
      expect(course?.snapshot.accessPolicy).toEqual(cmd.accessPolicy)
      await grant.execute({
        userId,
        offerRef: 'assinatura',
        paymentId: `assinatura-${userId}`,
        grantedAt: T('2027-10-01'),
        subscription: { subscriptionId: `s-${userId}`, intervalMonths: userId === 'nova' ? 1 : 12 },
      })
      const read = (at: string) =>
        new AccessCheckService(entitlements, () => T(at)).execute(userId, ['pistas'])
      expect(await read('2027-10-02')).toMatchObject({ grants: ['pistas'], hasMaster: true })
      expect(await read('2028-02-29T14:59:59Z')).toMatchObject({
        grants: ['pistas'],
        hasMaster: userId === 'anterior',
      })
      expect(await read('2028-02-29T15:00:00Z')).toMatchObject({
        grants: [],
        hasMaster: userId === 'anterior',
      })
      expect(await read('2029-01-01')).toMatchObject({ grants: [], hasMaster: false })
    }
  })

  test('contrato legado sem política nova conserva a evidência original', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set('offer-x', offerWithCourse('offer-x', 'curso-demo'))
    const result = await grant.execute({
      userId: 'u1',
      offerRef: 'offer-x',
      paymentId: 'pay1',
      grantedAt: T('2026-06-01'),
    })
    expect(result.granted).toBe(1)
    const list = await entitlements.listActiveByUser('u1', T('2026-11-30'))
    expect(list).toHaveLength(1)
    expect(list[0]?.expiresAt).toEqual(T('2026-12-01'))
    expect(await entitlements.listActiveByUser('u1', T('2026-12-01'))).toHaveLength(0)
    expect(list[0]?.courseRef).toBe('curso-demo')
    expect(list[0]?.snapshot.accessPolicy).toEqual({
      mode: 'lifetime',
      durationValue: null,
      durationUnit: null,
    })
  })

  test('prazo fixo de 30 dias preserva o instante UTC e não recebe carência', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set('offer-30-dias', offerWithCourse('offer-30-dias', 'curso-demo'))
    await grant.execute({
      userId: 'u1',
      offerRef: 'offer-30-dias',
      paymentId: 'pay1',
      grantedAt: T('2026-09-16T15:00:00Z'),
      accessPolicy: { mode: 'fixed', durationValue: 30, durationUnit: 'days' },
    })
    const replay = await grant.execute({
      userId: 'u1',
      offerRef: 'offer-30-dias',
      paymentId: 'pay1',
      grantedAt: T('2026-09-20T15:00:00Z'),
      accessPolicy: { mode: 'fixed', durationValue: 30, durationUnit: 'days' },
    })

    const [entitlement] = await entitlements.listActiveByUser('u1', T('2026-10-01T00:00:00Z'))
    expect(replay.granted).toBe(0)
    expect(entitlements.byId.size).toBe(1)
    expect(entitlement?.expiresAt?.toISOString()).toBe('2026-10-16T15:00:00.000Z')
    expect(entitlement?.snapshot.accessPolicy).toEqual({
      mode: 'fixed',
      durationValue: 30,
      durationUnit: 'days',
    })
  })

  test('dias fixos atravessam mudança sazonal sem alterar as 24 horas UTC', () => {
    const start = T('2026-10-17T15:00:00Z')
    const end = computeFixedExpiry(start, 30, 'days')
    expect(end.getTime() - start.getTime()).toBe(30 * 86_400_000)
  })

  test('mês fixo limita 31 de janeiro ao fim de fevereiro', () => {
    expect(computeFixedExpiry(T('2027-01-31T15:00:00Z'), 1, 'months').toISOString()).toBe(
      '2027-02-28T15:00:00.000Z',
    )
  })

  test('idempotente: mesmo pagamento duas vezes → 1 matrícula', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set('offer-x', offerWithCourse('offer-x', 'curso-demo'))
    const cmd = { userId: 'u1', offerRef: 'offer-x', paymentId: 'pay1', grantedAt: T('2026-06-01') }
    await grant.execute(cmd)
    const second = await grant.execute(cmd)
    expect(second.granted).toBe(0)
    expect(entitlements.byId.size).toBe(1)
  })

  test('compra anual legada: teto de seis meses, sem carência nem assinatura', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set('offer-anual', offerWithCourse('offer-anual', 'curso-demo'))
    const result = await grant.execute({
      userId: 'u1',
      offerRef: 'offer-anual',
      paymentId: 'pay1',
      grantedAt: T('2026-06-01T00:00:00Z'),
      accessPeriodMonths: 12,
    })
    expect(result.granted).toBe(1)
    const list = await entitlements.listActiveByUser('u1', T('2026-11-30'))
    expect(list).toHaveLength(1)
    expect(list[0]?.expiresAt?.getTime()).toBe(
      computeFixedExpiry(T('2026-06-01T00:00:00Z'), 6, 'months').getTime(),
    )
    // SEM assinatura sintética: revogação por subscriptionId nunca a alcança.
    expect(list[0]?.toSnapshot().subscriptionId).toBeNull()
    expect(list[0]?.snapshot.accessPolicy).toMatchObject({ durationValue: 12 })
    expect(await entitlements.listActiveByUser('u1', T('2026-12-01'))).toHaveLength(0)
  })

  test('compra por período é idempotente pelo pagamento; renovar = compra nova = linha nova', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set('offer-anual', offerWithCourse('offer-anual', 'curso-demo'))
    const cmd = {
      userId: 'u1',
      offerRef: 'offer-anual',
      paymentId: 'pay1',
      grantedAt: T('2026-06-01T00:00:00Z'),
      accessPeriodMonths: 12,
    }
    await grant.execute(cmd)
    expect((await grant.execute(cmd)).granted).toBe(0) // replay do webhook
    expect(entitlements.byId.size).toBe(1)

    // Renovação manual (nova compra, paymentId novo) → nova matrícula; o acesso
    // efetivo é o mais forte entre as duas (validade mais distante).
    await grant.execute({ ...cmd, paymentId: 'pay2', grantedAt: T('2027-05-20T00:00:00Z') })
    expect(entitlements.byId.size).toBe(2)
    const list = await entitlements.listActiveByUser('u1', T('2027-06-10'))
    expect(list).toHaveLength(1)
    expect(list[0]?.expiresAt?.getTime()).toBe(
      computeFixedExpiry(T('2027-05-20T00:00:00Z'), 6, 'months').getTime(),
    )
  })

  test('subscription presente vence accessPeriodMonths (nunca chegam juntos do funil)', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set('offer-sub', offerWithCourse('offer-sub', 'curso-demo'))
    await grant.execute({
      userId: 'u1',
      offerRef: 'offer-sub',
      paymentId: 'pay1',
      grantedAt: T('2026-06-01T00:00:00Z'),
      subscription: { subscriptionId: 'sub1', intervalMonths: 1 },
      accessPeriodMonths: 12,
    })
    const [ent] = await entitlements.listActiveByUser('u1', T('2026-06-15'))
    // Validade do CICLO (1 mês), não do período — e ligada à assinatura.
    expect(ent?.expiresAt?.getTime()).toBe(
      computeSubscriptionExpiry(T('2026-06-01T00:00:00Z'), 1, 3).getTime(),
    )
    expect(ent?.toSnapshot().subscriptionId).toBe('sub1')
  })

  test('política explícita vence o campo legado', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set('offer-x', offerWithCourse('offer-x', 'curso-demo'))
    await grant.execute({
      userId: 'u1',
      offerRef: 'offer-x',
      paymentId: 'pay1',
      grantedAt: T('2026-09-16T15:00:00Z'),
      accessPeriodMonths: 12,
      accessPolicy: { mode: 'fixed', durationValue: 30, durationUnit: 'days' },
    })

    const [entitlement] = await entitlements.listActiveByUser('u1', T('2026-10-01T00:00:00Z'))
    expect(entitlement?.expiresAt?.toISOString()).toBe('2026-10-16T15:00:00.000Z')
  })

  test('política billing_cycle exige assinatura coerente antes de qualquer escrita', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set('offer-sub', offerWithCourse('offer-sub', 'curso-demo'))

    await expect(
      grant.execute({
        userId: 'u1',
        offerRef: 'offer-sub',
        paymentId: 'pay1',
        grantedAt: T('2026-09-16T15:00:00Z'),
        accessPolicy: { mode: 'billing_cycle', durationValue: null, durationUnit: null },
      }),
    ).rejects.toMatchObject({ code: 'PURCHASE_ACCESS_POLICY_INVALID' })
    expect(entitlements.byId.size).toBe(0)
  })

  test('uma compra de 30 dias não encurta os seis meses de outra compra', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set('offer-x', offerWithCourse('offer-x', 'curso-demo'))
    await grant.execute({
      userId: 'u1',
      offerRef: 'offer-x',
      paymentId: 'pay-lifetime',
      grantedAt: T('2026-09-01T15:00:00Z'),
      accessPolicy: { mode: 'lifetime', durationValue: null, durationUnit: null },
    })
    await grant.execute({
      userId: 'u1',
      offerRef: 'offer-x',
      paymentId: 'pay-fixed',
      grantedAt: T('2026-09-16T15:00:00Z'),
      accessPolicy: { mode: 'fixed', durationValue: 30, durationUnit: 'days' },
    })

    const activeAfterTemporaryExpiry = await entitlements.listActiveByUser(
      'u1',
      T('2027-01-01T00:00:00Z'),
    )
    expect(activeAfterTemporaryExpiry).toHaveLength(1)
    expect(activeAfterTemporaryExpiry[0]?.expiresAt).toEqual(T('2027-03-01T15:00:00Z'))
  })

  test('assinatura: expiresAt = grant + intervalo + carência; 2º ciclo estende', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set('offer-sub', offerWithCourse('offer-sub', 'curso-demo'))

    await grant.execute({
      userId: 'u1',
      offerRef: 'offer-sub',
      paymentId: 'pay1',
      grantedAt: T('2026-06-01T00:00:00Z'),
      subscription: { subscriptionId: 'sub1', intervalMonths: 1 },
    })
    const expected1 = computeSubscriptionExpiry(T('2026-06-01T00:00:00Z'), 1, 3)
    let list = await entitlements.listActiveByUser('u1', T('2026-06-15'))
    expect(list).toHaveLength(1)
    expect(list[0]?.expiresAt?.getTime()).toBe(expected1.getTime())

    await grant.execute({
      userId: 'u1',
      offerRef: 'offer-sub',
      paymentId: 'pay2',
      grantedAt: T('2026-07-01T00:00:00Z'),
      subscription: { subscriptionId: 'sub1', intervalMonths: 1 },
    })
    const expected2 = computeSubscriptionExpiry(T('2026-07-01T00:00:00Z'), 1, 3)
    list = await entitlements.listActiveByUser('u1', T('2026-07-15'))
    expect(list).toHaveLength(1)
    expect(list[0]?.expiresAt?.getTime()).toBe(expected2.getTime())
    expect(expected2.getTime()).toBeGreaterThan(expected1.getTime())
  })

  test('assinatura legada sem intervalo continua reprocessável', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set('offer-sub-legada', offerWithCourse('offer-sub-legada', 'curso-demo'))

    const result = await grant.execute({
      userId: 'u1',
      offerRef: 'offer-sub-legada',
      paymentId: 'pay1',
      grantedAt: T('2026-06-01T00:00:00Z'),
      subscription: { subscriptionId: 'sub-legada', intervalMonths: null },
    })

    expect(result.granted).toBe(1)
    const [entitlement] = await entitlements.listActiveByUser('u1', T('2030-01-01T00:00:00Z'))
    expect(entitlement?.expiresAt).toBeNull()
    expect(entitlement?.subscriptionId).toBe('sub-legada')
  })

  test('renovação re-tenta sob conflito otimista e NÃO perde a extensão', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set('offer-sub', offerWithCourse('offer-sub', 'curso-demo'))
    await grant.execute({
      userId: 'u1',
      offerRef: 'offer-sub',
      paymentId: 'pay1',
      grantedAt: T('2026-06-01T00:00:00Z'),
      subscription: { subscriptionId: 'sub1', intervalMonths: 1 },
    })

    // O 1º update do 2º ciclo PERDE a corrida (simula cancel/admin concorrente
    // bumpando a version); o retry recarrega e aplica.
    const originalUpdate = entitlements.update.bind(entitlements)
    let failures = 1
    entitlements.update = async (e) => {
      if (failures > 0) {
        failures -= 1
        return false
      }
      return originalUpdate(e)
    }

    const result = await grant.execute({
      userId: 'u1',
      offerRef: 'offer-sub',
      paymentId: 'pay2',
      grantedAt: T('2026-07-01T00:00:00Z'),
      subscription: { subscriptionId: 'sub1', intervalMonths: 1 },
    })
    expect(result.granted).toBe(1)
    const [ent] = await entitlements.listActiveByUser('u1', T('2026-07-15'))
    expect(ent?.expiresAt?.getTime()).toBe(
      computeSubscriptionExpiry(T('2026-07-01T00:00:00Z'), 1, 3).getTime(),
    )
  })

  test('conflito PERSISTENTE na extensão → lança (webhook 5xx → re-entrega)', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set('offer-sub', offerWithCourse('offer-sub', 'curso-demo'))
    await grant.execute({
      userId: 'u1',
      offerRef: 'offer-sub',
      paymentId: 'pay1',
      grantedAt: T('2026-06-01T00:00:00Z'),
      subscription: { subscriptionId: 'sub1', intervalMonths: 1 },
    })

    entitlements.update = async () => false // sempre perde
    let thrown: unknown = null
    try {
      await grant.execute({
        userId: 'u1',
        offerRef: 'offer-sub',
        paymentId: 'pay2',
        grantedAt: T('2026-07-01T00:00:00Z'),
        subscription: { subscriptionId: 'sub1', intervalMonths: 1 },
      })
    } catch (error) {
      thrown = error
    }
    expect(thrown).toBeInstanceOf(Error)
  })

  test('reentrega do MESMO ciclo é no-op (validade já cobre o alvo → granted 0)', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set('offer-sub', offerWithCourse('offer-sub', 'curso-demo'))
    const cycle = {
      userId: 'u1',
      offerRef: 'offer-sub',
      paymentId: 'pay1',
      grantedAt: T('2026-06-01T00:00:00Z'),
      subscription: { subscriptionId: 'sub1', intervalMonths: 1 },
    }
    await grant.execute(cycle)
    const replay = await grant.execute(cycle)
    expect(replay.granted).toBe(0)
    expect(entitlements.byId.size).toBe(1)
  })

  test('snapshot congelado: alterar a oferta depois não muda a matrícula', async () => {
    const { catalog, entitlements, grant } = setup()
    const offer = offerWithCourse('offer-x', 'curso-demo')
    offer.items[0]!.name = 'Nome Original'
    catalog.set('offer-x', offer)
    await grant.execute({
      userId: 'u1',
      offerRef: 'offer-x',
      paymentId: 'pay1',
      grantedAt: T('2026-06-01'),
    })

    offer.items[0]!.name = 'Nome Novo' // muta a oferta no catálogo depois do grant
    const list = await entitlements.listByUserId('u1')
    expect(list[0]?.toSnapshot().snapshot.name).toBe('Nome Original')
  })

  test('oferta inexistente → offerFound false, granted 0 (sem lançar)', async () => {
    const { grant } = setup()
    const result = await grant.execute({
      userId: 'u1',
      offerRef: 'nope',
      paymentId: 'pay1',
      grantedAt: T('2026-06-01'),
    })
    expect(result.offerFound).toBe(false)
    expect(result.granted).toBe(0)
  })

  test('cancelamento revoga as matrículas da assinatura', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set('offer-sub', offerWithCourse('offer-sub', 'curso-demo'))
    await grant.execute({
      userId: 'u1',
      offerRef: 'offer-sub',
      paymentId: 'pay1',
      grantedAt: T('2026-06-01'),
      subscription: { subscriptionId: 'sub1', intervalMonths: 1 },
    })
    const revoke = new RevokeEntitlementService({
      entitlements,
      clock: () => T('2026-06-10'),
      logger: silentLogger,
    })
    const result = await revoke.cancel('sub1')
    expect(result.affected).toBe(1)
    expect(await entitlements.listActiveByUser('u1', T('2026-06-10'))).toHaveLength(0)
    // Idempotente: re-cancelar não afeta linhas já revogadas.
    expect((await revoke.cancel('sub1')).affected).toBe(0)
  })

  test('expiração natural marca expired (idempotente; não rebaixa revoked)', async () => {
    const { catalog, entitlements, grant } = setup()
    catalog.set('offer-sub', offerWithCourse('offer-sub', 'curso-demo'))
    await grant.execute({
      userId: 'u1',
      offerRef: 'offer-sub',
      paymentId: 'pay1',
      grantedAt: T('2026-06-01'),
      subscription: { subscriptionId: 'sub1', intervalMonths: 1 },
    })
    const revoke = new RevokeEntitlementService({
      entitlements,
      clock: () => T('2026-08-01'),
      logger: silentLogger,
    })
    expect((await revoke.expire('sub1')).affected).toBe(1)
    expect((await revoke.expire('sub1')).affected).toBe(0)
    // Já expirada: um cancelamento ainda a revoga (transição válida).
    expect((await revoke.cancel('sub1')).affected).toBe(1)
  })
})
