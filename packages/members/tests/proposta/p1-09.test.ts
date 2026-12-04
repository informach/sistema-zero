import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LegacyFamilyBridgeSchema } from '@sistemazero/core/family-identity'
import { createLogger } from '@sistemazero/core/logging'
import type { ScholarshipProgramView } from '@sistemazero/core/scholarships'
import { REGULAR_SESSION_HEADER } from '@sistemazero/core/security'
import { and, eq } from 'drizzle-orm'
import { Elysia } from 'elysia'
import { ScholarshipService } from '../../src/application/scholarships/scholarship.service'
import type { StaffAccessRightsAuthority } from '../../src/domain/ports/staff-access-rights-authority.port'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import {
  scholarshipAwards,
  scholarshipPrograms,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleScholarshipRepository } from '../../src/infrastructure/persistence/drizzle/scholarship.repository'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { scholarshipRoutes } from '../../src/interfaces/http/routes/scholarship.routes'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from '../db/access-rights-database'

/** Contrato de aceite da P1-09 (plano da fase 1, §P1-09). */
export type ProbeP109 = {
  awardLastPlaceConcurrently(): Promise<{
    awards: number
    remainingPlaces: number
    institutionRequired: boolean
  }>
}

export async function assertP109(sut: ProbeP109) {
  const r = await sut.awardLastPlaceConcurrently()
  expect(r.awards).toBe(1)
  expect(r.remainingPlaces).toBe(0)
  expect(r.institutionRequired).toBe(false)
}

const TOKEN = 'p109-token-interno'

/**
 * Conector real: rotas HTTP do Members, serviço, repositório e PostgreSQL com migrations
 * oficiais. Só os produtores externos (Auth: atestado da equipe e ponte perfil → família) são
 * dublês rotulados, validados pelos schemas do Core. Nenhuma instituição participa.
 */
describe.skipIf(!accessRightsDatabaseUrl)('P1-09: probe das bolsas próprias', () => {
  let database: { connection: DbConnection; close(): Promise<void> }
  let server: Pick<Elysia, 'handle'>
  const now = new Date('2027-01-10T15:00:00.000Z')
  const roles = new Map<string, 'staff' | 'admin'>()
  const sessions = new Map<string, string>()
  const families = new Map<string, string>()
  const person = (role: 'staff' | 'admin') => {
    const userId = randomUUID()
    roles.set(userId, role)
    sessions.set(userId, randomUUID())
    return userId
  }
  const staff: StaffAccessRightsAuthority = {
    read: async (request) => {
      const role = roles.get(request.actor.userId)
      return role && sessions.get(request.actor.userId) === request.actor.sessionId
        ? {
            state: 'resolved',
            request,
            role,
            userVersion: 1,
            checkedAt: now.toISOString(),
            validUntil: new Date(now.getTime() + 1_000).toISOString(),
          }
        : { state: 'denied', request }
    },
  }

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    const service = new ScholarshipService({
      repository: new DrizzleScholarshipRepository(database.connection.db, () => now),
      families: {
        resolve: async (profileIds) =>
          LegacyFamilyBridgeSchema.parse({
            records: profileIds.map((profileId) => ({
              profileId,
              found: true,
              status: 'active',
              custody: 'family_account',
              familyId: families.get(profileId) ?? null,
              familyPrincipalUserId: randomUUID(),
              legacyAccountUserId: null,
              backfill: 'already_canonical',
            })),
          }).records,
      },
      staff,
      familyAuthority: undefined,
      clock: () => now,
      logger: createLogger({ level: 'error' }),
    })
    server = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = result.status
        return result.body
      })
      .use(scholarshipRoutes({ service, internalToken: TOKEN, requireAdminEnabled: true }))
  }, 120_000)
  afterAll(async () => {
    if (database) await database.close()
  }, 30_000)

  async function call<T>(userId: string, method: string, path: string, body?: unknown) {
    const response = await server.handle(
      new Request(`http://members.test${path}`, {
        method,
        headers: {
          'x-internal-token': TOKEN,
          'x-auth-user-id': userId,
          'x-auth-user-role': roles.get(userId) ?? 'staff',
          'x-auth-user-status': 'active',
          [REGULAR_SESSION_HEADER]: sessions.get(userId) ?? randomUUID(),
          'content-type': 'application/json',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    )
    return { status: response.status, body: (await response.json()) as T }
  }

  const probe: ProbeP109 = {
    async awardLastPlaceConcurrently() {
      const nominator = person('staff'),
        firstAdmin = person('admin'),
        secondAdmin = person('admin')
      const created = await call<ScholarshipProgramView>(
        firstAdmin,
        'POST',
        '/members/admin/scholarship-programs',
        {
          operationId: randomUUID(),
          owner: { kind: 'platform' },
          program: {
            name: 'Bolsa Jornada Sistema Zero',
            criteria: 'Criança com interesse em criação e família sem condição de pagar.',
            eligibility: 'Famílias diretas',
            scope: {
              benefits: {
                familyProfileCapacity: 2,
                libraryProfileCapacity: 0,
                additionalProfileCapacity: 0,
                journey: true,
                globalCommunity: true,
                freeTools: true,
                game: false,
                library: null,
                includesNewLibraryPublications: false,
                digitalCatalog: false,
              },
              libraryId: null,
              periodMonths: 6,
            },
            renewal: { kind: 'none' },
          },
        },
      )
      expect(created.status).toBe(200)
      const programId = created.body.id
      const opened = await call<ScholarshipProgramView>(
        firstAdmin,
        'POST',
        `/members/admin/scholarship-programs/${programId}/state`,
        { operationId: randomUUID(), expectedVersion: created.body.version, state: 'active' },
      )
      const budgeted = await call<ScholarshipProgramView>(
        firstAdmin,
        'POST',
        `/members/admin/scholarship-programs/${programId}/budgets`,
        {
          operationId: randomUUID(),
          expectedVersion: opened.body.version,
          budget: {
            startsOn: '2027-01-01',
            endsOn: '2028-01-01',
            placesLimit: 1,
            amountLimitCents: null,
            awardValueCents: null,
          },
        },
      )
      expect(budgeted.status).toBe(200)
      const nominations = []
      for (let index = 0; index < 2; index += 1) {
        const profileId = randomUUID()
        families.set(profileId, randomUUID())
        const nominated = await call<{ id: string; version: number }>(
          nominator,
          'POST',
          '/members/admin/scholarship-awards',
          {
            operationId: randomUUID(),
            programId,
            profileIds: [profileId],
            justification: 'Critério educacional atendido pela equipe.',
          },
        )
        expect(nominated.status).toBe(200)
        nominations.push(nominated.body)
      }
      const decisions = await Promise.all(
        nominations.map((award, index) =>
          call(
            index === 0 ? firstAdmin : secondAdmin,
            'POST',
            `/members/admin/scholarship-awards/${award.id}/approve`,
            {
              operationId: randomUUID(),
              expectedVersion: award.version,
            },
          ),
        ),
      )
      expect(decisions.map((decision) => decision.status).sort()).toEqual([200, 409])
      const programs = await call<ScholarshipProgramView[]>(
        nominator,
        'GET',
        '/members/admin/scholarship-programs',
      )
      const program = programs.body.find((item) => item.id === programId)
      const budget = program?.budgets[0]
      const active = await database.connection.db
        .select({ id: scholarshipAwards.id })
        .from(scholarshipAwards)
        .where(
          and(eq(scholarshipAwards.programId, programId), eq(scholarshipAwards.state, 'active')),
        )
      const [stored] = await database.connection.db
        .select({
          owner: scholarshipPrograms.ownerKind,
          institution: scholarshipPrograms.ownerInstitutionId,
        })
        .from(scholarshipPrograms)
        .where(eq(scholarshipPrograms.id, programId))
      return {
        awards: active.length,
        remainingPlaces: (budget?.placesLimit ?? 0) - (budget?.placesReserved ?? 0),
        institutionRequired: stored?.owner !== 'platform' || stored.institution !== null,
      }
    },
  }

  test('duas aprovações concorrem pelo último lugar, sem instituição', async () => {
    await assertP109(probe)
  }, 60_000)
})
