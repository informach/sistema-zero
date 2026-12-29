import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { sql } from 'drizzle-orm'
import { Elysia } from 'elysia'
import { decodeJwt, SignJWT } from 'jose'
import { z } from 'zod'
import { createApplication } from '../../../api-gateway/src/composition-root'
import { loadEnv } from '../../../api-gateway/src/infrastructure/config/env'
import { familyIdentityGatewayRoutes } from '../../../api-gateway/src/infrastructure/config/family-identity-routes'
import { createGatewayClient } from '../../../funnel/src/lib/gateway-client'
import { GuardianService } from '../../src/application/guardians/guardian.service'
import { DrizzleFamilyRepository } from '../../src/infrastructure/persistence/drizzle/family.repository'
import { DrizzleFamilyCommerceAuthorityRepository } from '../../src/infrastructure/persistence/drizzle/family-commerce-authority.repository'
import { familyAccounts, familyMembers } from '../../src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { familyCommerceAuthorityRoutes } from '../../src/interfaces/http/routes/family-authority.routes'
import { guardiansRoutes } from '../../src/interfaces/http/routes/guardians.routes'
import { familyShowcaseAuthFixture } from '../support/family-showcase-v2-fixture'

const base = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
const TOKEN = 'synthetic-fam56-internal-only',
  SECRET = 'synthetic-fam56-hmac-for-funnel-only'
/** Auth/login/sessão/PG e Gateway JWT/HMAC reais; nenhum Payments, criança ou compra criado. */
describe.skipIf(!base)('FAM56 família inicial explícita', () => {
  let f: Awaited<ReturnType<typeof familyShowcaseAuthFixture>>
  let auth: ReturnType<typeof Bun.serve>, server: ReturnType<typeof Bun.serve>
  let edge: Awaited<ReturnType<typeof createApplication>>
  let guardian: GuardianService
  let observedExpiration: string | undefined
  beforeAll(async () => {
    if (!base) throw new Error('URL local obrigatória')
    f = await familyShowcaseAuthFixture(base)
    guardian = new GuardianService(
      new DrizzleFamilyRepository(f.connection.db, randomUUID),
      () => new Date(),
    )
    const logger = createLogger({ level: 'error' })
    const app = new Elysia()
      .onRequest(({ request }) => {
        if (new URL(request.url).pathname === '/auth/families/initial')
          observedExpiration = request.headers.get(SESSION_EXPIRATION_HEADER) ?? undefined
      })
      .onError(({ code, error, set }) => {
        const response = buildErrorResponse({ code, error, logger })
        set.status = response.status
        return response.body
      })
      .use(guardiansRoutes({ service: guardian, internalToken: TOKEN }))
      .use(
        familyCommerceAuthorityRoutes({
          authority: new DrizzleFamilyCommerceAuthorityRepository(f.connection.db),
          clock: () => new Date(),
          internalToken: TOKEN,
        }),
      )
    auth = Bun.serve({ port: 0, fetch: app.fetch })
    edge = await createApplication(
      loadEnv({
        NODE_ENV: 'test',
        LOG_LEVEL: 'error',
        TRUST_PROXY: 'true',
        TRUSTED_PROXY_HOPS: '1',
        SHUTDOWN_DRAIN_MS: '0',
        JWT_ISSUER: 'fam05-test',
        JWT_AUDIENCE: 'fam05-test',
        JWT_HS256_SECRET: 'segredo-sintetico-fam05-sem-producao',
      }),
      {
        rawConfig: {
          consumers: [{ id: 'funnel', hmacSecret: SECRET, allowedCidrs: ['203.0.113.0/24'] }],
          services: {
            auth: {
              name: 'auth',
              upstreamGroups: { default: [{ id: 'auth', url: `http://127.0.0.1:${auth.port}` }] },
              retry: { maxRetries: 0 },
            },
          },
          routes: [
            ...familyIdentityGatewayRoutes([
              { type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } },
            ]),
            {
              id: 'auth-internal-family-commerce-authority',
              methods: ['POST'],
              pathPattern: '/auth/internal/family-commerce-authority',
              service: 'auth',
              auth: {
                required: true,
                mode: 'any',
                strategies: ['hmac'],
                allowedConsumers: ['funnel'],
              },
              transforms: [
                { type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } },
              ],
            },
          ],
        },
      },
    )
    server = Bun.serve({ port: 0, fetch: edge.handle })
  }, 120000)
  afterAll(async () => {
    await server?.stop(true)
    try {
      await edge?.stop()
    } finally {
      try {
        await auth?.stop(true)
      } finally {
        await f?.close()
      }
    }
  }, 30000)
  const call = (token: string, path: string, id?: string) =>
    fetch(`http://127.0.0.1:${server.port}${path}`, {
      method: id ? 'POST' : 'GET',
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
        [SESSION_EXPIRATION_HEADER]: '2099-01-01T00:00:00.000Z',
      },
      ...(id ? { body: JSON.stringify({ requestId: id }) } : {}),
    })
  const buyer = (accountId: string) =>
    createGatewayClient({
      baseUrl: `http://127.0.0.1:${server.port}`,
      consumerId: 'funnel',
      hmacSecret: SECRET,
      fetchImpl: Object.assign(
        (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) =>
          fetch(input, {
            ...init,
            headers: {
              ...Object.fromEntries(new Headers(init?.headers)),
              'x-forwarded-for': '203.0.113.7',
            },
          }),
        { preconnect: fetch.preconnect },
      ),
    }).postSigned('/auth/internal/family-commerce-authority', { op: 'checkout_scope', accountId })
  test('conta realmente nova: sem família/escopo → clique explícito → família e escopo sem relogin', async () => {
    const actor = await f.session(),
      id = randomUUID()
    const before = await call(actor.tokens.accessToken, '/auth/families?limit=100')
    expect(before.status).toBe(200)
    expect(await before.json()).toEqual({ families: [], nextCursor: null })
    expect((await buyer(actor.userId)).body).toMatchObject({ op: 'checkout_scope', family: null })
    const prepared = await call(actor.tokens.accessToken, '/auth/families/initial', id)
    expect(prepared.status).toBe(201)
    expect(await prepared.json()).toMatchObject({
      requestId: id,
      outcome: 'created',
      family: { id, principalUserId: actor.userId, state: 'active' },
    })
    expect(prepared.headers.get('cache-control')).toBe('private, no-store')
    expect(observedExpiration).toBe(actor.sessionExpiresAt)
    expect((await buyer(actor.userId)).body).toMatchObject({
      op: 'checkout_scope',
      family: { familyId: id, profileIds: [] },
    })
    const replay = await call(actor.tokens.accessToken, '/auth/families/initial', id)
    expect(replay.status).toBe(200)
    expect(await replay.json()).toMatchObject({
      outcome: 'existing',
      requestId: id,
      family: { id },
    })
    const rows = await f.connection
      .sql`select (select count(*)::int from auth.family_accounts where principal_user_id=${actor.userId}) families,(select count(*)::int from auth.family_members where user_id=${actor.userId}) members,(select count(*)::int from auth.profiles where account_user_id=${actor.userId}) profiles`
    expect(rows[0]).toMatchObject({ families: 1, members: 1, profiles: 0 })
  })
  test('duas abas com IDs distintos serializam na conta e devolvem a MESMA família', async () => {
    const actor = await f.session(),
      ids = [randomUUID(), randomUUID()]
    const responses = await Promise.all(
      ids.map((id) => call(actor.tokens.accessToken, '/auth/families/initial', id)),
    )
    expect(responses.map((r) => r.status).sort()).toEqual([200, 201])
    const shape = z.object({ requestId: z.uuid(), family: z.object({ id: z.uuid() }) })
    const receipts = await Promise.all(responses.map(async (r) => shape.parse(await r.json())))
    expect(new Set(receipts.map((r) => r.family.id)).size).toBe(1)
    expect(receipts.map((r) => r.requestId)).toEqual(ids)
    const rows = await f.connection
      .sql`select count(*)::int n from auth.family_accounts where principal_user_id=${actor.userId}`
    expect(rows[0]?.n).toBe(1)
  })
  test('criação geral conserva múltiplas famílias legítimas; initial recusa a ambiguidade', async () => {
    const actor = await f.session()
    const session = await guardian.resolveParentSession(actor.userId, actor.sessionId)
    const made = await Promise.all(
      [randomUUID(), randomUUID()].map((id) => guardian.createFamily(session.actor, id)),
    )
    expect(new Set(made.map((m) => m.family.id)).size).toBe(2)
    const response = await call(actor.tokens.accessToken, '/auth/families/initial', randomUUID())
    expect(response.status).toBe(409)
    const rows = await f.connection
      .sql`select count(*)::int n from auth.family_accounts where principal_user_id=${actor.userId}`
    expect(rows[0]?.n).toBe(2)
  })
  test('recuperação e vínculo não principal recusam sem criar outra família', async () => {
    for (const mode of ['recovery_pending', 'nonprincipal'] as const) {
      const actor = await f.session(),
        other = await f.account(),
        id = randomUUID(),
        now = new Date()
      await f.connection.db.insert(familyAccounts).values({
        id,
        state: mode === 'recovery_pending' ? 'recovery_pending' : 'active',
        principalUserId: mode === 'nonprincipal' ? other.id : actor.userId,
        createdAt: now,
        updatedAt: now,
      })
      await f.connection.db.insert(familyMembers).values({
        familyId: id,
        userId: actor.userId,
        permissions: ['manage_family', 'manage_billing'],
        startsAt: now,
      })
      const response = await call(actor.tokens.accessToken, '/auth/families/initial', randomUUID())
      expect(response.status).toBe(409)
      const rows = await f.connection
        .sql`select count(*)::int n from auth.family_members where user_id=${actor.userId}`
      expect(rows[0]?.n).toBe(1)
    }
  })
  test('JWT continua válido mas SID revogado não prepara; falha de fonte não vira ausência', async () => {
    const actor = await f.session()
    await f.connection
      .sql`update auth.refresh_token_families set revoked_at=now() where id=${actor.sessionId}`
    expect(
      (await call(actor.tokens.accessToken, '/auth/families/initial', randomUUID())).status,
    ).toBe(401)
    const rows = await f.connection
      .sql`select count(*)::int n from auth.family_members where user_id=${actor.userId}`
    expect(rows[0]?.n).toBe(0)
  })
  test('prazo original sob trava impede a inserção e retorna indisponibilidade tipada', async () => {
    const actor = await f.session(),
      session = await guardian.resolveParentSession(actor.userId, actor.sessionId)
    let unlock!: () => void, locked!: () => void
    const ready = new Promise<void>((r) => {
        locked = r
      }),
      release = new Promise<void>((r) => {
        unlock = r
      })
    const holder = f.connection.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${actor.userId}`},0))`,
      )
      locked()
      await release
    })
    await ready
    try {
      const error = await guardian
        .prepareInitialFamily(session.actor, randomUUID(), actor.sessionExpiresAt)
        .then(
          () => null,
          (e) => e,
        )
      expect(error?.code).toBe('FAMILY_AUTHORITY_UNAVAILABLE')
      const rows = await f.connection
        .sql`select count(*)::int n from auth.family_members where user_id=${actor.userId}`
      expect(rows[0]?.n).toBe(0)
    } finally {
      unlock()
      await holder
    }
  }, 10000)

  test('SID com o contexto adulto antigo do Kids (`parent`) não passa como regular', async () => {
    const actor = await f.session()
    const context = {
      kind: 'parent',
      sessionId: actor.sessionId,
      authenticatedAt: Math.floor(Date.now() / 1000),
    }
    await f.connection
      .sql`update auth.refresh_token_families set kids_context=${JSON.stringify(context)}::jsonb where id=${actor.sessionId}`
    expect(
      (await call(actor.tokens.accessToken, '/auth/families/initial', randomUUID())).status,
    ).toBe(401)
    const rows = await f.connection
      .sql`select count(*)::int n from auth.family_members where user_id=${actor.userId}`
    expect(rows[0]?.n).toBe(0)
  })

  test('constraint diferida lenta reverte família e membro antes do commit', async () => {
    const actor = await f.session(),
      session = await guardian.resolveParentSession(actor.userId, actor.sessionId)
    await f.connection.sql.unsafe(
      `create function auth.fam56_commit_delay() returns trigger language plpgsql as $$ begin perform pg_sleep(2.1); return new; end $$`,
    )
    await f.connection.sql.unsafe(
      `create constraint trigger fam56_commit_delay after insert on auth.family_accounts deferrable initially deferred for each row execute function auth.fam56_commit_delay()`,
    )
    try {
      const error = await guardian
        .prepareInitialFamily(session.actor, randomUUID(), actor.sessionExpiresAt)
        .then(
          () => null,
          (e) => e,
        )
      expect(error?.code).toBe('FAMILY_AUTHORITY_UNAVAILABLE')
      const rows = await f.connection
        .sql`select (select count(*)::int from auth.family_accounts where principal_user_id=${actor.userId}) families,(select count(*)::int from auth.family_members where user_id=${actor.userId}) members`
      expect(rows[0]).toMatchObject({ families: 0, members: 0 })
    } finally {
      await f.connection.sql.unsafe('drop trigger fam56_commit_delay on auth.family_accounts')
      await f.connection.sql.unsafe('drop function auth.fam56_commit_delay()')
    }
  }, 10000)

  test('header de prazo original ausente, inválido ou expirado não cria família', async () => {
    const actor = await f.session()
    for (const expiration of [undefined, 'invalid', '2020-01-01T00:00:00.000Z']) {
      const response = await fetch(`http://127.0.0.1:${auth.port}/auth/families/initial`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': TOKEN,
          'x-auth-user-id': actor.userId,
          'x-auth-user-role': 'customer',
          'x-auth-user-status': 'active',
          [REGULAR_SESSION_HEADER]: actor.sessionId,
          ...(expiration ? { [SESSION_EXPIRATION_HEADER]: expiration } : {}),
        },
        body: JSON.stringify({ requestId: randomUUID() }),
      })
      const [row] = await f.connection
        .sql`select count(*)::int n from auth.family_accounts where principal_user_id=${actor.userId}`
      expect(row?.n).toBe(0)
      expect(response.status).toBe(401)
    }
  })

  test('JWT original curto vence esperando a trava: refresh longo não autoriza escrever', async () => {
    const actor = await f.session()
    let unlock!: () => void, locked!: () => void
    const ready = new Promise<void>((r) => {
        locked = r
      }),
      release = new Promise<void>((r) => {
        unlock = r
      })
    const holder = f.connection.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${actor.userId}`},0))`,
      )
      locked()
      await release
    })
    await ready
    // JWT tem precisão em segundos. Alinha só o harness para garantir >=700ms de entrada.
    // Nenhum relógio de produção é substituído nem prazo renovado.
    const fraction = Date.now() % 1000
    if (fraction > 250) await Bun.sleep(1010 - fraction)
    const exp = Math.floor(Date.now() / 1000) + 1
    const token = await new SignJWT(decodeJwt(actor.tokens.accessToken))
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime(exp)
      .sign(new TextEncoder().encode('segredo-sintetico-fam05-sem-producao'))
    const pending = call(token, '/auth/families/initial', randomUUID())
    try {
      const witnessDeadline = performance.now() + 450
      let waiting = false
      while (performance.now() < witnessDeadline) {
        const [row] = await f.connection
          .sql`select exists(select 1 from pg_locks l join pg_stat_activity a on a.pid=l.pid where a.datname=current_database() and l.locktype='advisory' and not l.granted) as waiting`
        if (row?.waiting === true) {
          waiting = true
          break
        }
        await Bun.sleep(5)
      }
      expect(waiting).toBe(true)
      await Bun.sleep(Math.max(0, exp * 1000 - Date.now() + 30))
      unlock()
      await holder
      const response = await pending
      const [row] = await f.connection
        .sql`select count(*)::int n from auth.family_accounts where principal_user_id=${actor.userId}`
      expect(row?.n).toBe(0)
      expect(response.status).toBe(503)
    } finally {
      unlock()
      await holder
      await pending.catch(() => {})
    }
  }, 10000)
})
