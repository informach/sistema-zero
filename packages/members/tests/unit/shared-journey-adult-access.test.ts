import { describe, expect, test } from 'bun:test'
import { CheckAccessService } from '../../src/application/access/check-access.service'
import type { Course } from '../../src/domain/course/course'
import type { CourseSession } from '../../src/domain/course/course-distribution'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { EntitlementReadModel } from '../../src/domain/entitlement/entitlement-read-model'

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
    lockedIds?: string[]
    citedIds?: string[]
  } = {},
) {
  // Leitura comprovada (MP-13): uma chave-mestra ativa, com a janela da própria resolução.
  const owned = (slug: string) =>
    ownedSlugs.includes(slug) ? EntitlementReadModel.staff(accountId, now) : null
  const calls: string[] = []
  return {
    calls,
    access: new CheckAccessService(
      { findCourseById: async () => canonical, findCourseBySlug: async () => canonical } as never,
      {
        resolveCourseAccess: async (_user: string, slug: string) => {
          calls.push(slug)
          const entitlement = owned(slug)
          return entitlement?.resolution.status === 'active'
            ? { status: 'active', entitlement, window: entitlement.resolution.window }
            : { status: 'inactive', reason: 'not-owned' }
        },
        listActiveByUser: async () =>
          options.master ? [EntitlementReadModel.staff(accountId, now)] : [],
      } as never,
      {
        courseState: async () => {
          throw new Error('a Jornada Kids não decide o adulto')
        },
      },
      () => now,
      {} as never,
      {
        courseState: async () => ({
          locks: new Map(
            (options.lockedIds ?? []).map((id) => [id, { locked: true, reason: 'stage' }]),
          ),
          courseContexts: new Map((options.citedIds ?? []).map((id) => [id, {}])),
        }),
      } as never,
      {
        adultCopiesOf: async () => options.copies ?? [copy],
        adultJourneyConverted: async () => options.converted ?? false,
      },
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

  test('J7: a trava da Jornada adulta é lida pelo curso que o currículo cita', async () => {
    // Antes da conversão o currículo cita a cópia: a trava dela vale.
    const lockedCopy = await service([copy.slug], { lockedIds: [copy.id], citedIds: [copy.id] })
      .access.requireById(accountId, canonical.id, false, accountId, 'course', familyAdult)
      .then(
        () => null,
        (reason: unknown) => reason,
      )
    expect(lockedCopy).not.toBeNull()
    // Depois, o currículo cita o canônico: a trava antiga da cópia não vale mais.
    const canonicalOpen = await service([copy.slug], {
      lockedIds: [copy.id],
      citedIds: [canonical.id],
      converted: true,
    }).access.requireById(accountId, canonical.id, false, accountId, 'course', familyAdult)
    expect(canonicalOpen.course.id).toBe(canonical.id)
  })
})
