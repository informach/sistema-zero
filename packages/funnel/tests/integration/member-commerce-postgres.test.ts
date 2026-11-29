import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { resolve } from 'node:path'
import type { CommerceCatalogOffer } from '@sistemazero/core/commerce'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { createFunnelRepo } from '../../src/db/repo'
import { schema } from '../../src/db/schema'
import { clearOfferCache } from '../../src/server/catalog'
import { handleMemberCommerce, type MemberCommerceDeps } from '../../src/server/member-commerce'
import { FAMILY_PLAN_CLAIM_KEY } from '../../src/server/member-commerce-plan-group'
import { createMemberCommerceStore } from '../../src/server/member-commerce-store'
import { createFakeGateway } from '../fakes/fake-gateway'

// Somente banco isolado explicitamente fornecido, nunca DATABASE_URL da aplicação.
const url = process.env.MEMBER_COMMERCE_TEST_DATABASE_URL
const ENROLLMENT = '40000000-0000-4000-8000-0000000000e1'
const ENROLLMENT_2 = '40000000-0000-4000-8000-0000000000e2'
describe.skipIf(!url)('comércio autenticado com PostgreSQL real e pool de uma conexão', () => {
  const sql = postgres(url ?? '', { max: 1 })
  const replicaSql = postgres(url ?? '', { max: 1 })
  const db = drizzle(sql, { schema, casing: 'snake_case' })
  const replicaDb = drizzle(replicaSql, { schema, casing: 'snake_case' })
  beforeAll(async () => {
    await migrate(db, {
      migrationsFolder: resolve(import.meta.dir, '../../src/db/migrations'),
      migrationsTable: 'funil_migrations',
    })
  })
  afterAll(async () => {
    await Promise.all([sql.end(), replicaSql.end()])
  })
  test('commit anterior ao despacho, corpo exato após JSONB, concorrência entre ofertas e recuperação sem Catálogo', async () => {
    clearOfferCache()
    const gw = createFakeGateway()
    const offer: CommerceCatalogOffer = {
      id: crypto.randomUUID(),
      slug: 'pg-mensal',
      name: 'Comunidade',
      status: 'active',
      isAvailable: true,
      priceCents: 3700,
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      installmentsMax: null,
      accessMode: 'billing_cycle',
      accessDurationValue: null,
      accessDurationUnit: null,
      product: {
        id: crypto.randomUUID(),
        sku: 'COMUNIDADE',
        name: 'Comunidade',
        audience: 'kids',
        status: 'active',
      },
      content: null,
      includes: [],
    }
    const annual = {
      ...offer,
      id: crypto.randomUUID(),
      slug: 'pg-anual',
      billingIntervalMonths: 12,
    }
    gw.gateway.getOffer = async (ref) => ({
      status: 200,
      body: ref === annual.slug ? annual : offer,
    })
    for (const item of [offer, annual])
      gw.setOfferConfig(item.slug, {
        pricingMode: 'subscription',
        billingIntervalMonths: item.billingIntervalMonths,
      })
    const store = createMemberCommerceStore(db)
    const deps: MemberCommerceDeps = {
      internalToken: 'test',
      store,
      repo: createFunnelRepo(db),
      gateway: gw.gateway,
      checkout: {},
      funnelUrl: 'https://example.test',
      termsForOffer: () => ({ url: 'https://example.test/termos', version: 'pg' }),
    }
    const account = {
      userId: crypto.randomUUID(),
      email: 'pg@example.test',
      name: 'Teste Conta',
      audience: 'kids',
    }
    const input = (item: typeof offer) => ({
      account,
      origin: { kind: 'promotion', offerRef: item.slug },
      offerRef: item.slug,
    })
    const replicaDeps = {
      ...deps,
      repo: createFunnelRepo(replicaDb),
      store: createMemberCommerceStore(replicaDb),
    }
    const call = (body: unknown, action: string, instance = deps) =>
      handleMemberCommerce(
        new Request('http://localhost', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-internal-token': 'test' },
          body: JSON.stringify(body),
        }),
        action,
        instance,
      )
    const a = await (await call(input(offer), 'inspect')).json()
    const b = await (await call(input(annual), 'inspect')).json()
    const data = {
      method: 'card',
      acceptedTerms: true,
      termsVersion: 'pg',
      token: 'only-a-test-token',
      brand: 'visa',
      last4: '1111',
      birth: '1985-01-01',
      contact: { cpf: '52998224725', telefone: '11988887777' },
      address: {
        street: 'Rua Teste',
        number: '10',
        neighborhood: 'Centro',
        zipcode: '01001000',
        city: 'São Paulo',
        state: 'SP',
      },
    }
    const sent: { body: unknown; key: string }[] = []
    let lose = true
    gw.gateway.createSubscription = async (body, key) => {
      // Usa o mesmo pool: se a criação mantivesse a transação, este SELECT travaria.
      const rows =
        await sql`select dispatch_plan from funil.member_checkouts where account_id = ${account.userId} and dispatch_plan is not null`
      expect(rows).toHaveLength(1)
      expect(rows[0]?.dispatch_plan.bodyJson).toBe(JSON.stringify(body))
      sent.push({ body, key })
      return lose
        ? { status: 504, body: null }
        : {
            status: 201,
            body: {
              id: 'a0000000-0000-4000-8000-000000000001',
              status: 'PENDING',
              firstPayment: { id: 'b0000000-0000-4000-8000-000000000001', status: 'PENDING' },
            },
          }
    }
    const responses = await Promise.all([
      call({ ...input(offer), checkoutId: a.checkoutId, data }, 'pay'),
      call({ ...input(annual), checkoutId: b.checkoutId, data }, 'pay', replicaDeps),
    ])
    expect(responses.map((r) => r.status).sort()).toEqual([200, 502])
    expect(sent).toHaveLength(1)
    const claim =
      await sql`select * from funil.member_product_claims where account_id = ${account.userId}`
    expect(claim).toHaveLength(1)
    const checkoutId = claim[0]?.checkout_id
    const source = checkoutId === a.checkoutId ? input(offer) : input(annual)
    gw.gateway.getOffer = async () => ({ status: 503, body: null })
    expect(await (await call(source, 'pending')).json()).toEqual({
      items: [{ checkoutId, origin: source.origin, title: offer.name }],
    })
    const recovery = await (await call(source, 'recover')).json()
    expect(recovery).toMatchObject({ checkoutId, status: 'PROCESSING' })
    for (const item of [offer, annual])
      expect(await (await call(input(item), 'recover')).json()).toMatchObject({
        checkoutId,
        status: 'PROCESSING',
      })
    lose = false
    expect((await call({ ...source, checkoutId, data: { resume: true } }, 'pay')).status).toBe(200)
    expect(sent[0]).toEqual(sent[1])
    const rows =
      await sql`select pending_request, dispatch_plan, attempt_phase from funil.member_checkouts where id = ${checkoutId}`
    expect(rows[0]).toMatchObject({
      pending_request: null,
      dispatch_plan: null,
      attempt_phase: 'recorded',
    })
  }, 30_000)

  // Lote 13 (Famílias e Escolas): o plano pelo código e a Comunidade Kids pagos ao mesmo tempo, por
  // duas réplicas, só despacham UMA cobrança (a trava e a reivindicação são do GRUPO de planos).
  test('lote 13: dois planos da família em paralelo despacham uma cobrança só, com a reivindicação do grupo', async () => {
    clearOfferCache()
    const gw = createFakeGateway()
    const base: CommerceCatalogOffer = {
      id: crypto.randomUUID(),
      slug: 'pg-plano-codigo-mensal',
      name: 'Plano da família pelo código',
      status: 'active',
      isAvailable: true,
      priceCents: 6990,
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      installmentsMax: null,
      accessMode: 'billing_cycle',
      accessDurationValue: null,
      accessDurationUnit: null,
      product: {
        id: crypto.randomUUID(),
        sku: 'plano-familia-codigo',
        name: 'Plano da família pelo código',
        audience: 'kids',
        status: 'active',
      },
      content: { paymentMethods: ['card'], maxProfiles: 2 },
      includes: [],
    }
    const community: CommerceCatalogOffer = {
      ...base,
      id: crypto.randomUUID(),
      slug: 'pg-comunidade-mensal',
      name: 'Comunidade dos Criadores',
      priceCents: 9700,
      product: { ...base.product, id: crypto.randomUUID(), sku: 'comunidade-dos-criadores' },
      content: { maxProfiles: 2 },
    }
    gw.gateway.getOffer = async (ref) => ({
      status: 200,
      body: ref === community.slug ? community : base,
    })
    for (const item of [base, community])
      gw.setOfferConfig(item.slug, {
        priceCents: item.priceCents,
        pricingMode: 'subscription',
        billingIntervalMonths: 1,
      })
    const deps: MemberCommerceDeps = {
      internalToken: 'test',
      store: createMemberCommerceStore(db),
      repo: createFunnelRepo(db),
      gateway: gw.gateway,
      checkout: {},
      funnelUrl: 'https://example.test',
      termsForOffer: () => ({ url: 'https://example.test/termos', version: 'pg' }),
    }
    const replicaDeps = {
      ...deps,
      repo: createFunnelRepo(replicaDb),
      store: createMemberCommerceStore(replicaDb),
    }
    const account = {
      userId: crypto.randomUUID(),
      email: 'pg-plano@example.test',
      name: 'Teste Conta',
      audience: 'kids',
    }
    // Lote 14: o plano pelo código só é vendido pela origem da inscrição (o gateway falso a confere
    // como pagável, e a conta sem plano ativo).
    const input = (item: CommerceCatalogOffer) => ({
      account,
      origin:
        item.product.sku === 'plano-familia-codigo'
          ? { kind: 'institution-enrollment', enrollmentId: ENROLLMENT }
          : { kind: 'promotion', offerRef: item.slug },
      offerRef: item.slug,
    })
    const call = (body: unknown, action: string, instance = deps) =>
      handleMemberCommerce(
        new Request('http://localhost', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-internal-token': 'test' },
          body: JSON.stringify(body),
        }),
        action,
        instance,
      )
    const a = await (await call(input(base), 'inspect')).json()
    const b = await (await call(input(community), 'inspect')).json()
    const data = {
      method: 'card',
      acceptedTerms: true,
      termsVersion: 'pg',
      token: 'only-a-test-token',
      brand: 'visa',
      last4: '1111',
      birth: '1985-01-01',
      contact: { cpf: '52998224725', telefone: '11988887777' },
      address: {
        street: 'Rua Teste',
        number: '10',
        neighborhood: 'Centro',
        zipcode: '01001000',
        city: 'São Paulo',
        state: 'SP',
      },
    }
    const sent: unknown[] = []
    gw.gateway.createSubscription = async (body) => {
      sent.push(body)
      return {
        status: 201,
        body: {
          id: 'a0000000-0000-4000-8000-000000000013',
          status: 'PENDING',
          firstPayment: { id: 'b0000000-0000-4000-8000-000000000013', status: 'PENDING' },
        },
      }
    }
    const responses = await Promise.all([
      call({ ...input(base), checkoutId: a.checkoutId, data }, 'pay'),
      call({ ...input(community), checkoutId: b.checkoutId, data }, 'pay', replicaDeps),
    ])
    // Quem perde a vez recebe 409 simples (revisão do lote 13): nunca a compra do OUTRO plano.
    expect(responses.map((r) => r.status).sort()).toEqual([200, 409])
    expect(sent).toHaveLength(1)
    const claims =
      await sql`select product_id from funil.member_product_claims where account_id = ${account.userId}`
    expect(claims.map((row) => row.product_id)).toEqual([FAMILY_PLAN_CLAIM_KEY])
  }, 30_000)

  // Revisão do lote 13: a reivindicação da Comunidade gravada ANTES do deploy (com o id do produto)
  // segue valendo sob a chave do grupo, e sai quando a compra seguinte a toma.
  test('lote 13: a reivindicação antiga da Comunidade (id do produto) segura o plano pelo código e sai depois', async () => {
    clearOfferCache()
    const gw = createFakeGateway()
    const codePlan: CommerceCatalogOffer = {
      id: crypto.randomUUID(),
      slug: 'pg-legado-plano-codigo',
      name: 'Plano da família pelo código',
      status: 'active',
      isAvailable: true,
      priceCents: 6990,
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      installmentsMax: null,
      accessMode: 'billing_cycle',
      accessDurationValue: null,
      accessDurationUnit: null,
      product: {
        id: crypto.randomUUID(),
        sku: 'plano-familia-codigo',
        name: 'Plano da família pelo código',
        audience: 'kids',
        status: 'active',
      },
      content: { paymentMethods: ['card'], maxProfiles: 2 },
      includes: [],
    }
    const community: CommerceCatalogOffer = {
      ...codePlan,
      id: crypto.randomUUID(),
      slug: 'pg-legado-comunidade',
      name: 'Comunidade dos Criadores',
      priceCents: 9700,
      product: { ...codePlan.product, id: crypto.randomUUID(), sku: 'comunidade-dos-criadores' },
      content: { maxProfiles: 2 },
    }
    gw.gateway.getOffer = async (ref) => ({
      status: 200,
      body: ref === community.slug ? community : codePlan,
    })
    for (const item of [codePlan, community])
      gw.setOfferConfig(item.slug, {
        priceCents: item.priceCents,
        pricingMode: 'subscription',
        billingIntervalMonths: 1,
      })
    const deps: MemberCommerceDeps = {
      internalToken: 'test',
      store: createMemberCommerceStore(db),
      repo: createFunnelRepo(db),
      gateway: gw.gateway,
      checkout: {},
      funnelUrl: 'https://example.test',
      termsForOffer: () => ({ url: 'https://example.test/termos', version: 'pg' }),
    }
    const account = {
      userId: crypto.randomUUID(),
      email: 'pg-legado@example.test',
      name: 'Teste Conta',
      audience: 'kids',
    }
    // Lote 14: o plano pelo código só é vendido pela origem da inscrição (o gateway falso a confere
    // como pagável, e a conta sem plano ativo).
    const input = (item: CommerceCatalogOffer) => ({
      account,
      origin:
        item.product.sku === 'plano-familia-codigo'
          ? { kind: 'institution-enrollment', enrollmentId: ENROLLMENT }
          : { kind: 'promotion', offerRef: item.slug },
      offerRef: item.slug,
    })
    const call = async (body: unknown, action: string) =>
      handleMemberCommerce(
        new Request('http://localhost', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-internal-token': 'test' },
          body: JSON.stringify(body),
        }),
        action,
        deps,
      )
    const data = {
      method: 'card',
      acceptedTerms: true,
      termsVersion: 'pg',
      token: 'only-a-test-token',
      brand: 'visa',
      last4: '1111',
      birth: '1985-01-01',
      contact: { cpf: '52998224725', telefone: '11988887777' },
      address: {
        street: 'Rua Teste',
        number: '10',
        neighborhood: 'Centro',
        zipcode: '01001000',
        city: 'São Paulo',
        state: 'SP',
      },
    }
    let created = 0
    gw.gateway.createSubscription = async () => {
      created++
      return {
        status: 201,
        body: {
          id: `a0000000-0000-4000-8000-00000000010${created}`,
          status: 'PENDING',
          firstPayment: { id: `b0000000-0000-4000-8000-00000000010${created}`, status: 'PENDING' },
        },
      }
    }
    const a = await (await call(input(community), 'inspect')).json()
    expect(
      (await call({ ...input(community), checkoutId: a.checkoutId, data }, 'pay')).status,
    ).toBe(200)
    // Como se a compra da Comunidade tivesse sido gravada antes do deploy: a chave era o produto.
    await sql`update funil.member_product_claims set product_id = ${community.product.id} where account_id = ${account.userId}`
    const b = await (await call(input(codePlan), 'inspect')).json()
    const blocked = await call({ ...input(codePlan), checkoutId: b.checkoutId, data }, 'pay')
    expect(blocked.status).toBe(409)
    expect(created).toBe(1)
    // A assinatura da Comunidade foi cancelada e a cobrança falhou: a reivindicação antiga sai.
    gw.gateway.getSubscription = async () => ({ status: 200, body: { status: 'CANCELED' } })
    gw.setStatus('FAILED')
    expect((await call({ ...input(codePlan), checkoutId: b.checkoutId, data }, 'pay')).status).toBe(
      200,
    )
    expect(created).toBe(2)
    const claims =
      await sql`select product_id, checkout_id from funil.member_product_claims where account_id = ${account.userId}`
    expect(claims.map((row) => [row.product_id, row.checkout_id])).toEqual([
      [FAMILY_PLAN_CLAIM_KEY, b.checkoutId],
    ])
  }, 30_000)

  test('lote 14: duas inscrições no mesmo checkout; a loja devolve as duas pelo lead e recupera pela chave', async () => {
    clearOfferCache()
    const gw = createFakeGateway()
    const offer: CommerceCatalogOffer = {
      id: crypto.randomUUID(),
      slug: 'plano-familia-codigo-6-meses',
      name: 'Plano da família pelo código · 6 meses',
      status: 'active',
      isAvailable: true,
      priceCents: 39900,
      pricingMode: 'one_time',
      billingIntervalMonths: null,
      installmentsMax: null,
      accessMode: 'fixed',
      accessDurationValue: 6,
      accessDurationUnit: 'months',
      product: {
        id: crypto.randomUUID(),
        sku: 'plano-familia-codigo',
        name: 'Plano da família pelo código',
        audience: 'kids',
        status: 'active',
      },
      content: { paymentMethods: ['pix'], maxProfiles: 2 },
      includes: [],
    }
    gw.gateway.getOffer = async () => ({ status: 200, body: offer })
    gw.setOfferConfig(offer.slug, {
      priceCents: 39900,
      accessMode: 'fixed',
      accessDurationValue: 6,
      accessDurationUnit: 'months',
    })
    // O `payment_id` do lead é uuid no banco.
    gw.setCreateResult(201, {
      id: 'c0000000-0000-4000-8000-000000000014',
      status: 'PENDING',
      paidAt: null,
      pix: { txid: 'TX14', copiaECola: '000201...6304ABCD', expiresAt: null },
    })
    const store = createMemberCommerceStore(db)
    const deps: MemberCommerceDeps = {
      internalToken: 'test',
      store,
      repo: createFunnelRepo(db),
      gateway: gw.gateway,
      checkout: {},
      funnelUrl: 'https://example.test',
      termsForOffer: () => ({ url: 'https://example.test/termos', version: 'pg' }),
    }
    const account = {
      userId: crypto.randomUUID(),
      email: 'pg-inscricao@example.test',
      name: 'Teste Conta',
      audience: 'kids',
    }
    const call = async (body: unknown, action: string) =>
      handleMemberCommerce(
        new Request('http://localhost', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-internal-token': 'test' },
          body: JSON.stringify(body),
        }),
        action,
        deps,
      )
    const origin = (enrollmentId: string) => ({ kind: 'institution-enrollment', enrollmentId })
    const first = await (
      await call({ account, origin: origin(ENROLLMENT), offerRef: offer.slug }, 'inspect')
    ).json()
    const second = await (
      await call({ account, origin: origin(ENROLLMENT_2), offerRef: offer.slug }, 'inspect')
    ).json()
    expect(second.checkoutId).toBe(first.checkoutId)
    const paid = await call(
      {
        account,
        origin: origin(ENROLLMENT_2),
        offerRef: offer.slug,
        checkoutId: first.checkoutId,
        data: {
          method: 'pix',
          acceptedTerms: true,
          termsVersion: 'pg',
          contact: { cpf: '52998224725', telefone: '11988887777' },
        },
      },
      'pay',
    )
    expect(paid.status).toBe(200)
    const [row] =
      await sql`select lead_id from funil.member_checkouts where id = ${first.checkoutId}`
    const found = await store.institutionEnrollmentsForLead(row?.lead_id)
    expect(found.enrollmentIds.sort()).toEqual([ENROLLMENT, ENROLLMENT_2].sort())
    // O SKU do produto da oferta do checkout (a régua do plano na confirmação).
    expect(found.productSku).toBe(offer.product.sku)
    expect(await store.institutionEnrollmentsForLead(crypto.randomUUID())).toEqual({
      enrollmentIds: [],
      productSku: null,
    })
    // A primeira inscrição recupera a mesma compra pela chave `institution-enrollment:<id>`.
    const recovered = await store.recover(account.userId, 'kids', {
      kind: 'institution-enrollment',
      enrollmentId: ENROLLMENT,
    })
    expect(recovered?.id).toBe(first.checkoutId)
  }, 30_000)

  test('origem do lead (0024): jsonb nulo no lead novo, gravado e trocado pelo updateLead', async () => {
    const repo = createFunnelRepo(db)
    const { id } = await repo.createLead('kids-cade', null, null)
    expect((await repo.getLead(id))?.origin ?? null).toBeNull()
    await repo.updateLead(id, { origin: { version: 1, code: 'cida-x7k2', place: null } })
    expect((await repo.getLead(id))?.origin).toEqual({ version: 1, code: 'cida-x7k2', place: null })
    await repo.updateLead(id, { origin: { version: 1, code: null, place: 'pais-curso-fechado' } })
    const [row] = await sql`select origin from funil.leads where id = ${id}`
    expect(row?.origin).toEqual({ version: 1, code: null, place: 'pais-curso-fechado' })
  })
})
