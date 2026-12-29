import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import { decodeJwt } from 'jose'
import postgres from 'postgres'
import { FamilyMembershipService } from '../../src/application/family/family-membership.service'
import { GuardianService } from '../../src/application/guardians/guardian.service'
import { LoginService } from '../../src/application/login/login.service'
import { AuthTokenService } from '../../src/application/tokens/auth-token.service'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import type { UserRole } from '../../src/domain/user/user.role'
import { Email } from '../../src/domain/value-objects/email'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyRepository } from '../../src/infrastructure/persistence/drizzle/family.repository'
import { DrizzleFamilyMembershipRepository } from '../../src/infrastructure/persistence/drizzle/family-membership.repository'
import { DrizzleRefreshTokenRepository } from '../../src/infrastructure/persistence/drizzle/refresh-token.repository'
import {
  adultPublicIdentities,
  auditLogs,
  familyAccounts,
  familyMemberExits,
  refreshTokenFamilies,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle/user.repository'
import { createJoseTokenIssuer } from '../../src/infrastructure/security/jose-token-issuer'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { familyMembershipRoutes } from '../../src/interfaces/http/routes/family-membership.routes'
import { FakeMessagingClient, fakeHasher, silentLogger } from '../fakes/in-memory'

const configuredUrl = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !configuredUrl)
  throw new Error('FAMILY_IDENTITY_TEST_DATABASE_URL é obrigatória.')
if (configuredUrl) {
  const url = new URL(configuredUrl)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
    !['/fase1_auth', '/marketing_review_tests'].includes(url.pathname)
  )
    throw new Error('A prova exige PostgreSQL local descartável identificado.')
}
const databaseName = `family_admin_${randomUUID().replaceAll('-', '')}`
let connection: DbConnection | null = null
let admin: ReturnType<typeof postgres> | null = null
let created = false
function current() {
  if (!connection) throw new Error('Banco da prova ausente.')
  return connection
}

/** JWT e sessão são emitidos pelo Auth real. O encaminhamento de headers do Gateway é controlado. */
describe.skipIf(!configuredUrl)(
  'administração familiar com autoridade atual na mesma transação',
  () => {
    beforeAll(async () => {
      if (!configuredUrl) throw new Error('URL ausente.')
      const url = new URL(configuredUrl)
      url.pathname = '/postgres'
      admin = postgres(url.toString(), { max: 1, connect_timeout: 3, onnotice: () => {} })
      if (!/^family_admin_[a-f0-9]{32}$/.test(databaseName)) throw new Error('Nome inválido.')
      await admin.unsafe(`create database "${databaseName}"`)
      created = true
      url.pathname = `/${databaseName}`
      connection = createDbConnection(url.toString(), { max: 5 })
      await migrate(connection.db, {
        migrationsFolder: path.join(
          import.meta.dir,
          '../../src/infrastructure/persistence/drizzle/migrations',
        ),
        migrationsSchema: 'drizzle',
        migrationsTable: 'auth_migrations',
      })
    }, 30_000)
    afterAll(async () => {
      await connection?.close()
      if (admin) {
        try {
          if (created) await admin.unsafe(`drop database "${databaseName}"`)
        } finally {
          await admin.end({ timeout: 2 })
        }
      }
    })

    async function fixture(clock: () => Date = () => new Date()) {
      const db = current().db,
        people = new DrizzleUserRepository(db)
      async function account(role: UserRole) {
        const user = UserAggregate.register({
          id: randomUUID(),
          email: Email.create(`${randomUUID()}@example.invalid`),
          passwordHash: await fakeHasher.hash('senha-sintetica-da-prova'),
          firstName: 'Pessoa',
          lastName: 'Sintética',
          role,
          passwordSet: true,
        })
        await people.create(user)
        return user
      }
      const operator = await account('admin'),
        target = await account('customer'),
        at = new Date()
      const secret = new TextEncoder().encode('segredo-sintetico-exclusivo-fam02-nao-producao')
      const issuer = createJoseTokenIssuer({
        signing: { alg: 'HS256', signKey: secret, verifyKey: secret, jwks: { keys: [] } },
        issuer: 'fam02-test',
        audience: 'fam02-test',
        accessTtlSeconds: 900,
      })
      const refresh = new DrizzleRefreshTokenRepository(db)
      const login = new LoginService(
        people,
        fakeHasher,
        new AuthTokenService(issuer, refresh, {
          refreshTtlDays: 30,
          impersonationRefreshTtlSeconds: 7200,
        }),
      )
      const { tokens } = await login.execute({
        email: operator.email,
        password: 'senha-sintetica-da-prova',
      })
      const verified = await issuer.verifyAccessToken(tokens.accessToken)
      if (!verified?.sid) throw new Error('JWT real sem SID regular.')
      const sessionId = verified.sid
      const expires = decodeJwt(tokens.accessToken).exp
      if (typeof expires !== 'number') throw new Error('JWT sem prazo.')
      const familyId = randomUUID(),
        exitId = randomUUID()
      await db.insert(adultPublicIdentities).values({
        userId: target.id,
        nickname: 'Lua Criadora',
        lastRequestId: randomUUID(),
        createdAt: at,
        updatedAt: at,
      })
      await db.insert(familyAccounts).values({
        id: familyId,
        state: 'active',
        principalUserId: target.id,
        createdAt: at,
        updatedAt: at,
      })
      await db.insert(familyMemberExits).values({
        id: exitId,
        familyId,
        userId: target.id,
        kind: 'left',
        recordedBy: target.id,
        endedGuardianships: [],
        exitedAt: at,
        requestId: randomUUID(),
      })
      const app = new Elysia()
        .onError({ as: 'global' }, ({ code, error, set }) => {
          const result = buildErrorResponse({ code, error, logger: silentLogger })
          set.status = result.status
          return result.body
        })
        .use(
          familyMembershipRoutes({
            membership: new FamilyMembershipService(
              new DrizzleFamilyMembershipRepository(db, randomUUID, clock),
              new FakeMessagingClient(),
              { familiaUrl: 'https://familia.example.invalid', newId: randomUUID },
            ),
            guardians: new GuardianService(new DrizzleFamilyRepository(db, randomUUID), clock),
            internalToken: 'token-sintetico-fam02',
          }),
        )
      const send = async (
        operation: 'moderate' | 'review',
        extra: Record<string, string | undefined> = {},
      ) => {
        // O JWT continua assinado/válido e com as claims ANTIGAS, mesmo depois da revogação SQL.
        const claims = await issuer.verifyAccessToken(tokens.accessToken)
        expect(claims?.role).toBe('admin')
        expect(claims?.status).toBe('active')
        const headers = new Headers({
          'content-type': 'application/json',
          'x-internal-token': 'token-sintetico-fam02',
          'x-auth-user-id': verified.sub,
          'x-auth-user-role': verified.role,
          'x-auth-user-status': verified.status,
          [REGULAR_SESSION_HEADER]: sessionId,
          [SESSION_EXPIRATION_HEADER]: new Date(expires * 1000).toISOString(),
        })
        for (const [key, value] of Object.entries(extra)) {
          if (value === undefined) headers.delete(key)
          else headers.set(key, value)
        }
        const route =
          operation === 'moderate'
            ? `/auth/admin/adult-public-identities/${target.id}/nickname-moderation`
            : `/auth/admin/families/${familyId}/exits/${exitId}/review`
        return app.handle(
          new Request(`http://auth.test${route}`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
              note: 'Situação sintética conferida pela equipe.',
              requestId: randomUUID(),
              ...(operation === 'review' ? { reason: 'security' } : {}),
            }),
          }),
        )
      }
      const state = async () => ({
        identity: (
          await db
            .select()
            .from(adultPublicIdentities)
            .where(eq(adultPublicIdentities.userId, target.id))
        )[0],
        exit: (
          await db.select().from(familyMemberExits).where(eq(familyMemberExits.id, exitId))
        )[0],
        audit: await db.select().from(auditLogs).where(eq(auditLogs.actorId, operator.id)),
      })
      return { operator, target, sessionId, send, state }
    }

    test('admin atual conserva as duas operações e auditoria atômica', async () => {
      const f = await fixture()
      expect((await f.send('moderate')).status).toBe(200)
      expect((await f.send('review')).status).toBe(200)
      const after = await f.state()
      expect(after.identity?.nickname).toBeNull()
      expect(after.identity?.nicknameModeratedBy).toBe(f.operator.id)
      expect(after.exit?.reviewedBy).toBe(f.operator.id)
      expect(after.audit).toHaveLength(2)
    })

    for (const change of ['role', 'inactive', 'session'] as const) {
      test(`JWT admin válido com ${change} revogado não produz efeito ou auditoria`, async () => {
        const f = await fixture(),
          db = current().db
        if (change === 'role')
          await db.update(users).set({ role: 'staff' }).where(eq(users.id, f.operator.id))
        if (change === 'inactive')
          await db.update(users).set({ status: 'suspended' }).where(eq(users.id, f.operator.id))
        if (change === 'session')
          await db
            .update(refreshTokenFamilies)
            .set({ revokedAt: new Date() })
            .where(eq(refreshTokenFamilies.id, f.sessionId))
        const before = await f.state()
        for (const operation of ['moderate', 'review'] as const) {
          const response = await f.send(operation)
          expect([401, 403]).toContain(response.status)
          expect(await f.state()).toEqual(before)
        }
      })
    }

    test('ausência de SID e contextos de criança/suporte não viram sessão administrativa', async () => {
      const f = await fixture(),
        before = await f.state()
      for (const extra of [
        { [REGULAR_SESSION_HEADER]: undefined },
        { 'x-auth-kids-context': 'student' },
        { 'x-auth-account-id': f.operator.id },
        { 'x-auth-impersonator-id': randomUUID() },
        { 'x-auth-impersonation-mode': 'write' },
        { 'x-auth-desktop-device-id': randomUUID() },
      ])
        for (const operation of ['moderate', 'review'] as const) {
          expect([401, 403]).toContain((await f.send(operation, extra)).status)
          expect(await f.state()).toEqual(before)
        }
    })

    /** A testemunha só aparece DEPOIS do UPDATE real; não depende de dormir no relógio do teste. */
    async function pauseModeration(userId: string) {
      const sql = current().sql,
        key = 910020
      await sql.unsafe(`create function auth.fam02_pause_effect() returns trigger language plpgsql as $$
      begin
        if NEW.user_id = '${userId}'::uuid then perform pg_advisory_xact_lock(${key}); end if;
        return NEW;
      end $$`)
      await sql.unsafe(`create trigger fam02_pause_effect after update on auth.adult_public_identities
      for each row execute function auth.fam02_pause_effect()`)
      const held = await sql.reserve()
      await held`select pg_advisory_lock(${key})`
      let released = false
      const release = async () => {
        if (released) return
        released = true
        try {
          await held`select pg_advisory_unlock(${key})`
        } finally {
          held.release()
        }
      }
      return {
        async wait() {
          const end = Date.now() + 1500
          while (Date.now() < end) {
            const [row] = await sql<{ waiting: boolean }[]>`select exists(
            select 1 from pg_locks where locktype='advisory' and objid=${key} and not granted
              and database=(select oid from pg_database where datname=current_database())
          ) as waiting`
            if (row?.waiting) return
            await Bun.sleep(5)
          }
          throw new Error('O UPDATE não alcançou a testemunha SQL dentro do prazo.')
        },
        release,
        async close() {
          await release()
          await sql.unsafe('drop trigger fam02_pause_effect on auth.adult_public_identities')
          await sql.unsafe('drop function auth.fam02_pause_effect()')
        },
      }
    }

    for (const change of ['role', 'session'] as const)
      test(`revogar ${change} depois da autorização espera o COMMIT`, async () => {
        const f = await fixture(),
          barrier = await pauseModeration(f.target.id)
        const pending = f.send('moderate')
        try {
          await barrier.wait()
          let blocked = false
          try {
            await current().sql.begin(async (tx) => {
              await tx`set local lock_timeout='100ms'`
              if (change === 'role')
                await tx`update auth.users set role='staff' where id=${f.operator.id}::uuid`
              else
                await tx`update auth.refresh_token_families set revoked_at=now() where id=${f.sessionId}::uuid`
            })
          } catch (error) {
            expect(error).toMatchObject({ code: '55P03' })
            blocked = true
          }
          expect(blocked).toBe(true)
          await barrier.release()
          expect((await pending).status).toBe(200)
          expect((await f.state()).audit).toHaveLength(1)
        } finally {
          await barrier.release()
          await pending
          await barrier.close()
        }
      })

    test('janela vencida após UPDATE reverte moderação e auditoria na mesma transação', async () => {
      let at = Date.now()
      const f = await fixture(() => new Date(at))
      // A preparação vem antes da janela do comando; updated_at não pode preceder created_at.
      at = Date.now()
      const before = await f.state()
      const barrier = await pauseModeration(f.target.id),
        pending = f.send('moderate')
      try {
        await barrier.wait()
        at += 2001
        await barrier.release()
        const response = await pending
        expect(response.status).toBe(503)
        expect(await response.json()).toMatchObject({
          error: { code: 'STAFF_AUTHORITY_UNAVAILABLE' },
        })
        expect(await f.state()).toEqual(before)
      } finally {
        await barrier.release()
        await pending
        await barrier.close()
      }
    })
  },
)
