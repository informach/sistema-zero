import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { z } from 'zod'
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
import type { PaymentsPort } from '../../src/server/family-order/ports'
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
function membersReady(stdout: ReadableStream<Uint8Array>, prefix = P105_READY) {
  return new Promise<{ port: number; databaseUrl?: string; libraryId?: string }>(
    (resolveReady, reject) => {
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
          const line = buffer.split('\n').find((text) => text.startsWith(prefix))
          if (line) {
            found = true
            try {
              resolveReady(
                z
                  .object({
                    port: z.number().int().positive(),
                    databaseUrl: z.string().optional(),
                    libraryId: z.uuid().optional(),
                  })
                  .parse(JSON.parse(line.slice(prefix.length))),
              )
            } catch (error) {
              reject(error)
            }
          }
        }
        if (!found) reject(new Error('Members do probe encerrou antes de subir.'))
      })()
    },
  )
}

const P105_READY = 'P105_MEMBERS_READY '
const funnelUrl = process.env.FAMILY_ORDERS_TEST_DATABASE_URL
const membersUrl = process.env.ACCESS_RIGHTS_TEST_DATABASE_URL
if (process.env.FAMILY_ORDERS_TEST_REQUIRED === '1' && (!funnelUrl || !membersUrl))
  throw new Error('FAMILY_ORDERS_TEST_DATABASE_URL e ACCESS_RIGHTS_TEST_DATABASE_URL obrigatórias.')
const MEMBERS_TOKEN = 'p105-commercial-delivery-only-token-0123456789'
const FUNNEL_TOKEN = 'p105-funnel-internal-token'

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
  let membersSql: ReturnType<typeof postgres>
  let membersBase = ''
  let publishedLibraryId: ReturnType<typeof randomUUID>
  let paymentsProducer: ReturnType<typeof Bun.spawn>
  let paymentsBase = ''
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
        P105_MEMBERS_DELIVERY_TOKEN: MEMBERS_TOKEN,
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
    // Biblioteca publicada pelo fluxo real de autoria no Members de teste (a entrega recusa outra).
    if (!ready.libraryId) throw new Error('O probe Members não publicou a biblioteca.')
    publishedLibraryId = ready.libraryId as ReturnType<typeof randomUUID>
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
    const failures: unknown[] = []
    const attempt = async (action: () => unknown) => {
      try {
        await action()
      } catch (error) {
        failures.push(error)
      }
    }
    await attempt(() => gatewayProxy?.stop(true))
    if (paymentsProducer) {
      await attempt(() => stopFixture(paymentsProducer))
    }
    await attempt(() => membersSql?.end({ timeout: 2 }))
    if (members) {
      await attempt(() => stopFixture(members))
    }
    await attempt(() => client?.end({ timeout: 2 }))
    if (admin) {
      await attempt(() => admin.unsafe(`drop database if exists "${funnelDb}"`))
      await attempt(() => admin.end({ timeout: 2 }))
    }
    if (failures.length)
      throw new AggregateError(failures, 'Falha na limpeza dos processos/bancos do probe P1-05')
  }, 60_000)

  function purchase(items: Parameters<typeof familyQuote>[0], paymentsPort?: PaymentsPort) {
    const stages = pendingStageDoubles(randomUUID(), publishedLibraryId)
    const payments = recordingPayments()
    const quote = familyQuote(items)
    const service = createFamilyOrderService({
      store: createFamilyOrderStore(db),
      catalog: { claim: async () => quote },
      family: stages.family,
      libraries: stages.libraries,
      workshops: stages.workshops,
      payments: paymentsPort ?? payments.port,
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
      expect(grant.ends_at?.toISOString()).toBe('2026-12-31T03:00:00.000Z')
    }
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
      (grant) => grant.ends_at?.toISOString() === '2027-01-31T03:00:00.000Z',
    )
    expect(renewed).toHaveLength(6)
    expect((await service.status(accountId, order.orderId)).state).toBe('fulfilled')
    expect(z.object({ creations: z.number() }).parse(await json('/stats')).creations).toBe(1)
  }, 120_000)
})
