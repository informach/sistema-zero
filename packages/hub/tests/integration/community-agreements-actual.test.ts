import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  COMMUNITY_AGREEMENT,
  CommunityAgreementStateSchema,
} from '@sistemazero/core/community-agreements'
import { DomainError } from '@sistemazero/core/errors'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import { ReadLearningEventDeliveryLifecycleService } from '../../../auth/src/application/internal/read-learning-event-delivery-lifecycle.service'
import { ReadOwnRegularSessionService } from '../../../auth/src/application/internal/read-own-regular-session.service'
import { DrizzleLearningEventDeliveryLifecycleRepository } from '../../../auth/src/infrastructure/persistence/drizzle/learning-event-delivery-lifecycle.repository'
import { DrizzleOwnRegularSessionRepository } from '../../../auth/src/infrastructure/persistence/drizzle/own-regular-session.repository'
import { learningEventDeliveryLifecycleRoutes } from '../../../auth/src/interfaces/http/routes/learning-event-delivery-lifecycle.routes'
import { ownRegularSessionRoutes } from '../../../auth/src/interfaces/http/routes/own-regular-session.routes'
import { familyShowcaseAuthFixture } from '../../../auth/tests/support/family-showcase-v2-fixture'
import { ResolveHubGeneralActorService } from '../../src/application/access/resolve-general-actor.service'
import { CommunityAgreementsService } from '../../src/application/community-agreements.service'
import { createHubActorIdentityHttpGateway } from '../../src/infrastructure/gateways/hub-actor-identity-http.gateway'
import { DrizzleCommunityAgreementsRepository } from '../../src/infrastructure/persistence/drizzle/community-agreements.repository'
import { communityAgreementsRoutes } from '../../src/interfaces/http/routes/community-agreements.routes'
import { familyShowcaseHubFixture } from '../support/family-showcase-v2-fixture'

const base =
  process.env.COMMUNITY_AGREEMENTS_TEST_DATABASE_URL ??
  process.env.HUB_GENERAL_TEST_DATABASE_URL ??
  process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
/** Auth (sessão emitida+SQL), TCP e Hub/PG reais. Headers da borda são explícitos; não testa Gateway. */
describe.skipIf(!base)('aceite: Auth atual → TCP → Hub SQL', () => {
  test('JWT vivo não contorna SID/conta revogados nem fonte indisponível; papel atual sem bypass', async () => {
    if (!base) throw new Error('Banco local obrigatório')
    const auth = await familyShowcaseAuthFixture(base)
    let hub: Awaited<ReturnType<typeof familyShowcaseHubFixture>>
    try {
      hub = await familyShowcaseHubFixture(base)
    } catch (error) {
      await auth.close()
      throw error
    }
    const token = 'synthetic-fam26-internal',
      clock = () => new Date(),
      authApp = new Elysia()
        .use(
          ownRegularSessionRoutes({
            service: new ReadOwnRegularSessionService(
              new DrizzleOwnRegularSessionRepository(auth.connection.db, clock),
            ),
            internalToken: token,
          }),
        )
        .use(
          learningEventDeliveryLifecycleRoutes({
            service: new ReadLearningEventDeliveryLifecycleService(
              new DrizzleLearningEventDeliveryLifecycleRepository(auth.connection.db, clock),
            ),
            internalToken: token,
          }),
        )
    const authServer = Bun.serve({ port: 0, fetch: authApp.fetch }),
      source = createHubActorIdentityHttpGateway({
        baseUrl: `http://127.0.0.1:${authServer.port}`,
        internalToken: token,
        clock,
      }),
      repository = new DrizzleCommunityAgreementsRepository(hub.connection.db)
    const app = new Elysia()
      .onError(({ error, set }) => {
        set.status =
          error instanceof DomainError
            ? error.code === 'HUB_ACTOR_IDENTITY_DENIED'
              ? 403
              : error.code === 'COMMUNITY_AGREEMENT_CONFLICT'
                ? 409
                : 503
            : 500
        return { error: { code: error instanceof DomainError ? error.code : 'UNEXPECTED' } }
      })
      .use(
        communityAgreementsRoutes({
          actors: new ResolveHubGeneralActorService(source),
          service: new CommunityAgreementsService(repository),
          internalToken: token,
        }),
      )
      .get('/readyz', () => ({ ready: true }))
    const server = Bun.serve({ port: 0, fetch: app.fetch })
    try {
      const current = await auth.session(),
        command = {
          operationId: randomUUID(),
          version: COMMUNITY_AGREEMENT.version,
          documentHash: COMMUNITY_AGREEMENT.documentHash,
        },
        headers = {
          'content-type': 'application/json',
          'x-internal-token': token,
          'x-auth-user-id': current.userId,
          'x-auth-user-role': 'admin',
          'x-auth-user-status': 'active',
          [REGULAR_SESSION_HEADER]: current.sessionId,
          [SESSION_EXPIRATION_HEADER]: current.sessionExpiresAt,
        }
      const request = () =>
        fetch(`http://127.0.0.1:${server.port}/hub/community-agreements`, {
          method: 'POST',
          headers,
          body: JSON.stringify(command),
        })
      const actor = {
        kind: 'adult_account' as const,
        accountId: current.userId,
        sessionId: current.sessionId,
        sessionExpiresAt: current.sessionExpiresAt,
      }
      expect((await source.resolve(actor)).currentRole).toBe('customer')
      expect((await fetch(`http://127.0.0.1:${server.port}/readyz`)).status).toBe(200)
      const first = await request()
      expect(first.status).toBe(200)
      expect(first.headers.get('cache-control')).toBe('private, no-store')
      const result = CommunityAgreementStateSchema.parse(await first.json())
      expect(result.receipt?.operationId).toBe(command.operationId)
      expect(await (await request()).json()).toEqual(result)
      await auth.connection.sql`update auth.users set role='admin' where id=${current.userId}`
      expect((await source.resolve(actor)).currentRole).toBe('admin')
      await auth.connection.sql`update auth.users set role='customer' where id=${current.userId}`
      expect((await source.resolve(actor)).currentRole).toBe('customer')
      const hold = await hub.connection.sql.reserve()
      await hold`begin`
      await hold`select pg_advisory_xact_lock(hashtextextended(${`hub-learning-subject:adult_account:${current.userId}`},0))`
      try {
        const blocked = await request()
        expect(blocked.status).toBe(503)
      } finally {
        await hold`commit`
        hold.release()
      }
      await auth.connection
        .sql`update auth.refresh_token_families set revoked_at=now() where id=${current.sessionId}`
      expect((await request()).status).toBe(403)
      const other = await auth.session()
      await auth.connection.sql`update auth.users set status='suspended' where id=${other.userId}`
      headers['x-auth-user-id'] = other.userId
      headers[REGULAR_SESSION_HEADER] = other.sessionId
      headers[SESSION_EXPIRATION_HEADER] = other.sessionExpiresAt
      expect((await request()).status).toBe(403)
      authServer.stop(true)
      expect((await request()).status).toBe(503)
      const rows = await hub.connection.sql`select * from hub.community_agreement_receipts`
      expect(rows).toHaveLength(1)
      const durable = JSON.stringify(rows[0])
      expect(durable).not.toContain(current.sessionId)
      expect(durable).not.toContain(current.tokens.accessToken)
      expect(durable).not.toContain('@example.invalid')
    } finally {
      server.stop(true)
      authServer.stop(true)
      await auth.close()
      await hub.close()
    }
  }, 30000)
})
