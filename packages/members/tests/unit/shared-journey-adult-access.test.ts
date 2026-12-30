import { describe, expect, test } from 'bun:test'
import { CheckAccessService } from '../../src/application/access/check-access.service'
import { ListCatalogService } from '../../src/application/list-catalog/list-catalog.service'
import type { Course } from '../../src/domain/course/course'
import type { CourseSession } from '../../src/domain/course/course-distribution'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'

/**
 * Jornada única (J4c): o adulto no curso canônico da Jornada (Kids com criança, `shared_journey`).
 * Vale a chave-mestra do adulto ou a compra antiga da cópia `-adulto` (pela equivalência); o
 * adulto no Kids e quem não comprou continuam sem acesso.
 */
const now = new Date('2026-12-04T12:00:00.000Z')
const accountId = '11111111-1111-4111-8111-111111111111'
const canonical = {
  id: '22222222-2222-4222-8222-222222222222',
  slug: 'jornada-cade',
  status: 'published',
  audience: 'kids',
  learner: 'child',
  modality: 'recorded',
  origin: 'shared_journey',
  destination: null,
} as unknown as Course
const copy = { id: '33333333-3333-4333-8333-333333333333', slug: 'jornada-cade-adulto' }
const familyAdult: CourseSession = {
  app: 'familia',
  subjectKind: 'adult_account',
  schoolStaff: false,
}

function service(
  ownedSlugs: string[],
  options: {
    converted?: boolean
    copies?: { id: string; slug: string }[]
    master?: boolean
    familyMs?: number
  } = {},
) {
  const owned = (slug: string) =>
    ownedSlugs.includes(slug) ? EntitlementAggregate.virtualAllCourses(accountId, now) : null
  const calls: string[] = []
  return {
    calls,
    access: new CheckAccessService(
      { findCourseById: async () => canonical, findCourseBySlug: async () => canonical } as never,
      {
        findActiveForCourse: async (_user: string, slug: string) => {
          calls.push(slug)
          return owned(slug)
        },
        listActiveByUser: async () =>
          options.master ? [EntitlementAggregate.virtualAllCourses(accountId, now)] : [],
      } as never,
      {
        owners: async () => {
          throw new Error('o registro dos perfis Kids não decide o adulto')
        },
      },
      () => now,
      {} as never,
      {
        adultCopiesOf: async () => options.copies ?? [copy],
        adultJourneyConverted: async () => options.converted ?? false,
      },
      undefined,
      undefined,
      options.familyMs === undefined
        ? undefined
        : async () => ({
            endsAt: now.getTime() + 86400000,
            validUntil: now.getTime() + (options.familyMs ?? 0),
          }),
    ),
  }
}

describe('adulto no curso canônico da Jornada (J4c)', () => {
  test('a compra antiga da cópia -adulto vale no canônico, pela equivalência', async () => {
    const { access, calls } = service([copy.slug])
    const result = await access.requireById(
      accountId,
      canonical.id,
      false,
      accountId,
      'course',
      familyAdult,
    )
    expect(result.course.id).toBe(canonical.id)
    // O slug do canônico (a compra do Kids) nem é consultado no caminho do adulto.
    expect(calls).toEqual([copy.slug])
  })

  test('sem compra, sem acesso; e o adulto no Kids não estuda o canônico', async () => {
    const denied = await service([])
      .access.requireById(accountId, canonical.id, false, accountId, 'course', familyAdult)
      .then(
        () => null,
        (reason: unknown) => reason,
      )
    expect(denied).toBeInstanceOf(AccessDeniedError)
    const kidsParent = await service([copy.slug])
      .access.requireById(accountId, canonical.id, false, accountId, 'course', {
        ...familyAdult,
        app: 'kids',
      })
      .then(
        () => null,
        (reason: unknown) => reason,
      )
    expect(kidsParent).toBeInstanceOf(AccessDeniedError)
  })

  test('a compra Kids do canônico não abre o curso para o adulto (produtos vendidos à parte)', async () => {
    const kidsPurchase = await service([canonical.slug])
      .access.requireById(accountId, canonical.id, false, accountId, 'course', familyAdult)
      .then(
        () => null,
        (reason: unknown) => reason,
      )
    expect(kidsPurchase).toBeInstanceOf(AccessDeniedError)
  })

  test('J7: depois da conversão, a chave-mestra abre o curso da Jornada sem cópia', async () => {
    const before = await service([], { copies: [], master: true })
      .access.requireById(accountId, canonical.id, false, accountId, 'course', familyAdult)
      .then(
        () => null,
        (reason: unknown) => reason,
      )
    expect(before).toBeInstanceOf(AccessDeniedError)
    const after = await service([], {
      copies: [],
      master: true,
      converted: true,
    }).access.requireById(accountId, canonical.id, false, accountId, 'course', familyAdult)
    expect(after.course.id).toBe(canonical.id)
  })

  test('J7 sem a Jornada adulta (T7, FC1): a cópia e o canônico abrem sem currículo nem trava', async () => {
    const viaCopy = await service([copy.slug]).access.requireById(
      accountId,
      canonical.id,
      false,
      accountId,
      'course',
      familyAdult,
    )
    expect(viaCopy.course.id).toBe(canonical.id)
    expect('curriculum' in viaCopy).toBe(false)
    const canonicalOpen = await service([copy.slug], { converted: true }).access.requireById(
      accountId,
      canonical.id,
      false,
      accountId,
      'course',
      familyAdult,
    )
    expect(canonicalOpen.course.id).toBe(canonical.id)
  })
})

test('Jornada do Família: o pacote atual abre o curso compartilhado e preserva a prova curta', async () => {
  const { access } = service([], { familyMs: 1200, converted: true, copies: [] })
  const result = await access.requireById(
    accountId,
    canonical.id,
    false,
    accountId,
    'course',
    familyAdult,
  )
  expect(result.familyProofUntil).toBe(now.getTime() + 1200)
  expect(result.entitlement.expiresAt?.getTime()).toBe(now.getTime() + 86400000)
  expect(result.entitlement.courseRef).toBe(canonical.slug)
  expect(result.accessReason).toBe('journey')
})

test('o pacote não atravessa sessão, aluno, expiração nem cria equivalência antes da conversão', async () => {
  for (const [options, session, id] of [
    [{ familyMs: 1200 }, { ...familyAdult, app: 'escola' }, accountId],
    [{ familyMs: 1200 }, { ...familyAdult, app: 'kids' }, accountId],
    [{ familyMs: 1200 }, familyAdult, 'outro-perfil'],
    [{ familyMs: 0 }, familyAdult, accountId],
    [{ familyMs: 1200, copies: [] as { id: string; slug: string }[] }, familyAdult, accountId],
  ] as const) {
    await expect(
      service([], options).access.requireById(
        accountId,
        canonical.id,
        false,
        id,
        'course',
        session,
      ),
    ).rejects.toBeInstanceOf(AccessDeniedError)
  }
})

test('o catálogo do Família mostra a Jornada e deixa a formação docente no Escola', async () => {
  const teacher: Course = {
    ...canonical,
    id: copy.id,
    slug: 'formacao',
    audience: 'adult',
    origin: 'app_specific',
    destination: 'escola',
  }
  const list = new ListCatalogService(
    {
      listPublishedCourses: async () => [{ ...canonical, createdAt: now, updatedAt: now }, teacher],
      countPublishedLessonsByCourseIds: async () => new Map(),
      adultJourneyReading: async () => ({ converted: true, aliases: new Map() }),
    },
    { listActiveByUser: async () => [] },
    { listCourseMilestones: async () => new Map() },
    () => now,
    { owners: async () => [] },
    async () => ({ endsAt: now.getTime() + 86400000, validUntil: now.getTime() + 1200 }),
  )
  const catalogue = await list.execute(accountId, false, 'adult', accountId, 'child', familyAdult)
  expect(catalogue).toHaveLength(1)
  expect(catalogue[0]).toMatchObject({ hasAccess: true })
})

test('a Jornada arquivada recusa a chave geral por link e preserva o id da compra adulta', async () => {
  const archived: Course = {
    ...canonical,
    status: 'archived',
    metadata: { archivedJourneyTrackId: 'arquivo' },
  }
  const adult: Course = {
    ...archived,
    ...copy,
    origin: 'app_specific',
    destination: 'familia',
    audience: 'adult',
  }
  let purchased = false
  const right = EntitlementAggregate.virtualCourse(
    accountId,
    copy.slug,
    now,
    new Date(now.getTime() + 10000),
    'family-course',
  )
  const access = new CheckAccessService(
    { findCourseBySlug: async (slug: string) => (slug === copy.slug ? adult : archived) } as never,
    {
      findActiveForCourse: async (
        _user: string,
        slug: string,
        _date: Date,
        opts: { masterType?: string | null },
      ) => {
        expect(opts.masterType).toBeNull()
        return purchased && slug === copy.slug ? right : null
      },
      listActiveByUser: async () => [right],
    } as never,
    {
      owners: async () => {
        throw Error('Não deve consultar perfis')
      },
    },
    () => now,
    {} as never,
  )
  const open = (slug: string) =>
    access.requireBySlug(accountId, slug, false, accountId, 'course', familyAdult)
  await expect(open(copy.slug)).rejects.toBeInstanceOf(AccessDeniedError)
  purchased = true
  await expect(open(canonical.slug)).rejects.toBeInstanceOf(AccessDeniedError)
  expect((await open(copy.slug)).course.id).toBe(copy.id)
})

test('Família mostra o arquivo só com matrícula específica vigente, sem link de venda', async () => {
  const old: Course = {
    ...canonical,
    ...copy,
    createdAt: now,
    updatedAt: now,
    audience: 'adult',
    origin: 'app_specific',
    destination: 'familia',
    status: 'archived',
    metadata: {
      archivedJourneyTrackId: 'legado',
      salesOfferRef: 'antiga',
      salesPageUrl: 'https://exemplo.test/antiga',
    },
  }
  const original = EntitlementAggregate.virtualCourse(
    accountId,
    old.slug,
    now,
    new Date(now.getTime() + 60000),
    'family-course',
  ).toSnapshot()
  const master = EntitlementAggregate.virtualAllCourses(accountId, now)
  const paid = EntitlementAggregate.restore({ ...original, sourceKind: 'payment' })
  let active = [master]
  const list = new ListCatalogService(
    {
      listPublishedCourses: async () => [],
      adultJourneyReading: async () => ({ converted: false, aliases: new Map() }),
      countPublishedLessonsByCourseIds: async () => new Map(),
      findAccessibleCoursesBySlugs: async () => [old, { ...old, slug: 'sem-direito' }],
    },
    { listActiveByUser: async () => active },
    { listCourseMilestones: async () => new Map() },
    () => now,
    { owners: async () => [] },
    async () => ({ endsAt: now.getTime() + 60000, validUntil: now.getTime() + 2000 }),
  )
  const read = () => list.execute(accountId, false, 'adult', accountId, 'child', familyAdult)
  expect(await read()).toEqual([])
  active = [master, paid]
  const rows = await read()
  expect(rows).toHaveLength(1)
  expect(rows[0]).toMatchObject({
    courseId: old.id,
    hasAccess: true,
    salesOfferRef: null,
    salesPageUrl: null,
  })
  for (const blocked of [
    { expiresAt: now },
    { status: 'revoked' as const, revokedAt: now },
    { subscriptionId: 'recorrente' },
    { sourceKind: 'subscription' as const },
    { grantedAt: new Date(now.getTime() + 10) },
  ]) {
    active = [master, EntitlementAggregate.restore({ ...original, ...blocked })]
    expect(await read()).toEqual([])
  }
})
