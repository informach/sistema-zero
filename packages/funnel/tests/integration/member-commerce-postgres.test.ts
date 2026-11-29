import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { resolve } from 'node:path'
import type { CommerceCatalogOffer } from '@sistemazero/core/commerce'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { createFunnelRepo } from '../../src/db/repo'
import { planChanges, schema } from '../../src/db/schema'
import { clearOfferCache } from '../../src/server/catalog'
import { makeCompletePlanChanges } from '../../src/server/family-plan'
import { handleMemberCommerce, type MemberCommerceDeps } from '../../src/server/member-commerce'
import { FAMILY_PLAN_CLAIM_KEY } from '../../src/server/member-commerce-plan-group'
import {
  createMemberCommerceStore,
  createPlanChangeStore,
  type NewPlanChange,
} from '../../src/server/member-commerce-store'
import { makeGrantMembers } from '../../src/server/members-grant'
import { clearPrimaryOfferCache } from '../../src/server/page-offer'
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
  // ── Lote 15: a troca de plano (`funil.plan_changes`) ─────────────────────────────────────────

  const planRow = (accountId: string, over: Partial<NewPlanChange> = {}): NewPlanChange => ({
    accountId,
    status: 'scheduled' as const,
    mode: 'scheduled' as const,
    reason: 'downgrade' as const,
    fromSku: 'comunidade-dos-criadores' as const,
    toSku: 'plano-familia-codigo' as const,
    fromOfferSlug: 'comunidade-dos-criadores-mensal',
    toOfferSlug: 'plano-familia-codigo-mensal',
    toOfferId: crypto.randomUUID(),
    fromKind: 'subscription' as const,
    fromSubscriptionId: crypto.randomUUID(),
    fromPaidUntil: new Date('2026-10-03T03:00:00.000Z'),
    toPriceCents: 6990,
    availableOn: '2026-10-03',
    oldCancel: 'confirmed' as const,
    contactName: 'Ana Souza',
    contactEmail: 'pg-plano@example.test',
    ...over,
  })

  test('lote 15: o índice único parcial (um pedido aberto por conta) e os CHECKs do vocabulário', async () => {
    const store = createMemberCommerceStore(db)
    const accountId = crypto.randomUUID()
    const first = await store.withProductLock(accountId, FAMILY_PLAN_CLAIM_KEY, (unit) =>
      unit.planChanges.insert(planRow(accountId)),
    )
    expect(first?.status).toBe('scheduled')
    // O segundo aberto da mesma conta: o índice recusa (ON CONFLICT DO NOTHING → null).
    const second = await store.withProductLock(accountId, FAMILY_PLAN_CLAIM_KEY, (unit) =>
      unit.planChanges.insert(planRow(accountId, { status: 'paying' })),
    )
    expect(second).toBeNull()
    // Encerrado não conta: depois de desistir, outro pedido entra.
    expect(
      await store.planChanges.transition(
        first?.id ?? '',
        { status: ['scheduled'] },
        { status: 'canceled' },
      ),
    ).not.toBeNull()
    const third = await store.withProductLock(accountId, FAMILY_PLAN_CLAIM_KEY, (unit) =>
      unit.planChanges.insert(planRow(accountId, { status: 'scheduling' })),
    )
    expect(third?.status).toBe('scheduling')
    expect((await store.planChanges.open(accountId))?.id).toBe(third?.id ?? '')
    // Duas réplicas ao mesmo tempo, conta nova: um pedido só.
    const racing = crypto.randomUUID()
    const raced = await Promise.all([
      createMemberCommerceStore(db).withProductLock(racing, FAMILY_PLAN_CLAIM_KEY, (unit) =>
        unit.planChanges.insert(planRow(racing)),
      ),
      createMemberCommerceStore(replicaDb).withProductLock(racing, FAMILY_PLAN_CLAIM_KEY, (unit) =>
        unit.planChanges.insert(planRow(racing)),
      ),
    ])
    expect(raced.filter((row) => row !== null)).toHaveLength(1)
    // Os CHECKs: vocabulário, 1ª cobrança só na troca na hora (≥ R$ 3 e < preço com crédito) e o dia
    // só no pedido guardado.
    const bad = [
      { status: 'perdido' },
      { reason: 'qualquer' },
      { toSku: 'curso' },
      { oldCancel: 'talvez' },
      { mode: 'now', availableOn: null },
      {
        mode: 'now',
        availableOn: null,
        firstChargeCents: 200,
        creditCents: 6790,
        toPriceCents: 6990,
      },
      {
        mode: 'now',
        availableOn: null,
        firstChargeCents: 6990,
        creditCents: 10,
        toPriceCents: 6990,
      },
      { availableOn: null },
      { firstChargeCents: 500 },
      { creditCents: 100 },
    ]
    for (const over of bad) {
      const values = planRow(crypto.randomUUID(), {
        status: 'canceled',
        ...over,
      } as unknown as Partial<NewPlanChange>)
      let refused = false
      try {
        await db.insert(planChanges).values(values as typeof planChanges.$inferInsert)
      } catch {
        refused = true
      }
      expect({ over, refused }).toEqual({ over, refused: true })
    }
    const ok = await db
      .insert(planChanges)
      .values(
        planRow(crypto.randomUUID(), {
          status: 'paying',
          mode: 'now',
          reason: 'upgrade',
          availableOn: null,
          firstChargeCents: 2710,
          creditCents: 6990,
          toPriceCents: 9700,
          oldCancel: 'pending',
        }) as typeof planChanges.$inferInsert,
      )
      .returning()
    expect(ok[0]?.firstChargeCents).toBe(2710)
  }, 30_000)

  test('lote 15: transições condicionais, conclusão atômica por lead e a devolução da compra parada', async () => {
    const store = createMemberCommerceStore(db)
    const accountId = crypto.randomUUID()
    const leadNow = crypto.randomUUID()
    const [now] = await db
      .insert(planChanges)
      .values(
        planRow(accountId, {
          status: 'paying',
          mode: 'now',
          reason: 'upgrade',
          availableOn: null,
          firstChargeCents: 2710,
          creditCents: 6990,
          toPriceCents: 9700,
          oldCancel: 'pending',
          newLeadId: leadNow,
        }) as typeof planChanges.$inferInsert,
      )
      .returning()
    // Revisão do lote 15: a própria linha `paying` reaproveitada recebe a cotação de agora; os
    // CHECKs seguem valendo na atualização (1ª cobrança ≥ R$ 3 e < preço com crédito).
    expect(
      await store.planChanges.transition(
        now?.id ?? '',
        { status: ['paying'] },
        { creditCents: 6757, firstChargeCents: 2943, toPriceCents: 9700 },
      ),
    ).toMatchObject({ creditCents: 6757, firstChargeCents: 2943 })
    let refusedUpdate = false
    try {
      await store.planChanges.transition(
        now?.id ?? '',
        { status: ['paying'] },
        { creditCents: 9500, firstChargeCents: 200 },
      )
    } catch {
      refusedUpdate = true
    }
    expect(refusedUpdate).toBe(true)
    // Duas conclusões ao mesmo tempo (o webhook e a consulta da tela): só uma vence.
    const done = await Promise.all([
      createPlanChangeStore(db).completeForLead(leadNow, new Date()),
      createPlanChangeStore(replicaDb).completeForLead(leadNow, new Date()),
    ])
    expect(done.filter((row) => row !== null)).toHaveLength(1)
    expect((await store.planChanges.get(now?.id ?? '', accountId))?.status).toBe('completed')
    // A transição só vale no estado pedido.
    expect(
      await store.planChanges.transition(
        now?.id ?? '',
        { status: ['scheduled'] },
        { status: 'canceled' },
      ),
    ).toBeNull()
    expect(
      await store.planChanges.transition(
        now?.id ?? '',
        { oldCancel: ['pending'] },
        { oldCancel: 'confirmed', cancelAttempts: 1 },
      ),
    ).toMatchObject({ oldCancel: 'confirmed', cancelAttempts: 1 })
    // Só soltar a reivindicação não mexe em `updated_at` (o relógio das esperas do ciclo).
    const before = (await store.planChanges.get(now?.id ?? '', accountId))?.updatedAt.getTime()
    await store.planChanges.transition(now?.id ?? '', {}, { leaseUntil: null })
    expect((await store.planChanges.get(now?.id ?? '', accountId))?.updatedAt.getTime()).toBe(
      before,
    )
    // A compra que não sai: a troca na hora fecha (a antiga fica), o pedido guardado volta.
    const other = crypto.randomUUID()
    const leadA = crypto.randomUUID()
    const leadB = crypto.randomUUID()
    const [a] = await db
      .insert(planChanges)
      .values(
        planRow(other, {
          status: 'paying',
          mode: 'now',
          reason: 'upgrade',
          availableOn: null,
          firstChargeCents: 2710,
          creditCents: 6990,
          toPriceCents: 9700,
          oldCancel: 'pending',
          newLeadId: leadA,
        }) as typeof planChanges.$inferInsert,
      )
      .returning()
    const [b] = await db
      .insert(planChanges)
      .values(
        planRow(crypto.randomUUID(), {
          status: 'paying',
          oldCancel: 'requested',
          newLeadId: leadB,
        }),
      )
      .returning()
    await store.planChanges.releasePaying(leadA)
    await store.planChanges.releasePaying(leadB)
    const rows =
      await sql`select id, status, old_cancel, new_lead_id from funil.plan_changes where id in (${a?.id ?? ''}, ${b?.id ?? ''})`
    const byId = new Map(rows.map((row) => [row.id, row]))
    expect(byId.get(a?.id)).toMatchObject({
      status: 'canceled',
      old_cancel: 'not-needed',
      new_lead_id: leadA,
    })
    expect(byId.get(b?.id)).toMatchObject({
      status: 'scheduled',
      old_cancel: 'requested',
      new_lead_id: leadB,
    })
    expect((await store.planChanges.byNewLead(leadA))?.id).toBe(a?.id ?? '')
  }, 30_000)

  test('lote 15: o ciclo reivindica com FOR UPDATE SKIP LOCKED e lease; o lembrete pelo dia de São Paulo; o pedido vence', async () => {
    const store = createPlanChangeStore(db)
    const accountId = crypto.randomUUID()
    const [ready] = await db
      .insert(planChanges)
      .values(planRow(accountId, { availableOn: '2026-10-03' }))
      .returning()
    const input = {
      now: new Date('2026-10-03T12:00:00.000Z'),
      today: '2026-10-03',
      emailsDue: true,
      leaseMs: 300_000,
      schedulingStaleMs: 120_000,
      payingStaleMs: 1_800_000,
      limit: 500,
    }
    const mine = (rows: { id: string }[]) => rows.filter((row) => row.id === ready?.id)
    // Outra réplica segura a linha numa transação: a reivindicação PULA a linha, sem esperar.
    let skipped: { id: string }[] = []
    await replicaSql.begin(async (tx) => {
      await tx`select id from funil.plan_changes where id = ${ready?.id ?? ''} for update`
      skipped = await store.claimForCycle(input)
    })
    expect(mine(skipped)).toHaveLength(0)
    // Livre: reivindica e grava o lease; a volta seguinte (dentro do lease) não pega de novo.
    const claimed = await store.claimForCycle(input)
    expect(mine(claimed)).toHaveLength(1)
    expect(mine(await store.claimForCycle(input))).toHaveLength(0)
    const [leased] =
      await sql`select lease_until from funil.plan_changes where id = ${ready?.id ?? ''}`
    expect(new Date(leased?.lease_until).toISOString()).toBe('2026-10-03T12:05:00.000Z')
    // Sem os e-mails (antes das 8 h), a linha sem outro trabalho não é reivindicada.
    await store.transition(ready?.id ?? '', {}, { leaseUntil: null })
    expect(mine(await store.claimForCycle({ ...input, emailsDue: false }))).toHaveLength(0)
    // O lembrete: notificado em 3/10 às 23 h de São Paulo (4/10 02 h UTC) → sai em 5/10, não em 4/10.
    await store.transition(
      ready?.id ?? '',
      {},
      { notifiedAt: new Date('2026-10-04T02:00:00.000Z'), leaseUntil: null },
    )
    expect(
      mine(
        await store.claimForCycle({
          ...input,
          now: new Date('2026-10-04T15:00:00.000Z'),
          today: '2026-10-04',
        }),
      ),
    ).toHaveLength(0)
    expect(
      mine(
        await store.claimForCycle({
          ...input,
          now: new Date('2026-10-05T12:00:00.000Z'),
          today: '2026-10-05',
        }),
      ),
    ).toHaveLength(1)
    // Vence quando o dia passou do limite (o ciclo manda hoje − 30): o próprio dia ainda vale.
    expect(await store.expireScheduled('2026-10-03', new Date())).toBeGreaterThanOrEqual(0)
    expect((await store.get(ready?.id ?? '', accountId))?.status).toBe('scheduled')
    expect(await store.expireScheduled('2026-10-04', new Date())).toBeGreaterThanOrEqual(1)
    expect((await store.get(ready?.id ?? '', accountId))?.status).toBe('expired')
  }, 30_000)

  test('lote 15: a troca na hora com pool de uma conexão; a linha entra na trava, a antiga cancelada depois', async () => {
    clearOfferCache()
    clearPrimaryOfferCache()
    const gw = createFakeGateway()
    const product = (sku: string) => ({
      id: crypto.randomUUID(),
      sku,
      name: sku,
      audience: 'kids' as const,
      status: 'active',
    })
    const codeMonthly: CommerceCatalogOffer = {
      id: crypto.randomUUID(),
      slug: 'plano-familia-codigo-mensal',
      name: 'Plano pelo código',
      status: 'active',
      isAvailable: true,
      priceCents: 6990,
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      installmentsMax: null,
      accessMode: 'billing_cycle',
      accessDurationValue: null,
      accessDurationUnit: null,
      product: product('plano-familia-codigo'),
      content: { paymentMethods: ['card'] },
      includes: [],
    }
    const community: CommerceCatalogOffer = {
      ...codeMonthly,
      id: crypto.randomUUID(),
      slug: 'comunidade-dos-criadores-mensal',
      name: 'Comunidade',
      priceCents: 9700,
      product: product('comunidade-dos-criadores'),
      content: null,
    }
    const byRef = new Map(
      [codeMonthly, community].flatMap((offer) => [
        [offer.slug, offer],
        [offer.id, offer],
      ]),
    )
    gw.gateway.getOffer = async (ref) =>
      byRef.has(ref) ? { status: 200, body: byRef.get(ref) } : { status: 404, body: null }
    for (const offer of [codeMonthly, community])
      gw.setOfferConfig(offer.slug, {
        priceCents: offer.priceCents,
        pricingMode: 'subscription',
        billingIntervalMonths: 1,
        productSku: offer.product.sku,
      })
    const account = {
      userId: crypto.randomUUID(),
      email: 'pg-troca@example.test',
      name: 'Ana Souza',
      audience: 'kids',
    }
    const oldSub = crypto.randomUUID()
    const paidPayment = crypto.randomUUID()
    gw.gateway.getCommerceAccess = async () => ({
      status: 200,
      body: {
        items: [
          {
            productId: crypto.randomUUID(),
            offerId: codeMonthly.id,
            subscriptionId: oldSub,
            expiresAt: '2026-10-06T03:00:00.000Z',
            grantedAt: '2026-09-03T03:00:00.000Z',
            accessType: 'all_kids_courses',
            kind: 'paid',
          },
        ],
      },
    })
    gw.gateway.getSubscription = async (id) =>
      id === oldSub
        ? {
            status: 200,
            body: {
              id: oldSub,
              status: 'ACTIVE',
              intervalMonths: 1,
              amountInCents: '6990',
              card: { brand: 'visa', last4: '4321' },
              cancelRequestedAt: null,
              billing: {
                nextExecution: '2026-10-03',
                scheduleObservedAt: null,
                paidPeriod: {
                  startsAt: '2026-09-03T03:00:00.000Z',
                  endsAt: '2026-10-03T03:00:00.000Z',
                },
                paidCycle: { paymentId: paidPayment, amountInCents: 6990, paidAt: null },
              },
              pendingOperation: null,
            },
          }
        : { status: 404, body: null }
    let subs = 0
    gw.gateway.createSubscription = async (input, idempotencyKey) => {
      gw.calls.createSubscription.push({ input, idempotencyKey })
      subs++
      return {
        status: 201,
        body: {
          id: `sub-pg-${subs}`,
          status: 'ACTIVE',
          firstPayment: { id: `c1000000-0000-4000-8000-00000000000${subs}`, status: 'PAID' },
        },
      }
    }
    const repo = createFunnelRepo(db)
    // A compra antiga: o lead dono da reivindicação do grupo.
    const { id: oldLead } = await repo.createLead('kids/member-commerce')
    await repo.updateLead(oldLead, {
      buyerUserId: account.userId,
      offerRef: codeMonthly.slug,
      subscriptionId: oldSub,
      paymentId: paidPayment,
      paidAt: new Date('2026-09-03T03:00:00.000Z'),
      membersGrantedAt: new Date('2026-09-03T03:00:01.000Z'),
    })
    await sql`insert into funil.member_product_claims (account_id, product_id, checkout_id, lead_id) values (${account.userId}, ${FAMILY_PLAN_CLAIM_KEY}, ${crypto.randomUUID()}, ${oldLead})`
    const store = createMemberCommerceStore(db)
    const grantMembers = makeGrantMembers({
      gateway: gw.gateway,
      resolveOffer: () => null,
      repo,
      afterGrant: makeCompletePlanChanges({
        gateway: gw.gateway,
        store,
        now: () => new Date('2026-09-03T15:00:00.000Z'),
      }),
    })
    const deps: MemberCommerceDeps = {
      internalToken: 'test',
      store,
      repo,
      gateway: gw.gateway,
      checkout: { grantMembers },
      funnelUrl: 'https://example.test',
      termsForOffer: () => ({ url: 'https://example.test/termos', version: 'pg' }),
      now: () => new Date('2026-09-03T15:00:00.000Z'),
    }
    const call = async (body: Record<string, unknown>, action: string) =>
      handleMemberCommerce(
        new Request('http://localhost', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-internal-token': 'test' },
          body: JSON.stringify({ account, ...body }),
        }),
        action,
        deps,
      )
    const origin = { kind: 'family-plan', offerRef: community.slug }
    const opened = await (await call({ origin, offerRef: community.slug }, 'inspect')).json()
    expect(opened.planChange).toMatchObject({ firstChargeCents: 2710, creditCents: 6990 })
    const paid = await call(
      {
        origin,
        offerRef: community.slug,
        checkoutId: opened.checkoutId,
        data: {
          method: 'card',
          acceptedTerms: true,
          termsVersion: 'pg',
          token: 'token',
          brand: 'visa',
          last4: '1111',
          contact: { cpf: '52998224725', telefone: '11988887777' },
          birth: '1990-05-10',
          address: {
            street: 'Rua das Flores',
            number: '100',
            neighborhood: 'Centro',
            zipcode: '01001000',
            city: 'São Paulo',
            state: 'SP',
          },
          expectedPriceCents: 2710,
        },
      },
      'pay',
    )
    expect(paid.status).toBe(200)
    expect(subs).toBe(1)
    expect(gw.calls.createSubscription[0]?.input).toMatchObject({
      amountInCents: 9700,
      firstChargeAmountInCents: 2710,
    })
    const rows =
      await sql`select status, mode, old_cancel, credit_cents, first_charge_cents, from_subscription_id, from_lead_id from funil.plan_changes where account_id = ${account.userId}`
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      status: 'completed',
      mode: 'now',
      old_cancel: 'confirmed',
      credit_cents: 6990,
      first_charge_cents: 2710,
      from_subscription_id: oldSub,
      from_lead_id: oldLead,
    })
    expect(gw.calls.planChangeCancels.map((c) => c.id)).toEqual([oldSub])
    // A reivindicação do grupo passou à compra nova.
    const claims =
      await sql`select checkout_id from funil.member_product_claims where account_id = ${account.userId}`
    expect(claims.map((row) => row.checkout_id)).toEqual([opened.checkoutId])
  }, 30_000)
})
