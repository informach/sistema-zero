import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { eq } from 'drizzle-orm'
import { Elysia } from 'elysia'
import { createApplication } from '../../../api-gateway/src/composition-root'
import { activityPlayerGatewayRoutes } from '../../../api-gateway/src/infrastructure/config/activity-player-routes'
import { loadEnv } from '../../../api-gateway/src/infrastructure/config/env'
import { ReadGuardianAuthorizationService } from '../../../auth/src/application/internal/read-guardian-authorization.service'
import { DrizzleGuardianAuthorizationRepository } from '../../../auth/src/infrastructure/persistence/drizzle/guardian-authorization.repository'
import { profileGuardians } from '../../../auth/src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse as authError } from '../../../auth/src/interfaces/http/error-handler'
import { guardianAuthorizationRoutes } from '../../../auth/src/interfaces/http/routes/guardian-authorization.routes'
import { familyShowcaseAuthFixture } from '../../../auth/tests/support/family-showcase-v2-fixture'
import { createAccessRights } from '../../src/access-rights.composition'
import { createActivityPlayer } from '../../src/activity-player.composition'
import { ActivityLearnerService } from '../../src/application/activity-library/activity-learner.service'
import { ResolveLearnerExecutionService } from '../../src/application/learning/resolve-learner-execution.service'
import { ParentControlsService } from '../../src/application/parent-controls/parent-controls.service'
import { UsageTimeService } from '../../src/application/usage-time/usage-time.service'
import type { AccessSourceCommand } from '../../src/domain/access-rights/source-command'
import { createGuardianAuthorizationHttpGateway } from '../../src/infrastructure/gateways/guardian-authorization-http.gateway'
import { createLearnerStorageHttpGateway } from '../../src/infrastructure/gateways/learner-storage-http.gateway'
import { DrizzleActivityLibraryRepository } from '../../src/infrastructure/persistence/drizzle/activity-library.repository'
import { DrizzleParentControlsRepository } from '../../src/infrastructure/persistence/drizzle/parent-controls.repository'
import { DrizzleUsageTimeRepository } from '../../src/infrastructure/persistence/drizzle/usage-time.repository'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { createLearnerSubjectFactory } from '../../src/interfaces/http/learner-subject'
import { accessRightsInternalRoutes } from '../../src/interfaces/http/routes/access-rights-internal.routes'
import { activityGuidanceRoutes } from '../../src/interfaces/http/routes/activity-guidance.routes'
import { activityPlayerRoutes } from '../../src/interfaces/http/routes/activity-player.routes'
import { openAccessRightsDatabase } from '../db/access-rights-database'
import { activityLibraryFixture } from './activity-library-fixture'

const AUTH_TOKEN = 'synthetic-fam88-auth-token',
  MEMBERS_TOKEN = 'synthetic-fam88-members-token',
  RIGHTS_TOKEN = 'synthetic-fam88-rights-token'
/** Two GUID PGs, Auth login/guardian source, Gateway JWT, Members services/readers/writers, TCP real.
 * Synthetic current fixtures/grants; no payment, R2, evaluator, child Study or journey exercised. */
export async function activityGuardianAuthFixture(base: string) {
  const auth = await familyShowcaseAuthFixture(base)
  const members = await openAccessRightsDatabase(base).catch(async (error) => {
    await auth.close()
    throw error
  })
  const servers: ReturnType<typeof Bun.serve>[] = []
  let edge: Awaited<ReturnType<typeof createApplication>> | undefined
  const blocked = new Set<() => void>()
  let fault: 'none' | '404' | 'timeout' = 'none'
  const logger = createLogger({ level: 'error' }),
    clock = () => new Date()
  try {
    const actor = await auth.session(),
      child = await auth.guarded(actor.userId)
    // Explicit synthetic current guardian facts, not a returned Auth authorization double.
    await auth.connection.db
      .update(profileGuardians)
      .set({ permissions: ['read_progress', 'organize_activities'] })
      .where(eq(profileGuardians.profileId, child.id))
    const authApp = new Elysia()
      .onError(({ code, error, set }) => {
        const result = authError({ code, error, logger })
        set.status = result.status
        return result.body
      })
      .use(
        guardianAuthorizationRoutes({
          service: new ReadGuardianAuthorizationService(
            new DrizzleGuardianAuthorizationRepository(auth.connection.db),
            clock,
          ),
          internalToken: AUTH_TOKEN,
        }),
      )
    const authServer = Bun.serve({
      port: 0,
      fetch: async (request) => {
        if (fault === '404') return new Response(null, { status: 404 })
        if (fault === 'timeout') await new Promise<void>((resolve) => blocked.add(resolve))
        return authApp.handle(request)
      },
    })
    servers.push(authServer)
    const authUrl = `http://127.0.0.1:${authServer.port}`,
      db = members.connection.db
    const controls = new ParentControlsService(
      new DrizzleParentControlsRepository(db, clock),
      clock,
    )
    const access = createAccessRights({
      db,
      env: {
        AUTH_BASE_URL: authUrl,
        AUTH_INTERNAL_TOKEN: AUTH_TOKEN,
        MEMBERS_ACCESS_RIGHTS_TOKEN: RIGHTS_TOKEN,
        ACCESS_SHADOW_SAMPLE_RATE: 0,
      },
      clock,
      logger,
      parentControls: controls,
      usage: new UsageTimeService(new DrizzleUsageTimeRepository(db), controls, clock),
    })
    const library = new DrizzleActivityLibraryRepository(db, clock)
    const published = await activityLibraryFixture(library, {
      author: randomUUID(),
      reviewer: randomUUID(),
    }).publishedLibrary()
    const rights = new Elysia().use(accessRightsInternalRoutes(access.internalRoutes))
    const ref = { kind: 'purchase' as const, id: randomUUID(), version: 1 },
      beneficiary = { kind: 'profile' as const, profileId: child.id }
    const command: AccessSourceCommand = {
      operationId: randomUUID(),
      expectedVersion: 0,
      source: ref,
      beneficiary,
      profileCapacity: null,
      state: 'confirmed',
      grants: [
        {
          id: randomUUID(),
          beneficiary,
          source: ref,
          resource: {
            kind: 'activity_library',
            libraryId: published.library.id,
            catalogAudience: 'family',
          },
          actions: ['start', 'continue', 'edit', 'execute', 'read', 'export'],
          startsAt: new Date(Date.now() - 60000).toISOString(),
          endsAt: new Date(Date.now() + 86400000).toISOString(),
          policyVersion: 'fam88-synthetic-grant',
          status: 'active',
        },
      ],
    }
    const granted = await rights.handle(
      new Request('http://members.test/members/internal/access/sources', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-access-rights-token': RIGHTS_TOKEN },
        body: JSON.stringify(command),
      }),
    )
    if (granted.status !== 200) throw new Error(`Synthetic grant refused: ${granted.status}`)
    const learnerSubject = createLearnerSubjectFactory({
      internalToken: MEMBERS_TOKEN,
      learner: new ResolveLearnerExecutionService(
        createLearnerStorageHttpGateway({ baseUrl: authUrl, internalToken: AUTH_TOKEN, clock }),
      ),
      clock,
    })
    const player = createActivityPlayer({
      db,
      env: { INTERNAL_API_TOKEN: MEMBERS_TOKEN },
      clock,
      logger,
      access: access.learner,
      continuity: access.continuity,
      coverage: access.guardianCoverage,
      reader: new ActivityLearnerService({ access: access.learner, repository: library }),
      evaluator: null,
      courses: {
        findOutline: async () => {
          throw new Error('Journey outside this probe')
        },
      },
      structures: {
        getStructure: async () => {
          throw new Error('Lesson outside this probe')
        },
      },
      journeyAuthority: {
        authorize: async () => {
          throw new Error('Course outside this probe')
        },
      },
      guardianAuthority: createGuardianAuthorizationHttpGateway({
        baseUrl: authUrl,
        internalToken: AUTH_TOKEN,
      }),
      learnerSubject,
    })
    const observed: { sid: string | null; expiry: string | null }[] = []
    const app = new Elysia()
      .onRequest(({ request }) => {
        observed.push({
          sid: request.headers.get(REGULAR_SESSION_HEADER),
          expiry: request.headers.get(SESSION_EXPIRATION_HEADER),
        })
      })
      .onError(({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger })
        set.status = result.status
        return result.body
      })
      .use(activityPlayerRoutes(player.httpDeps.activityPlayer))
      .use(activityGuidanceRoutes(player.httpDeps.activityGuidance))
    const memberServer = Bun.serve({ port: 0, fetch: app.fetch })
    servers.push(memberServer)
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
          services: {
            members: {
              name: 'members',
              upstreamGroups: {
                default: [{ id: 'members', url: `http://127.0.0.1:${memberServer.port}` }],
              },
              retry: { maxRetries: 0 },
            },
          },
          routes: activityPlayerGatewayRoutes([
            { type: 'header-inject', options: { headers: { 'x-internal-token': MEMBERS_TOKEN } } },
          ]),
        },
      },
    )
    const server = Bun.serve({ port: 0, fetch: edge.handle })
    servers.push(server)
    const request = (
      path: string,
      options: {
        method?: 'GET' | 'POST'
        body?: unknown
        token?: string
        headers?: Record<string, string>
      } = {},
    ) =>
      fetch(`http://127.0.0.1:${server.port}${path}`, {
        method: options.method ?? 'GET',
        headers: {
          ...options.headers,
          authorization: `Bearer ${options.token ?? actor.tokens.accessToken}`,
          'content-type': 'application/json',
          'x-forwarded-for': '203.0.113.7',
        },
        ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
      })
    return {
      auth,
      members,
      actor,
      child,
      published,
      observed,
      request,
      setFault: (value: typeof fault) => {
        fault = value
        for (const release of blocked) release()
        blocked.clear()
      },
      async close() {
        for (const release of blocked) release()
        for (const server of servers.reverse()) server.stop(true)
        await edge?.stop()
        await members.close()
        await auth.close()
      },
    }
  } catch (error) {
    for (const release of blocked) release()
    for (const server of servers.reverse()) server.stop(true)
    await edge?.stop()
    await members.close()
    await auth.close()
    throw error
  }
}
