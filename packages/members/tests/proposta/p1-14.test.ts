import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  GuardianAuthorizationDecisionSchema,
  type GuardianAuthorizationRequest,
} from '@sistemazero/core/family-identity'
import { LearningStorageContextSchema } from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { Elysia } from 'elysia'
import { TeacherThreadsService } from '../../src/application/teacher-threads/teacher-threads.service'
import { LessonNotFoundError } from '../../src/domain/course/course.errors'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { helpRequests, teacherThreads } from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleTeacherThreadRepository } from '../../src/infrastructure/persistence/drizzle/teacher-thread.repository'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { supportRoutingRoutes } from '../../src/interfaces/http/routes/support-routing.routes'
import { createSupportRouting } from '../../src/support-routing.composition'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from '../db/access-rights-database'

/** Contrato de aceite da P1-14 no Members (roteamento, recado e leitura do responsável). */
export type ProbeP114Routing = {
  childWithoutLinksGetsPlatform(): Promise<{ state: string; conversationOwner: string | null }>
  childTamperingRecipientIsRefused(): Promise<{ status: number; persisted: number }>
  linkedChildWithoutPrincipalStaysPrivate(): Promise<{
    state: string
    teamThreads: number
    childSeesOwnPending: boolean
  }>
  guardianReadsAndStrangerIsRefused(): Promise<{
    guardian: number
    stranger: number
    seesBody: boolean
  }>
}

export async function assertP114Routing(sut: ProbeP114Routing) {
  expect(await sut.childWithoutLinksGetsPlatform()).toEqual({
    state: 'delivered',
    conversationOwner: 'platform',
  })
  expect(await sut.childTamperingRecipientIsRefused()).toEqual({ status: 400, persisted: 0 })
  expect(await sut.linkedChildWithoutPrincipalStaysPrivate()).toEqual({
    state: 'route_pending',
    teamThreads: 0,
    childSeesOwnPending: true,
  })
  expect(await sut.guardianReadsAndStrangerIsRefused()).toEqual({
    guardian: 200,
    stranger: 404,
    seesBody: true,
  })
}

const TOKEN = 'p114-internal-token-0123456789'
const SCHOOL = randomUUID()

/**
 * Conector real: rotas HTTP do Members, composição da P1-14, recados e PostgreSQL reais.
 * Dublês rotulados só nos produtores do Auth: rota de vínculos (servidor local HTTP, consumida
 * pelo adaptador real), sessão de estudo e guarda (validados pelos schemas do Core) e a
 * conferência de aula (o método real é `LearningService.helpOrigin`).
 */
describe.skipIf(!accessRightsDatabaseUrl)('P1-14 · probe: roteamento da ajuda', () => {
  let database: { connection: DbConnection; close(): Promise<void> }
  let auth: ReturnType<typeof Bun.serve>
  let app: { handle(request: Request): Promise<Response> }
  const active = new Set<string>()
  const guardians = new Map<string, Set<string>>()
  const clock = () => new Date()

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    // Dublê HTTP de `/auth/internal/institution-links/check` (o adaptador real o consome).
    auth = Bun.serve({
      port: 0,
      fetch(request) {
        const url = new URL(request.url)
        if (request.headers.get('x-internal-token') !== TOKEN)
          return new Response('forbidden', { status: 401 })
        const key = `${url.searchParams.get('subjectId')}:${url.searchParams.get('institutionId')}`
        return Response.json({ active: active.has(key), links: [] })
      },
    })
    const threads = new TeacherThreadsService(
      new DrizzleTeacherThreadRepository(database.connection.db),
      clock,
    )
    const composed = createSupportRouting({
      db: database.connection.db,
      env: {
        AUTH_BASE_URL: `http://127.0.0.1:${auth.port}`,
        AUTH_INTERNAL_TOKEN: TOKEN,
        INTERNAL_API_TOKEN: TOKEN,
        REQUIRE_ADMIN: true,
      },
      clock,
      logger: { debug() {}, info() {}, warn() {}, error() {} },
      threads,
      lessons: {
        helpOrigin: async () => {
          throw new LessonNotFoundError()
        },
      },
      guardianAuthority: {
        authorize: async (request: GuardianAuthorizationRequest) => {
          const allowed = guardians.get(request.actor.userId)?.has(request.profileId) ?? false
          return GuardianAuthorizationDecisionSchema.parse({
            ...request,
            allowed,
            authorizationVersion: allowed ? 1 : null,
            validUntil: new Date(Date.now() + 1_000).toISOString(),
          })
        },
      },
      learnerSubject: (headers) => ({
        preview: false,
        storage: {
          resolve: async () =>
            headers['x-auth-kids-context'] === 'student'
              ? LearningStorageContextSchema.parse({
                  kind: 'learner_profile',
                  scope: {
                    state: 'resolved',
                    actor: {
                      userId: headers['x-auth-account-id'],
                      profileId: headers['x-auth-user-id'],
                      sessionId: headers['x-auth-kids-session-id'],
                    },
                    verifiedActor: {
                      actorId: headers['x-auth-account-id'],
                      sessionId: headers['x-auth-kids-session-id'],
                      familyId: randomUUID(),
                      kind: 'learner',
                      effectiveProfileId: headers['x-auth-user-id'],
                      supportCaseId: null,
                      authorizationVersion: 1,
                    },
                    identity: {
                      kind: 'learner_profile',
                      profileId: headers['x-auth-user-id'],
                      creatorAccountSnapshotId: headers['x-auth-account-id'],
                    },
                    authorizationVersion: 1,
                    checkedAt: new Date().toISOString(),
                    validUntil: new Date(Date.now() + 1_000).toISOString(),
                  },
                })
              : LearningStorageContextSchema.parse({
                  kind: 'adult_account',
                  accountId: headers['x-auth-user-id'],
                }),
        },
      }),
    })
    const server = new Elysia()
      .onError(({ code, error, set }) => {
        const { status, body } = buildErrorResponse({
          code,
          error,
          logger: { debug() {}, info() {}, warn() {}, error() {} },
        })
        set.status = status
        return body
      })
      .use(supportRoutingRoutes(composed.httpDeps.supportRouting))
    app = server
  }, 120_000)

  afterAll(async () => {
    auth?.stop(true)
    await database?.close()
  })

  const child = (claims = '') => {
    const profileId = randomUUID()
    return {
      profileId,
      headers: {
        'content-type': 'application/json',
        'x-internal-token': TOKEN,
        'x-auth-user-id': profileId,
        'x-auth-account-id': randomUUID(),
        'x-auth-kids-context': 'student',
        'x-auth-kids-session-id': randomUUID(),
        'x-auth-user-status': 'active',
        ...(claims ? { 'x-auth-institutions': claims } : {}),
      } as Record<string, string>,
    }
  }
  const ask = (headers: Record<string, string>, body: unknown) =>
    app.handle(
      new Request('http://members.test/members/help-requests', {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      }),
    )
  const general = (extra: Record<string, unknown> = {}) => ({
    operationId: randomUUID(),
    purpose: 'general_help',
    origin: { kind: 'general' },
    body: 'Como faço o pulo?',
    ...extra,
  })
  const rows = (profileId: string) =>
    database.connection.db.select().from(helpRequests).where(eq(helpRequests.profileId, profileId))
  const threadsOf = (profileId: string) =>
    database.connection.db.select().from(teacherThreads).where(eq(teacherThreads.userId, profileId))

  test('assertP114Routing', async () => {
    await assertP114Routing({
      async childWithoutLinksGetsPlatform() {
        const kid = child()
        const response = await ask(kid.headers, general())
        const result = (await response.json()) as { state: string; conversationId?: string }
        let owner: string | null = null
        if (result.conversationId) {
          const routed = await app.handle(
            new Request(
              `http://members.test/members/admin/teacher-threads/${result.conversationId}/route`,
              {
                headers: {
                  'x-internal-token': TOKEN,
                  'x-auth-user-id': randomUUID(),
                  'x-auth-user-role': 'staff',
                  'x-auth-user-status': 'active',
                },
              },
            ),
          )
          owner =
            ((await routed.json()) as { route: { owner: { kind: string } } | null }).route?.owner
              .kind ?? null
        }
        return { state: result.state, conversationOwner: owner }
      },
      async childTamperingRecipientIsRefused() {
        const kid = child()
        const response = await ask(
          kid.headers,
          general({
            owner: { kind: 'institution', institutionId: SCHOOL },
            profileId: randomUUID(),
          }),
        )
        return { status: response.status, persisted: (await rows(kid.profileId)).length }
      },
      async linkedChildWithoutPrincipalStaysPrivate() {
        const kid = child(`${SCHOOL}:escola:aluno:ef6`)
        active.add(`${kid.profileId}:${SCHOOL}`)
        const response = await ask(kid.headers, general())
        const result = (await response.json()) as { state: string }
        const listed = await app.handle(
          new Request('http://members.test/members/help-requests', { headers: kid.headers }),
        )
        const own = (await listed.json()) as { requests: { id: string }[] }
        return {
          state: result.state,
          // Sem recado: nem a equipe nem instituição alguma recebem o pedido; a família o vê.
          teamThreads: (await threadsOf(kid.profileId)).length,
          childSeesOwnPending: own.requests.length === 1,
        }
      },
      async guardianReadsAndStrangerIsRefused() {
        const kid = child()
        const delivered = (await (await ask(kid.headers, general())).json()) as {
          conversationId: string
        }
        const parent = { userId: randomUUID(), sessionId: randomUUID() }
        guardians.set(parent.userId, new Set([kid.profileId]))
        const read = (userId: string, sessionId: string) =>
          app.handle(
            new Request(
              `http://members.test/members/parents/children/${kid.profileId}/conversations/${delivered.conversationId}`,
              {
                headers: {
                  'x-internal-token': TOKEN,
                  'x-auth-user-id': userId,
                  'x-auth-kids-context': 'parent',
                  'x-auth-kids-session-id': sessionId,
                  'x-auth-user-status': 'active',
                },
              },
            ),
          )
        const guardian = await read(parent.userId, parent.sessionId)
        const view = (await guardian.json()) as { messages: { body: string }[] }
        const stranger = await read(randomUUID(), randomUUID())
        return {
          guardian: guardian.status,
          stranger: stranger.status,
          seesBody: view.messages.some((message) => message.body === 'Como faço o pulo?'),
        }
      },
    })
  })
})
