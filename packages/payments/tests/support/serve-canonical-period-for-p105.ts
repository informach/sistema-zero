/** Real Payments services/repositories/outbox in a private database. Only Efí is simulated. */
import { createHash, randomUUID } from 'node:crypto'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { z } from 'zod'
import { CreateSubscriptionService } from '../../src/application/create-subscription/create-subscription.service'
import { HandleSubscriptionNotificationService } from '../../src/application/handle-subscription-notification/handle-subscription-notification.service'
import { ResolveSubscriptionPeriodService } from '../../src/application/subscription-recovery/resolve-subscription-period.service'
import type { CreateCardSubscriptionInput } from '../../src/domain/ports/payment-gateway.port'
import {
  parseCardDetailCharge,
  parseSubscriptionDetail,
} from '../../src/infrastructure/gateways/efi/efi-cobrancas.mapper'
import { parseCreatedCharge } from '../../src/infrastructure/gateways/efi/efi-creation-observation'
import { parseSubscriptionBillingSource } from '../../src/infrastructure/gateways/efi/subscription-billing-source'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleIdempotencyStore } from '../../src/infrastructure/persistence/drizzle/idempotency.store'
import { DrizzlePaymentRepository } from '../../src/infrastructure/persistence/drizzle/payment.repository'
import { DrizzleSubscriptionRepository } from '../../src/infrastructure/persistence/drizzle/subscription.repository'
import { DrizzleSubscriptionOriginReader } from '../../src/infrastructure/persistence/drizzle/subscription-origin.reader'
import { DrizzleSubscriptionPlanRegistry } from '../../src/infrastructure/persistence/drizzle/subscription-plan-registry.repository'
import { DrizzleWebhookInbox } from '../../src/infrastructure/persistence/drizzle/webhook-inbox.repository'
import { FakePixGateway, silentLogger } from '../fakes/in-memory'

const sourceUrl = process.env.P105_PAYMENTS_TEST_DATABASE_URL
if (!sourceUrl) throw new Error('P105_PAYMENTS_TEST_DATABASE_URL ausente')
const url = new URL(sourceUrl)
if (!['127.0.0.1', 'localhost'].includes(url.hostname) || !url.port)
  throw new Error('Probe exige banco local explícito')
const name = `payments_p105_period_${randomUUID().replaceAll('-', '')}`
if (!/^payments_p105_period_[0-9a-f]{32}$/.test(name)) throw new Error('Nome do banco inválido')
url.pathname = '/postgres'
const admin = postgres(url.toString(), { max: 1, onnotice: () => {} })
await admin.unsafe(`create database "${name}"`)
url.pathname = `/${name}`
const connection = createDbConnection(url.toString(), { max: 4 })
let stopServer: (() => void | Promise<void>) | undefined
let runFailure: { error: unknown } | undefined
try {
  await migrate(connection.db, {
    migrationsFolder: path.join(
      import.meta.dir,
      '../../src/infrastructure/persistence/drizzle/migrations',
    ),
    migrationsTable: 'payments_migrations',
    migrationsSchema: 'drizzle',
  })
  const subscriptions = new DrizzleSubscriptionRepository(connection.db)
  const payments = new DrizzlePaymentRepository(connection.db)
  let now = new Date('2026-12-02T12:00:00Z')
  class Provider extends FakePixGateway {
    available = false
    renewed = false
    amount = 9700
    createdReference: string | null = null
    override async createPlan() {
      return { planId: '2758' }
    }
    override async createCardSubscription(input: CreateCardSubscriptionInput) {
      this.subscriptionCreatedCount++
      this.amount = Number(input.amount.amountInCents)
      this.createdReference = input.subscriptionId
      return {
        providerSubscriptionId: '25328',
        status: 'ACTIVE' as const,
        firstChargeId: '511842',
        firstChargeStatus: 'PENDING' as const,
      }
    }
    private chargeDetail(id: string) {
      if (!this.createdReference || !(id === '511842' || (id === '511843' && this.renewed)))
        throw new Error('Unknown charge in the synthetic provider')
      return {
        data: {
          charge_id: Number(id),
          custom_id: this.createdReference,
          currency: 'BRL',
          items: [{ value: this.amount, amount: 1 }],
          payment: { method: 'credit_card' },
          total: this.amount,
          status: 'paid',
          paid_at: id === '511842' ? '2026-12-02T12:00:00.000Z' : '2027-01-02T12:00:00.000Z',
        },
      }
    }
    override async getCardCharge(id: string) {
      return parseCardDetailCharge(this.chargeDetail(id), id)
    }
    override async observeCreatedCharge(input: {
      method: 'PIX' | 'BOLETO' | 'CREDIT_CARD'
      id: string
    }) {
      if (input.method !== 'CREDIT_CARD')
        throw new Error('Only the created card charge belongs to this provider')
      return parseCreatedCharge(this.chargeDetail(input.id), input.id)
    }
    override async observeInvoiceCharge(id: string) {
      return parseCreatedCharge(this.chargeDetail(id), id)
    }
    override async getSubscription(id: string) {
      if (!this.available) throw new Error('Synthetic provider calendar unavailable')
      const raw = {
        data: {
          subscription_id: 25328,
          status: 'active',
          plan: { plan_id: 2758, interval: 1 },
          history: [
            { charge_id: 511842, status: 'paid', created_at: '2026-11-30 09:00:00' },
            ...(this.renewed
              ? [{ charge_id: 511843, status: 'paid', created_at: '2026-12-31 09:00:00' }]
              : []),
          ],
        },
      }
      return {
        ...parseSubscriptionDetail(raw, id),
        billingSource: parseSubscriptionBillingSource(raw),
      }
    }
  }
  const gateway = new Provider()
  const resolver = new ResolveSubscriptionPeriodService(
    subscriptions,
    gateway,
    new DrizzleSubscriptionOriginReader(connection.db),
    () => now,
  )
  const cycles = new HandleSubscriptionNotificationService(
    subscriptions,
    payments,
    gateway,
    new DrizzleWebhookInbox(connection.db),
    silentLogger,
    () => now,
    undefined,
    resolver,
  )
  const creation = new CreateSubscriptionService(
    subscriptions,
    payments,
    new DrizzleSubscriptionPlanRegistry(connection.db),
    gateway,
    new DrizzleIdempotencyStore(connection.db),
    { idempotencyTtlSeconds: 3600, idempotencyInFlightTtlSeconds: 120 },
    silentLogger,
  )
  const createBody = z.object({
    idempotencyKey: z.string().min(8),
    amountCents: z.number().int().positive(),
    intervalMonths: z.literal(1),
    description: z.string(),
    metadata: z.record(z.string(), z.string()),
    payer: z.object({
      name: z.string(),
      email: z.string(),
      document: z.string(),
      phone: z.string(),
      birth: z.string(),
      address: z.object({
        street: z.string(),
        number: z.string(),
        neighborhood: z.string(),
        zipcode: z.string(),
        city: z.string(),
        state: z.string(),
        complement: z.string().optional(),
      }),
    }),
    card: z.object({ token: z.string(), brand: z.string(), last4: z.string() }),
  })
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    async fetch(request) {
      const route = new URL(request.url).pathname
      try {
        if (route === '/create' && request.method === 'POST') {
          const body = createBody.parse(await request.json())
          const view = await creation.execute({
            consumerId: 'funnel',
            idempotencyKey: body.idempotencyKey,
            requestHash: createHash('sha256').update(JSON.stringify(body)).digest('hex'),
            amountInCents: body.amountCents,
            intervalMonths: body.intervalMonths,
            description: body.description,
            card: body.card,
            metadata: body.metadata,
            customer: body.payer,
          })
          if (!view.firstPayment) throw new Error('Fixture without first payment')
          await cycles.handleCycle({ subscriptionId: '25328', chargeId: '511842' })
          return Response.json({ paymentId: view.firstPayment.id, subscriptionId: view.id })
        }
        if (route === '/initial' && request.method === 'POST') {
          gateway.available = true
          await cycles.handleCycle({ subscriptionId: '25328', chargeId: '511842' })
          return Response.json({ ok: true })
        }
        if (route === '/renewal' && request.method === 'POST') {
          gateway.available = true
          gateway.renewed = true
          now = new Date('2027-01-02T12:00:00Z')
          await cycles.handleCycle({ subscriptionId: '25328', chargeId: '511843' })
          return Response.json({ ok: true })
        }
        if (route === '/events') {
          const rows =
            await connection.sql`select event_name,payload from payments.outbox where event_name in ('payment.paid','payment.subscription_period_confirmed') order by created_at,id`
          return Response.json(rows.map((row) => ({ event: row.event_name, data: row.payload })))
        }
        if (route.startsWith('/origin/')) {
          const payment = await payments.findById(route.slice('/origin/'.length))
          if (!payment) return Response.json(null)
          return Response.json({
            orderId: payment.metadata.familyOrderId,
            chargeId: payment.metadata.chargeId,
            amountCents: Number(payment.amount.amountInCents),
            subscriptionId: payment.subscriptionId,
          })
        }
        if (route === '/stats')
          return Response.json({ creations: gateway.subscriptionCreatedCount })
        return new Response(null, { status: 404 })
      } catch (error) {
        console.error(error instanceof Error ? error.message : 'Period fixture failure')
        return Response.json({ error: 'period_fixture_failed' }, { status: 500 })
      }
    },
  })
  stopServer = () => server.stop(true)
  console.log(`P105_PAYMENTS_READY ${JSON.stringify({ port: server.port })}`)
  await new Promise<void>((resolve) => {
    process.once('SIGTERM', () => resolve())
    process.once('SIGINT', () => resolve())
    process.stdin.once('end', () => resolve())
    process.stdin.resume()
  })
} catch (error) {
  runFailure = { error }
}
const cleanupFailures: unknown[] = []
const attemptCleanup = async (action: () => unknown) => {
  try {
    await action()
  } catch (error) {
    cleanupFailures.push(error)
  }
}
await attemptCleanup(() => stopServer?.())
await attemptCleanup(() => connection.close())
await attemptCleanup(async () => {
  const [row] = await admin`select count(*)::int as n from pg_stat_activity where datname=${name}`
  if (row?.n !== 0) throw new Error('Banco próprio ainda conectado; sem drop forçado')
  await admin.unsafe(`drop database "${name}"`)
})
await attemptCleanup(() => admin.end({ timeout: 2 }))
if (runFailure || cleanupFailures.length)
  throw new AggregateError(
    [...(runFailure ? [runFailure.error] : []), ...cleanupFailures],
    'Falha no probe ou na limpeza do banco próprio',
  )
process.exit(0)
