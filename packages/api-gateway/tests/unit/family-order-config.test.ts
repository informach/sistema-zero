import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const ID = '11111111-1111-4111-8111-111111111111'

test('P1-05: entrega e crédito só para o consumer funnel por HMAC', () => {
  for (const [method, path, service] of [
    ['POST', '/members/internal/commerce/fulfillments', 'members'],
    ['POST', '/members/internal/commerce/profile-selections', 'members'],
    ['POST', '/members/internal/commerce/subscription-ends', 'members'],
    ['POST', '/members/internal/commerce/purchase-refunds', 'members'],
    ['POST', '/members/webhooks/refund', 'members'],
    ['POST', '/members/internal/commerce/license-early-ends', 'members'],
    ['POST', '/members/internal/commerce/standalone-courses', 'members'],
    ['GET', '/payments/credit-applications/balance', 'payments'],
    ['POST', '/payments/credit-applications', 'payments'],
    ['POST', `/payments/credit-applications/${ID}/apply`, 'payments'],
    ['POST', `/payments/credit-applications/${ID}/release`, 'payments'],
    ['POST', '/payments/course-credits/sources', 'payments'],
    ['POST', '/payments/course-credits', 'payments'],
    ['POST', `/payments/course-credits/${ID}/start`, 'payments'],
    ['POST', `/payments/course-credits/${ID}/apply`, 'payments'],
    ['POST', `/payments/course-credits/${ID}/release`, 'payments'],
    ['POST', '/payments/partial-refunds', 'payments'],
    ['POST', `/payments/subscriptions/${ID}/recurring-amount`, 'payments'],
    ['POST', `/payments/subscriptions/${ID}/recurring-amount/receipt`, 'payments'],
  ] as const) {
    const route = registry.resolve(method, path, 'v1')?.route
    expect(route?.service).toBe(service)
    expect(route?.auth).toMatchObject({
      required: true,
      strategies: ['hmac'],
      allowedConsumers: ['funnel'],
    })
  }
  expect(registry.resolve('GET', '/members/internal/commerce/fulfillments', 'v1')).toBeUndefined()
  expect(
    registry.resolve('GET', '/members/internal/commerce/purchase-refunds', 'v1'),
  ).toBeUndefined()
  // Decisão 5: o estorno do fluxo antigo chega ao Members com a assinatura do gateway.
  expect(registry.resolve('POST', '/members/webhooks/refund', 'v1')?.route).toMatchObject({
    id: 'members-webhook-refund',
    upstreamAuth: 'resign',
    maxBodyBytes: 4096,
  })
  expect(registry.resolve('DELETE', `/payments/credit-applications/${ID}`, 'v1')).toBeUndefined()
  // Devolução por componente: o Payments recebe a assinatura do gateway, nunca a do funil.
  expect(registry.resolve('POST', '/payments/partial-refunds', 'v1')?.route).toMatchObject({
    upstreamAuth: 'resign',
    maxBodyBytes: 4096,
  })
  expect(registry.resolve('GET', '/payments/partial-refunds', 'v1')?.route.id).not.toBe(
    'payments-partial-refunds',
  )
  // Valor da mensalidade da base: só o funil, re-assinado, corpo pequeno e só POST.
  const recurring = `/payments/subscriptions/${ID}/recurring-amount`
  expect(registry.resolve('POST', recurring, 'v1')?.route).toMatchObject({
    id: 'payments-subscription-recurring-amount',
    upstreamAuth: 'resign',
    timeoutMs: 35_000,
    maxBodyBytes: 1024,
  })
  expect(registry.resolve('GET', recurring, 'v1')?.route.id).not.toBe(
    'payments-subscription-recurring-amount',
  )
})

test('recurring receipt lookup is read-only HMAC Funnel, re-signed with its own short budget', () => {
  const path = `/payments/subscriptions/${ID}/recurring-amount/receipt`
  expect(registry.resolve('POST', path, 'v1')?.route).toMatchObject({
    id: 'payments-subscription-recurring-amount-receipt',
    service: 'payments',
    auth: { required: true, strategies: ['hmac'], allowedConsumers: ['funnel'] },
    upstreamAuth: 'resign',
    timeoutMs: 2000,
    maxBodyBytes: 1024,
  })
  expect(registry.resolve('GET', path, 'v1')?.route.id).not.toBe(
    'payments-subscription-recurring-amount-receipt',
  )
})

test('proposta Família: saída antecipada pela equipe no funil, devolver só pela administração', () => {
  const read = registry.resolve('POST', '/funnel/internal/family-early-exits/early-exits', 'v1')
  expect(read?.route).toMatchObject({
    service: 'funnel',
    auth: { required: true, strategies: ['jwt'] },
    authorize: { roles: ['superadmin', 'admin', 'staff'], statuses: ['active'] },
  })
  for (const action of ['early-exit', 'early-exit-resume']) {
    const route = registry.resolve(
      'POST',
      `/funnel/internal/family-early-exits/${action}`,
      'v1',
    )?.route
    expect(route).toMatchObject({
      service: 'funnel',
      auth: { required: true, strategies: ['jwt'] },
      authorize: { roles: ['superadmin', 'admin'], statuses: ['active'] },
      audit: {},
    })
    expect(route?.transforms?.map((item) => (typeof item === 'string' ? item : item.type))).toEqual(
      ['header-inject', 'path-rewrite'],
    )
  }
  expect(
    registry.resolve('POST', '/funnel/internal/family-early-exits/outra', 'v1'),
  ).toBeUndefined()
  expect(
    registry.resolve('GET', '/funnel/internal/family-early-exits/early-exits', 'v1'),
  ).toBeUndefined()
})

test('proposta Família: extra em conferência pela equipe no funil, mexer só pela administração', () => {
  const read = registry.resolve('POST', '/funnel/internal/family-rider-reviews/rider-reviews', 'v1')
  expect(read?.route).toMatchObject({
    id: 'funnel-family-rider-reviews-read',
    service: 'funnel',
    auth: { required: true, strategies: ['jwt'] },
    authorize: { roles: ['superadmin', 'admin', 'staff'], statuses: ['active'] },
  })
  expect(read?.route.audit).toBeUndefined()
  for (const action of ['rider-review-retry', 'rider-review-end']) {
    const route = registry.resolve(
      'POST',
      `/funnel/internal/family-rider-reviews/${action}`,
      'v1',
    )?.route
    expect(route).toMatchObject({
      service: 'funnel',
      auth: { required: true, strategies: ['jwt'] },
      authorize: { roles: ['superadmin', 'admin'], statuses: ['active'] },
      audit: {},
      maxBodyBytes: 2048,
    })
    expect(route?.transforms?.map((item) => (typeof item === 'string' ? item : item.type))).toEqual(
      ['header-inject', 'path-rewrite'],
    )
  }
  expect(
    registry.resolve('POST', '/funnel/internal/family-rider-reviews/outra', 'v1'),
  ).toBeUndefined()
  expect(
    registry.resolve('GET', '/funnel/internal/family-rider-reviews/rider-reviews', 'v1'),
  ).toBeUndefined()
})

test('proposta Família: a conta cuida das extras da mensalidade pelo funil (sem papel)', () => {
  const list = registry.resolve('POST', '/funnel/internal/family-account/recurring-riders', 'v1')
  expect(list?.route).toMatchObject({
    id: 'funnel-family-account-recurring-riders',
    service: 'funnel',
    auth: { required: true, strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
    maxBodyBytes: 2048,
  })
  expect(list?.route.authorize?.roles).toBeUndefined()
  const leave = registry.resolve(
    'POST',
    '/funnel/internal/family-account/recurring-rider-leave',
    'v1',
  )?.route
  expect(leave).toMatchObject({
    id: 'funnel-family-account-recurring-rider-leave',
    authorize: { statuses: ['active'] },
    audit: {},
    rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
  })
  for (const route of [list?.route, leave])
    expect(route?.transforms?.map((item) => (typeof item === 'string' ? item : item.type))).toEqual(
      ['header-inject', 'path-rewrite'],
    )
  const credits = registry.resolve('POST', '/funnel/internal/family-account/course-credits', 'v1')
  expect(credits?.route).toMatchObject({
    id: 'funnel-family-account-course-credits',
    authorize: { statuses: ['active'] },
    maxBodyBytes: 2048,
    rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
  })
  expect(credits?.route.audit).toBeUndefined()
  for (const action of ['course-credit-authorize', 'course-credit-authorization-revoke'])
    expect(
      registry.resolve('POST', `/funnel/internal/family-account/${action}`, 'v1')?.route,
    ).toMatchObject({
      id: `funnel-family-account-${action}`,
      authorize: { statuses: ['active'] },
      audit: {},
      maxBodyBytes: 2048,
      rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
    })
  expect(
    registry.resolve('POST', '/funnel/internal/family-account/subscribe-quote', 'v1')?.route,
  ).toMatchObject({
    id: 'funnel-family-account-subscribe-quote',
    authorize: { statuses: ['active'] },
    maxBodyBytes: 2048,
    rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    timeoutMs: 20_000,
  })
  expect(
    registry.resolve('POST', '/funnel/internal/family-account/subscribe-quote', 'v1')?.route.audit,
  ).toBeUndefined()
  // O pedido da assinatura: pagador e cartão tokenizado, auditado, e a cadeia toda numa chamada.
  expect(
    registry.resolve('POST', '/funnel/internal/family-account/subscribe-order', 'v1')?.route,
  ).toMatchObject({
    id: 'funnel-family-account-subscribe-order',
    service: 'funnel',
    authorize: { statuses: ['active'] },
    audit: {},
    maxBodyBytes: 8192,
    rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
    timeoutMs: 45_000,
  })
  expect(
    registry.resolve('POST', '/funnel/internal/family-account/subscribe-status', 'v1')?.route,
  ).toMatchObject({
    id: 'funnel-family-account-subscribe-status',
    authorize: { statuses: ['active'] },
    maxBodyBytes: 2048,
    rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
  })
  // Biblioteca avulsa: a vitrine e a cotação, sem auditoria (não cobram nada).
  for (const [action, max] of [
    ['library-offers', 120],
    ['library-quote', 30],
  ] as const) {
    const route = registry.resolve('POST', `/funnel/internal/family-account/${action}`, 'v1')?.route
    expect(route).toMatchObject({
      id: `funnel-family-account-${action}`,
      service: 'funnel',
      authorize: { statuses: ['active'] },
      maxBodyBytes: 2048,
      rateLimit: { max, windowMs: 60_000, by: 'principal' },
      timeoutMs: 20_000,
    })
    expect(route?.audit).toBeUndefined()
  }
  // Ingresso da oficina: a cotação reserva a vaga (sem cobrar); o pedido cobra e é auditado.
  expect(
    registry.resolve('POST', '/funnel/internal/family-account/workshop-quote', 'v1')?.route,
  ).toMatchObject({
    id: 'funnel-family-account-workshop-quote',
    maxBodyBytes: 2048,
    rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    timeoutMs: 20_000,
  })
  expect(
    registry.resolve('POST', '/funnel/internal/family-account/workshop-group-order', 'v1')?.route,
  ).toMatchObject({ audit: {}, maxBodyBytes: 8192, timeoutMs: 45_000 })
  expect(
    registry.resolve('POST', '/funnel/internal/family-account/workshop-group-quote', 'v1')?.route,
  ).toMatchObject({ maxBodyBytes: 2048, timeoutMs: 20_000 })
  expect(
    registry.resolve('POST', '/funnel/internal/family-account/workshop-order', 'v1')?.route,
  ).toMatchObject({
    id: 'funnel-family-account-workshop-order',
    authorize: { statuses: ['active'] },
    audit: {},
    maxBodyBytes: 8192,
    rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
    timeoutMs: 45_000,
  })
  // A desistência da turma exclusiva: mexe em dinheiro, auditada, poucas por minuto.
  expect(
    registry.resolve('POST', '/funnel/internal/family-account/workshop-group-withdraw', 'v1')
      ?.route,
  ).toMatchObject({
    audit: {},
    maxBodyBytes: 2048,
    rateLimit: { max: 5, windowMs: 60_000, by: 'principal' },
    timeoutMs: 45_000,
  })
  // Criança extra depois de assinar (Mesa da família, lote 6): mexe no que a família paga.
  expect(
    registry.resolve('POST', '/funnel/internal/family-account/extra-quote', 'v1')?.route,
  ).toMatchObject({
    id: 'funnel-family-account-extra-quote',
    authorize: { statuses: ['active'] },
    audit: {},
    maxBodyBytes: 2048,
    rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    timeoutMs: 20_000,
  })
  expect(
    registry.resolve('POST', '/funnel/internal/family-account/extra-order', 'v1')?.route,
  ).toMatchObject({
    id: 'funnel-family-account-extra-order',
    authorize: { statuses: ['active'] },
    audit: {},
    maxBodyBytes: 8192,
    rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
    timeoutMs: 45_000,
  })
  expect(registry.resolve('POST', '/funnel/internal/family-account/outra', 'v1')).toBeUndefined()
  expect(
    registry.resolve('GET', '/funnel/internal/family-account/recurring-riders', 'v1'),
  ).toBeUndefined()
})
