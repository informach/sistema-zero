import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { createFunnelRepo } from '../../src/db/repo'
import {
  componentAcceptances,
  familyOrders,
  fulfillmentOperations,
  schema,
} from '../../src/db/schema'
import { createGatewayClient } from '../../src/lib/gateway-client'
import { createFamilyOrderService } from '../../src/server/checkout-components'
import { gatewayMembersDelivery } from '../../src/server/family-order/gateway-adapters'
import { createFamilyOrderStore } from '../../src/server/family-order/store'
import { handlePaymentWebhook } from '../../src/server/webhook'
import {
  ANNUAL_LIBRARY,
  acceptancesFor,
  CARD,
  familyQuote,
  inMemoryCredits,
  MONTHLY_PLAN,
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
function membersReady(stdout: ReadableStream<Uint8Array>) {
  return new Promise<{ port: number; databaseUrl: string }>((resolveReady, reject) => {
    const reader = stdout.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let found = false
    void (async () => {
      for (;;) {
        const chunk = await reader.read()
        if (chunk.done) break
        if (found) continue
        buffer += decoder.decode(chunk.value, { stream: true })
        const line = buffer.split('\n').find((text) => text.startsWith(P105_READY))
        if (line) {
          found = true
          resolveReady(JSON.parse(line.slice(P105_READY.length)))
        }
      }
      if (!found) reject(new Error('Members do probe encerrou antes de subir.'))
    })()
  })
}

const P105_READY = 'P105_MEMBERS_READY '
const funnelUrl = process.env.FAMILY_ORDERS_TEST_DATABASE_URL
const membersUrl = process.env.ACCESS_RIGHTS_TEST_DATABASE_URL
if (process.env.FAMILY_ORDERS_TEST_REQUIRED === '1' && (!funnelUrl || !membersUrl))
  throw new Error('FAMILY_ORDERS_TEST_DATABASE_URL e ACCESS_RIGHTS_TEST_DATABASE_URL obrigatórias.')
const MEMBERS_TOKEN = 'p105-members-internal-token-0123456789'
const FUNNEL_TOKEN = 'p105-funnel-internal-token'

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
  let membersSql: ReturnType<typeof postgres>
  let membersBase = ''
  let gatewayProxy: ReturnType<typeof Bun.serve>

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
    members = Bun.spawn(['bun', 'tests/support/serve-members-for-p105.ts'], {
      cwd: resolve(import.meta.dir, '../../../members'),
      env: {
        ...process.env,
        ACCESS_RIGHTS_TEST_DATABASE_URL: membersUrl,
        P105_MEMBERS_INTERNAL_TOKEN: MEMBERS_TOKEN,
      },
      stdin: 'pipe',
      stdout: 'pipe',
      stderr: 'inherit',
    })
    const ready = await membersReady(members.stdout as ReadableStream<Uint8Array>)
    membersBase = `http://127.0.0.1:${ready.port}`
    membersSql = postgres(ready.databaseUrl, { max: 1, onnotice: () => {} })
    // Faz o papel do Gateway: injeta o token interno e o consumer autenticado do funil.
    gatewayProxy = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      async fetch(request) {
        const url = new URL(request.url)
        return fetch(`${membersBase}${url.pathname}`, {
          method: request.method,
          headers: {
            'content-type': 'application/json',
            'x-internal-token': MEMBERS_TOKEN,
            'x-consumer-id': 'funnel',
          },
          body: await request.text(),
        })
      },
    })
  }, 180_000)

  afterAll(async () => {
    gatewayProxy?.stop(true)
    await membersSql?.end({ timeout: 2 })
    if (members) {
      members.kill('SIGTERM')
      await members.exited
    }
    await client?.end({ timeout: 2 })
    if (admin) {
      await admin.unsafe(`drop database if exists "${funnelDb}"`)
      await admin.end({ timeout: 2 })
    }
  }, 60_000)

  function purchase(items: Parameters<typeof familyQuote>[0]) {
    const stages = pendingStageDoubles()
    const payments = recordingPayments()
    const quote = familyQuote(items)
    const service = createFamilyOrderService({
      store: createFamilyOrderStore(db),
      catalog: { claim: async () => quote },
      family: stages.family,
      libraries: stages.libraries,
      workshops: stages.workshops,
      payments: payments.port,
      credits: inMemoryCredits(0).port,
      members: gatewayMembersDelivery(
        createGatewayClient({
          baseUrl: `http://127.0.0.1:${gatewayProxy.port}`,
          consumerId: 'funnel',
          hmacSecret: 'p105-probe',
        }),
      ),
      clock: () => new Date('2026-12-01T12:03:00.000Z'),
      log: () => {},
    })
    const accountId = randomUUID()
    return {
      stages,
      payments,
      quote,
      accountId,
      service,
      create: () =>
        service.create({
          accountId,
          idempotencyKey: randomUUID(),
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
      expect(grant.ends_at?.toISOString()).toBe('2027-01-01T12:05:00.000Z')
    }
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
      (grant) => grant.ends_at?.toISOString() === '2027-02-01T12:00:00.000Z',
    )
    expect(renewed).toHaveLength(initial.length)
    expect((await service.status(accountId, order.orderId)).state).toBe('fulfilled')
  }, 120_000)
})
