/** Real Auth login/JWT/SID + Auth HTTP + Gateway HMAC discovery + Members SQL.
 * Members public JWT carrier and staff authoring are declared fixtures; no recorder/R2/provider. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LIVE_RECORDING_TERMS_VERSION } from '@sistemazero/core/live'
import { Elysia } from 'elysia'
import gatewayConfig from '../../../api-gateway/gateway.config'
import { createApplication } from '../../../api-gateway/src/composition-root'
import { loadEnv } from '../../../api-gateway/src/infrastructure/config/env'
import { GuardianService } from '../../../auth/src/application/guardians/guardian.service'
import { DiscoverGuardedProfilesService } from '../../../auth/src/application/internal/discover-guarded-profiles.service'
import { ReadGuardianAuthorizationService } from '../../../auth/src/application/internal/read-guardian-authorization.service'
import { ReadOwnParentSessionService } from '../../../auth/src/application/internal/read-own-parent-session.service'
import { ReadOwnRegularSessionService } from '../../../auth/src/application/internal/read-own-regular-session.service'
import { DrizzleFamilyRepository } from '../../../auth/src/infrastructure/persistence/drizzle/family.repository'
import { DrizzleGuardianAuthorizationRepository } from '../../../auth/src/infrastructure/persistence/drizzle/guardian-authorization.repository'
import { DrizzleOwnParentSessionRepository } from '../../../auth/src/infrastructure/persistence/drizzle/own-parent-session.repository'
import { DrizzleOwnRegularSessionRepository } from '../../../auth/src/infrastructure/persistence/drizzle/own-regular-session.repository'
import { guardedProfileDiscoveryRoutes } from '../../../auth/src/interfaces/http/routes/guarded-profile-discovery.routes'
import { guardianAuthorizationRoutes } from '../../../auth/src/interfaces/http/routes/guardian-authorization.routes'
import { ownParentSessionRoutes } from '../../../auth/src/interfaces/http/routes/own-parent-session.routes'
import { ownRegularSessionRoutes } from '../../../auth/src/interfaces/http/routes/own-regular-session.routes'
import { familyShowcaseAuthFixture } from '../../../auth/tests/support/family-showcase-v2-fixture'
import { LiveService } from '../../src/application/live/live.service'
import { LiveParentAuthority } from '../../src/application/live/live-parent-authority'
import {
  LiveAccessError,
  LiveNotFoundError,
  LiveUnavailableError,
} from '../../src/domain/live/live.errors'
import { createGuardedProfileDiscoveryHttpGateway } from '../../src/infrastructure/gateways/guarded-profile-discovery-http.gateway'
import { createGuardianAuthorizationHttpGateway } from '../../src/infrastructure/gateways/guardian-authorization-http.gateway'
import { createOwnParentSessionHttpGateway } from '../../src/infrastructure/gateways/own-parent-session-http.gateway'
import { createOwnRegularSessionHttpGateway } from '../../src/infrastructure/gateways/own-regular-session-http.gateway'
import { DrizzleLiveRepository } from '../../src/infrastructure/persistence/drizzle/live.repository'
import { courses, lessons, modules } from '../../src/infrastructure/persistence/drizzle/schema'
import { InMemoryLiveCourses } from '../fakes/live-in-memory'
import { liveParentActor } from '../fakes/live-parent-authority'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const token = 'synthetic-fam117-auth-internal-token',
  secret = 'synthetic-fam117-members-hmac-secret-32'
const errorOf = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
describe.skipIf(!accessRightsDatabaseUrl)(
  'FAM117 current guardian and SID with real Auth sources',
  () => {
    let auth: Awaited<ReturnType<typeof familyShowcaseAuthFixture>>,
      database: Awaited<ReturnType<typeof openAccessRightsDatabase>>,
      authServer: ReturnType<typeof Bun.serve>,
      gateway: Awaited<ReturnType<typeof createApplication>>,
      gatewayServer: ReturnType<typeof Bun.serve>,
      authority: LiveParentAuthority
    beforeAll(async () => {
      if (!accessRightsDatabaseUrl) throw new Error('Local bootstrap absent')
      auth = await familyShowcaseAuthFixture(accessRightsDatabaseUrl)
      database = await openAccessRightsDatabase()
      const clock = () => new Date(),
        own = new ReadOwnParentSessionService(
          new DrizzleOwnParentSessionRepository(auth.connection.db, clock),
        ),
        guardians = new GuardianService(
          new DrizzleFamilyRepository(auth.connection.db, randomUUID),
          clock,
        )
      const app = new Elysia()
        .use(ownParentSessionRoutes({ service: own, internalToken: token }))
        .use(
          ownRegularSessionRoutes({
            service: new ReadOwnRegularSessionService(
              new DrizzleOwnRegularSessionRepository(auth.connection.db, clock),
            ),
            internalToken: token,
          }),
        )
        .use(
          guardianAuthorizationRoutes({
            service: new ReadGuardianAuthorizationService(
              new DrizzleGuardianAuthorizationRepository(auth.connection.db),
              clock,
            ),
            internalToken: token,
          }),
        )
        .use(
          guardedProfileDiscoveryRoutes({
            service: new DiscoverGuardedProfilesService({ own, guardians }),
            internalToken: token,
          }),
        )
      authServer = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: app.fetch })
      const route = gatewayConfig.routes.find(
        (item) => item.id === 'auth-guarded-profile-discovery',
      )
      if (!route) throw new Error('Real discovery Gateway route absent')
      gateway = await createApplication(
        loadEnv({
          NODE_ENV: 'test',
          LOG_LEVEL: 'error',
          TRUST_PROXY: 'true',
          TRUSTED_PROXY_HOPS: '1',
          SHUTDOWN_DRAIN_MS: '0',
        }),
        {
          rawConfig: {
            consumers: [{ id: 'members', hmacSecret: secret, allowedCidrs: ['203.0.113.0/24'] }],
            services: {
              auth: {
                name: 'auth',
                upstreamGroups: {
                  default: [{ id: 'auth', url: `http://127.0.0.1:${authServer.port}` }],
                },
                retry: { maxRetries: 0 },
              },
            },
            routes: [
              {
                ...route,
                transforms: [
                  { type: 'header-inject', options: { headers: { 'x-internal-token': token } } },
                ],
              },
            ],
          },
        },
      )
      gatewayServer = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: gateway.handle })
      const source = {
          baseUrl: `http://127.0.0.1:${authServer.port}`,
          internalToken: token,
          clock,
        },
        proxyFetch: typeof fetch = Object.assign(
          (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
            const headers = new Headers(init?.headers)
            headers.set('x-forwarded-for', '203.0.113.7')
            return fetch(input, { ...init, headers })
          },
          { preconnect: fetch.preconnect },
        )
      authority = new LiveParentAuthority({
        clock,
        parent: createOwnParentSessionHttpGateway(source),
        regular: createOwnRegularSessionHttpGateway(source),
        guardian: createGuardianAuthorizationHttpGateway({
          ...source,
          baseUrl: source.baseUrl,
          internalToken: token,
        }),
        discovery: createGuardedProfileDiscoveryHttpGateway({
          gatewayUrl: `http://127.0.0.1:${gatewayServer.port}`,
          hmacSecret: secret,
          clock,
          fetchImpl: proxyFetch,
        }),
      })
    }, 120000)
    afterAll(async () => {
      await gatewayServer?.stop(true)
      await gateway?.stop()
      await authServer?.stop(true)
      await database?.close()
      await auth?.close()
    }, 60000)
    async function setup() {
      const viewer = await auth.session(),
        child = await auth.guarded(viewer.userId)
      await auth.connection
        .sql`update auth.profile_guardians set permissions=array['read_progress','manage_consents'] where profile_id=${child.id} and user_id=${viewer.userId}`
      const db = database.connection.db,
        repository = new DrizzleLiveRepository(db),
        coursePort = new InMemoryLiveCourses(async (course) => {
          await db.insert(courses).values({
            id: course.id,
            slug: course.slug,
            title: course.title,
            audience: course.audience,
            status: 'published',
            version: 1,
            modality: 'live',
            createdAt: new Date(),
            updatedAt: new Date(),
          })
          await db.insert(modules).values({
            id: course.id,
            courseId: course.id,
            title: 'Oficina sintética',
            sortOrder: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
          })
          for (const lesson of course.lessons)
            await db.insert(lessons).values({
              id: lesson.id,
              courseId: course.id,
              moduleId: course.id,
              slug: `session-${lesson.id}`,
              title: lesson.title,
              sortOrder: 0,
              isPublished: true,
              createdAt: new Date(),
              updatedAt: new Date(),
            })
        }),
        { course } = coursePort.add({ lessons: 1, audience: 'kids' }),
        live = new LiveService(
          repository,
          () => new Date(),
          { assertOwnership: async () => ({ name: 'Criança sintética' }) },
          { mediaReady: true, courses: coursePort, parentAuthority: authority },
        ),
        staff = {
          id: randomUUID(),
          accountId: randomUUID(),
          name: 'Equipe sintética',
          staff: true,
          admin: true,
        },
        policy = { purpose: 'cohort_replay' as const, retentionDays: 1 },
        { cohort } = await live.createCohort(staff, course.id, {
          title: 'Turma sintética',
          timeZone: 'America/Sao_Paulo',
          capacity: 8,
          accessDays: 30,
          teacherIds: [staff.id],
          recordingPolicy: policy,
          schedule: [
            {
              startsAt: new Date(Date.now() + 60000).toISOString(),
              endsAt: new Date(Date.now() + 3600000).toISOString(),
            },
          ],
        })
      await live.updateCohort(staff, cohort.id, { status: 'open' })
      const enrollment = await live.enroll(staff, cohort.id, {
        accountId: child.creator.id,
        learnerId: child.id,
        learnerName: 'Criança sintética',
      })
      await live.updateCohort(staff, cohort.id, { status: 'closed' })
      const actor = {
          ...liveParentActor(viewer.userId, viewer.sessionId, new Date()),
          sessionExpiresAt: viewer.sessionExpiresAt,
        },
        decision = { granted: true, termsVersion: LIVE_RECORDING_TERMS_VERSION, policy }
      return { viewer, child, live, repository, enrollment, actor, decision }
    }
    test('current B discovers and authorizes P independently of financial A, then revoked guardianship is refused', async () => {
      const f = await setup()
      expect(f.actor.id).not.toBe(f.enrollment.accountId)
      expect((await f.live.catalog(f.actor, 'parents')).enrollments.map((item) => item.id)).toEqual(
        [f.enrollment.id],
      )
      const accepted = await f.live.decideRecordingConsent(f.actor, f.enrollment.id, f.decision)
      expect(accepted.accountId).toBe(f.child.creator.id)
      expect(accepted.recordingConsent?.decidedBy).toBe(f.actor.id)
      // A second actual adult session with a confirmed companion guardianship has the same
      // privacy permission; neither adult adopts the historical financial account A.
      const companion = await auth.session(),
        proofId = randomUUID()
      await auth.connection.sql`insert into auth.guardian_authorities
      (id,profile_id,user_id,method,purpose,state,policy_version,evidence_ref,verified_by,assessed_at)
      values (${proofId},${f.child.id},${companion.userId},'manual_review','profile_guardianship','confirmed','fixture-fam117',${randomUUID()},${companion.userId},now())`
      await auth.connection.sql`insert into auth.profile_guardians
      (profile_id,user_id,role,state,permissions,authority_decision_ref,activation_basis,starts_at)
      values (${f.child.id},${companion.userId},'companion','active',array['read_progress','manage_consents'],${proofId},'verified_transfer',now())`
      const companionActor = {
        ...liveParentActor(companion.userId, companion.sessionId, new Date()),
        sessionExpiresAt: companion.sessionExpiresAt,
      }
      expect(
        (await f.live.catalog(companionActor, 'parents')).enrollments.map((item) => item.id),
      ).toEqual([f.enrollment.id])
      expect(
        (await f.live.decideRecordingConsent(companionActor, f.enrollment.id, f.decision))
          .recordingConsent?.decidedBy,
      ).toBe(companion.userId)
      await auth.connection
        .sql`update auth.profile_guardians set state='revoked',ends_at=now() where profile_id=${f.child.id} and user_id=${f.actor.id}`
      expect(
        await errorOf(
          f.live.decideRecordingConsent(f.actor, f.enrollment.id, {
            ...f.decision,
            granted: false,
          }),
        ),
      ).toBeInstanceOf(LiveNotFoundError)
      expect(
        (await f.repository.findByEnrollment(f.enrollment.id))!.enrollments[0]!.recordingConsent
          ?.granted,
      ).toBe(true)
    })
    test('revoked real regular SID is refused although the issued JWT has not expired', async () => {
      const f = await setup()
      await f.live.decideRecordingConsent(f.actor, f.enrollment.id, f.decision)
      await auth.connection
        .sql`update auth.refresh_token_families set revoked_at=now() where id=${f.viewer.sessionId}`
      expect(Date.parse(f.viewer.sessionExpiresAt)).toBeGreaterThan(Date.now())
      expect(
        await errorOf(
          f.live.decideRecordingConsent(f.actor, f.enrollment.id, {
            ...f.decision,
            granted: false,
          }),
        ),
      ).toBeInstanceOf(LiveAccessError)
      expect(
        (await f.repository.findByEnrollment(f.enrollment.id))!.enrollments[0]!.recordingConsent
          ?.granted,
      ).toBe(true)
    })
    test('Auth outage is unavailable and preserves the prior consent', async () => {
      const f = await setup()
      await authServer.stop(true)
      expect(
        await errorOf(f.live.decideRecordingConsent(f.actor, f.enrollment.id, f.decision)),
      ).toBeInstanceOf(LiveUnavailableError)
      expect(
        (await f.repository.findByEnrollment(f.enrollment.id))!.enrollments[0]!.recordingConsent,
      ).toBeUndefined()
    })
  },
)
