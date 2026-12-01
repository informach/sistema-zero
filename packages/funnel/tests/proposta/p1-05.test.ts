import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { createFunnelRepo } from '../../src/db/repo'
import { fulfillmentOperations, schema } from '../../src/db/schema'
import { createGatewayClient } from '../../src/lib/gateway-client'
import { createFamilyOrderService } from '../../src/server/checkout-components'
import { gatewayMembersDelivery } from '../../src/server/family-order/gateway-adapters'
import { createFamilyOrderStore } from '../../src/server/family-order/store'
import { handlePaymentWebhook } from '../../src/server/webhook'
import {
  ANNUAL_LIBRARY,
  acceptancesFor,
  familyQuote,
  inMemoryCredits,
  pendingStageDoubles,
  recordingPayments,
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

  const sut: ProbeP105 = {
    async deliverPaidOrderTwice() {
      const stages = pendingStageDoubles()
      const payments = recordingPayments()
      const quote = familyQuote([ANNUAL_LIBRARY])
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
      const order = await service.create({
        accountId,
        idempotencyKey: randomUUID(),
        quoteId: quote.snapshot.id,
        checkoutContextId: quote.checkoutContextId,
        acceptances: acceptancesFor(quote),
        payer: {
          name: 'Responsável Teste',
          email: 'responsavel@example.invalid',
          document: '00000000000',
          phone: '11999999999',
          birth: '1990-01-01',
          address: { zipcode: '01000000' },
        },
        oneTimeMethod: { kind: 'pix' },
      })
      const [charge] = [...payments.ids.values()]
      const body = JSON.stringify({
        event: 'payment.paid',
        data: { paymentId: charge?.paymentId, paidAt: '2026-12-01T12:05:00.000Z' },
      })
      // O mesmo pagamento entregue duas vezes, com ids de entrega diferentes (reentrega real).
      for (const deliveryId of ['probe-1', 'probe-2']) {
        const response = await handlePaymentWebhook(
          new Request('http://funnel.test/api/webhooks/payments', {
            method: 'POST',
            headers: { 'x-internal-token': FUNNEL_TOKEN, 'x-delivery-id': deliveryId },
            body,
          }),
          {
            repo: createFunnelRepo(db),
            internalToken: FUNNEL_TOKEN,
            fulfill: async () => {},
            familyOrders: service,
          },
        )
        expect(response.status).toBe(200)
      }
      const component = (await service.status(accountId, order.orderId)).components[0]
      const [operation] = await db
        .select()
        .from(fulfillmentOperations)
        .where(eq(fulfillmentOperations.orderId, order.orderId))
      const sources = await membersSql<{ id: string; version: number }[]>`
        select id, version from members.access_grant_sources where kind = 'purchase'
          and id = ${(operation?.receipt as { source?: { id?: string } } | null)?.source?.id ?? ''}::uuid`
      const grants = await membersSql<{ ends_at: Date; status: string; resource: unknown }[]>`
        select ends_at, status, resource from members.access_grants
        where source_kind = 'purchase' and source_id = ${sources[0]?.id ?? randomUUID()}::uuid`
      const accepted = quote.components[0]?.terms
      const snapshotTerms = order.components[0]
      return {
        grantCount: sources.length * grants.filter((grant) => grant.status === 'active').length,
        sourceTermsPreserved:
          Boolean(accepted) &&
          snapshotTerms?.componentId === quote.components[0]?.componentId &&
          grants[0]?.ends_at.toISOString() === '2027-12-01T12:05:00.000Z' &&
          JSON.stringify(grants[0]?.resource) ===
            JSON.stringify({
              kind: 'activity_library',
              libraryId: stages.libraryId,
              catalogAudience: 'family',
            }) &&
          component?.period?.endsAt === '2027-12-01T12:05:00.000Z',
        operationStatus: operation?.state ?? 'missing',
      }
    },
  }

  test('pagamento entregue duas vezes: uma licença, termos e vigência do snapshot, operação concluída', async () => {
    await assertP105(sut)
  }, 120_000)
})
