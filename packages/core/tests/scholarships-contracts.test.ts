import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  FamilyScholarshipViewSchema,
  NominateScholarshipCommandSchema,
  SCHOLARSHIP_ERROR_STATUS,
  ScholarshipAwardAdminViewSchema,
  ScholarshipBudgetInputSchema,
  ScholarshipFinanceSummarySchema,
  ScholarshipOwnerSchema,
  ScholarshipScopeError,
  ScholarshipScopeSchema,
  scholarshipDelivery,
} from '../src/scholarships'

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
const LIBRARY = {
  ...PLAN,
  familyProfileCapacity: 0,
  libraryProfileCapacity: 2,
  journey: false,
  globalCommunity: false,
  freeTools: false,
  library: 'school',
  includesNewLibraryPublications: true,
} as const

const fails = (run: () => unknown) => {
  try {
    run()
    return null
  } catch (error) {
    return error
  }
}

describe('P1-09: contratos das bolsas', () => {
  test('dono é união discriminada: plataforma sem instituição; patrocínio exige a instituição', () => {
    expect(ScholarshipOwnerSchema.parse({ kind: 'platform' })).toEqual({ kind: 'platform' })
    expect(
      ScholarshipOwnerSchema.safeParse({ kind: 'platform', institutionId: randomUUID() }).success,
    ).toBe(false)
    expect(ScholarshipOwnerSchema.safeParse({ kind: 'institution' }).success).toBe(false)
  })

  test('escopo usa a mesma entrega das ofertas: plano, biblioteca publicada e jogo avulso', () => {
    expect(scholarshipDelivery({ benefits: PLAN, libraryId: null })).toEqual({
      resources: [
        { kind: 'journey', audience: 'kids' },
        { kind: 'free_tool', tool: 'studio' },
        { kind: 'free_tool', tool: 'pinta' },
        { kind: 'free_tool', tool: 'molda' },
        { kind: 'free_tool', tool: 'pensa' },
      ],
      actions: ['start', 'continue', 'edit', 'execute', 'read', 'export'],
      profileCapacity: 2,
    })
    const libraryId = randomUUID()
    expect(scholarshipDelivery({ benefits: LIBRARY, libraryId }).resources).toEqual([
      { kind: 'activity_library', libraryId, catalogAudience: 'family' },
    ])
    const game = {
      ...PLAN,
      familyProfileCapacity: 0,
      journey: false,
      globalCommunity: false,
      freeTools: false,
      game: true,
    }
    expect(scholarshipDelivery({ benefits: game, libraryId: null })).toMatchObject({
      resources: [{ kind: 'arquipelago', worldRef: 'vagalume' }],
      profileCapacity: 1,
    })
  })

  test('perfil extra, biblioteca sem id publicado e id sem biblioteca não viram bolsa', () => {
    const extra = {
      ...PLAN,
      familyProfileCapacity: 0,
      journey: false,
      globalCommunity: false,
      freeTools: false,
      additionalProfileCapacity: 1,
    }
    for (const scope of [
      { benefits: extra, libraryId: null },
      { benefits: LIBRARY, libraryId: null },
      { benefits: PLAN, libraryId: randomUUID() },
    ]) {
      expect(fails(() => scholarshipDelivery(scope)) instanceof ScholarshipScopeError).toBe(true)
      expect(ScholarshipScopeSchema.safeParse({ ...scope, periodMonths: 6 }).success).toBe(false)
    }
    expect(
      ScholarshipScopeSchema.safeParse({ benefits: PLAN, libraryId: null, periodMonths: 13 })
        .success,
    ).toBe(false)
  })

  test('orçamento em vagas e/ou valor; valor exige referência por período; janela semiaberta', () => {
    const base = { startsOn: '2027-01-01', endsOn: '2028-01-01' }
    expect(
      ScholarshipBudgetInputSchema.safeParse({
        ...base,
        placesLimit: 10,
        amountLimitCents: null,
        awardValueCents: null,
      }).success,
    ).toBe(true)
    expect(
      ScholarshipBudgetInputSchema.safeParse({
        ...base,
        placesLimit: null,
        amountLimitCents: 100_000,
        awardValueCents: 34_900,
      }).success,
    ).toBe(true)
    for (const invalid of [
      { ...base, placesLimit: null, amountLimitCents: null, awardValueCents: null },
      { ...base, placesLimit: null, amountLimitCents: 100_000, awardValueCents: null },
      { ...base, placesLimit: 5, amountLimitCents: null, awardValueCents: 100 },
      { startsOn: '2027-01-01', endsOn: '2027-01-01', placesLimit: 1 },
    ])
      expect(
        ScholarshipBudgetInputSchema.safeParse({
          amountLimitCents: null,
          awardValueCents: null,
          ...invalid,
        }).success,
      ).toBe(false)
  })

  test('indicação traz perfis únicos e justificativa restrita; nunca a família pelo navegador', () => {
    const command = {
      operationId: randomUUID(),
      programId: randomUUID(),
      profileIds: [randomUUID()],
      justification: 'Critério educacional atendido pela equipe.',
    }
    expect(NominateScholarshipCommandSchema.safeParse(command).success).toBe(true)
    expect(
      NominateScholarshipCommandSchema.safeParse({ ...command, familyId: randomUUID() }).success,
    ).toBe(false)
    // Tamanho em caracteres, como o char_length do banco: 7 caracteres com emoji não passam.
    const cap = '\u{1F393}'
    expect(
      NominateScholarshipCommandSchema.safeParse({
        ...command,
        justification: `Ok ${cap.repeat(4)}`,
      }).success,
    ).toBe(false)
    expect(
      NominateScholarshipCommandSchema.safeParse({ ...command, justification: cap.repeat(10) })
        .success,
    ).toBe(true)
    const [id] = command.profileIds
    expect(
      NominateScholarshipCommandSchema.safeParse({ ...command, profileIds: [id, id] }).success,
    ).toBe(false)
  })

  test('visões da equipe, financeira e familiar recusam campos restritos ou pessoais', () => {
    const now = new Date('2027-01-01T03:00:00.000Z').toISOString()
    const award = {
      id: randomUUID(),
      programId: randomUUID(),
      programName: 'Bolsa Jornada',
      scope: { benefits: PLAN, libraryId: null, periodMonths: 6 },
      renewal: { kind: 'review', maxRenewals: 2 },
      familyId: randomUUID(),
      profileIds: [randomUUID()],
      state: 'active',
      version: 2,
      requestedBy: randomUUID(),
      decidedBy: randomUUID(),
      decidedAt: now,
      period: { index: 1, startsAt: now, endsAt: '2027-07-01T03:00:00.000Z' },
      renewalsUsed: 0,
      renewable: true,
      createdAt: now,
      updatedAt: now,
    }
    expect(ScholarshipAwardAdminViewSchema.safeParse(award).success).toBe(true)
    expect(
      ScholarshipAwardAdminViewSchema.safeParse({ ...award, justification: 'x'.repeat(20) })
        .success,
    ).toBe(false)
    const family = {
      awardId: award.id,
      programName: award.programName,
      covers: { journey: true, freeTools: true, game: false, library: false, profileCapacity: 2 },
      profileIds: award.profileIds,
      state: 'active',
      period: award.period,
      renewable: true,
    }
    expect(FamilyScholarshipViewSchema.safeParse(family).success).toBe(true)
    expect(FamilyScholarshipViewSchema.safeParse({ ...family, reason: 'motivo' }).success).toBe(
      false,
    )
    const summary = {
      generatedAt: now,
      programs: [
        {
          programId: award.programId,
          name: award.programName,
          ownerKind: 'platform',
          state: 'active',
          activeAwards: 1,
          pendingAwards: 0,
          budgets: [],
        },
      ],
    }
    expect(ScholarshipFinanceSummarySchema.safeParse(summary).success).toBe(true)
    expect(
      ScholarshipFinanceSummarySchema.safeParse({
        ...summary,
        programs: [{ ...summary.programs[0], profileIds: award.profileIds }],
      }).success,
    ).toBe(false)
  })

  test('erros seguem a taxonomia: orçamento esgotado e versão são conflito; Auth fora é 503', () => {
    expect(SCHOLARSHIP_ERROR_STATUS.SCHOLARSHIP_BUDGET_EXHAUSTED).toBe(409)
    expect(SCHOLARSHIP_ERROR_STATUS.SCHOLARSHIP_VERSION_CONFLICT).toBe(409)
    expect(SCHOLARSHIP_ERROR_STATUS.SCHOLARSHIP_SAME_APPROVER).toBe(403)
    expect(SCHOLARSHIP_ERROR_STATUS.SCHOLARSHIP_DEPENDENCY_UNAVAILABLE).toBe(503)
  })
})
