import { beforeEach, describe, expect, test } from 'bun:test'
import { LEAD_COOKIE } from '../../src/lib/lead-session'
import { clearOfferCache, getActiveOffer, parseCatalogOffer } from '../../src/server/catalog'
import {
  paymentMethodError,
  startBoleto,
  startCard,
  startPix,
  startSubscription,
} from '../../src/server/checkout'
import { createFakeRepo } from '../fakes/fake-db'
import { createFakeGateway } from '../fakes/fake-gateway'

const CONTACT = {
  nome: 'Ana Souza',
  email: 'ana@example.com',
  cpf: '529.982.247-25',
  telefone: '(11) 98888-7777',
}
const ADDRESS = {
  street: 'Rua das Flores',
  number: '100',
  neighborhood: 'Centro',
  zipcode: '01001000',
  city: 'São Paulo',
  state: 'SP',
}
const OFFER = 'plano-teste'

function deps(
  gw: ReturnType<typeof createFakeGateway>,
  repo: ReturnType<typeof createFakeRepo>['repo'],
) {
  return {
    repo,
    gateway: gw.gateway,
    resolveOffer: () => ({ offerSlug: OFFER, productName: 'Plano', productSku: 'plano' }),
    fulfill: async () => {},
    grantMembers: async () => {},
  }
}

function req(path: string, cookie: string, body: unknown): Request {
  return new Request(`http://localhost/api/checkout/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie },
    body: JSON.stringify(body),
  })
}

async function lead(repo: ReturnType<typeof createFakeRepo>['repo']) {
  const { id } = await repo.createLead()
  await repo.updateLead(id, {
    nome: 'Ana Souza',
    email: 'ana@example.com',
    telefone: '11999998888',
  })
  return `${LEAD_COOKIE}=${id}`
}

const pixBody = { contact: CONTACT }
const cardBody = {
  token: 'card-token',
  brand: 'visa',
  last4: '0087',
  installments: 1,
  attemptId: 'att-1',
  contact: CONTACT,
  address: ADDRESS,
}
const boletoBody = { cpf: '52998224725', address: ADDRESS }
const subscriptionBody = {
  token: 'paytok',
  brand: 'visa',
  last4: '0087',
  attemptId: 'a1',
  contact: CONTACT,
  birth: '1990-05-10',
  address: ADDRESS,
}

// Lote 13 (Famílias e Escolas): `content.paymentMethods` vale NO SERVIDOR do funil, antes de cotar
// e de criar a cobrança. A página do funil e o mini checkout da conta passam por estes handlers.
describe('checkout: o meio de pagamento que a oferta aceita', () => {
  beforeEach(() => clearOfferCache())

  test('oferta de 6 meses só no Pix: cartão e boleto são recusados antes de qualquer cobrança', async () => {
    const { repo } = createFakeRepo()
    const gw = createFakeGateway()
    gw.setOfferConfig(OFFER, {
      priceCents: 39900,
      accessMode: 'fixed',
      accessDurationValue: 6,
      accessDurationUnit: 'months',
      paymentMethods: ['pix'],
    })
    const card = await startCard(req('card', await lead(repo), cardBody), deps(gw, repo))
    expect(card.status).toBe(409)
    expect(await card.json()).toEqual({
      error: { code: 'PAYMENT_METHOD_NOT_ALLOWED', message: 'Esta compra é paga só no Pix.' },
    })
    const boleto = await startBoleto(req('boleto', await lead(repo), boletoBody), deps(gw, repo))
    expect(boleto.status).toBe(409)
    expect(((await boleto.json()) as { error: { code: string } }).error.code).toBe(
      'PAYMENT_METHOD_NOT_ALLOWED',
    )
    // Nada saiu para o payments nem para a cotação.
    expect(gw.calls.create).toHaveLength(0)
    expect(gw.calls.quote).toHaveLength(0)
    // O Pix passa e cobra o preço do catálogo.
    const pix = await startPix(req('pix', await lead(repo), pixBody), deps(gw, repo))
    expect(pix.status).toBe(200)
    expect(gw.calls.create).toHaveLength(1)
    expect(gw.calls.create[0]?.input).toMatchObject({ method: 'PIX', amountInCents: 39900 })
  })

  test('mensal só no cartão: o Pix é recusado pela lista e a assinatura no cartão passa', async () => {
    const { repo } = createFakeRepo()
    const gw = createFakeGateway()
    gw.setOfferConfig(OFFER, {
      priceCents: 6990,
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      paymentMethods: ['card'],
    })
    const pix = await startPix(req('pix', await lead(repo), pixBody), deps(gw, repo))
    expect(pix.status).toBe(409)
    expect(await pix.json()).toEqual({
      error: { code: 'PAYMENT_METHOD_NOT_ALLOWED', message: 'Esta compra é paga só no cartão.' },
    })
    expect(gw.calls.create).toHaveLength(0)
    const sub = await startSubscription(
      req('subscription', await lead(repo), subscriptionBody),
      deps(gw, repo),
    )
    expect(sub.status).toBe(200)
    expect(gw.calls.createSubscription).toHaveLength(1)
  })

  test('assinatura recorrente com uma lista sem o cartão é recusada (a recorrência é no cartão)', async () => {
    const { repo } = createFakeRepo()
    const gw = createFakeGateway()
    gw.setOfferConfig(OFFER, {
      priceCents: 97000,
      pricingMode: 'subscription',
      billingIntervalMonths: 12,
      paymentMethods: ['pix'],
    })
    const sub = await startSubscription(
      req('subscription', await lead(repo), subscriptionBody),
      deps(gw, repo),
    )
    expect(sub.status).toBe(409)
    expect(gw.calls.createSubscription).toHaveLength(0)
  })

  test('as ofertas de hoje (sem a lista) aceitam os meios de sempre', async () => {
    const { repo } = createFakeRepo()
    const gw = createFakeGateway()
    gw.setOfferConfig(OFFER, { priceCents: 3700 })
    expect((await startPix(req('pix', await lead(repo), pixBody), deps(gw, repo))).status).toBe(200)
    expect((await startCard(req('card', await lead(repo), cardBody), deps(gw, repo))).status).toBe(
      200,
    )
    expect(
      (await startBoleto(req('boleto', await lead(repo), boletoBody), deps(gw, repo))).status,
    ).toBe(200)
    expect(gw.calls.create.map((c) => (c.input as { method: string }).method)).toEqual([
      'PIX',
      'CREDIT_CARD',
      'BOLETO',
    ])
  })

  test('lista fora do formato: a oferta não é lida (falha fechada, nunca cobra num meio recusado)', async () => {
    const gw = createFakeGateway()
    gw.setOfferConfig(OFFER, { paymentMethods: ['dinheiro'] })
    expect(await getActiveOffer(gw.gateway, OFFER)).toBeNull()
    gw.setOfferConfig('sem-lista', {})
    clearOfferCache()
    expect((await getActiveOffer(gw.gateway, 'sem-lista'))?.paymentMethods).toBeNull()
  })

  test('a régua pura: sem a lista aceita tudo; a frase diz o único meio aceito', async () => {
    expect(paymentMethodError({ slug: 'x', paymentMethods: null }, 'boleto')).toBeNull()
    expect(paymentMethodError({ slug: 'x', paymentMethods: ['pix', 'card'] }, 'card')).toBeNull()
    const refused = paymentMethodError({ slug: 'x', paymentMethods: ['pix', 'card'] }, 'boleto')
    expect(await refused?.json()).toEqual({
      error: {
        code: 'PAYMENT_METHOD_NOT_ALLOWED',
        message: 'Esta compra não aceita pagamento no boleto.',
      },
    })
    expect(
      parseCatalogOffer({
        id: 'o',
        priceCents: 39900,
        isAvailable: true,
        pricingMode: 'one_time',
        accessMode: 'fixed',
        accessDurationValue: 6,
        accessDurationUnit: 'months',
        content: { paymentMethods: ['pix'] },
      })?.paymentMethods,
    ).toEqual(['pix'])
  })
})
