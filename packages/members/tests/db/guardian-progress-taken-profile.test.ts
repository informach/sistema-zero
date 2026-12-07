/**
 * Revisão do C3, no PostgreSQL real: o Progresso do Família (`/members/parents/children-stats`) para
 * o perfil que a família assumiu da escola. A rota usa `GetGuardianChildrenStatsService`: cada perfil
 * pela guarda atual do Auth (`read_progress`) e os fatos pela identidade guardada no Members, nunca
 * pela conta gravada nas linhas. Só o Auth é dublê; o banco, as migrations e o leitor são os reais.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import type { GuardianAuthorizationRequest } from '@sistemazero/core/family-identity'
import { GetGuardianChildrenStatsService } from '../../src/application/children-stats/get-guardian-children-stats.service'
import { GetGuardianDashboardService } from '../../src/application/guardians/get-guardian-dashboard.service'
import { ContentNotFoundError } from '../../src/domain/course/course.errors'
import { DrizzleGuardianDashboardReader } from '../../src/infrastructure/persistence/drizzle/guardian-dashboard.reader'
import { institutionalProfileProvenance } from '../../src/infrastructure/persistence/drizzle/institutional-profile-provenance'
import {
  canonicalLearnerProfiles,
  gamificationProfiles,
  kidsJourneyEarned,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { publishKidsSeedForTest } from './kids-journey-seed-fixture'
import { openOwnedKidsJourneyTestDatabase } from './owned-kids-journey-database'

/** Trilhas por faixa (U2): as trilhas do filho no resumo (aqui, sem trilha na faixa). */
const CHILD_TRACKS = {
  band: { band: 'explorador', source: 'age', classEndsOn: null, stale: false },
  official: [],
  challenges: null,
  free: [],
  allAges: [],
  review: [],
} satisfies LearnerTracksView

const configured = process.env.ACCESS_RIGHTS_TEST_DATABASE_URL
if (process.env.ACCESS_RIGHTS_TEST_REQUIRED === '1' && !configured)
  throw new Error('URL local de teste obrigatória.')
const birth = '2025-01-01T00:00:00.123456Z'

async function rejection(work: Promise<unknown>) {
  try {
    await work
    return null
  } catch (error) {
    return error
  }
}

describe.skipIf(!configured)('revisão do C3: o Progresso do Família com o perfil assumido', () => {
  let database: Awaited<ReturnType<typeof openOwnedKidsJourneyTestDatabase>> | undefined
  const current = () => {
    if (!database) throw new Error('Banco próprio ausente.')
    return database
  }
  beforeAll(async () => {
    if (!configured) throw new Error('URL ausente.')
    const target = new URL(configured)
    target.pathname = '/kids_journey_guardian_progress_fixture'
    database = await openOwnedKidsJourneyTestDatabase(target.toString())
    await publishKidsSeedForTest(database.db)
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  }, 10_000)

  /** O perfil que a família assumiu da escola: registro, Jornada e XP com a conta nula. */
  async function takenFromSchool(xp: number) {
    const profileId = randomUUID(),
      now = new Date()
    const origin = institutionalProfileProvenance(
      {
        kind: 'learner_profile',
        profileId,
        creatorAccountSnapshotId: null,
        provenance: {
          kind: 'institution',
          institutionId: randomUUID(),
          registrationId: randomUUID(),
        },
      },
      birth,
    )
    await current()
      .db.insert(canonicalLearnerProfiles)
      .values({ profileId, creatorAccountSnapshotId: null, ...origin, createdAt: now })
    await current().db.insert(kidsJourneyEarned).values({
      userId: profileId,
      accountId: null,
      institutionOriginSha256: origin.institutionOriginSha256,
      level: 'coder',
      capabilities: [],
      policyVersion: 1,
      updatedAt: now,
    })
    await current().db.insert(gamificationProfiles).values({
      id: randomUUID(),
      userId: profileId,
      accountId: null,
      institutionOriginSha256: origin.institutionOriginSha256,
      audience: 'kids',
      xp,
      createdAt: now,
      updatedAt: now,
    })
    return profileId
  }
  /** O filho criado pela conta da família (legado): os fatos guardam a conta. */
  async function createdByFamily(family: string, xp: number) {
    const profileId = randomUUID(),
      now = new Date()
    await current()
      .db.insert(canonicalLearnerProfiles)
      .values({ profileId, creatorAccountSnapshotId: family, createdAt: now })
    await current().db.insert(kidsJourneyEarned).values({
      userId: profileId,
      accountId: family,
      level: 'noob',
      capabilities: [],
      policyVersion: 1,
      updatedAt: now,
    })
    await current().db.insert(gamificationProfiles).values({
      id: randomUUID(),
      userId: profileId,
      accountId: family,
      audience: 'kids',
      xp,
      createdAt: now,
      updatedAt: now,
    })
    return profileId
  }
  /** O Auth (dublê): a guarda atual de cada perfil para o responsável. */
  function service(guarded: (request: GuardianAuthorizationRequest) => boolean) {
    const clock = () => new Date()
    return new GetGuardianChildrenStatsService(
      new GetGuardianDashboardService({
        clock,
        authority: {
          async authorize(request) {
            const allowed = guarded(request)
            return {
              ...request,
              allowed,
              authorizationVersion: allowed ? 3 : null,
              validUntil: new Date(Date.now() + 1500).toISOString(),
            }
          },
        },
        reader: new DrizzleGuardianDashboardReader(current().db, clock),
        tracks: { forChild: async () => CHILD_TRACKS },
      }),
    )
  }

  test('o perfil assumido (fatos sem conta) e o irmão legado aparecem lado a lado, pela guarda', async () => {
    const family = randomUUID(),
      parent = { userId: family, sessionId: randomUUID() }
    const taken = await takenFromSchool(40),
      sibling = await createdByFamily(family, 15)
    const mine = new Set<string>([taken, sibling])
    const { children } = await service(
      (request) =>
        request.actor.userId === family &&
        request.permission === 'read_progress' &&
        mine.has(request.profileId),
    ).execute(parent, [taken, sibling])
    expect(
      children.map((child) => ({
        profileId: child.profileId,
        gamification: child.gamification,
      })),
    ).toEqual([
      {
        profileId: taken,
        gamification: { state: 'recorded', xp: 40, streak: { current: 0, best: 0 } },
      },
      {
        profileId: sibling,
        gamification: { state: 'recorded', xp: 15, streak: { current: 0, best: 0 } },
      },
    ])
    expect(children[0]?.journey.level).toBe('coder')
  })

  test('o filho de outra família nunca aparece, e a guarda sem a leitura não vê nada', async () => {
    const family = randomUUID(),
      parent = { userId: family, sessionId: randomUUID() }
    const taken = await takenFromSchool(40),
      other = await takenFromSchool(99)
    // O lote inteiro é recusado: nenhum recorte parcial com o filho de outra família.
    expect(
      await rejection(
        service((request) => request.profileId === taken).execute(parent, [taken, other]),
      ),
    ).toBeInstanceOf(ContentNotFoundError)
    // O responsável sem a permissão de ler o progresso (Auth nega `read_progress`).
    expect(await rejection(service(() => false).execute(parent, [taken]))).toBeInstanceOf(
      ContentNotFoundError,
    )
  })
})
