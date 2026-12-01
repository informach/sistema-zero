import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type AccessDecision,
  AccessDecisionSchema,
  AccessIdentityRequestSchema,
  AccessIdentityScopeSchema,
  type ResourceRef,
} from '@sistemazero/core/access-rights'
import { LearnerProfileActorSchema } from '@sistemazero/core/family-identity'
import { LearnerStorageScopeSchema } from '@sistemazero/core/learning-identity'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { createAccessRights } from '../../src/access-rights.composition'
import { ParentControlsService } from '../../src/application/parent-controls/parent-controls.service'
import { UsageTimeService } from '../../src/application/usage-time/usage-time.service'
import type { AccessSourceCommand } from '../../src/domain/access-rights/source-command'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleParentControlsRepository } from '../../src/infrastructure/persistence/drizzle/parent-controls.repository'
import { DrizzleUsageTimeRepository } from '../../src/infrastructure/persistence/drizzle/usage-time.repository'
import { accessRightsInternalRoutes } from '../../src/interfaces/http/routes/access-rights-internal.routes'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from '../db/access-rights-database'

/** Contrato de aceite da P1-03 (plano da fase 1, §P1-03). */
export type ProbeP103 = {
  expireOneOfTwoSources(): Promise<{
    gameAllowed: boolean
    nativeRoomAllowed: boolean
    newLibraryStartAllowed: boolean
  }>
}

export async function assertP103(sut: ProbeP103) {
  const r = await sut.expireOneOfTwoSources()
  expect(r.gameAllowed).toBe(true)
  expect(r.nativeRoomAllowed).toBe(true)
  expect(r.newLibraryStartAllowed).toBe(false)
}

const DAY = 86_400_000
const T0 = new Date('2026-12-01T12:00:00.000Z')
const T1 = new Date(T0.getTime() + 30 * DAY)
const AUTH_TOKEN = 'p103-auth-token-0123456789'
const RIGHTS_TOKEN = 'p103-access-rights-token-0123456789abcdef'

/**
 * Conector real do probe: rotas HTTP do Members, casos de uso e PostgreSQL com as migrations
 * oficiais. O Auth é um dublê HTTP do contrato (`LearnerStorageScope` e `AccessIdentityScope`,
 * validados pelos schemas do Core); a prova integrada com o Auth real e a família durável fica
 * registrada como dependente da P1-02 (docs/implantacao/fase-1/direitos-acesso.md).
 */
describe.skipIf(!accessRightsDatabaseUrl)('P1-03: probe pelas rotas HTTP reais', () => {
  let database: { connection: DbConnection; close(): Promise<void> }
  let auth: ReturnType<typeof Bun.serve>
  let clockNow = T0
  const clock = () => clockNow
  let app: { handle(request: Request): Promise<Response> }
  let state: (profileId: string) => Promise<{ decisions: readonly { decision: unknown }[] }>

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    const db = database.connection.db
    auth = Bun.serve({
      port: 0,
      async fetch(request) {
        if (request.headers.get('x-internal-token') !== AUTH_TOKEN)
          return new Response(null, { status: 401 })
        const url = new URL(request.url)
        const now = clockNow.getTime()
        if (url.pathname === '/auth/internal/learner-storage') {
          const actor = LearnerProfileActorSchema.parse(await request.json())
          const authorizationVersion = 1
          return Response.json(
            LearnerStorageScopeSchema.parse({
              state: 'resolved',
              actor,
              verifiedActor: {
                actorId: actor.userId,
                sessionId: actor.sessionId,
                familyId: null,
                kind: 'learner',
                effectiveProfileId: actor.profileId,
                supportCaseId: null,
                authorizationVersion,
              },
              identity: {
                kind: 'learner_profile',
                profileId: actor.profileId,
                creatorAccountSnapshotId: actor.userId,
              },
              authorizationVersion,
              checkedAt: new Date(now).toISOString(),
              validUntil: new Date(now + 2_000).toISOString(),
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
              authorizationVersion: 1,
              validUntil: new Date(now + 2_000).toISOString(),
            }),
          )
        }
        return new Response(null, { status: 404 })
      },
    })
    const logger = createLogger({ service: 'members-p103-probe', level: 'error' })
    const parentControls = new ParentControlsService(
      new DrizzleParentControlsRepository(db, clock),
      clock,
    )
    const accessRights = createAccessRights({
      db,
      env: {
        AUTH_BASE_URL: `http://127.0.0.1:${auth.port}`,
        AUTH_INTERNAL_TOKEN: AUTH_TOKEN,
        MEMBERS_ACCESS_RIGHTS_TOKEN: RIGHTS_TOKEN,
        ACCESS_SHADOW_SAMPLE_RATE: 0,
      },
      clock,
      logger,
      parentControls,
      usage: new UsageTimeService(new DrizzleUsageTimeRepository(db), parentControls, clock),
    })
    app = new Elysia().use(accessRightsInternalRoutes(accessRights.internalRoutes))
    state = (profileId) => accessRights.operations.profileState(profileId)
  }, 120_000)

  afterAll(async () => {
    auth?.stop(true)
    if (database) await database.close()
  }, 30_000)

  async function post(path: string, body: unknown) {
    const response = await app.handle(
      new Request(`http://members.test/members/internal/access${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-access-rights-token': RIGHTS_TOKEN },
        body: JSON.stringify(body),
      }),
    )
    expect(response.status).toBe(200)
    return response.json()
  }

  function source(
    profileId: string,
    kind: AccessSourceCommand['source']['kind'],
    resource: ResourceRef,
    endsAt: Date,
    actions: AccessSourceCommand['grants'][number]['actions'],
  ): AccessSourceCommand {
    const ref = { kind, id: randomUUID(), version: 1 }
    const beneficiary = { kind: 'profile' as const, profileId }
    return {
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
          resource,
          actions,
          startsAt: T0.toISOString(),
          endsAt: endsAt.toISOString(),
          policyVersion: 'p103-probe-v1',
          status: 'active',
        },
      ],
    }
  }

  const sut: ProbeP103 = {
    async expireOneOfTwoSources() {
      clockNow = T0
      const profileId = randomUUID()
      const actor = { userId: randomUUID(), profileId, sessionId: randomUUID() }
      const game: ResourceRef = { kind: 'arquipelago', worldRef: 'vagalume' }
      const library: ResourceRef = {
        kind: 'activity_library',
        libraryId: randomUUID(),
        catalogAudience: 'family',
      }
      const play = ['start', 'continue', 'execute', 'read'] as const
      for (const command of [
        source(profileId, 'purchase', game, T1, [...play]),
        source(profileId, 'scholarship', game, new Date(T1.getTime() + 60 * DAY), [...play]),
        source(profileId, 'purchase', library, T1, ['start', 'continue', 'read']),
      ])
        expect(await post('/sources', command)).toEqual({
          operationId: command.operationId,
          version: 1,
        })
      clockNow = new Date(T1.getTime() + 1)
      const decide = async (resource: ResourceRef, action: string) => {
        clockNow = new Date(clockNow.getTime() + 1)
        return AccessDecisionSchema.parse(await post('/decisions', { actor, resource, action }))
      }
      const decisions: AccessDecision[] = [
        await decide(game, 'execute'),
        await decide({ kind: 'profile_native', profileId, feature: 'personal_room' }, 'edit'),
        await decide(library, 'start'),
      ]
      const persisted = await state(profileId)
      expect(persisted.decisions.map((row) => row.decision)).toEqual([...decisions].reverse())
      return {
        gameAllowed: decisions[0]?.status === 'allowed',
        nativeRoomAllowed: decisions[1]?.status === 'allowed',
        newLibraryStartAllowed: decisions[2]?.status === 'allowed',
      }
    },
  }

  test('uma fonte do jogo expira e a outra continua; quarto nativo; biblioteca expirada não inicia', async () => {
    await assertP103(sut)
  }, 60_000)
})
