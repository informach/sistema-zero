import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  GuardianAuthorizationDecisionSchema,
  type GuardianAuthorizationRequest,
} from '@sistemazero/core/family-identity'
import {
  AccountSessionLearningStorageContextSchema,
  ConversationDeliveryLifecycleRequestSchema,
  ConversationDeliveryLifecycleSchema,
  canonicalConversationDeliveryLifecycle,
} from '@sistemazero/core/learning-identity'
import { REGULAR_SESSION_HEADER, sha256Hex } from '@sistemazero/core/security'
import {
  StaffConversationAuthorizationSchema,
  StaffConversationRequestSchema,
} from '@sistemazero/core/staff'
import {
  ProfileAffiliationsRequestSchema,
  ProfileAffiliationsSnapshotSchema,
} from '@sistemazero/core/support-routing'
import { eq } from 'drizzle-orm'
import { Elysia } from 'elysia'
import { LessonNotFoundError } from '../../src/domain/course/course.errors'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import {
  helpRequests,
  learningConversations as teacherThreads,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { supportRoutingRoutes } from '../../src/interfaces/http/routes/support-routing.routes'
import { createSupportRouting } from '../../src/support-routing.composition'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from '../db/access-rights-database'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'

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
 * conferência de aula (o método real é `LearningExecutionService.helpOrigin`).
 */
describe.skipIf(!accessRightsDatabaseUrl)('P1-14 · probe: roteamento da ajuda', () => {
  let database: { connection: DbConnection; close(): Promise<void> }
  let auth: ReturnType<typeof Bun.serve>
  let app: { handle(request: Request): Promise<Response> }
  const active = new Set<string>()
  const guardians = new Map<string, Set<string>>()
  const children = new Map<string, { accountId: string; familyId: string }>()
  const clock = () => new Date()

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    await activateEmptyConversationSourceFixture(database.connection.db, clock)
    // Dublê de protocolos Auth atuais; adaptadores, roteamento e ledger permanecem reais.
    auth = Bun.serve({
      port: 0,
      async fetch(request) {
        if (request.headers.get('x-internal-token') !== TOKEN)
          return new Response('forbidden', { status: 401 })
        const path = new URL(request.url).pathname,
          body: unknown = await request.json(),
          checkedAt = clock().toISOString(),
          validUntil = new Date(clock().getTime() + 1000).toISOString()
        if (path === '/auth/internal/profile-help-affiliations') {
          const input = ProfileAffiliationsRequestSchema.parse(body)
          return Response.json(
            ProfileAffiliationsSnapshotSchema.parse({
              request: input,
              activeInstitutionIds: [...active]
                .filter((key) => key.startsWith(`${input.profileId}:`))
                .map((key) => key.slice(input.profileId.length + 1))
                .sort(),
              checkedAt,
              validUntil,
            }),
          )
        }
        if (path === '/auth/internal/conversation-delivery-lifecycle') {
          const input = ConversationDeliveryLifecycleRequestSchema.parse(body),
            records = input.profileIds.map((profileId) => {
              const child = children.get(profileId)
              return {
                profileId,
                profile: child
                  ? {
                      profileId,
                      creatorAccountSnapshotId: child.accountId,
                      status: 'active',
                      admissionState: 'ready',
                      detailsVersion: 1,
                      createdAt: '2026-11-29T00:00:00.123456Z',
                      custody: { kind: 'family_account', familyId: child.familyId },
                    }
                  : null,
              }
            })
          return Response.json(
            ConversationDeliveryLifecycleSchema.parse({
              source: 'auth-conversation-delivery-lifecycle-v1',
              request: input,
              records,
              checkedAt,
              validUntil,
              snapshotHash: sha256Hex(
                canonicalConversationDeliveryLifecycle({ request: input, records }),
              ),
            }),
          )
        }
        if (path === '/auth/internal/staff-conversation-authority') {
          const input = StaffConversationRequestSchema.parse(body)
          return Response.json(
            StaffConversationAuthorizationSchema.parse({
              state: 'resolved',
              request: input,
              role: 'staff',
              userVersion: 1,
              checkedAt,
              validUntil,
            }),
          )
        }
        return new Response('not found', { status: 404 })
      },
    })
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
              ? AccountSessionLearningStorageContextSchema.parse({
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
                      familyId: children.get(headers['x-auth-user-id'] ?? '')?.familyId,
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
              : AccountSessionLearningStorageContextSchema.parse({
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
    const profileId = randomUUID(),
      accountId = randomUUID()
    children.set(profileId, { accountId, familyId: randomUUID() })
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      'x-internal-token': TOKEN,
      'x-auth-user-id': profileId,
      'x-auth-account-id': accountId,
      'x-auth-kids-context': 'student',
      'x-auth-kids-session-id': randomUUID(),
      'x-auth-user-status': 'active',
      ...(claims ? { 'x-auth-institutions': claims } : {}),
    }
    return {
      profileId,
      headers,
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
    database.connection.db
      .select()
      .from(teacherThreads)
      .where(eq(teacherThreads.subjectId, profileId))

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
                  [REGULAR_SESSION_HEADER]: randomUUID(),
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
