import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { ForbiddenError } from '@sistemazero/core/http'
import { eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import postgres from 'postgres'
import { createApplication as createGateway } from '../../../api-gateway/src/composition-root'
import { loadEnv as gatewayEnv } from '../../../api-gateway/src/infrastructure/config/env'
import { teamAuthorityGatewayRoutes } from '../../../api-gateway/src/infrastructure/config/team-authority-routes'
import { ReadTeamOperationAuthorityService } from '../../../auth/src/application/internal/read-team-operation-authority.service'
import { createDbConnection as authConnection } from '../../../auth/src/infrastructure/persistence/drizzle/db'
import {
  refreshTokenFamilies,
  refreshTokens,
  users,
} from '../../../auth/src/infrastructure/persistence/drizzle/schema'
import { DrizzleTeamOperationAuthorityRepository } from '../../../auth/src/infrastructure/persistence/drizzle/team-operation-authority.repository'
import { buildErrorResponse } from '../../../auth/src/interfaces/http/error-handler'
import { teamOperationAuthorityRoutes } from '../../../auth/src/interfaces/http/routes/team-operation-authority.routes'
import { eq as authEq, migrate as migrateAuth } from '../../../auth/tests/drizzle'
import type { Actor } from '../../src/application/actor'
import { TeamService } from '../../src/application/team/team.service'
import { TeamOperationContext } from '../../src/domain/team/team-operation-context'
import { createTeamAuthorityClient } from '../../src/infrastructure/gateways/team-authority.client'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { teamItemAssignments, tickets } from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleTeamRepository } from '../../src/infrastructure/persistence/drizzle/team.repository'
import { DrizzleTicketRepository } from '../../src/infrastructure/persistence/drizzle/ticket.repository'

const configured = process.env.TEAM_AUTHORITY_TEST_DATABASE_URL
if (process.env.TEAM_AUTHORITY_TEST_REQUIRED === '1' && !configured)
  throw new Error('URL GUID local obrigatória.')
const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
const logger = { debug() {}, info() {}, warn() {}, error() {} }
/** Auth e Helpdesk PostgreSQL reais, fonte HTTP e pipeline HMAC Gateway reais; nenhum provedor externo. */
describe.skipIf(!configured)('autoridade de equipe atual — Auth/Gateway/Helpdesk reais', () => {
  const name = `team_authority_${randomUUID().replaceAll('-', '')}`
  let admin: ReturnType<typeof postgres> | undefined
  let auth: ReturnType<typeof authConnection> | undefined
  let helpdesk: ReturnType<typeof createDbConnection> | undefined
  let authHttp: ReturnType<typeof Bun.serve> | undefined
  let gatewayHttp: ReturnType<typeof Bun.serve> | undefined
  let gateway: Awaited<ReturnType<typeof createGateway>> | undefined
  let available = true
  let authHits = 0,
    sourceStarted = 0,
    sourceEnded = 0
  const token = 'authority-private-test-token',
    secret = 'authority-helpdesk-test-secret-0123456789'
  const db = () => {
    if (!helpdesk) throw new Error('Banco não aberto.')
    return helpdesk
  }
  const adb = () => {
    if (!auth) throw new Error('Banco Auth não aberto.')
    return auth
  }
  const port = () => {
    if (!gatewayHttp) throw new Error('Gateway não aberto.')
    return createTeamAuthorityClient({ gatewayUrl: gatewayHttp.url.toString(), secret })
  }
  const service = () =>
    new TeamService(new DrizzleTeamRepository(db().db), () => new Date(), randomUUID, port())
  beforeAll(async () => {
    if (!configured) throw new Error('URL ausente.')
    const url = new URL(configured)
    if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || !url.port)
      throw new Error('Somente PostgreSQL local explícito.')
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, onnotice() {} })
    await admin.unsafe(`create database "${name}"`)
    url.pathname = `/${name}`
    auth = authConnection(url.toString(), { max: 4 })
    helpdesk = createDbConnection(url.toString(), { max: 6 })
    await migrateAuth(auth.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../../auth/src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsSchema: 'drizzle',
      migrationsTable: 'auth_migrations',
    })
    await migrate(helpdesk.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsSchema: 'drizzle',
      migrationsTable: 'helpdesk_migrations',
    })
    const app = new Elysia()
      .onError(({ code, error, set }) => {
        const mapped = buildErrorResponse({ code, error, logger })
        set.status = mapped.status
        return mapped.body
      })
      .use(
        teamOperationAuthorityRoutes({
          service: new ReadTeamOperationAuthorityService({
            read: async (request) => {
              sourceStarted++
              const result = await new DrizzleTeamOperationAuthorityRepository(
                adb().db,
                () => new Date(),
              ).read(request)
              sourceEnded++
              return result
            },
          }),
          internalToken: token,
        }),
      )
    authHttp = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      fetch: (request) => {
        authHits++
        return available ? app.handle(request) : new Response(null, { status: 503 })
      },
    })
    gateway = await createGateway(
      gatewayEnv({ SHUTDOWN_DRAIN_MS: '0', TRUST_PROXY: 'true', TRUSTED_PROXY_HOPS: '1' }),
      {
        rawConfig: {
          consumers: [{ id: 'helpdesk', hmacSecret: secret, allowedCidrs: ['127.0.0.0/8'] }],
          services: {
            auth: {
              name: 'auth',
              upstreamGroups: { default: [{ id: 'auth', url: authHttp.url.toString() }] },
            },
          },
          routes: teamAuthorityGatewayRoutes(
            [{ type: 'header-inject', options: { headers: { 'x-internal-token': token } } }],
            [],
          ).filter((route) => route.service === 'auth'),
        },
      },
    )
    const currentGateway = gateway
    gatewayHttp = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      // O adaptador handle não tem o socket Elysia. Este proxy local encaminha o IP REAL do socket.
      fetch: (request, server) => {
        const address = server.requestIP(request)?.address
        if (address !== '127.0.0.1') return new Response(null, { status: 403 })
        const headers = new Headers(request.headers)
        headers.set('x-forwarded-for', address)
        return currentGateway.handle(new Request(request, { headers }))
      },
    })
  }, 60000)
  afterAll(async () => {
    console.info('authority-probe-phases', { authHits, sourceStarted, sourceEnded })
    gatewayHttp?.stop(true)
    await gateway?.stop()
    authHttp?.stop(true)
    await helpdesk?.close()
    await auth?.close()
    if (admin)
      try {
        await admin.unsafe(`drop database if exists "${name}"`)
      } finally {
        await admin.end({ timeout: 2 })
      }
  })
  async function account(role: 'admin' | 'staff' | 'professor' = 'admin') {
    const userId = randomUUID(),
      sessionId = randomUUID(),
      at = new Date(),
      end = new Date(at.getTime() + 3600000)
    await adb()
      .db.insert(users)
      .values({
        id: userId,
        email: `${userId}@example.invalid`,
        passwordHash: 'synthetic-test-only',
        passwordSetAt: at,
        firstName: 'Pessoa',
        lastName: 'Sintética',
        role,
        status: 'active',
        createdAt: at,
        updatedAt: at,
      })
    await adb().db.insert(refreshTokenFamilies).values({ id: sessionId, userId, expiresAt: end })
    await adb().db.insert(refreshTokens).values({
      id: randomUUID(),
      userId,
      familyId: sessionId,
      tokenHash: randomUUID(),
      expiresAt: end,
    })
    const actor: Actor = {
      userId,
      displayName: 'Pessoa',
      role: 'admin',
      status: 'active',
      regularSessionId: sessionId,
      sessionExpiresAt: end.toISOString(),
    }
    await new DrizzleTeamRepository(db().db).saveMember({
      userId,
      name: 'Pessoa',
      active: true,
      plannedHours: 20,
      reserveHours: 0,
      updatedBy: { userId, name: 'Pessoa' },
      updatedAt: at.toISOString(),
    })
    return actor
  }
  async function ticket() {
    const id = randomUUID(),
      at = new Date()
    await db().db.insert(tickets).values({
      id,
      purpose: 'safety',
      protection: 'protected',
      requesterEmail: 'fixture@example.invalid',
      firstMessageAt: at,
      lastMessageAt: at,
      createdAt: at,
      updatedAt: at,
    })
    return { id, key: `protegidos:chamado:${id}` }
  }
  const person = (actor: Actor) => ({ userId: actor.userId, name: 'Pessoa' })
  test('papel atual do destinatário/operador, SID e revogação vencem snapshots antigos', async () => {
    const operator = await account(),
      recipient = await account(),
      t = await ticket()
    expect(
      await service().assign(operator, {
        itemKey: t.key,
        queue: 'protegidos',
        assignee: person(recipient),
      }),
    ).toMatchObject({ assignee: person(recipient) })
    await adb().db.update(users).set({ role: 'staff' }).where(authEq(users.id, recipient.userId))
    const refusal = await service()
      .assign(operator, {
        itemKey: t.key,
        queue: 'protegidos',
        assignee: person(recipient),
      })
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(refusal).toBeInstanceOf(ForbiddenError)
    await adb().db.update(users).set({ role: 'professor' }).where(authEq(users.id, operator.userId))
    expect(
      await failure(
        service().resolveOwners(operator, { items: [{ itemKey: t.key, openedAt: null }] }),
      ),
    ).toBeInstanceOf(ForbiddenError)
    await adb().db.update(users).set({ role: 'admin' }).where(authEq(users.id, operator.userId))
    await adb()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: new Date() })
      .where(authEq(refreshTokenFamilies.id, operator.regularSessionId ?? ''))
    expect(
      await failure(
        service().assign(operator, {
          itemKey: t.key,
          queue: 'protegidos',
          assignee: person(recipient),
        }),
      ),
    ).toBeInstanceOf(ForbiddenError)
  })
  test('fonte indisponível não grava passagem nem aceita header admin como autoridade', async () => {
    const operator = await account(),
      recipient = await account(),
      t = await ticket()
    available = false
    try {
      expect(
        await failure(
          service().assign(operator, {
            itemKey: t.key,
            queue: 'protegidos',
            assignee: person(recipient),
          }),
        ),
      ).toMatchObject({ code: 'TEAM_AUTHORITY_UNAVAILABLE' })
    } finally {
      available = true
    }
    expect(
      await db()
        .db.select()
        .from(teamItemAssignments)
        .where(eq(teamItemAssignments.itemKey, t.key)),
    ).toHaveLength(0)
  })
  test('SHARE do caso impede exclusão concorrente até o COMMIT; ordem inversa recusa passagem', async () => {
    const operator = await account(),
      recipient = await account(),
      t = await ticket(),
      repo = new DrizzleTeamRepository(db().db),
      context = await TeamOperationContext.resolve(
        operator,
        [recipient.userId],
        port(),
        () => new Date(),
      )
    let release = () => {},
      acquired = () => {}
    const locked = new Promise<void>((resolve) => {
        acquired = resolve
      }),
      gate = new Promise<void>((resolve) => {
        release = resolve
      })
    const first = repo.withAuthority(context, async (scoped) => {
      await scoped.ticketAccess([t.id], [operator.userId, recipient.userId])
      acquired()
      await gate
      await scoped.saveAssignment({
        itemKey: t.key,
        queue: 'protegidos',
        assignee: person(recipient),
        assignedBy: person(operator),
        assignedAt: new Date().toISOString(),
      })
    })
    let exclusion: Promise<unknown> | undefined
    try {
      await locked
      exclusion = new DrizzleTicketRepository(db()).addExclusion({
        ticketId: t.id,
        accountId: recipient.userId,
        reason: 'conflict',
        createdBy: operator.userId,
        at: new Date(),
      })
      const until = Date.now() + 800
      let waiting = false
      while (Date.now() < until) {
        const rows = await db().sql<
          { waiting: boolean }[]
        >`select exists(select 1 from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and cardinality(pg_blocking_pids(pid))>0) as waiting`
        if (rows[0]?.waiting) {
          waiting = true
          break
        }
        await Bun.sleep(5)
      }
      expect(waiting).toBe(true)
    } finally {
      release()
      await first
      await exclusion
    }
    expect(
      await failure(
        service().assign(operator, {
          itemKey: t.key,
          queue: 'protegidos',
          assignee: person(recipient),
        }),
      ),
    ).toBeInstanceOf(ForbiddenError)
    const result = await service().resolveOwners(operator, {
      items: [{ itemKey: t.key, openedAt: null }],
    })
    expect(result.owners[0]).toMatchObject({
      state: 'resolved',
      owner: { person: null, reason: 'sem_dono' },
    })
  })
  test('janela vencida depois do INSERT reverte passagem na mesma transação', async () => {
    const operator = await account(),
      recipient = await account(),
      t = await ticket()
    let at = Date.now()
    const clock = () => new Date(at),
      context = await TeamOperationContext.resolve(operator, [recipient.userId], port(), clock)
    expect(
      await failure(
        new DrizzleTeamRepository(db().db).withAuthority(context, async (scoped) => {
          await scoped.saveAssignment({
            itemKey: t.key,
            queue: 'protegidos',
            assignee: person(recipient),
            assignedBy: person(operator),
            assignedAt: new Date().toISOString(),
          })
          at += 2000
          context.assertCurrent()
        }),
      ),
    ).toMatchObject({ code: 'TEAM_AUTHORITY_UNAVAILABLE' })
    expect(
      await db()
        .db.select()
        .from(teamItemAssignments)
        .where(eq(teamItemAssignments.itemKey, t.key)),
    ).toHaveLength(0)
  })
  test('desligamento atual só altera cadastro já existente, mesmo com alvo rebaixado ou removido', async () => {
    const operator = await account(),
      recipient = await account()
    await adb().db.update(users).set({ role: 'customer' }).where(authEq(users.id, recipient.userId))
    const command = { name: 'Pessoa', active: false, plannedHours: 0, reserveHours: 0 }
    expect(await service().upsertMember(operator, recipient.userId, command)).toMatchObject({
      userId: recipient.userId,
      active: false,
    })
    await adb().db.delete(users).where(authEq(users.id, recipient.userId))
    expect(await service().upsertMember(operator, recipient.userId, command)).toMatchObject({
      userId: recipient.userId,
      active: false,
    })
    expect(
      await failure(
        service().upsertMember(operator, recipient.userId, { ...command, active: true }),
      ),
    ).toMatchObject({ code: 'TEAM_INPUT_INVALID' })
    const unknown = randomUUID()
    expect(await failure(service().upsertMember(operator, unknown, command))).toMatchObject({
      code: 'TEAM_INPUT_INVALID',
    })
    expect(await new DrizzleTeamRepository(db().db).hasMember(unknown)).toBe(false)
  })
})
