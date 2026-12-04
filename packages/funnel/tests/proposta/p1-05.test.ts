import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { familyQuoteLibraryScope } from '@sistemazero/core/family-commerce'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { z } from 'zod'
import gatewayConfig from '../../../api-gateway/gateway.config'
import { createApplication as createGatewayApplication } from '../../../api-gateway/src/composition-root'
import { activityLibraryGatewayRoutes } from '../../../api-gateway/src/infrastructure/config/activity-library-routes'
import { loadEnv as loadGatewayEnv } from '../../../api-gateway/src/infrastructure/config/env'
import { familyOrderGatewayRoutes } from '../../../api-gateway/src/infrastructure/config/family-order-routes'
import { createFunnelRepo } from '../../src/db/repo'
import {
  componentAcceptances,
  familyOrders,
  fulfillmentOperations,
  schema,
} from '../../src/db/schema'
import { createGatewayClient } from '../../src/lib/gateway-client'
import { createFamilyOrderService } from '../../src/server/checkout-components'
import {
  gatewayFamilyAuthority,
  gatewayLibraryDirectory,
  gatewayMembersDelivery,
} from '../../src/server/family-order/gateway-adapters'
import { FamilyOrderConflictError, type PaymentsPort } from '../../src/server/family-order/ports'
import { createFamilyOrderStore } from '../../src/server/family-order/store'
import { handlePaymentWebhook } from '../../src/server/webhook'
import {
  ANNUAL_LIBRARY,
  acceptancesFor,
  CARD,
  courseCreditFacts,
  familyQuote,
  inMemoryCredits,
  MONTHLY_PLAN,
  memoryCourseCreditAuthorizations,
  PAYER,
  paymentEvents,
  pendingStageDoubles,
  recordingPayments,
  verifiedPeriod,
} from '../fixtures/family-order'

/** Contrato de aceite da P1-05 (plano da fase 1, §P1-05). */
export type ProbeP105 = {
  deliverPaidOrderTwice(): Promise<{
    grantCount: number
    sourceTermsPreserved: boolean
    operationStatus: string
  }>
}

export async function assertP105(sut: ProbeP105) {
  const r = await sut.deliverPaidOrderTwice()
  expect(r.grantCount).toBe(1)
  expect(r.sourceTermsPreserved).toBe(true)
  expect(r.operationStatus).toBe('completed')
}

/**
 * Lê a saída do Members até a linha de prontidão e continua drenando o resto (os logs do serviço
 * também saem no stdout; sem drenar, o pipe enche e o processo filho trava).
 */
const AuthFamilySchema = z.object({
  accountId: z.uuid(),
  guardianId: z.uuid(),
  familyId: z.uuid(),
  profileId: z.uuid(),
})
type AuthFamily = z.infer<typeof AuthFamilySchema>
function membersReady(stdout: ReadableStream<Uint8Array>, prefix = P105_READY) {
  return new Promise<{
    port: number
    databaseUrl?: string
    libraryId?: string
    librarySlug?: string
    families?: AuthFamily[]
  }>((resolveReady, reject) => {
    const reader = stdout.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let found = false
    void (async () => {
      try {
        for (;;) {
          const chunk = await reader.read()
          if (chunk.done) break
          if (found) continue
          buffer += decoder.decode(chunk.value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() ?? ''
          const line = lines.find((text) => text.startsWith(prefix))
          if (!line) continue
          found = true
          resolveReady(
            z
              .object({
                port: z.number().int().positive(),
                databaseUrl: z.string().optional(),
                libraryId: z.uuid().optional(),
                librarySlug: z.string().optional(),
                families: z.array(AuthFamilySchema).optional(),
              })
              .parse(JSON.parse(line.slice(prefix.length))),
          )
        }
        if (!found) reject(new Error('Members do probe encerrou antes de subir.'))
      } catch (error) {
        reject(error)
      }
    })()
  })
}

const P105_READY = 'P105_MEMBERS_READY '
const funnelUrl = process.env.FAMILY_ORDERS_TEST_DATABASE_URL
const membersUrl = process.env.ACCESS_RIGHTS_TEST_DATABASE_URL
if (process.env.FAMILY_ORDERS_TEST_REQUIRED === '1' && (!funnelUrl || !membersUrl))
  throw new Error('FAMILY_ORDERS_TEST_DATABASE_URL e ACCESS_RIGHTS_TEST_DATABASE_URL obrigatórias.')
const MEMBERS_TOKEN = 'p105-commercial-delivery-only-token-0123456789'
const FUNNEL_TOKEN = 'p105-funnel-internal-token'
const AUTH_TOKEN = 'p105-auth-private-test-token-0123456789'
const FUNNEL_HMAC = 'p105-funnel-hmac-test-secret-0123456789'

async function stopFixture(child: ReturnType<typeof Bun.spawn>) {
  const input = child.stdin
  if (!input || typeof input !== 'object')
    throw new Error('Probe sem stdin para fechamento gracioso')
  await input.end()
  const code = await child.exited
  if (code !== 0) throw new Error(`Probe encerrou com falha: ${code}`)
}

/**
 * Conector real: Funnel (rotas do webhook, serviço e Postgres com migrations oficiais) e o Members
 * completo em outro processo (createApplication real, migrations oficiais), ligados por um
 * repassador que faz o papel do Gateway (token interno e consumer `funnel`). Dublês rotulados só
 * para as etapas abertas (família e perfis da P1-02, biblioteca publicada da P1-10).
 */
describe.skipIf(!funnelUrl || !membersUrl)('P1-05: probe com Funnel e Members reais', () => {
  const funnelDb = `funnel_p105_probe_${randomUUID().replaceAll('-', '')}`
  let admin: ReturnType<typeof postgres>
  let client: ReturnType<typeof postgres>
  let db: ReturnType<typeof drizzle<typeof schema>>
  let members: ReturnType<typeof Bun.spawn>
  let auth: ReturnType<typeof Bun.spawn>
  let authSql: ReturnType<typeof postgres>
  let authBase = ''
  let authStopped = false
  const families: AuthFamily[] = []
  let membersSql: ReturnType<typeof postgres>
  let membersBase = ''
  let publishedLibrary: { id: string; slug: string }
  let paymentsProducer: ReturnType<typeof Bun.spawn>
  let paymentsBase = ''
  let gatewayBase = ''
  let gatewayApplication: Awaited<ReturnType<typeof createGatewayApplication>>

  beforeAll(async () => {
    const base = new URL(funnelUrl as string)
    base.pathname = '/postgres'
    admin = postgres(base.toString(), { max: 1, onnotice: () => {} })
    await admin.unsafe(`create database "${funnelDb}"`)
    base.pathname = `/${funnelDb}`
    client = postgres(base.toString(), { max: 4, onnotice: () => {} })
    db = drizzle(client, { schema, casing: 'snake_case' })
    await migrate(db, {
      migrationsFolder: resolve(import.meta.dir, '../../src/db/migrations'),
      migrationsTable: 'funil_migrations',
    })
    auth = Bun.spawn(['bun', 'tests/support/serve-auth-for-p105.ts'], {
      cwd: resolve(import.meta.dir, '../../../auth'),
      env: {
        ...process.env,
        P105_AUTH_TEST_DATABASE_URL: funnelUrl,
        P105_AUTH_INTERNAL_TOKEN: AUTH_TOKEN,
      },
      stdin: 'pipe',
      stdout: 'pipe',
      stderr: 'inherit',
    })
    const authStdout = auth.stdout
    if (!(authStdout instanceof ReadableStream)) throw new Error('Sem stdout do probe Auth.')
    const authReady = await membersReady(authStdout, 'P105_AUTH_READY ')
    if (!authReady.databaseUrl || !authReady.families)
      throw new Error('Auth não informou os fatos sintéticos.')
    authBase = `http://127.0.0.1:${authReady.port}`
    authSql = postgres(authReady.databaseUrl, { max: 1, onnotice() {} })
    families.push(...authReady.families)
    members = Bun.spawn(['bun', 'tests/support/serve-members-for-p105.ts'], {
      cwd: resolve(import.meta.dir, '../../../members'),
      env: {
        ...process.env,
        ACCESS_RIGHTS_TEST_DATABASE_URL: membersUrl,
        P105_MEMBERS_DELIVERY_TOKEN: MEMBERS_TOKEN,
        P105_AUTH_BASE_URL: authBase,
        P105_AUTH_INTERNAL_TOKEN: AUTH_TOKEN,
      },
      stdin: 'pipe',
      stdout: 'pipe',
      stderr: 'inherit',
    })
    const membersStdout = members.stdout
    if (!(membersStdout instanceof ReadableStream)) throw new Error('Sem stdout do probe Members')
    const ready = await membersReady(membersStdout)
    membersBase = `http://127.0.0.1:${ready.port}`
    if (!ready.databaseUrl) throw new Error('O probe Members não informou seu banco.')
    if (!ready.libraryId || !ready.librarySlug)
      throw new Error('O probe não publicou a biblioteca real.')
    publishedLibrary = { id: ready.libraryId, slug: ready.librarySlug }
    membersSql = postgres(ready.databaseUrl, { max: 1, onnotice: () => {} })
    paymentsProducer = Bun.spawn(['bun', 'tests/support/serve-canonical-period-for-p105.ts'], {
      cwd: resolve(import.meta.dir, '../../../payments'),
      env: { ...process.env, P105_PAYMENTS_TEST_DATABASE_URL: funnelUrl },
      stdin: 'pipe',
      stdout: 'pipe',
      stderr: 'inherit',
    })
    const paymentsStdout = paymentsProducer.stdout
    if (!(paymentsStdout instanceof ReadableStream)) throw new Error('Sem stdout do probe Payments')
    const paymentsReady = await membersReady(paymentsStdout, 'P105_PAYMENTS_READY ')
    paymentsBase = `http://127.0.0.1:${paymentsReady.port}`
    const authorityRoute = gatewayConfig.routes.find(
      (route) => route.id === 'auth-internal-family-commerce-authority',
    )
    if (!authorityRoute) throw new Error('Rota comercial Auth ausente do Gateway canônico.')
    const gatewaySocket = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      fetch: () => new Response(null),
    })
    const gatewayPort = gatewaySocket.port
    await gatewaySocket.stop(true)
    gatewayBase = `http://127.0.0.1:${gatewayPort}`
    gatewayApplication = await createGatewayApplication(
      loadGatewayEnv({
        NODE_ENV: 'test',
        LOG_LEVEL: 'error',
        HOST: '127.0.0.1',
        PORT: String(gatewayPort),
      }),
      {
        rawConfig: {
          consumers: [
            { id: 'funnel', hmacSecret: FUNNEL_HMAC, allowedCidrs: ['127.0.0.0/8', '::1/128'] },
          ],
          services: {
            auth: { name: 'auth', upstreamGroups: { default: [{ id: 'auth', url: authBase }] } },
            members: {
              name: 'members',
              upstreamGroups: { default: [{ id: 'members', url: membersBase }] },
            },
          },
          routes: [
            {
              ...authorityRoute,
              transforms: [
                { type: 'header-inject', options: { headers: { 'x-internal-token': AUTH_TOKEN } } },
              ],
            },
            ...familyOrderGatewayRoutes({
              deliveryToken: MEMBERS_TOKEN,
              membersInternalToken: 'p105-members-general-test-token-0123456789',
            }).filter((route) => route.service === 'members'),
            ...activityLibraryGatewayRoutes([
              {
                type: 'header-inject',
                options: {
                  headers: { 'x-internal-token': 'p105-members-general-test-token-0123456789' },
                },
              },
            ]).filter((route) => route.id === 'members-activity-libraries-internal-published'),
          ],
        },
      },
    )
    // Pipeline Gateway real: HMAC, remoção/injeção de cabeçalhos e fetch dos produtores reais.
    await gatewayApplication.start()
    const firstFamily = families[0]
    if (!firstFamily) throw new Error('Família Auth ausente.')
    const checked = await createGatewayClient({
      baseUrl: gatewayBase,
      consumerId: 'funnel',
      hmacSecret: FUNNEL_HMAC,
    }).postSigned('/auth/internal/family-commerce-authority', {
      op: 'checkout_scope',
      accountId: firstFamily.accountId,
    })
    expect(checked).toMatchObject({
      status: 200,
      body: { op: 'checkout_scope', family: { familyId: firstFamily.familyId } },
    })
  }, 180_000)

  afterAll(async () => {
    const failures: unknown[] = []
    const attempt = async (action: () => unknown) => {
      try {
        await action()
      } catch (error) {
        failures.push(error)
      }
    }
    await attempt(() => gatewayApplication?.stop())
    if (paymentsProducer) {
      await attempt(() => stopFixture(paymentsProducer))
    }
    await attempt(() => membersSql?.end({ timeout: 2 }))
    if (members) {
      await attempt(() => stopFixture(members))
    }
    await attempt(() => authSql?.end({ timeout: 2 }))
    if (auth && !authStopped) await attempt(() => stopFixture(auth))
    await attempt(() => client?.end({ timeout: 2 }))
    if (admin) {
      await attempt(() => admin.unsafe(`drop database if exists "${funnelDb}"`))
      await attempt(() => admin.end({ timeout: 2 }))
    }
    if (failures.length)
      throw new AggregateError(failures, 'Falha na limpeza dos processos/bancos do probe P1-05')
  }, 60_000)

  function purchase(items: Parameters<typeof familyQuote>[0], paymentsPort?: PaymentsPort) {
    const family = families.shift()
    if (!family) throw new Error('Família sintética Auth ausente.')
    const stages = pendingStageDoubles(family.familyId, publishedLibrary.id)
    const payments = recordingPayments()
    const quote = familyQuote(
      items.map((item) =>
        item.benefits.library === null
          ? item
          : {
              ...item,
              benefits: { ...item.benefits, library: publishedLibrary.slug },
            },
      ),
    )
    const gateway = createGatewayClient({
      baseUrl: gatewayBase,
      consumerId: 'funnel',
      hmacSecret: FUNNEL_HMAC,
    })
    const service = createFamilyOrderService({
      store: createFamilyOrderStore(db),
      catalog: { scope: async () => familyQuoteLibraryScope(quote), claim: async () => quote },
      family: gatewayFamilyAuthority(gateway),
      libraries: gatewayLibraryDirectory(gateway),
      workshops: stages.workshops,
      payments: paymentsPort ?? payments.port,
      credits: inMemoryCredits(0).port,
      courseCredits: courseCreditFacts().port,
      courseCreditAuthorizations: memoryCourseCreditAuthorizations(),
      members: gatewayMembersDelivery(
        createGatewayClient({
          baseUrl: gatewayBase,
          consumerId: 'funnel',
          hmacSecret: FUNNEL_HMAC,
        }),
      ),
      clock: () => new Date(),
      log: () => {},
    })
    const accountId = family.accountId
    return {
      stages,
      payments,
      quote,
      accountId,
      family,
      service,
      create: (idempotencyKey = randomUUID()) =>
        service.create({
          accountId,
          idempotencyKey,
          quoteId: quote.snapshot.id,
          checkoutContextId: quote.checkoutContextId,
          acceptances: acceptancesFor(quote),
          payer: PAYER,
          oneTimeMethod: { kind: 'pix' },
          recurringCard: CARD,
        }),
      /** Webhook real do funil; cada chamada é uma entrega diferente (reentrega de verdade). */
      async webhook(body: unknown) {
        const response = await handlePaymentWebhook(
          new Request('http://funnel.test/api/webhooks/payments', {
            method: 'POST',
            headers: { 'x-internal-token': FUNNEL_TOKEN, 'x-delivery-id': randomUUID() },
            body: JSON.stringify(body),
          }),
          {
            repo: createFunnelRepo(db),
            internalToken: FUNNEL_TOKEN,
            fulfill: async () => {},
            familyOrders: service,
          },
        )
        expect(response.status).toBe(200)
      },
    }
  }
  /** Fontes de compra da família, lidas no banco do Members (não no recibo do funil). */
  const sourcesOf = (familyId: string) =>
    membersSql<{ id: string; version: number; state: string }[]>`
      select id, version, state from members.access_grant_sources
      where kind = 'purchase' and beneficiary_kind = 'family' and beneficiary_id = ${familyId}::uuid`
  const activeGrants = (sourceId: string) =>
    membersSql<{ starts_at: Date; ends_at: Date | null; resource: { kind: string } }[]>`
      select starts_at, ends_at, resource from members.access_grants
      where source_kind = 'purchase' and source_id = ${sourceId}::uuid and status = 'active'`
  const paidEndsOf = async (sourceId: string) =>
    (
      await membersSql<{ period_ends_at: Date }[]>`
        select period_ends_at from members.purchase_source_periods
        where source_kind = 'purchase' and source_id = ${sourceId}::uuid
        order by period_starts_at`
    ).map((row) => row.period_ends_at.toISOString())

  const sut: ProbeP105 = {
    async deliverPaidOrderTwice() {
      const { stages, payments, quote, service, create, webhook } = purchase([ANNUAL_LIBRARY])
      const order = await create()
      const paidAt = '2026-12-01T12:05:00.000Z'
      for (let delivery = 0; delivery < 2; delivery++)
        await webhook(paymentEvents.oneTimePaid(payments.oneTime(), paidAt))
      const operations = await db
        .select()
        .from(fulfillmentOperations)
        .where(eq(fulfillmentOperations.orderId, order.orderId))
      const sources = await sourcesOf(stages.familyId)
      const grants = sources[0] ? await activeGrants(sources[0].id) : []
      const [accepted] = await db
        .select()
        .from(componentAcceptances)
        .where(eq(componentAcceptances.orderId, order.orderId))
      const [stored] = await db
        .select()
        .from(familyOrders)
        .where(eq(familyOrders.id, order.orderId))
      const terms = quote.components[0]?.terms
      const sourceOffer = stored?.snapshot.components[0]?.sourceOffer
      expect(await service.runCycle()).toBe(0)
      return {
        grantCount: sources.length === 1 ? grants.length : -sources.length,
        sourceTermsPreserved:
          terms !== undefined &&
          accepted?.termsVersion === terms.version &&
          accepted.termsSha256 === terms.sha256 &&
          sourceOffer?.termsVersion === terms.version &&
          sourceOffer.termsSha256 === terms.sha256 &&
          grants[0]?.starts_at.toISOString() === paidAt &&
          grants[0].ends_at?.toISOString() === '2027-12-01T12:05:00.000Z' &&
          JSON.stringify(Object.entries(grants[0].resource).sort()) ===
            JSON.stringify(
              Object.entries({
                kind: 'activity_library',
                libraryId: stages.libraryId,
                catalogAudience: 'family',
              }).sort(),
            ),
        operationStatus: operations.length === 1 ? (operations[0]?.state ?? '') : 'duplicada',
      }
    },
  }

  test('pagamento entregue duas vezes: uma licença, termos e vigência do snapshot, operação concluída', async () => {
    await assertP105(sut)
  }, 120_000)

  test('captura inicial sem período espera; confirmação canônica entrega e a renovação avança', async () => {
    const { stages, payments, accountId, service, create, webhook } = purchase([MONTHLY_PLAN])
    const order = await create()
    const { paymentId, subscriptionId } = payments.subscription()
    const first = paymentEvents.firstCyclePaid(
      paymentId,
      subscriptionId,
      '2026-12-01T12:05:00.000Z',
    )
    for (let delivery = 0; delivery < 2; delivery++) await webhook(first)
    expect(await sourcesOf(stages.familyId)).toHaveLength(0)
    // A confirmação financeira é explícita; o Funnel não estima a vigência.
    const confirmed = paymentEvents.periodConfirmed(
      paymentId,
      subscriptionId,
      '2026-12-01T12:05:00.000Z',
      verifiedPeriod('2026-12-01T12:05:00.000Z', '2027-01-01T12:05:00.000Z'),
    )
    for (let delivery = 0; delivery < 2; delivery++) await webhook(confirmed)
    const [source] = await sourcesOf(stages.familyId)
    if (!source) throw new Error('O Members não recebeu a fonte da compra.')
    expect(source).toMatchObject({ version: 1, state: 'confirmed' })
    const initial = await activeGrants(source.id)
    expect(initial.map((grant) => grant.resource.kind).sort()).toEqual([
      'arquipelago',
      'free_tool',
      'free_tool',
      'free_tool',
      'free_tool',
      'journey',
    ])
    for (const grant of initial) {
      expect(grant.starts_at.toISOString()).toBe('2026-12-01T12:05:00.000Z')
      expect(grant.ends_at?.toISOString()).toBe('2027-01-08T12:05:00.000Z')
    }
    // A carência estende o acesso, nunca o calendário financeiro confirmado pelo Payments.
    expect(await paidEndsOf(source.id)).toEqual(['2027-01-01T12:05:00.000Z'])
    const renewal = paymentEvents.renewalPaid(
      randomUUID(),
      subscriptionId,
      '2027-01-01T12:05:00.000Z',
      verifiedPeriod('2027-01-01T12:00:00.000Z', '2027-02-01T12:00:00.000Z'),
    )
    for (let delivery = 0; delivery < 2; delivery++) await webhook(renewal)
    expect(await sourcesOf(stages.familyId)).toMatchObject([
      { id: source.id, version: 2, state: 'confirmed' },
    ])
    const renewed = (await activeGrants(source.id)).filter(
      (grant) => grant.ends_at?.toISOString() === '2027-02-08T12:00:00.000Z',
    )
    expect(renewed).toHaveLength(initial.length)
    expect(await paidEndsOf(source.id)).toEqual([
      '2027-01-01T12:05:00.000Z',
      '2027-02-01T12:00:00.000Z',
    ])
    expect((await service.status(accountId, order.orderId)).state).toBe('fulfilled')
  }, 120_000)

  test('Payments/SQL real confirma calendário original: aguarda fonte, entrega uma vez e renova sem novo débito', async () => {
    const json = async (route: string, init?: RequestInit): Promise<unknown> => {
      const response = await fetch(`${paymentsBase}${route}`, init)
      if (!response.ok) throw new Error(`Probe Payments recusou ${route}: ${response.status}`)
      return response.json()
    }
    const port: PaymentsPort = {
      lookupPaidOneTime: async () => null,
      createOneTime: async () => {
        throw new Error('Avulso fora deste cenário')
      },
      async createSubscription(input) {
        const result = z.object({ paymentId: z.uuid(), subscriptionId: z.uuid() }).parse(
          await json('/create', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(input),
          }),
        )
        return { state: 'recorded', outcome: 'open', ...result }
      },
      async origin(paymentId) {
        return z
          .object({
            orderId: z.uuid(),
            chargeId: z.uuid(),
            amountCents: z.number().int().positive(),
            subscriptionId: z.uuid(),
          })
          .nullable()
          .parse(await json(`/origin/${paymentId}`))
      },
    }
    const { stages, service, accountId, create, webhook } = purchase([MONTHLY_PLAN], port)
    const order = await create()
    const events = () =>
      json('/events').then((value) =>
        z.array(z.object({ event: z.string(), data: z.unknown() })).parse(value),
      )
    let emitted = await events()
    expect(emitted.map((item) => item.event)).toEqual(['payment.paid'])
    for (const event of emitted) {
      await webhook(event)
      await webhook(event)
    }
    expect(await sourcesOf(stages.familyId)).toHaveLength(0)
    expect(
      (await service.status(accountId, order.orderId)).components.every(
        (component) => component.dependency === 'payments_period',
      ),
    ).toBe(true)
    await json('/initial', { method: 'POST' })
    await json('/initial', { method: 'POST' })
    emitted = await events()
    expect(emitted.filter((item) => item.event === 'payment.paid')).toHaveLength(1)
    expect(
      emitted.filter((item) => item.event === 'payment.subscription_period_confirmed'),
    ).toHaveLength(1)
    for (const event of emitted) {
      await webhook(event)
      await webhook(event)
    }
    const [source] = await sourcesOf(stages.familyId)
    if (!source) throw new Error('Sem fonte real no Members')
    expect(source.version).toBe(1)
    const initial = await activeGrants(source.id)
    expect(initial).toHaveLength(6)
    for (const grant of initial) {
      expect(grant.starts_at.toISOString()).toBe('2026-11-30T03:00:00.000Z')
      expect(grant.ends_at?.toISOString()).toBe('2027-01-07T03:00:00.000Z')
    }
    expect(await paidEndsOf(source.id)).toEqual(['2026-12-31T03:00:00.000Z'])
    await json('/renewal', { method: 'POST' })
    emitted = await events()
    for (const event of emitted) {
      await webhook(event)
      await webhook(event)
    }
    expect((await sourcesOf(stages.familyId)).map((row) => ({ ...row }))).toEqual([
      { id: source.id, version: 2, state: 'confirmed' },
    ])
    const renewed = (await activeGrants(source.id)).filter(
      (grant) => grant.ends_at?.toISOString() === '2027-02-07T03:00:00.000Z',
    )
    expect(renewed).toHaveLength(6)
    expect(await paidEndsOf(source.id)).toEqual([
      '2026-12-31T03:00:00.000Z',
      '2027-01-31T03:00:00.000Z',
    ])
    expect((await service.status(accountId, order.orderId)).state).toBe('fulfilled')
    expect(z.object({ creations: z.number() }).parse(await json('/stats')).creations).toBe(1)
  }, 120_000)

  test('Auth e Members reais selecionam para gestor B, rejeitam perfil estrangeiro/replay revogado e medem a cobertura publicada', async () => {
    const p = purchase([ANNUAL_LIBRARY]),
      legacyId = randomUUID(),
      legacyProductId = randomUUID()
    const legacySnapshot = {
      offerId: legacyId,
      offerSlug: 'pessoal-b',
      productId: legacyProductId,
      sku: 'pessoal-b',
      name: 'Compra pessoal de B',
      kind: 'course',
      accessType: 'all_kids_courses',
      courseRef: null,
      fulfillment: null,
      resolvedAt: new Date().toISOString(),
    }
    await membersSql`insert into members.entitlements(id,user_id,product_id,product_kind,access_type,snapshot,status,source_kind,source_id,granted_at,expires_at,idempotency_key,created_at,updated_at) values(${legacyId},${p.family.guardianId},${legacyProductId},'course','all_kids_courses',${JSON.stringify(legacySnapshot)}::jsonb,'active','manual',${legacyId},now(),'2027-01-01T00:00:00Z',${legacyId},now(),now())`
    const order = await p.create()
    await p.webhook(paymentEvents.oneTimePaid(p.payments.oneTime(), '2026-12-01T12:05:00.000Z'))
    const component = order.components[0],
      foreign = families[0]
    if (!component || !foreign) throw new Error('Componente ou família estrangeira ausente.')
    const command = {
      accountId: p.family.guardianId,
      orderId: order.orderId,
      componentId: component.componentId,
      operationId: randomUUID(),
      profileIds: [p.family.profileId],
    }
    const failure = (work: Promise<unknown>) =>
      work.then(
        () => null,
        (error: unknown) => error,
      )
    expect(
      await failure(p.service.selectProfiles({ ...command, profileIds: [foreign.profileId] })),
    ).toBeInstanceOf(Error)
    const selected = await p.service.selectProfiles(command)
    expect(selected.allocated).toBe(1)
    expect(await p.service.selectProfiles(command)).toEqual(selected)
    const gateway = createGatewayClient({
      baseUrl: gatewayBase,
      consumerId: 'funnel',
      hmacSecret: FUNNEL_HMAC,
    })
    const coverage = await gatewayFamilyAuthority(gateway).coverage({
      accountId: p.accountId,
      familyId: p.family.familyId,
      libraries: [publishedLibrary.slug],
    })
    expect(coverage).toMatchObject({
      activeFamilyPlan: null,
      admittedProfiles: 1,
      gameCoveredProfiles: 0,
      freeToolsCoveredProfiles: 0,
      libraries: [{ library: publishedLibrary.slug, coveredProfiles: 1 }],
    })
    await authSql`update auth.family_accounts set state='recovery_pending',principal_user_id=null,version=version+1 where id=${p.family.familyId}`
    await authSql`update auth.family_members set ends_at=now(),version=version+1 where family_id=${p.family.familyId} and user_id=${p.accountId}`
    expect(await p.service.selectProfiles({ ...command, operationId: randomUUID() })).toMatchObject(
      { allocated: 1 },
    )
    expect(
      await failure(
        gatewayFamilyAuthority(gateway).buyerFamily(p.family.guardianId, p.family.familyId),
      ),
    ).toBeInstanceOf(FamilyOrderConflictError)
    await authSql`update auth.family_members set ends_at=now(),version=version+1 where family_id=${p.family.familyId} and user_id=${p.family.guardianId}`
    expect(await failure(p.service.selectProfiles(command))).toBeInstanceOf(Error)
    expect(
      await failure(
        gatewayMembersDelivery(gateway).selectProfiles(
          {
            operationId: command.operationId,
            orderId: command.orderId,
            componentId: command.componentId,
            beneficiary: { kind: 'family', familyId: p.family.familyId },
            profileIds: command.profileIds,
          },
          command.accountId,
        ),
      ),
    ).toBeInstanceOf(Error)
    expect(await failure(p.service.status(p.family.guardianId, order.orderId))).toBeInstanceOf(
      Error,
    )
    const [stored] = await db.select().from(familyOrders).where(eq(familyOrders.id, order.orderId))
    expect(stored?.accountId).toBe(p.accountId)
    expect(p.payments.calls).toHaveLength(1)
  }, 120_000)

  test('Auth realmente indisponível não transforma replay em nova cobrança nem cobertura zero', async () => {
    const p = purchase([ANNUAL_LIBRARY]),
      key = randomUUID()
    await p.create(key)
    const before = p.payments.calls.length
    await authSql.end({ timeout: 2 })
    await stopFixture(auth)
    authStopped = true
    const error = await p.create(key).then(
      () => null,
      (cause: unknown) => cause,
    )
    expect(error).toBeInstanceOf(Error)
    expect(p.payments.calls).toHaveLength(before)
  }, 120_000)
})
