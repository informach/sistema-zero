import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { familyQuoteLibraryScope } from '@sistemazero/core/family-commerce'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { earlyExitAuthServer } from '../../../auth/tests/support/early-exit-authority-fixture'
import { familyShowcaseAuthFixture } from '../../../auth/tests/support/family-showcase-v2-fixture'
import { familyOrders, orderCharges, schema } from '../../src/db/schema'
import { createGatewayClient } from '../../src/lib/gateway-client'
import { createFamilyOrderService } from '../../src/server/checkout-components'
import {
  FamilyAccountAuthorityDeniedError,
  FamilyAccountAuthorityUnavailableError,
} from '../../src/server/family-order/account-authority'
import { gatewayFamilyAccountAuthority } from '../../src/server/family-order/account-authority.gateway'
import { createAccountSubscribe } from '../../src/server/family-order/account-subscribe'
import { createCourseCreditAuthorizationStore } from '../../src/server/family-order/course-credit-authorization-store'
import {
  FamilyOrderConflictError,
  FamilyOrderValidationError,
} from '../../src/server/family-order/ports'
import { createFamilyOrderStore } from '../../src/server/family-order/store'
import {
  syntheticAccountSession,
  syntheticFamilyAccountAuthority,
} from '../fixtures/family-account-authority'
import {
  ANNUAL_PLAN,
  acceptancesFor,
  CARD,
  courseCreditFacts,
  familyQuote,
  inMemoryCredits,
  membersDouble,
  PAYER,
  pendingStageDoubles,
  recordingPayments,
} from '../fixtures/family-order'

const base = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
const failure = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  )

// PostgreSQL/Funnel reais; família, Catalog, Auth e Payments são fontes sintéticas declaradas.
describe.skipIf(!base)('FAM49: aceite próprio durável da assinatura', () => {
  let auth: Awaited<ReturnType<typeof familyShowcaseAuthFixture>>
  let authServer: ReturnType<typeof earlyExitAuthServer>
  let actual: ReturnType<typeof gatewayFamilyAccountAuthority>
  let admin: ReturnType<typeof postgres>
  let client: ReturnType<typeof postgres>
  let db: ReturnType<typeof drizzle<typeof schema>>
  const name = `fam49_subscribe_${randomUUID().replaceAll('-', '')}`
  beforeAll(async () => {
    if (!base) throw new Error('URL ausente')
    const url = new URL(base)
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
      throw new Error('Somente GUID local')
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, onnotice: () => {} })
    await admin.unsafe(`create database "${name}"`)
    url.pathname = `/${name}`
    client = postgres(url.toString(), { max: 5, onnotice: () => {} })
    db = drizzle(client, { schema, casing: 'snake_case' })
    await migrate(db, {
      migrationsFolder: path.resolve(import.meta.dir, '../../src/db/migrations'),
      migrationsTable: 'funil_migrations',
    })
    auth = await familyShowcaseAuthFixture(base)
    const token = 'synthetic-subscribe-auth-source'
    authServer = earlyExitAuthServer(auth.connection, () => new Date(), token)
    actual = gatewayFamilyAccountAuthority(
      createGatewayClient({
        baseUrl: `http://127.0.0.1:${authServer.port}`,
        consumerId: 'funnel',
        hmacSecret: 'synthetic-subscribe-hmac-key-32chars',
        fetchImpl: Object.assign(
          (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
            const headers = new Headers(init?.headers)
            headers.set('x-internal-token', token)
            return fetch(input, { ...init, headers })
          },
          { preconnect: fetch.preconnect },
        ),
      }),
    )
  }, 60000)
  afterAll(async () => {
    authServer?.stop(true)
    await auth?.close()
    await client?.end({ timeout: 2 })
    if (admin) {
      await admin.unsafe(`drop database if exists "${name}"`)
      await admin.end({ timeout: 2 })
    }
  }, 15000)

  function setup(
    expireOnPayment = false,
    accountId: string = randomUUID(),
    method: 'pix' | 'card' = 'pix',
  ) {
    let now = new Date('2026-12-01T12:03:00.000Z')
    const quote = familyQuote([ANNUAL_PLAN])
    const { email: _email, ...payer } = PAYER
    const body = {
      idempotencyKey: randomUUID(),
      quoteId: quote.snapshot.id,
      checkoutContextId: quote.checkoutContextId,
      acceptances: acceptancesFor(quote).map(({ acceptedAt: _at, ...item }) => item),
      courseCredit: null,
      payer,
      payment: method === 'card' ? { kind: 'card' as const, ...CARD } : { kind: 'pix' as const },
    }
    const stages = pendingStageDoubles(),
      payments = recordingPayments(),
      session = syntheticAccountSession(),
      hooks = { onPayment: () => {} }
    const store = createFamilyOrderStore(db)
    const catalog = { scope: async () => familyQuoteLibraryScope(quote), claim: async () => quote }
    const service = createFamilyOrderService({
      store,
      catalog,
      family: stages.family,
      libraries: stages.libraries,
      workshops: stages.workshops,
      payments: {
        ...payments.port,
        async createOneTime(input) {
          const result = await payments.port.createOneTime(input)
          if (expireOnPayment) now = new Date(now.getTime() + 3000)
          hooks.onPayment()
          return result
        },
      },
      credits: inMemoryCredits(0).port,
      courseCredits: courseCreditFacts().port,
      courseCreditAuthorizations: createCourseCreditAuthorizationStore(db),
      members: membersDouble().port,
      clock: () => now,
      log: () => {},
    })
    const subscribe = createAccountSubscribe({
      family: stages.family,
      catalog: {
        offerId: async () => quote.components[0]?.offerId ?? randomUUID(),
        quote: async () => quote,
      },
      orders: service,
      enabled: true,
      clock: () => now,
      pix: { pix: async () => null },
    })
    const authority = () =>
      syntheticFamilyAccountAuthority('subscribe-order', accountId, body, () => now, session)
    const send = async () =>
      subscribe.orderForAccount(accountId, body, PAYER.email, await authority())
    return {
      body,
      accountId,
      stages,
      payments,
      service,
      store,
      catalog,
      expire: () => {
        now = new Date(now.getTime() + 2000)
      },
      /** A etapa leva `ms` no relógio do serviço e da sessão. */
      spend: (ms: number) => {
        now = new Date(now.getTime() + ms)
      },
      session,
      hooks,
      subscribe,
      send,
      authority,
      clock: () => now,
    }
  }
  const rows = (accountId: string) =>
    db.select().from(familyOrders).where(eq(familyOrders.accountId, accountId))

  for (const denied of ['revoked_sid', 'suspended_account'] as const) {
    test(`Auth HTTP/SQL atual recusa pedido e estado após ${denied}, apesar do JWT ainda válido`, async () => {
      const actor = await auth.session(),
        ctx = setup(false, actor.userId)
      const status = { orderId: randomUUID() }
      const allowed = await actual.capture(actor, 'subscribe-order', ctx.body)
      allowed.assertAccount(actor.userId)
      if (denied === 'revoked_sid')
        await auth.connection
          .sql`update auth.refresh_token_families set revoked_at=now() where id=${actor.sessionId}`
      else
        await auth.connection.sql`update auth.users set status='suspended' where id=${actor.userId}`
      const send = async () =>
        ctx.subscribe.orderForAccount(
          actor.userId,
          ctx.body,
          PAYER.email,
          await actual.capture(actor, 'subscribe-order', ctx.body),
        )
      const read = async () =>
        ctx.subscribe.statusForAccount(
          actor.userId,
          status,
          await actual.capture(actor, 'subscribe-status', status),
        )
      expect(await failure(send())).toBeInstanceOf(FamilyAccountAuthorityDeniedError)
      expect(await failure(read())).toBeInstanceOf(FamilyAccountAuthorityDeniedError)
      expect(await rows(actor.userId)).toHaveLength(0)
      expect(ctx.payments.calls).toHaveLength(0)
    })
  }

  test('a leitura da família começa sem esperar o escopo e o replay não cobra de novo', async () => {
    const ctx = setup()
    const { scope } = ctx.catalog
    const { captureFamilyState } = ctx.store
    let liberar!: () => void
    const iniciou = new Promise<void>((resolve) => {
      liberar = resolve
    })
    ctx.catalog.scope = async () => {
      await iniciou
      return scope()
    }
    ctx.store.captureFamilyState = (...args) => {
      liberar()
      return captureFamilyState(...args)
    }
    const pedido = await ctx.send()
    expect((await ctx.send()).orderId).toBe(pedido.orderId)
    expect(await rows(ctx.accountId)).toHaveLength(1)
    expect(ctx.payments.calls).toHaveLength(1)
  })

  test('sessão vencida durante as leituras paralelas impede reserva, pedido e cobrança', async () => {
    const ctx = setup()
    const { scope, claim } = ctx.catalog
    let reservas = 0
    ctx.catalog.scope = async () => {
      const result = await scope()
      ctx.expire()
      return result
    }
    ctx.catalog.claim = async () => {
      reservas++
      return claim()
    }
    expect(await failure(ctx.send())).toBeInstanceOf(FamilyAccountAuthorityUnavailableError)
    expect(reservas).toBe(0)
    expect(await rows(ctx.accountId)).toHaveLength(0)
    expect(ctx.payments.calls).toHaveLength(0)
  })

  test('cartão conserva o comando autorizado e não sai na vista ou no replay', async () => {
    const ctx = setup(false, randomUUID(), 'card')
    const view = await ctx.send()
    expect(view.state).toBe('awaiting_payment')
    expect(JSON.stringify(view)).not.toContain(CARD.token)
    expect(ctx.payments.calls).toHaveLength(1)
    expect((await ctx.send()).orderId).toBe(view.orderId)
    expect(ctx.payments.calls).toHaveLength(1)
  })

  test('capacidade de um corpo não aceita outro comando financeiro', async () => {
    const ctx = setup()
    const input = {
      accountId: ctx.accountId,
      quoteId: ctx.body.quoteId,
      checkoutContextId: ctx.body.checkoutContextId,
      courseCredit: ctx.body.courseCredit,
      acceptances: ctx.body.acceptances.map((item) => ({
        ...item,
        acceptedAt: ctx.clock().toISOString(),
      })),
      payer: PAYER,
      recurringCard: null,
      oneTimeMethod: { kind: 'pix' as const },
      idempotencyKey: randomUUID(),
    }
    expect(
      await failure(ctx.service.createForAccount(input, await ctx.authority(), ctx.body)),
    ).toBeInstanceOf(FamilyOrderValidationError)
    expect(await rows(ctx.accountId)).toHaveLength(0)
    expect(ctx.payments.calls).toHaveLength(0)
  })

  test('bloqueio SQL não ultrapassa o prazo original nem deixa pedido/cobrança', async () => {
    const ctx = setup(),
      blocker = await client.reserve()
    await blocker`begin`
    await blocker`select pg_advisory_xact_lock(hashtextextended(${`family-order:${ctx.stages.familyId}`},0))`
    const pending = failure(ctx.send())
    try {
      const settled = await Promise.race([pending, Bun.sleep(5000).then(() => 'still_pending')])
      expect(settled).toBeInstanceOf(FamilyAccountAuthorityUnavailableError)
    } finally {
      await blocker`rollback`
      blocker.release()
      await pending
    }
    expect(await rows(ctx.accountId)).toHaveLength(0)
    expect(ctx.payments.calls).toHaveLength(0)
  }, 15000)

  test('constraint adiada executa no orçamento e reverte o aceite inteiro', async () => {
    const ctx = setup()
    await client.unsafe(
      `create function funil.fam49_subscribe_slow() returns trigger language plpgsql as $$ begin if new.account_id='${ctx.accountId}'::uuid then perform pg_sleep(3); end if; return new; end $$`,
    )
    await client.unsafe(
      'create constraint trigger fam49_subscribe_slow after insert on funil.family_orders deferrable initially deferred for each row execute function funil.fam49_subscribe_slow()',
    )
    try {
      expect(await failure(ctx.send())).toBeInstanceOf(FamilyAccountAuthorityUnavailableError)
      expect(await rows(ctx.accountId)).toHaveLength(0)
      expect(ctx.payments.calls).toHaveLength(0)
    } finally {
      await client.unsafe('drop trigger fam49_subscribe_slow on funil.family_orders')
      await client.unsafe('drop function funil.fam49_subscribe_slow()')
    }
  }, 15000)

  test('aceite anterior ao efeito sobrevive à sessão revogada durante a cobrança e replay usa nova sessão sem nova cobrança', async () => {
    // Antes da MP-12 a cobrança demorada vencia a prova única e a resposta caía; hoje a sessão é
    // conferida de novo depois da cobrança, e só a sessão revogada nesse meio derruba a resposta.
    const ctx = setup()
    ctx.hooks.onPayment = () => {
      ctx.session.revoked = true
    }
    expect(await failure(ctx.send())).toBeInstanceOf(FamilyAccountAuthorityDeniedError)
    const [accepted] = await rows(ctx.accountId)
    if (!accepted) throw new Error('Aceite durável ausente')
    expect(ctx.payments.calls).toHaveLength(1)
    expect(
      (await db.select().from(orderCharges).where(eq(orderCharges.orderId, accepted.id)))[0]?.state,
    ).toBe('dispatched')
    const body = { orderId: accepted.id }
    const view = await ctx.subscribe.statusForAccount(
      ctx.accountId,
      body,
      await syntheticFamilyAccountAuthority('subscribe-status', ctx.accountId, body, ctx.clock),
    )
    expect(view.orderId).toBe(accepted.id)
    const fresh = await syntheticFamilyAccountAuthority(
      'subscribe-order',
      ctx.accountId,
      ctx.body,
      ctx.clock,
    )
    expect(
      (await ctx.subscribe.orderForAccount(ctx.accountId, ctx.body, PAYER.email, fresh)).orderId,
    ).toBe(accepted.id)
    expect(ctx.payments.calls).toHaveLength(1)
  }, 15000)

  // MP-12 (28/12/2026): na staging o pedido pela conta respondeu 503 porque Auth, Catalog, Members,
  // banco e Payments, somados, passavam dos 2 s de UMA conferência. Cada etapa tem a sua agora.
  test('MP-12: pedido cujas etapas somam mais de 2 s passa com a sessão conferida em cada etapa', async () => {
    const ctx = setup(false, randomUUID(), 'card')
    const { scope, claim } = ctx.catalog
    const { coverage } = ctx.stages.family
    ctx.catalog.scope = async () => {
      ctx.spend(700)
      return scope()
    }
    ctx.stages.family.coverage = async (input) => {
      ctx.spend(700)
      return coverage(input)
    }
    ctx.catalog.claim = async () => {
      ctx.spend(700)
      return claim()
    }
    ctx.hooks.onPayment = () => ctx.spend(1500)
    const view = await ctx.send()
    expect(view.state).toBe('awaiting_payment')
    expect(await rows(ctx.accountId)).toHaveLength(1)
    expect(ctx.payments.calls).toHaveLength(1)
    // Captura, a família, a reserva, a gravação e a vista depois da cobrança: cinco conferências.
    expect(ctx.session.reads).toBe(5)
  }, 15000)

  test('MP-12: cobrança que passa de 2 s não derruba a resposta de um pedido já cobrado', async () => {
    const ctx = setup(true)
    const view = await ctx.send()
    expect(await rows(ctx.accountId)).toHaveLength(1)
    expect(ctx.payments.calls).toHaveLength(1)
    expect((await ctx.send()).orderId).toBe(view.orderId)
    expect(ctx.payments.calls).toHaveLength(1)
  }, 15000)

  test('MP-12: sessão revogada entre etapas recusa antes da reserva, sem pedido nem cobrança', async () => {
    const ctx = setup()
    const { scope, claim } = ctx.catalog
    let reservas = 0
    ctx.catalog.scope = async () => {
      ctx.session.revoked = true
      return scope()
    }
    ctx.catalog.claim = async () => {
      reservas++
      return claim()
    }
    expect(await failure(ctx.send())).toBeInstanceOf(FamilyAccountAuthorityDeniedError)
    expect(reservas).toBe(0)
    expect(await rows(ctx.accountId)).toHaveLength(0)
    expect(ctx.payments.calls).toHaveLength(0)
  })

  test('MP-12: SID revogado no Auth real entre etapas recusa antes da reserva', async () => {
    const actor = await auth.session(),
      ctx = setup(false, actor.userId)
    const { scope, claim } = ctx.catalog
    let reservas = 0
    ctx.catalog.scope = async () => {
      await auth.connection
        .sql`update auth.refresh_token_families set revoked_at=now() where id=${actor.sessionId}`
      return scope()
    }
    ctx.catalog.claim = async () => {
      reservas++
      return claim()
    }
    expect(
      await failure(
        ctx.subscribe.orderForAccount(
          actor.userId,
          ctx.body,
          PAYER.email,
          await actual.capture(actor, 'subscribe-order', ctx.body),
        ),
      ),
    ).toBeInstanceOf(FamilyAccountAuthorityDeniedError)
    expect(reservas).toBe(0)
    expect(await rows(actor.userId)).toHaveLength(0)
    expect(ctx.payments.calls).toHaveLength(0)
  })

  test('MP-12: família trocada entre etapas recusa antes da reserva', async () => {
    const ctx = setup()
    const { scope, claim } = ctx.catalog
    const { buyerFamily } = ctx.stages.family
    let trocou = false,
      reservas = 0
    // Como o adaptador do Auth: com a família pedida, outra família na resposta é conflito.
    ctx.stages.family.buyerFamily = async (accountId, familyId) => {
      if (trocou && familyId)
        throw new FamilyOrderConflictError('A conta não administra a cobrança desta família.')
      return buyerFamily(accountId, familyId)
    }
    ctx.catalog.scope = async () => {
      trocou = true
      return scope()
    }
    ctx.catalog.claim = async () => {
      reservas++
      return claim()
    }
    expect(await failure(ctx.send())).toBeInstanceOf(FamilyOrderConflictError)
    expect(reservas).toBe(0)
    expect(await rows(ctx.accountId)).toHaveLength(0)
    expect(ctx.payments.calls).toHaveLength(0)
  })
})
