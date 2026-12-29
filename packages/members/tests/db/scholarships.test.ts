import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type LegacyFamilyBridgeRecord,
  LegacyFamilyBridgeSchema,
} from '@sistemazero/core/family-identity'
import type { Logger } from '@sistemazero/core/logging'
import type {
  ScholarshipAwardAdminView,
  ScholarshipBudgetInput,
  ScholarshipProgramView,
  ScholarshipScope,
} from '@sistemazero/core/scholarships'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { ScholarshipService } from '../../src/application/scholarships/scholarship.service'
import { ScholarshipCycleService } from '../../src/application/scholarships/scholarship-cycle.service'
import { licenseCoverage } from '../../src/domain/access-rights/access-decision'
import type { AccessSelection } from '../../src/domain/access-rights/access-facts'
import { authorizeAccessRightsAdmin } from '../../src/domain/access-rights/admin-authorization'
import type { FamilyAuthority } from '../../src/domain/ports/family-authority.port'
import type { SendEmailInput } from '../../src/domain/ports/messaging-gateway.port'
import type { StaffAccessRightsAuthority } from '../../src/domain/ports/staff-access-rights-authority.port'
import { databaseErrorForTelemetry } from '../../src/infrastructure/observability/database-error'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleActivityLibraryRepository } from '../../src/infrastructure/persistence/drizzle/activity-library.repository'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../src/infrastructure/persistence/drizzle/entitlement.repository'
import {
  accessGrantSources,
  accessSourceEndings,
  activityLibraries,
  entitlements,
  profileAllocations,
  scholarshipAwards,
  scholarshipBudgetReservations,
  scholarshipNotifications,
  scholarshipOperations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleScholarshipRepository } from '../../src/infrastructure/persistence/drizzle/scholarship.repository'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { publishedScholarshipLibrary } from '../support/published-scholarship-library'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const DAY = 86_400_000
const PLAN = {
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
} as const
const JUSTIFICATION_MARKER = 'JUSTIFICATIVA_PRIVADA_QA_7f3a'
const REASON_MARKER = 'MOTIVO_PRIVADO_QA_9c1d'
const JUSTIFICATION = `Justificativa restrita: situação familiar sensível ${JUSTIFICATION_MARKER}.`
const REASON = `Motivo restrito da decisão da equipe ${REASON_MARKER}.`
const JOURNEY: AccessSelection['resource'] = { kind: 'journey', audience: 'kids' }

async function failure(promise: Promise<unknown>) {
  return promise.then(
    () => null,
    (error: unknown) =>
      error && typeof error === 'object' && 'code' in error
        ? String((error as { code: unknown }).code)
        : error instanceof Error
          ? error.name
          : String(error),
  )
}

/**
 * Dublês rotulados dos produtores reais (P1-02/Auth): atestado da equipe, ponte perfil → família e
 * gestão familiar, validados pelos schemas do Core. A decisão das bolsas é toda real (SQL).
 */
describe.skipIf(!accessRightsDatabaseUrl)('P1-09: bolsas próprias no PostgreSQL real', () => {
  let database: { connection: DbConnection; close(): Promise<void> }
  let repository: DrizzleScholarshipRepository
  let service: ScholarshipService
  let now = new Date('2027-01-10T15:00:00.000Z')
  const clock = () => now
  const roles = new Map<string, 'staff' | 'admin'>()
  const records = new Map<string, LegacyFamilyBridgeRecord>()
  const managers = new Set<string>()
  const logs: string[] = []
  let familiesDown = false
  let staffDown = false
  const sessions = new Map<string, string>()
  const actor = (role: 'staff' | 'admin') => {
    const userId = randomUUID()
    roles.set(userId, role)
    sessions.set(userId, randomUUID())
    return { userId, sessionId: sessions.get(userId) as string }
  }
  const logger: Logger = {
    debug: (message, context) => logs.push(JSON.stringify([message, context])),
    info: (message, context) => logs.push(JSON.stringify([message, context])),
    warn: (message, context) => logs.push(JSON.stringify([message, context])),
    error: (message, context) => logs.push(JSON.stringify([message, context])),
  }
  const staff: StaffAccessRightsAuthority = {
    read: async (request) => {
      if (staffDown) throw new Error('Auth fora')
      const role = roles.get(request.actor.userId)
      if (!role) return { state: 'denied', request }
      return {
        state: 'resolved',
        request,
        role,
        userVersion: 1,
        checkedAt: now.toISOString(),
        validUntil: new Date(now.getTime() + 1_000).toISOString(),
      }
    },
  }
  const families = {
    resolve: async (profileIds: readonly string[]) => {
      if (familiesDown) throw new Error('Auth fora')
      return LegacyFamilyBridgeSchema.parse({
        records: profileIds.map(
          (profileId) =>
            records.get(profileId) ?? {
              profileId,
              found: false,
              status: null,
              custody: null,
              familyId: null,
              familyPrincipalUserId: null,
              legacyAccountUserId: null,
              backfill: null,
            },
        ),
      }).records
    },
  }
  const familyAuthority: FamilyAuthority = {
    authorize: async (request) => {
      const allowed = managers.has(`${request.actor.userId}:${request.familyId}`)
      return {
        actor: request.actor,
        familyId: request.familyId,
        permission: request.permission,
        allowed,
        familyVersion: allowed ? 1 : null,
        checkedAt: now.toISOString(),
        validUntil: new Date(now.getTime() + 1_000).toISOString(),
      }
    },
  }

  function family(
    size = 1,
    custody: LegacyFamilyBridgeRecord['custody'] = 'family_account',
    familyId = randomUUID(),
  ) {
    const principal = randomUUID()
    const profileIds = Array.from({ length: size }, () => randomUUID())
    for (const profileId of profileIds)
      records.set(profileId, {
        profileId,
        found: true,
        status: 'active',
        custody,
        familyId,
        familyPrincipalUserId: principal,
        legacyAccountUserId: null,
        backfill: 'already_canonical',
      })
    return { familyId, principal, profileIds }
  }

  const staffer = actor('staff')
  const admin = actor('admin')
  const otherAdmin = actor('admin')

  async function openProgram(
    budget: Partial<ScholarshipBudgetInput> = {},
    renewal: { kind: 'none' } | { kind: 'review'; maxRenewals: number } = { kind: 'none' },
    scope: ScholarshipScope = { benefits: PLAN, libraryId: null, periodMonths: 6 },
  ): Promise<ScholarshipProgramView> {
    const created = await service.createProgram(admin, {
      operationId: randomUUID(),
      owner: { kind: 'platform' },
      program: {
        name: 'Bolsa Jornada Sistema Zero',
        criteria: 'Criança com interesse em criação e família sem condição de pagar.',
        eligibility: 'Famílias diretas',
        scope,
        renewal,
      },
    })
    const active = await service.transitionProgram(admin, created.id, {
      operationId: randomUUID(),
      expectedVersion: created.version,
      state: 'active',
    })
    return service.addBudget(admin, created.id, {
      operationId: randomUUID(),
      expectedVersion: active.version,
      budget: {
        startsOn: '2027-01-01',
        endsOn: '2028-01-01',
        placesLimit: 10,
        amountLimitCents: null,
        awardValueCents: null,
        ...budget,
      },
    })
  }

  async function nominate(programId: string, profileIds: readonly string[], by = staffer) {
    return service.nominate(by, {
      operationId: randomUUID(),
      programId,
      profileIds: [...profileIds],
      justification: JUSTIFICATION,
    })
  }

  async function approve(award: ScholarshipAwardAdminView, by = admin, operationId = randomUUID()) {
    return service.approve(by, award.id, { operationId, expectedVersion: award.version })
  }

  const db = () => database.connection.db

  function libraryScope(id: string, slug: string): ScholarshipScope {
    return {
      benefits: {
        ...PLAN,
        familyProfileCapacity: 0,
        journey: false,
        globalCommunity: false,
        freeTools: false,
        libraryProfileCapacity: 2,
        library: slug,
        includesNewLibraryPublications: true,
      },
      libraryId: id,
      periodMonths: 6,
    }
  }

  test('biblioteca inexistente, não publicada ou sem atividade não cria programa nem reserva', async () => {
    expect(
      await failure(openProgram({}, { kind: 'none' }, libraryScope(randomUUID(), 'matematica'))),
    ).toBe('SCHOLARSHIP_SCOPE_INVALID')
    const library = await new DrizzleActivityLibraryRepository(db(), clock).createLibrary(
      admin.userId,
      {
        requestId: randomUUID(),
        slug: `draft-${randomUUID().slice(0, 8)}`,
        title: 'Biblioteca em preparação',
        description: 'Acervo sem atividade publicada.',
        curriculumFramework: null,
      },
    )
    for (const state of ['draft', 'published', 'archived']) {
      await db()
        .update(activityLibraries)
        .set({ state, publishedAt: now })
        .where(eq(activityLibraries.id, library.id))
      expect(
        await failure(openProgram({}, { kind: 'none' }, libraryScope(library.id, library.slug))),
      ).toBe('SCHOLARSHIP_SCOPE_INVALID')
    }
    expect(await repository.programs()).toEqual([])
  })

  test('acervo publicado confere slug no efeito; retirada bloqueia novos direitos e preserva recibo e revogação', async () => {
    const library = await publishedScholarshipLibrary(db(), clock)
    expect(
      await failure(openProgram({}, { kind: 'none' }, libraryScope(library.id, 'outro-assunto'))),
    ).toBe('SCHOLARSHIP_SCOPE_INVALID')
    const program = await openProgram(
      {},
      { kind: 'review', maxRenewals: 1 },
      libraryScope(library.id, library.slug),
    )
    const pending = await nominate(program.id, family().profileIds)
    const operationId = randomUUID()
    await db()
      .update(activityLibraries)
      .set({ state: 'archived' })
      .where(eq(activityLibraries.id, library.id))
    const renamed = await service.updateProgram(admin, program.id, {
      operationId: randomUUID(),
      expectedVersion: program.version,
      program: {
        name: 'Novo nome sem alterar os direitos',
        criteria: program.criteria,
        eligibility: program.eligibility,
        scope: program.scope,
        renewal: program.renewal,
      },
    })
    expect(renamed.scope).toEqual(program.scope)
    expect(await failure(approve(pending, admin, operationId))).toBe('SCHOLARSHIP_SCOPE_INVALID')
    expect((await repository.awardCheck(pending.id))?.state).toBe('pending')
    expect(await db().select().from(scholarshipBudgetReservations)).toHaveLength(0)
    await db()
      .update(activityLibraries)
      .set({ state: 'published' })
      .where(eq(activityLibraries.id, library.id))
    const awarded = await approve(pending, admin, operationId)
    expect(awarded.scope.libraryId).toBe(library.id)
    await db()
      .update(activityLibraries)
      .set({ state: 'archived' })
      .where(eq(activityLibraries.id, library.id))
    expect(await approve(pending, admin, operationId)).toEqual(awarded)
    expect(
      await failure(
        service.renew(admin, awarded.id, {
          operationId: randomUUID(),
          expectedVersion: awarded.version,
          reason: 'Nova revisão da equipe para renovação.',
        }),
      ),
    ).toBe('SCHOLARSHIP_SCOPE_INVALID')
    expect(
      (
        await service.revoke(admin, awarded.id, {
          operationId: randomUUID(),
          expectedVersion: awarded.version,
          reason: 'Encerramento da bolsa a pedido da família.',
        })
      ).state,
    ).toBe('revoked')
  })

  test('seletor percorre catálogo publicado por cursor e não oferece rascunhos', async () => {
    const library = await publishedScholarshipLibrary(db(), clock)
    const seen: string[] = []
    let afterId: string | undefined
    do {
      const page = await service.libraries(admin, { limit: 1, ...(afterId ? { afterId } : {}) })
      seen.push(...page.items.map((item) => item.id))
      afterId = page.nextCursor ?? undefined
    } while (afterId)
    expect(new Set(seen).size).toBe(seen.length)
    expect(seen).toContain(library.id)
    expect(await failure(service.libraries(admin, { afterId: 'invalido' }))).not.toBeNull()
  })

  beforeEach(async () => {
    // Só este arquivo usa este banco GUID do harness. Cada cenário começa com sua própria fila;
    // avisos de outros testes não podem disputar o lote de entrega de vinte itens.
    await db().execute(sql`truncate table members.scholarship_programs,
      members.scholarship_budgets, members.scholarship_awards,
      members.scholarship_award_notes, members.scholarship_award_periods,
      members.scholarship_budget_reservations, members.scholarship_notifications,
      members.scholarship_operations`)
    now = new Date('2027-01-10T15:00:00.000Z')
    familiesDown = false
    staffDown = false
    records.clear()
    managers.clear()
    logs.length = 0
  })

  async function whileScholarshipLocked<T>(
    lock: 'budget' | 'source' | 'receipts',
    targetId: string,
    work: () => Promise<T>,
    advance: () => void,
  ) {
    const held = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = database.connection.sql.begin(async (tx) => {
      if (lock === 'budget')
        await tx`select id from members.scholarship_budgets where id=${targetId} for update`
      else if (lock === 'source')
        await tx`select pg_advisory_xact_lock(hashtextextended(${`access-source:scholarship:${targetId}`},0))`
      else await tx`lock table members.scholarship_operations in access exclusive mode`
      held.resolve()
      await release.promise
    })
    await held.promise
    const pending = work()
    // Attach immediately so a deadline rejection cannot become unhandled.
    const outcome = pending.then(
      (value) => ({ value }),
      (error: unknown) => ({ error }),
    )
    try {
      let waiting = false
      for (let attempt = 0; attempt < 150 && !waiting; attempt++) {
        const [row] = await database.connection.sql<{ waiting: boolean }[]>`
          select exists(select 1 from pg_stat_activity where datname=current_database()
            and wait_event_type='Lock' and query like ${lock === 'budget' ? '%scholarship_budgets%' : lock === 'source' ? '%pg_advisory_xact_lock%' : '%scholarship_operations%'}) as waiting`
        waiting = row?.waiting === true
      }
      expect(waiting).toBe(true)
      advance()
    } finally {
      release.resolve()
      await holder
    }
    const result = await outcome
    if ('error' in result) throw result.error
    return result.value
  }

  test('aprovação que espera orçamento não confirma após vencer a autorização original', async () => {
    const saved = now
    try {
      const program = await openProgram()
      const budget = program.budgets[0]
      if (!budget) throw new Error('Orçamento ausente.')
      const pending = await nominate(program.id, family().profileIds)
      const operationId = randomUUID()
      const result = await failure(
        whileScholarshipLocked(
          'budget',
          budget.id,
          () => approve(pending, admin, operationId),
          () => {
            now = new Date(saved.getTime() + 1_001)
          },
        ),
      )
      expect(result).toBe('STAFF_AUTHORITY_UNAVAILABLE')
      const [award] = await db()
        .select()
        .from(scholarshipAwards)
        .where(eq(scholarshipAwards.id, pending.id))
      expect(award?.state).toBe('pending')
      expect(
        await db()
          .select()
          .from(scholarshipOperations)
          .where(eq(scholarshipOperations.id, operationId)),
      ).toHaveLength(0)
      expect(
        await db()
          .select()
          .from(scholarshipBudgetReservations)
          .where(eq(scholarshipBudgetReservations.awardId, pending.id)),
      ).toHaveLength(0)
      expect(
        await db().select().from(accessGrantSources).where(eq(accessGrantSources.id, pending.id)),
      ).toHaveLength(0)
      // Outra prova atual permite repetir o MESMO comando; sessão/prazo não entram no hash.
      const approved = await approve(pending, admin, operationId)
      now = new Date(now.getTime() + 5_000)
      const replay = await approve(pending, admin, operationId)
      expect(replay).toEqual(approved)
      expect(await count('reservations', pending.id)).toBe(1)
    } finally {
      now = saved
    }
  }, 60_000)

  test('aprovação ainda válida usa o instante após esperar a fonte, sem antecipar o período', async () => {
    const saved = now
    try {
      const program = await openProgram()
      const pending = await nominate(program.id, family().profileIds)
      const approved = await whileScholarshipLocked(
        'source',
        pending.id,
        () => approve(pending),
        () => {
          now = new Date(saved.getTime() + 500)
        },
      )
      expect(approved.period?.startsAt).toBe(now.toISOString())
      expect(approved.decidedAt).toBe(now.toISOString())
    } finally {
      now = saved
    }
  }, 60_000)

  test('aprovação bloqueada na fonte não conserva reserva ou recibo com prova vencida', async () => {
    const saved = now
    try {
      const program = await openProgram()
      const pending = await nominate(program.id, family().profileIds)
      const operationId = randomUUID()
      expect(
        await failure(
          whileScholarshipLocked(
            'source',
            pending.id,
            () => approve(pending, admin, operationId),
            () => {
              now = new Date(saved.getTime() + 1_001)
            },
          ),
        ),
      ).toBe('STAFF_AUTHORITY_UNAVAILABLE')
      expect(await count('reservations', pending.id)).toBe(0)
      expect(await count('sources', pending.id)).toBe(0)
      expect(
        await db()
          .select()
          .from(scholarshipOperations)
          .where(eq(scholarshipOperations.id, operationId)),
      ).toHaveLength(0)
    } finally {
      now = saved
    }
  }, 60_000)

  test('mudança de dia civil durante a espera não concede fora da janela do orçamento', async () => {
    const saved = now
    try {
      const program = await openProgram()
      const budget = program.budgets[0]
      if (!budget) throw new Error('Orçamento ausente.')
      const pending = await nominate(program.id, family().profileIds)
      now = new Date('2028-01-01T02:59:59.500Z')
      expect(
        await failure(
          whileScholarshipLocked(
            'budget',
            budget.id,
            () => approve(pending),
            () => {
              now = new Date('2028-01-01T03:00:00.001Z')
            },
          ),
        ),
      ).toBe('SCHOLARSHIP_BUDGET_EXHAUSTED')
      expect(await count('reservations', pending.id)).toBe(0)
      expect(await count('sources', pending.id)).toBe(0)
    } finally {
      now = saved
    }
  }, 60_000)

  test('timeout real da fonte permanece indisponibilidade e faz rollback integral', async () => {
    const program = await openProgram()
    const pending = await nominate(program.id, family().profileIds)
    const operationId = randomUUID()
    const held = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = database.connection.sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended(${`access-source:scholarship:${pending.id}`},0))`
      held.resolve()
      await release.promise
    })
    await held.promise
    try {
      expect(await failure(approve(pending, admin, operationId))).toBe(
        'STAFF_AUTHORITY_UNAVAILABLE',
      )
      expect(await count('reservations', pending.id)).toBe(0)
      expect(await count('sources', pending.id)).toBe(0)
      expect(
        await db()
          .select()
          .from(scholarshipOperations)
          .where(eq(scholarshipOperations.id, operationId)),
      ).toHaveLength(0)
    } finally {
      release.resolve()
      await holder
    }
  }, 60_000)

  test('replay rápido também recusa se a prova vencer esperando a leitura do recibo', async () => {
    const saved = now
    try {
      const program = await openProgram()
      const pending = await nominate(program.id, family().profileIds)
      const operationId = randomUUID()
      const approved = await approve(pending, admin, operationId)
      expect(
        await failure(
          whileScholarshipLocked(
            'receipts',
            pending.id,
            () => approve(pending, admin, operationId),
            () => {
              now = new Date(saved.getTime() + 1_001)
            },
          ),
        ),
      ).toBe('STAFF_AUTHORITY_UNAVAILABLE')
      expect(await approve(pending, admin, operationId)).toEqual(approved)
      expect(await count('reservations', pending.id)).toBe(1)
    } finally {
      now = saved
    }
  }, 60_000)

  test('revogação ainda válida não devolve período que iniciou durante a espera do orçamento', async () => {
    const saved = now
    try {
      const program = await openProgram({}, { kind: 'review', maxRenewals: 2 })
      const budget = program.budgets[0]
      if (!budget) throw new Error('Orçamento ausente.')
      const approved = await approve(await nominate(program.id, family().profileIds))
      const renewed = await service.renew(admin, approved.id, {
        operationId: randomUUID(),
        expectedVersion: approved.version,
        reason: REASON,
      })
      if (!renewed.period) throw new Error('Período ausente.')
      const boundary = Date.parse(renewed.period.startsAt)
      now = new Date(boundary - 500)
      const revoked = await whileScholarshipLocked(
        'budget',
        budget.id,
        () =>
          service.revoke(admin, approved.id, {
            operationId: randomUUID(),
            expectedVersion: renewed.version,
            reason: REASON,
          }),
        () => {
          now = new Date(boundary + 1)
        },
      )
      expect(revoked.period?.index).toBe(2)
      const reservations = await db()
        .select()
        .from(scholarshipBudgetReservations)
        .where(eq(scholarshipBudgetReservations.awardId, approved.id))
      expect(reservations).toHaveLength(2)
      expect(reservations.every((row) => row.state === 'consumed')).toBe(true)
      expect(
        (await repository.programs()).find((row) => row.id === program.id)?.budgets[0]
          ?.placesReserved,
      ).toBe(2)
    } finally {
      now = saved
    }
  }, 60_000)

  test('renovação ainda autorizada recusa período que terminou esperando o orçamento', async () => {
    const saved = now
    try {
      const program = await openProgram({}, { kind: 'review', maxRenewals: 2 })
      const budget = program.budgets[0]
      if (!budget) throw new Error('Orçamento ausente.')
      const approved = await approve(await nominate(program.id, family().profileIds))
      if (!approved.period) throw new Error('Período ausente.')
      const boundary = Date.parse(approved.period.endsAt)
      now = new Date(boundary - 500)
      expect(
        await failure(
          whileScholarshipLocked(
            'budget',
            budget.id,
            () =>
              service.renew(admin, approved.id, {
                operationId: randomUUID(),
                expectedVersion: approved.version,
                reason: REASON,
              }),
            () => {
              now = new Date(boundary + 1)
            },
          ),
        ),
      ).toBe('SCHOLARSHIP_INVALID_STATE')
      expect(await count('reservations', approved.id)).toBe(1)
    } finally {
      now = saved
    }
  }, 60_000)
  async function covered(profileId: string, at = now) {
    const selection: AccessSelection = { profileId, resource: JOURNEY, action: 'read' }
    const rights = new DrizzleAccessRightsRepository(db())
    return licenseCoverage(selection, await rights.evidence(selection), at).state
  }
  async function count(table: 'reservations' | 'sources' | 'notifications', awardId: string) {
    if (table === 'reservations')
      return (
        await db()
          .select({ id: scholarshipBudgetReservations.id })
          .from(scholarshipBudgetReservations)
          .where(eq(scholarshipBudgetReservations.awardId, awardId))
      ).length
    if (table === 'notifications')
      return (
        await db()
          .select({ id: scholarshipNotifications.id })
          .from(scholarshipNotifications)
          .where(eq(scholarshipNotifications.awardId, awardId))
      ).length
    return (
      await db()
        .select({ id: accessGrantSources.id })
        .from(accessGrantSources)
        .where(and(eq(accessGrantSources.kind, 'scholarship'), eq(accessGrantSources.id, awardId)))
    ).length
  }

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    repository = new DrizzleScholarshipRepository(database.connection.db, clock)
    service = new ScholarshipService({
      repository,
      families,
      staff,
      familyAuthority,
      clock,
      logger,
    })
  }, 120_000)
  afterAll(async () => {
    if (database) await database.close()
  }, 30_000)

  test('programa do Sistema Zero funciona sem instituição; dono sentinela é recusado', async () => {
    const program = await openProgram()
    expect(program).toMatchObject({ owner: { kind: 'platform' }, state: 'active' })
    expect(
      await failure(
        service.createProgram(admin, {
          operationId: randomUUID(),
          owner: { kind: 'institution', institutionId: randomUUID() },
          program: {
            name: 'Patrocínio',
            criteria: 'Critério educacional do patrocínio.',
            eligibility: 'Alunos',
            scope: { benefits: PLAN, libraryId: null, periodMonths: 6 },
            renewal: { kind: 'none' },
          },
        }),
      ),
    ).toBe('SCHOLARSHIP_OWNER_NOT_AVAILABLE')
    expect(
      await failure(
        database.connection
          .sql`insert into members.scholarship_programs values (gen_random_uuid(), 'platform', gen_random_uuid(), 'Bolsa', 'Critério educacional', 'Todas', '{}', '{}', 'active', 1, gen_random_uuid(), now(), now())`,
      ),
    ).not.toBeNull()
    const { familyId, profileIds } = family()
    const award = await approve(await nominate(program.id, profileIds))
    expect(award).toMatchObject({ state: 'active', familyId, decidedBy: admin.userId })
    expect(await covered(profileIds[0] as string)).toBe('covered')
    const [source] = await db()
      .select()
      .from(accessGrantSources)
      .where(and(eq(accessGrantSources.kind, 'scholarship'), eq(accessGrantSources.id, award.id)))
    expect(source).toMatchObject({
      state: 'confirmed',
      beneficiaryKind: 'family',
      beneficiaryId: familyId,
      profileCapacity: 1,
    })
  }, 60_000)

  test('duas aprovações disputam a última vaga: uma concessão, nenhum excesso', async () => {
    const program = await openProgram({ placesLimit: 1 })
    const first = await nominate(program.id, family().profileIds)
    const second = await nominate(program.id, family().profileIds)
    const results = await Promise.allSettled([approve(first), approve(second, otherAdmin)])
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    const rejected = results.find((result) => result.status === 'rejected') as PromiseRejectedResult
    expect((rejected.reason as { code: string }).code).toBe('SCHOLARSHIP_BUDGET_EXHAUSTED')
    const [budget] =
      (await service.programs(admin)).find((item) => item.id === program.id)?.budgets ?? []
    expect(budget).toMatchObject({ placesLimit: 1, placesReserved: 1 })
    expect((await count('sources', first.id)) + (await count('sources', second.id))).toBe(1)
    expect((await count('reservations', first.id)) + (await count('reservations', second.id))).toBe(
      1,
    )
  }, 60_000)

  test('orçamento por valor também impede excesso na corrida', async () => {
    const program = await openProgram({
      placesLimit: null,
      amountLimitCents: 100_00,
      awardValueCents: 60_00,
    })
    const first = await nominate(program.id, family().profileIds)
    const second = await nominate(program.id, family().profileIds)
    const results = await Promise.allSettled([approve(first), approve(second, otherAdmin)])
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    const budget = (await service.programs(admin)).find((item) => item.id === program.id)
      ?.budgets[0]
    expect(budget).toMatchObject({ amountLimitCents: 100_00, amountReservedCents: 60_00 })
  }, 60_000)

  test('replay e ACK perdido devolvem o mesmo recibo sem consumir de novo; outro pedido conflita', async () => {
    const program = await openProgram({ placesLimit: 5 })
    const nominated = await nominate(program.id, family().profileIds)
    const operationId = randomUUID()
    const first = await approve(nominated, admin, operationId)
    now = new Date(now.getTime() + 60_000)
    const again = await approve(nominated, admin, operationId)
    expect(again).toEqual(first)
    expect(await count('reservations', nominated.id)).toBe(1)
    expect(await count('notifications', nominated.id)).toBe(1)
    const [source] = await db()
      .select({ version: accessGrantSources.version })
      .from(accessGrantSources)
      .where(eq(accessGrantSources.id, nominated.id))
    expect(source?.version).toBe(1)
    expect(
      await failure(
        service.approve(admin, nominated.id, { operationId, expectedVersion: first.version }),
      ),
    ).toBe('SCHOLARSHIP_OPERATION_CONFLICT')
    const budget = (await service.programs(admin)).find((item) => item.id === program.id)
      ?.budgets[0]
    expect(budget?.placesReserved).toBe(1)
    // Revogar não passa pela leitura prévia do recibo: o conflito vem do livro dentro da transação.
    const revocation = randomUUID()
    const revoked = await service.revoke(admin, nominated.id, {
      operationId: revocation,
      expectedVersion: first.version,
      reason: REASON,
    })
    expect(
      await service.revoke(admin, nominated.id, {
        operationId: revocation,
        expectedVersion: first.version,
        reason: REASON,
      }),
    ).toEqual(revoked)
    expect(
      await failure(
        service.revoke(admin, nominated.id, {
          operationId: revocation,
          expectedVersion: first.version,
          reason: `${REASON} Outro texto.`,
        }),
      ),
    ).toBe('SCHOLARSHIP_OPERATION_CONFLICT')
  }, 60_000)

  test('quem indica não aprova; equipe sem administração não aprova; nada muda', async () => {
    const program = await openProgram()
    const nominated = await nominate(program.id, family().profileIds, admin)
    expect(await failure(approve(nominated, admin))).toBe('SCHOLARSHIP_SAME_APPROVER')
    expect(await failure(approve(nominated, staffer))).toBe('ForbiddenError')
    expect(
      await failure(
        service.reject(admin, nominated.id, {
          operationId: randomUUID(),
          expectedVersion: 1,
          reason: REASON,
        }),
      ),
    ).toBe('SCHOLARSHIP_SAME_APPROVER')
    const [row] = await db()
      .select()
      .from(scholarshipAwards)
      .where(eq(scholarshipAwards.id, nominated.id))
    expect(row).toMatchObject({ state: 'pending', version: 1 })
    expect(await count('reservations', nominated.id)).toBe(0)
    expect(
      await failure(
        database.connection
          .sql`update members.scholarship_awards set state = 'active', decided_by = requested_by, decided_at = now(), period_index = 1, period_starts_at = now(), period_ends_at = now() + interval '1 day' where id = ${nominated.id}`,
      ),
    ).not.toBeNull()
    const done = await approve(nominated, otherAdmin)
    expect(done.state).toBe('active')
  }, 60_000)

  test('autorização insuficiente, perfil indevido, orçamento esgotado e Auth fora: sem efeito parcial', async () => {
    const program = await openProgram({ placesLimit: 1 })
    const before = (await db().select({ id: scholarshipAwards.id }).from(scholarshipAwards)).length
    familiesDown = true
    expect(await failure(nominate(program.id, family().profileIds))).toBe(
      'SCHOLARSHIP_DEPENDENCY_UNAVAILABLE',
    )
    familiesDown = false
    expect(
      await failure(nominate(program.id, family(1, 'institutional_provisional').profileIds)),
    ).toBe('SCHOLARSHIP_BENEFICIARY_NOT_ELIGIBLE')
    expect(await failure(nominate(program.id, [randomUUID()]))).toBe(
      'SCHOLARSHIP_BENEFICIARY_NOT_ELIGIBLE',
    )
    expect(
      await failure(
        nominate(program.id, [family().profileIds[0] as string, family().profileIds[0] as string]),
      ),
    ).toBe('SCHOLARSHIP_BENEFICIARY_NOT_ELIGIBLE')
    staffDown = true
    expect(await failure(nominate(program.id, family().profileIds))).toBe(
      'STAFF_AUTHORITY_UNAVAILABLE',
    )
    staffDown = false
    expect((await db().select({ id: scholarshipAwards.id }).from(scholarshipAwards)).length).toBe(
      before,
    )

    const winner = await nominate(program.id, family().profileIds)
    const loser = await nominate(program.id, family().profileIds)
    await approve(winner)
    expect(await failure(approve(loser))).toBe('SCHOLARSHIP_BUDGET_EXHAUSTED')
    familiesDown = true
    expect(await failure(approve(loser))).toBe('SCHOLARSHIP_DEPENDENCY_UNAVAILABLE')
    familiesDown = false
    const [row] = await db()
      .select()
      .from(scholarshipAwards)
      .where(eq(scholarshipAwards.id, loser.id))
    expect(row).toMatchObject({ state: 'pending', version: 1, sourceVersion: 0 })
    expect(await count('sources', loser.id)).toBe(0)
    expect(await count('reservations', loser.id)).toBe(0)
    expect(await count('notifications', loser.id)).toBe(0)
  }, 60_000)

  test('mesmo perfil não recebe duas indicações abertas do mesmo programa', async () => {
    const program = await openProgram()
    const { profileIds } = family()
    await nominate(program.id, profileIds)
    expect(await failure(nominate(program.id, profileIds))).toBe('SCHOLARSHIP_INVALID_STATE')
  }, 60_000)

  test('termos da indicação aparecem congelados na análise e na aprovação após mudança do programa', async () => {
    const program = await openProgram({}, { kind: 'review', maxRenewals: 2 })
    const pending = await nominate(program.id, family().profileIds)
    await service.updateProgram(admin, program.id, {
      operationId: randomUUID(),
      expectedVersion: program.version,
      program: {
        name: program.name,
        criteria: program.criteria,
        eligibility: program.eligibility,
        scope: { benefits: { ...PLAN, game: true }, libraryId: null, periodMonths: 3 },
        renewal: { kind: 'none' },
      },
    })
    const page = await service.awards(admin, { filter: 'pending', programId: program.id })
    const listed = page.items.find((item) => item.id === pending.id)
    expect(listed).toMatchObject({ scope: program.scope, renewal: program.renewal })
    expect(listed).not.toHaveProperty('justification')
    const operationId = randomUUID()
    const approved = await approve(pending, admin, operationId)
    expect(approved).toMatchObject({ scope: program.scope, renewal: program.renewal })
    // Recibo do contrato já publicado sem os dois novos campos. Não alterar seu hash histórico.
    await db().execute(
      sql`update members.scholarship_operations set result=result - 'scope' - 'renewal' where id=${operationId}`,
    )
    expect(await approve(pending, admin, operationId)).toEqual(approved)
    const [record] = await db()
      .select()
      .from(scholarshipOperations)
      .where(eq(scholarshipOperations.id, operationId))
    expect(record?.result).not.toHaveProperty('scope')
    expect(record?.result).not.toHaveProperty('renewal')
  }, 60_000)

  test('revogar a bolsa preserva compra, outras fontes, alocações e a continuidade 30/90', async () => {
    const program = await openProgram()
    const { familyId, profileIds } = family()
    const profileId = profileIds[0] as string
    const purchaseId = randomUUID()
    const rights = new DrizzleAccessRightsRepository(db())
    await rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source: { kind: 'purchase', id: purchaseId, version: 1 },
        beneficiary: { kind: 'family', familyId },
        profileCapacity: 2,
        state: 'confirmed',
        grants: [
          {
            id: randomUUID(),
            beneficiary: { kind: 'family', familyId },
            source: { kind: 'purchase', id: purchaseId, version: 1 },
            resource: JOURNEY,
            actions: ['start', 'continue', 'read'],
            startsAt: now.toISOString(),
            endsAt: new Date(now.getTime() + 60 * DAY).toISOString(),
            policyVersion: 'family-purchase-fulfillment-v1',
            status: 'active',
          },
        ],
      },
      now,
    )
    await rights.allocate(
      {
        operationId: randomUUID(),
        allocationId: randomUUID(),
        source: { kind: 'purchase', id: purchaseId, version: 1 },
        profileId,
      },
      now,
    )
    const award = await approve(await nominate(program.id, profileIds))
    const revoked = await service.revoke(admin, award.id, {
      operationId: randomUUID(),
      expectedVersion: award.version,
      reason: REASON,
    })
    expect(revoked.state).toBe('revoked')
    const sources = await db()
      .select({ kind: accessGrantSources.kind, state: accessGrantSources.state })
      .from(accessGrantSources)
      .where(eq(accessGrantSources.beneficiaryId, familyId))
    expect(sources.sort((a, b) => a.kind.localeCompare(b.kind))).toEqual([
      { kind: 'purchase', state: 'confirmed' },
      { kind: 'scholarship', state: 'revoked' },
    ])
    const allocations = await db()
      .select({ kind: profileAllocations.sourceKind, state: profileAllocations.state })
      .from(profileAllocations)
      .where(eq(profileAllocations.profileId, profileId))
    expect(allocations.sort((a, b) => a.kind.localeCompare(b.kind))).toEqual([
      { kind: 'purchase', state: 'active' },
      { kind: 'scholarship', state: 'ended' },
    ])
    const [ending] = await db()
      .select({ cause: accessSourceEndings.cause })
      .from(accessSourceEndings)
      .where(eq(accessSourceEndings.sourceId, award.id))
    expect(ending?.cause).toBe('commercial_end')
    expect(await covered(profileId)).toBe('covered')
  }, 60_000)

  test('revogar devolve ao orçamento só o período que ainda não começou', async () => {
    const program = await openProgram({ placesLimit: 3 }, { kind: 'review', maxRenewals: 2 })
    const award = await approve(await nominate(program.id, family().profileIds))
    const renewed = await service.renew(admin, award.id, {
      operationId: randomUUID(),
      expectedVersion: award.version,
      reason: REASON,
    })
    expect(renewed).toMatchObject({ renewalsUsed: 1, period: { index: 2 } })
    // O próximo período já está renovado: nem o Admin nem a família veem "pode renovar".
    expect(renewed.renewable).toBe(false)
    expect(
      await failure(
        service.renew(admin, award.id, {
          operationId: randomUUID(),
          expectedVersion: renewed.version,
          reason: REASON,
        }),
      ),
    ).toBe('SCHOLARSHIP_INVALID_STATE')
    const budgetOf = async () =>
      (await service.programs(admin)).find((item) => item.id === program.id)?.budgets[0]
    expect((await budgetOf())?.placesReserved).toBe(2)
    const revoked = await service.revoke(admin, award.id, {
      operationId: randomUUID(),
      expectedVersion: renewed.version,
      reason: REASON,
    })
    expect(revoked.period?.index).toBe(1)
    expect((await budgetOf())?.placesReserved).toBe(1)
    const reservations = await db()
      .select({
        index: scholarshipBudgetReservations.periodIndex,
        state: scholarshipBudgetReservations.state,
      })
      .from(scholarshipBudgetReservations)
      .where(eq(scholarshipBudgetReservations.awardId, award.id))
    expect(reservations.sort((a, b) => a.index - b.index)).toEqual([
      { index: 1, state: 'consumed' },
      { index: 2, state: 'released' },
    ])
  }, 60_000)

  test('telemetria HTTP de falha SQL real omite os parâmetros, pelo Drizzle e pelo driver', async () => {
    const secret = 'PARAMETRO_PRIVADO_SQL_QA'
    const reads = [
      () => db().execute(sql`select ${secret}::uuid`),
      () => database.connection.sql`select ${secret}::uuid`,
    ]
    for (const read of reads) {
      const error = await read().then(
        () => null,
        (cause: unknown) => cause,
      )
      if (!(error instanceof Error)) throw new Error('O Postgres não recusou o UUID de teste.')
      const safe = databaseErrorForTelemetry(error)
      if (!(safe instanceof Error)) throw new Error('Erro seguro ausente.')
      expect(safe.name).toBe('DatabaseError')
      expect(safe.message).toContain('22P02')
      expect(safe.cause).toBeUndefined()
      expect(safe.stack?.includes(secret)).toBe(false)
      expect(buildErrorResponse({ code: 'UNKNOWN', error, logger }).status).toBe(500)
      expect(logs.join('\n')).not.toContain(secret)
    }
  }, 60000)

  test('bolsa não vira família pagante, entitlement, pagamento nem faturamento', async () => {
    const program = await openProgram()
    const { principal, profileIds } = family()
    const before = (await db().select({ id: entitlements.id }).from(entitlements)).length
    await approve(await nominate(program.id, profileIds))
    expect((await db().select({ id: entitlements.id }).from(entitlements)).length).toBe(before)
    expect(
      await new DrizzleEntitlementRepository(db()).listCodePlanPayerAccounts([principal], now),
    ).toEqual([])
    const tables = await database.connection.sql<{ name: string }[]>`
      select table_name as name from information_schema.columns
      where table_schema = 'members' and table_name like 'scholarship_%'
        and column_name in ('payment_id', 'subscription_id', 'invoice_id', 'referral_code')`
    expect(tables.length).toBe(0)
  }, 60_000)

  test('justificativa restrita não sai nas visões da equipe, financeira, familiar nem nos logs', async () => {
    const program = await openProgram()
    // IDs públicos podem conter os quatro dígitos usados pelo antigo detector de vazamento.
    const { familyId, profileIds } = family(
      1,
      'family_account',
      '7f3a0000-0000-4000-8000-000000009c1d',
    )
    const award = await approve(await nominate(program.id, profileIds))
    const guardian = { userId: randomUUID(), sessionId: randomUUID() }
    managers.add(`${guardian.userId}:${familyId}`)
    const rejected = await nominate(program.id, family().profileIds)
    await service.reject(admin, rejected.id, {
      operationId: randomUUID(),
      expectedVersion: rejected.version,
      reason: REASON,
    })
    const outputs = [
      await service.awards(staffer, { filter: 'active' }),
      await service.financeSummary(staffer),
      await service.familyScholarships(guardian, familyId),
      await service.history(staffer, award.id),
      await service.programs(staffer),
      await service.awards(staffer, { filter: 'closed', programId: program.id }),
    ].map((value) => JSON.stringify(value))
    for (const output of [...outputs, ...logs]) {
      expect(output.includes(JUSTIFICATION_MARKER)).toBe(false)
      expect(output.includes(REASON_MARKER)).toBe(false)
    }
    expect(outputs[2]).toContain('"programName":"Bolsa Jornada Sistema Zero"')
    expect(await failure(service.restricted(staffer, award.id))).toBe('ForbiddenError')
    const restricted = await service.restricted(admin, award.id)
    expect(restricted.notes).toEqual([
      expect.objectContaining({
        kind: 'nomination',
        text: JUSTIFICATION,
        authorUserId: staffer.userId,
      }),
    ])
    expect(
      await failure(
        service.familyScholarships({ userId: randomUUID(), sessionId: randomUUID() }, familyId),
      ),
    ).toBe('ACCESS_DENIED')
  }, 60_000)

  test('vencimento: aviso a sete dias, término sem revogar a fonte, continuidade e entrega com espera crescente', async () => {
    const program = await openProgram()
    const { familyId, principal, profileIds } = family()
    const profileId = profileIds[0] as string
    const award = await approve(await nominate(program.id, profileIds))
    const endsAt = new Date(award.period?.endsAt as string)
    const sent: SendEmailInput[] = []
    let messagingDown = true
    const cycle = new ScholarshipCycleService({
      repository,
      families,
      auth: {
        getAccountIdentities: async (ids) =>
          ids.includes(principal)
            ? [{ id: principal, email: 'familia@example.com', firstName: 'Ana', activated: true }]
            : [],
      },
      messaging: {
        sendEmail: async (input) => {
          if (messagingDown) throw new Error('mensageria fora')
          sent.push(input)
        },
      },
      clock,
      logger,
      kidsUrl: 'https://kids.example.com/',
    })
    await cycle.runCycle()
    const [retry] = await db()
      .select()
      .from(scholarshipNotifications)
      .where(eq(scholarshipNotifications.awardId, award.id))
    expect(retry).toMatchObject({ kind: 'awarded', state: 'pending', attempts: 1 })
    expect(retry?.nextAttemptAt.getTime()).toBe(now.getTime() + 60_000)
    messagingDown = false
    now = new Date(now.getTime() + 61_000)
    await cycle.runCycle()
    expect(sent.map((item) => item.templateKey)).toEqual(['scholarship-awarded'])
    expect(sent[0]).toMatchObject({
      recipient: { email: 'familia@example.com', name: 'Ana' },
      variables: {
        programa: 'Bolsa Jornada Sistema Zero',
        link: 'https://kids.example.com/pais/conta',
      },
    })
    expect(JSON.stringify(sent)).not.toContain(JUSTIFICATION_MARKER)

    now = new Date(endsAt.getTime() - 6 * DAY)
    await cycle.runCycle()
    await cycle.runCycle()
    expect(sent.map((item) => item.templateKey)).toEqual([
      'scholarship-awarded',
      'scholarship-expiring',
    ])

    now = new Date(endsAt.getTime() + 1_000)
    // Vencida mas ainda não encerrada pelo ciclo: não aparece em "A vencer".
    expect(
      (await service.awards(staffer, { filter: 'expiring' })).items.map((item) => item.id),
    ).not.toContain(award.id)
    await cycle.runCycle()
    const [ended] = await db()
      .select()
      .from(scholarshipAwards)
      .where(eq(scholarshipAwards.id, award.id))
    expect(ended?.state).toBe('ended')
    const [source] = await db()
      .select({ state: accessGrantSources.state })
      .from(accessGrantSources)
      .where(eq(accessGrantSources.id, award.id))
    expect(source?.state).toBe('confirmed')
    expect(await covered(profileId)).not.toBe('covered')
    expect(sent.map((item) => item.templateKey)).toEqual([
      'scholarship-awarded',
      'scholarship-expiring',
      'scholarship-ended',
    ])
    const history = await db()
      .select({ kind: scholarshipOperations.kind })
      .from(scholarshipOperations)
      .where(eq(scholarshipOperations.awardId, award.id))
    expect(history.map((item) => item.kind)).toContain('award_end')
    const guardian = { userId: randomUUID(), sessionId: randomUUID() }
    managers.add(`${guardian.userId}:${familyId}`)
    const view = await service.familyScholarships(guardian, familyId)
    expect(view.items).toEqual([
      expect.objectContaining({ awardId: award.id, state: 'ended', renewable: false }),
    ])
    const [notificationCount] = await database.connection.sql<{ total: number }[]>`
      select count(*)::int as total from members.scholarship_notifications where award_id = ${award.id} and state = 'sent'`
    expect(notificationCount?.total).toBe(3)
    now = new Date('2027-01-10T15:00:00.000Z')
  }, 60_000)

  test('vencimento falhado e superado pela renovação é descartado na retomada, sem perder o aviso novo', async () => {
    const saved = now
    try {
      const program = await openProgram({}, { kind: 'review', maxRenewals: 2 })
      const { principal, profileIds } = family()
      const award = await approve(await nominate(program.id, profileIds))
      if (!award.period) throw new Error('Período ausente.')
      const sent: SendEmailInput[] = []
      let messagingDown = false
      const cycle = new ScholarshipCycleService({
        repository,
        families,
        auth: {
          getAccountIdentities: async (ids) =>
            ids.includes(principal)
              ? [{ id: principal, email: 'familia@example.com', firstName: 'Ana', activated: true }]
              : [],
        },
        messaging: {
          sendEmail: async (input) => {
            if (messagingDown) throw new Error('mensageria fora')
            sent.push(input)
          },
        },
        clock,
        logger,
      })
      await cycle.deliver()
      expect(sent.map((item) => item.templateKey)).toEqual(['scholarship-awarded'])
      sent.length = 0
      now = new Date(Date.parse(award.period.endsAt) - 6 * DAY)
      await repository.queueExpiring(now, 100)
      messagingDown = true
      await cycle.deliver()
      const [old] = await db()
        .select()
        .from(scholarshipNotifications)
        .where(
          and(
            eq(scholarshipNotifications.awardId, award.id),
            eq(scholarshipNotifications.kind, 'expiring'),
          ),
        )
      expect(old).toMatchObject({ state: 'pending', attempts: 1, periodIndex: 1 })
      const renewed = await service.renew(admin, award.id, {
        operationId: randomUUID(),
        expectedVersion: award.version,
        reason: REASON,
      })
      expect(renewed.period?.index).toBe(2)
      now = new Date(now.getTime() + 61_000)
      messagingDown = false
      await cycle.deliver()
      await cycle.deliver()
      expect(sent.map((item) => item.templateKey)).toEqual(['scholarship-renewed'])
      const notifications = await db()
        .select()
        .from(scholarshipNotifications)
        .where(eq(scholarshipNotifications.awardId, award.id))
      expect(notifications.find((item) => item.kind === 'expiring')).toMatchObject({
        state: 'skipped',
        attempts: 2,
        sentAt: null,
      })
      expect(notifications.find((item) => item.kind === 'renewed')).toMatchObject({
        state: 'sent',
        periodIndex: 2,
      })
    } finally {
      now = saved
    }
  }, 60_000)

  test('replay devolve o recibo sem consultar a família, mesmo com a guarda mudada ou o Auth fora', async () => {
    const program = await openProgram()
    const { profileIds } = family()
    const nomination = {
      operationId: randomUUID(),
      programId: program.id,
      profileIds: [...profileIds],
      justification: JUSTIFICATION,
    }
    const nominated = await service.nominate(staffer, nomination)
    familiesDown = true
    expect(await service.nominate(staffer, nomination)).toEqual(nominated)
    familiesDown = false
    const operationId = randomUUID()
    const approved = await approve(nominated, admin, operationId)
    const record = records.get(profileIds[0] as string) as LegacyFamilyBridgeRecord
    records.set(record.profileId, { ...record, familyId: randomUUID() })
    expect(await approve(nominated, admin, operationId)).toEqual(approved)
    familiesDown = true
    expect(await approve(nominated, admin, operationId)).toEqual(approved)
    familiesDown = false
    expect(await count('reservations', nominated.id)).toBe(1)
  }, 60_000)

  test('falha de gravação não leva o texto restrito para a mensagem do erro', async () => {
    const program = await openProgram()
    const { familyId, profileIds } = family()
    const short = 'curto 7f3a'.slice(0, 9)
    const window = await authorizeAccessRightsAdmin(
      staff,
      { purpose: 'access_rights_admin', actor: staffer, action: 'read' },
      clock,
    )
    const error = await repository
      .nominate(
        {
          operationId: randomUUID(),
          programId: program.id,
          profileIds,
          justification: short,
          familyId,
          actorUserId: staffer.userId,
        },
        window.authorization,
      )
      .then(
        () => null,
        (failure: unknown) => failure,
      )
    if (!(error instanceof Error)) throw new Error('O banco deveria recusar a nota curta.')
    expect(error.name).toBe('ScholarshipStorageError')
    expect(error.message).toContain('23514')
    expect(`${error.message} ${JSON.stringify(error)}`.includes(short)).toBe(false)
    expect(await count('notifications', randomUUID())).toBe(0)
  }, 60_000)

  test('equipe não retira indicação de outra pessoa; cursor adulterado é 400', async () => {
    const program = await openProgram()
    const nominated = await nominate(program.id, family().profileIds, staffer)
    const otherStaff = actor('staff')
    expect(
      await failure(
        service.cancel(otherStaff, nominated.id, {
          operationId: randomUUID(),
          expectedVersion: nominated.version,
          reason: REASON,
        }),
      ),
    ).toBe('ForbiddenError')
    const forged = Buffer.from(JSON.stringify(['2027-01-01T00:00:00.000Z', 'x'])).toString(
      'base64url',
    )
    expect(await failure(service.awards(staffer, { filter: 'pending', cursor: forged }))).toBe(
      'VALIDATION_ERROR',
    )
  }, 60_000)

  test('aviso só vai à família da bolsa e não sai depois da revogação', async () => {
    const program = await openProgram({ placesLimit: 5 }, { kind: 'review', maxRenewals: 1 })
    const { profileIds, principal } = family()
    const sent: SendEmailInput[] = []
    const cycle = new ScholarshipCycleService({
      repository,
      families,
      auth: {
        getAccountIdentities: async (ids) =>
          ids.map((id) => ({ id, email: `${id}@example.com`, firstName: 'Ana', activated: true })),
      },
      messaging: { sendEmail: async (input) => void sent.push(input) },
      clock,
      logger,
    })
    const award = await approve(await nominate(program.id, profileIds))
    const renewed = await service.renew(admin, award.id, {
      operationId: randomUUID(),
      expectedVersion: award.version,
      reason: REASON,
    })
    await service.revoke(admin, award.id, {
      operationId: randomUUID(),
      expectedVersion: renewed.version,
      reason: REASON,
    })
    const moved = family()
    const other = await approve(await nominate(program.id, moved.profileIds))
    const record = records.get(moved.profileIds[0] as string) as LegacyFamilyBridgeRecord
    records.set(record.profileId, {
      ...record,
      familyId: randomUUID(),
      familyPrincipalUserId: randomUUID(),
    })
    await cycle.deliver()
    expect(sent.map((item) => [item.templateKey, item.recipient.email])).toEqual([
      ['scholarship-ended', `${principal}@example.com`],
    ])
    const states = await db()
      .select({
        award: scholarshipNotifications.awardId,
        kind: scholarshipNotifications.kind,
        state: scholarshipNotifications.state,
      })
      .from(scholarshipNotifications)
      .where(inArray(scholarshipNotifications.awardId, [award.id, other.id]))
    expect(
      states
        .filter((item) => item.state === 'skipped')
        .map((item) => item.kind)
        .sort(),
    ).toEqual(['awarded', 'awarded', 'renewed'])
  }, 60_000)
})
