import { randomUUID } from 'node:crypto'
import {
  AccessIdentityRequestSchema,
  AccessIdentityScopeSchema,
} from '@sistemazero/core/access-rights'
import {
  FAMILY_DEPENDENCY_FACTS_PATH,
  FamilyDependencyFactsRequestSchema,
  FamilyDependencyFactsSchema,
} from '@sistemazero/core/family-continuity'
import {
  GuardianAuthorizationDecisionSchema,
  GuardianAuthorizationRequestSchema,
  LearnerProfileActorSchema,
} from '@sistemazero/core/family-identity'
import { LearnerStorageScopeSchema } from '@sistemazero/core/learning-identity'
import { createLogger, type Logger } from '@sistemazero/core/logging'
import { evaluateStudioSectionObjectives } from '@sistemazero/studio/server-project-checks'
import { Elysia } from 'elysia'
import { createAccessRights } from '../../src/access-rights.composition'
import { createActivityPlayer } from '../../src/activity-player.composition'
import type { ActivityObjectiveEvaluator } from '../../src/application/activity-attempts/activity-attempt.service'
import { ActivityLearnerService } from '../../src/application/activity-library/activity-learner.service'
import { ResolveLearnerExecutionService } from '../../src/application/learning/resolve-learner-execution.service'
import { ParentControlsService } from '../../src/application/parent-controls/parent-controls.service'
import { UsageTimeService } from '../../src/application/usage-time/usage-time.service'
import type { AccessSourceCommand } from '../../src/domain/access-rights/source-command'
import { PURCHASE_FULFILLMENT_POLICY } from '../../src/domain/commerce/purchase-delivery'
import { createCurrentDemoDependency } from '../../src/family-dependency.composition'
import { createGuardianAuthorizationHttpGateway } from '../../src/infrastructure/gateways/guardian-authorization-http.gateway'
import { createLearnerStorageHttpGateway } from '../../src/infrastructure/gateways/learner-storage-http.gateway'
import { DrizzleActivityDemoPrivateRepository } from '../../src/infrastructure/persistence/drizzle/activity-demo-private.repository'
import { DrizzleActivityLibraryRepository } from '../../src/infrastructure/persistence/drizzle/activity-library.repository'
import { DrizzleParentControlsRepository } from '../../src/infrastructure/persistence/drizzle/parent-controls.repository'
import { DrizzleUsageTimeRepository } from '../../src/infrastructure/persistence/drizzle/usage-time.repository'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { createLearnerSubjectFactory } from '../../src/interfaces/http/learner-subject'
import { accessRightsInternalRoutes } from '../../src/interfaces/http/routes/access-rights-internal.routes'
import { activityGuidanceRoutes } from '../../src/interfaces/http/routes/activity-guidance.routes'
import { activityLearningRoutes } from '../../src/interfaces/http/routes/activity-learning.routes'
import { activityPlayerRoutes } from '../../src/interfaces/http/routes/activity-player.routes'
import { openAccessRightsDatabase } from '../db/access-rights-database'
import { activityLibraryFixture } from './activity-library-fixture'

const AUTH_TOKEN = 'p111-auth-token-0123456789'
const RIGHTS_TOKEN = 'p111-rights-token-0123456789'
export const P111_INTERNAL_TOKEN = 'p111-members-internal-0123'
const DAY = 86_400_000

/**
 * Projeto que cumpre o objetivo `studio-objective:inicio` da fixture e o que não cumpre (avaliador
 * real de estrutura do Estúdio; a regra vem da revisão fixada).
 */
export const PASSING_PROJECT = {
  blocksState: { blocks: { blocks: [{ type: 'sz_frame_start' }] } },
}
export const FAILING_PROJECT = { blocksState: { blocks: { blocks: [] } } }

export type Child = Readonly<{
  profileId: string
  userId: string
  sessionId: string
}>
export type Parent = Readonly<{ userId: string; sessionId: string }>

/**
 * Harness da P1-11 sobre PostgreSQL real com as migrations oficiais: autoria real da P1-10,
 * decisão e continuidade reais da P1-03 (concessões gravadas pela rota interna) e o avaliador real
 * de estrutura do Estúdio. Dublês rotulados: o Auth (sessão de estudo, identidade de acesso e
 * guarda, validados pelos schemas do Core), a regra do `ruleRef` (F3) e a queda do executor.
 */
export async function openActivityPlayerHarness(
  options: {
    logger?: Logger
    evaluator?: ActivityObjectiveEvaluator
    beforeCoverageReturn?: () => Promise<void>
    afterStartPrepared?: () => Promise<void>
  } = {},
) {
  const database = await openAccessRightsDatabase()
  const db = database.connection.db
  // Declared test deployment evidence, in an OWN fresh GUID before any demo writer.
  await new DrizzleActivityDemoPrivateRepository(db).initializeEmptySource({
    deploymentReference: 'fixture:activity-player-owned-guid-no-old-writers',
    sha256: 'a'.repeat(64),
  })
  let now = new Date()
  const clock = () => now
  const state = {
    authDown: false,
    evaluatorDown: false,
    authorizationVersion: 1,
    storageReads: 0,
    families: new Map<string, string>(),
    familyDependency: new Map<string, { dependentUntil: string; profileAgeVersion: number }>(),
    guardians: new Map<string, Set<string>>(),
  }
  const auth = Bun.serve({
    port: 0,
    async fetch(request) {
      if (request.headers.get('x-internal-token') !== AUTH_TOKEN)
        return new Response(null, { status: 401 })
      if (state.authDown) return new Response(null, { status: 503 })
      const url = new URL(request.url)
      const at = clock().getTime()
      if (url.pathname === FAMILY_DEPENDENCY_FACTS_PATH) {
        const input = FamilyDependencyFactsRequestSchema.parse(await request.json())
        return Response.json(
          FamilyDependencyFactsSchema.parse({
            source: 'auth-family-dependency-facts-v1',
            request: input,
            checkedAt: input.window.checkedAt,
            validUntil: input.window.validUntil,
            records: input.profileIds.map((profileId) => {
              const fact = state.familyDependency.get(profileId)
              const familyId = state.families.get(profileId)
              return fact && familyId
                ? { state: 'known', profileId, familyId, ...fact }
                : { state: 'unknown', profileId }
            }),
          }),
        )
      }
      if (url.pathname === '/auth/internal/learner-storage') {
        state.storageReads++
        const actor = LearnerProfileActorSchema.parse(await request.json())
        return Response.json(
          LearnerStorageScopeSchema.parse({
            state: 'resolved',
            actor,
            verifiedActor: {
              actorId: actor.userId,
              sessionId: actor.sessionId,
              familyId: state.families.get(actor.profileId) ?? null,
              kind: 'learner',
              effectiveProfileId: actor.profileId,
              supportCaseId: null,
              authorizationVersion: state.authorizationVersion,
            },
            identity: {
              kind: 'learner_profile',
              profileId: actor.profileId,
              creatorAccountSnapshotId: actor.userId,
            },
            authorizationVersion: state.authorizationVersion,
            checkedAt: new Date(at).toISOString(),
            validUntil: new Date(at + 2_000).toISOString(),
          }),
        )
      }
      if (url.pathname === '/auth/internal/access-identity') {
        const body = AccessIdentityRequestSchema.parse(await request.json())
        return Response.json(
          AccessIdentityScopeSchema.parse({
            profileId: body.profileId,
            admission: 'ready',
            actorAllowed: true,
            authorizationVersion: state.authorizationVersion,
            validUntil: new Date(at + 2_000).toISOString(),
          }),
        )
      }
      if (url.pathname === '/auth/internal/guardian-authorization') {
        const body = GuardianAuthorizationRequestSchema.parse(await request.json())
        const allowed = state.guardians.get(body.actor.userId)?.has(body.profileId) ?? false
        return Response.json(
          GuardianAuthorizationDecisionSchema.parse({
            ...body,
            allowed,
            authorizationVersion: allowed ? 3 : null,
            validUntil: new Date(at + 1_000).toISOString(),
          }),
        )
      }
      return new Response(null, { status: 404 })
    },
  })
  const authUrl = `http://127.0.0.1:${auth.port}`
  const logger = options.logger ?? createLogger({ level: 'error' })
  const parentControls = new ParentControlsService(
    new DrizzleParentControlsRepository(db, clock),
    clock,
  )
  const accessRights = createAccessRights({
    db,
    env: {
      AUTH_BASE_URL: authUrl,
      AUTH_INTERNAL_TOKEN: AUTH_TOKEN,
      MEMBERS_ACCESS_RIGHTS_TOKEN: RIGHTS_TOKEN,
      ACCESS_SHADOW_SAMPLE_RATE: 0,
    },
    clock,
    logger,
    parentControls,
    usage: new UsageTimeService(new DrizzleUsageTimeRepository(db), parentControls, clock),
  })
  const rights = new Elysia().use(accessRightsInternalRoutes(accessRights.internalRoutes))
  const libraryRepo = new DrizzleActivityLibraryRepository(db, clock)
  const author = randomUUID(),
    reviewer = randomUUID()
  const authoring = activityLibraryFixture(libraryRepo, { author, reviewer })
  const learnerSubject = createLearnerSubjectFactory({
    internalToken: P111_INTERNAL_TOKEN,
    learner: new ResolveLearnerExecutionService(
      createLearnerStorageHttpGateway({
        baseUrl: authUrl,
        internalToken: AUTH_TOKEN,
        clock,
      }),
    ),
    clock,
  })
  const evaluator: ActivityObjectiveEvaluator = {
    async evaluateObjectives(input) {
      if (state.evaluatorDown) throw new Error('Executor fora do ar')
      const evaluation = evaluateStudioSectionObjectives(
        input.checks,
        input.project,
        input.initialProject,
        undefined,
        input.referenceProjects,
      )
      return {
        results: evaluation.results.map((item) => ({
          id: item.checkId,
          passed: item.passed,
        })),
        passed: evaluation.passed,
      }
    },
  }
  const journeyCourses = new Map<string, string[]>()
  const player = createActivityPlayer({
    db,
    env: {
      INTERNAL_API_TOKEN: P111_INTERNAL_TOKEN,
      AUTH_BASE_URL: authUrl,
      AUTH_INTERNAL_TOKEN: AUTH_TOKEN,
    },
    clock,
    logger,
    access: accessRights.learner,
    continuity: {
      async prepareStart(...args: Parameters<typeof accessRights.continuity.prepareStart>) {
        const proof = await accessRights.continuity.prepareStart(...args)
        await options.afterStartPrepared?.()
        return proof
      },
    },
    coverage: {
      async coverage(input) {
        const response = await accessRights.guardianCoverage.coverage(input)
        await options.beforeCoverageReturn?.()
        return response
      },
    },
    reader: new ActivityLearnerService({
      access: accessRights.learner,
      repository: libraryRepo,
    }),
    evaluator: options.evaluator ?? evaluator,
    objectiveMaterials: {
      async read(input, signal) {
        signal.throwIfAborted()
        const bytes = authoring.materialObjects.get(input.sha256)
        if (!bytes) throw new Error('Controlled material missing')
        return bytes.slice()
      },
    },
    // Jornada: o acesso de curso é o das aulas (coberto pelas provas delas); aqui um dublê rotulado.
    courses: {
      findOutline: async (courseId) => {
        const id = randomUUID()
        return [
          {
            id,
            courseId,
            title: 'Módulo da fixture',
            summary: null,
            sortOrder: 0,
            lessons: (journeyCourses.get(courseId) ?? []).map((lessonId, index) => ({
              id: lessonId,
              moduleId: id,
              courseId,
              slug: `aula-${index}`,
              title: `Aula ${index}`,
              sortOrder: index,
              estimatedMinutes: null,
              isPublished: true,
            })),
          },
        ]
      },
    },
    structures: { getStructure: async () => ({ revision: 'estrutura-1', sections: [] }) },
    journeyAuthority: {
      authorize: async (input, courseId) => {
        if (!journeyCourses.has(courseId)) throw new Error('Curso sem acesso')
        const context = await input.subject.storage.resolve()
        if (context.kind !== 'learner_profile')
          throw new Error('A fixture exige uma sessão de estudo.')
        const deadline = Date.parse(context.scope.validUntil)
        return {
          context,
          assertCurrent: () => {
            if (clock().getTime() >= deadline) throw new Error('A janela da fixture venceu.')
            return clock().getTime()
          },
        }
      },
    },
    guardianAuthority: createGuardianAuthorizationHttpGateway({
      baseUrl: authUrl,
      internalToken: AUTH_TOKEN,
    }),
    learnerSubject,
  })
  const app = new Elysia()
    .onError(({ code, error, set }) => {
      const { status, body } = buildErrorResponse({ code, error, logger })
      set.status = status
      return body
    })
    .use(activityPlayerRoutes(player.httpDeps.activityPlayer))
    .use(activityLearningRoutes(player.httpDeps.activityLearning))
    .use(activityGuidanceRoutes(player.httpDeps.activityGuidance))

  /** Concessão real da biblioteca (rota interna da P1-03), com vigência controlada. */
  async function grantLibrary(libraryId: string, profileId: string, endsInDays = 30) {
    const ref = { kind: 'purchase' as const, id: randomUUID(), version: 1 }
    const beneficiary = { kind: 'profile' as const, profileId }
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
            libraryId,
            catalogAudience: 'family',
          },
          actions: ['start', 'continue', 'edit', 'execute', 'read', 'export'],
          startsAt: new Date(clock().getTime() - 60_000).toISOString(),
          endsAt: new Date(clock().getTime() + endsInDays * DAY).toISOString(),
          policyVersion: 'p111-probe-v1',
          status: 'active',
        },
      ],
    }
    const response = await rights.handle(
      new Request('http://members.test/members/internal/access/sources', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-access-rights-token': RIGHTS_TOKEN,
        },
        body: JSON.stringify(command),
      }),
    )
    if (response.status !== 200)
      throw new Error(`Concessão recusada: ${response.status} ${await response.text()}`)
  }

  /** Criança de uma família (a sessão de estudo atesta a família). */
  async function grantFamilyLibrary(kid: Child, dependentUntil: string) {
    const familyId = state.families.get(kid.profileId)
    if (!familyId) throw new Error('Missing fixture family')
    state.familyDependency.set(kid.profileId, { dependentUntil, profileAgeVersion: 1 })
    const source = { kind: 'purchase' as const, id: randomUUID(), version: 1 }
    const beneficiary = { kind: 'family' as const, familyId }
    await accessRights.rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source,
        beneficiary,
        profileCapacity: 2,
        state: 'confirmed',
        grants: [
          {
            id: randomUUID(),
            source,
            beneficiary,
            resource: { kind: 'digital_catalog', audience: 'family' },
            actions: ['start', 'continue', 'edit', 'execute', 'read', 'export'],
            startsAt: new Date(clock().getTime() - 60_000).toISOString(),
            endsAt: new Date(clock().getTime() + 365 * DAY).toISOString(),
            policyVersion: PURCHASE_FULFILLMENT_POLICY,
            status: 'active',
          },
        ],
      },
      clock(),
    )
    const allocationId = randomUUID()
    await accessRights.internalRoutes.rights.allocate(
      {
        operationId: randomUUID(),
        allocationId,
        source,
        profileId: kid.profileId,
      },
      clock(),
    )
    return { source, allocationId }
  }

  /** Criança de uma família (a sessão de estudo atesta a família). */
  function child(familyId: string = randomUUID()): Child {
    const kid = {
      profileId: randomUUID(),
      userId: randomUUID(),
      sessionId: randomUUID(),
    }
    state.families.set(kid.profileId, familyId)
    return kid
  }

  function parentOf(...children: Child[]): Parent {
    const parent = { userId: randomUUID(), sessionId: randomUUID() }
    state.guardians.set(parent.userId, new Set(children.map((kid) => kid.profileId)))
    return parent
  }

  /** Cabeçalhos confiáveis que a borda injeta na sessão de estudo. */
  const studentHeaders = (kid: Child): Record<string, string> => ({
    'x-internal-token': P111_INTERNAL_TOKEN,
    'x-auth-user-status': 'active',
    'x-auth-kids-context': 'student',
    'x-auth-kids-session-id': kid.sessionId,
    'x-auth-user-id': kid.profileId,
    'x-auth-account-id': kid.userId,
    'x-auth-session-expires-at': new Date(clock().getTime() + 60_000).toISOString(),
    'content-type': 'application/json',
  })
  const parentHeaders = (parent: Parent): Record<string, string> => ({
    'x-internal-token': P111_INTERNAL_TOKEN,
    'x-auth-user-status': 'active',
    'x-auth-user-id': parent.userId,
    'x-auth-session-expires-at': new Date(clock().getTime() + 60_000).toISOString(),
    // O responsável age pela sessão regular do Família (a adulta do Kids saiu na camada 3).
    'x-auth-regular-session-id': parent.sessionId,
    'content-type': 'application/json',
  })

  async function call(
    headers: Record<string, string>,
    method: string,
    path: string,
    body?: unknown,
  ): Promise<{
    status: number
    body: Record<string, unknown> & {
      error?: { code: string; message: string }
    }
  }> {
    // P1-11 F2: como o BFF, o commit do projeto da tentativa leva a licença do pedido da chave.
    // Os testes que mandam o próprio `permit` (ou nenhum hash) passam direto.
    if (
      method === 'POST' &&
      /^\/members\/activity-attempts\/[0-9a-f-]{36}\/projects\/[0-9a-f-]{36}$/.test(path) &&
      body &&
      typeof body === 'object' &&
      !('permit' in body) &&
      typeof (body as { sha256?: unknown }).sha256 === 'string'
    ) {
      const key = await app.handle(
        new Request(`http://members.test${path}/key/${(body as { sha256: string }).sha256}`, {
          method: 'GET',
          headers,
        }),
      )
      const permit = key.status === 200 ? ((await key.json()) as Record<string, unknown>) : null
      if (permit && typeof permit.permitId === 'string') body = { ...body, permit }
    }
    const response = await app.handle(
      new Request(`http://members.test${path}`, {
        method,
        headers,
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    )
    const text = await response.text()
    return { status: response.status, body: text ? JSON.parse(text) : {} }
  }

  /** Subject do serviço (mesmo caminho das rotas) para chamadas diretas. */
  const input = (kid: Child) => ({
    subject: learnerSubject(studentHeaders(kid)),
    actor: {
      userId: kid.profileId,
      sessionExpiresAt: new Date(clock().getTime() + 60_000).toISOString(),
    },
  })

  return {
    database,
    db,
    state,
    player,
    app,
    authoring,
    author,
    reviewer,
    libraryRepo,
    journeyCourses,
    continuity: accessRights.continuity,
    demoDependency: createCurrentDemoDependency({
      db,
      clock,
      env: { AUTH_BASE_URL: authUrl, AUTH_INTERNAL_TOKEN: AUTH_TOKEN },
    }),
    setNow: (value: Date) => {
      now = value
    },
    now: clock,
    grantLibrary,
    grantFamilyLibrary,
    child,
    parentOf,
    studentHeaders,
    parentHeaders,
    call,
    input,
    async close() {
      auth.stop(true)
      await database.close()
    },
  }
}
export type ActivityPlayerHarness = Awaited<ReturnType<typeof openActivityPlayerHarness>>
