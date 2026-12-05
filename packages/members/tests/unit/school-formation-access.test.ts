import { describe, expect, test } from 'bun:test'
import { CheckAccessService } from '../../src/application/access/check-access.service'
import type { Course } from '../../src/domain/course/course'
import type { CourseSession } from '../../src/domain/course/course-distribution'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'

// Sistema Zero Escola, lote A4: a trilha da formação (curso específico do Escola, destino `escola`)
// abre pela licença do professor (a fonte `institution_link` vigente, com o contrato da escola em
// vigor, que o repositório confere no Postgres: `tests/db/school-access.test.ts`). Nunca pela
// compra do slug nem pela chave-mestra do adulto, e nunca no Kids ou no Família, nem pelo id direto.

const now = new Date('2027-03-10T12:00:00.000Z')
const ESCOLA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const teacherId = '11111111-1111-4111-8111-111111111111'
const trilha = {
  id: '44444444-4444-4444-8444-444444444444',
  slug: 'mediador-de-criacao',
  status: 'published',
  audience: 'adult',
  learner: 'child',
  modality: 'recorded',
  origin: 'app_specific',
  destination: 'escola',
} as unknown as Course

const teacher: CourseSession = {
  app: 'escola',
  subjectKind: 'adult_account',
  schoolStaff: true,
  schoolStaffInstitutionIds: [ESCOLA],
}

/** Uma compra do slug da trilha e a chave-mestra do adulto, que NÃO podem abrir a formação. */
function bought(userId: string) {
  return EntitlementAggregate.virtualAllCourses(userId, now)
}

function service(options: {
  licensed: boolean
  calls?: string[][]
  findActive?: () => Promise<EntitlementAggregate | null>
  withLicenses?: boolean
}) {
  return new CheckAccessService(
    { findCourseById: async () => trilha, findCourseBySlug: async () => trilha } as never,
    {
      findActiveForCourse: options.findActive ?? (async () => null),
      listActiveByUser: async () => [],
    } as never,
    { courseState: async () => ({ locks: new Map(), courseContexts: new Map() }) } as never,
    () => now,
    {} as never,
    { courseState: async () => ({ locks: new Map(), courseContexts: new Map() }) } as never,
    { adultCopiesOf: async () => [], adultJourneyConverted: async () => true },
    options.withLicenses === false
      ? undefined
      : {
          staffJourneyLicensed: async (user: string, ids: readonly string[], at: Date) => {
            options.calls?.push([user, ...ids, at.toISOString()])
            return options.licensed
          },
        },
  )
}

async function refusal(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise
    return null
  } catch (reason) {
    return reason
  }
}

describe('a trilha da formação abre pela licença do professor (A4)', () => {
  test('no Escola, com a licença vigente: abre pelo id e pelo slug, sem trava nem currículo', async () => {
    const calls: string[][] = []
    const access = service({ licensed: true, calls })
    const byId = await access.requireById(
      teacherId,
      trilha.id,
      false,
      teacherId,
      { lessonId: '55555555-5555-4555-8555-555555555555' },
      teacher,
    )
    expect(byId.course.id).toBe(trilha.id)
    expect(byId.entitlement.toSnapshot().sourceId).toBe('school-staff')
    expect(byId.curriculum).toBeUndefined()
    const bySlug = await access.requireBySlug(
      teacherId,
      trilha.slug,
      false,
      teacherId,
      'course',
      teacher,
    )
    expect(bySlug.entitlement.toSnapshot().sourceId).toBe('school-staff')
    expect(calls).toEqual([
      [teacherId, ESCOLA, now.toISOString()],
      [teacherId, ESCOLA, now.toISOString()],
    ])
  })

  test('sem contrato em vigor (a licença fechada), a trilha não abre, nem com a compra do slug', async () => {
    let askedSlug = false
    const access = service({
      licensed: false,
      findActive: async () => {
        askedSlug = true
        return bought(teacherId)
      },
    })
    expect(
      await refusal(access.requireById(teacherId, trilha.id, false, teacherId, 'course', teacher)),
    ).toBeInstanceOf(AccessDeniedError)
    // A compra pelo slug e a chave-mestra do adulto nem são consultadas: a formação é da escola.
    expect(askedSlug).toBe(false)
  })

  test('no Família, no Kids, sem o vínculo ou sem a sessão: recusa pelo id direto, sem perguntar a licença', async () => {
    const sessions: (CourseSession | undefined)[] = [
      { ...teacher, app: 'familia' },
      { ...teacher, app: 'kids' },
      { ...teacher, app: null },
      { ...teacher, subjectKind: 'learner_profile', app: 'kids' },
      { ...teacher, schoolStaff: false, schoolStaffInstitutionIds: [] },
      undefined,
    ]
    for (const session of sessions) {
      const calls: string[][] = []
      const access = service({ licensed: true, calls, findActive: async () => bought(teacherId) })
      expect(
        await refusal(
          access.requireById(teacherId, trilha.id, false, teacherId, 'course', session),
        ),
      ).toBeInstanceOf(AccessDeniedError)
      expect(calls).toEqual([])
    }
  })

  test('vínculo atestado sem as escolas, ou o serviço sem a porta das licenças: recusa', async () => {
    const noIds = await refusal(
      service({ licensed: true }).requireById(teacherId, trilha.id, false, teacherId, 'course', {
        ...teacher,
        schoolStaffInstitutionIds: [],
      }),
    )
    expect(noIds).toBeInstanceOf(AccessDeniedError)
    const noPort = await refusal(
      service({ licensed: true, withLicenses: false }).requireById(
        teacherId,
        trilha.id,
        false,
        teacherId,
        'course',
        teacher,
      ),
    )
    expect(noPort).toBeInstanceOf(AccessDeniedError)
  })

  test('o perfil de uma criança pela conta da professora não abre a trilha adulta', async () => {
    const otherLearner = '66666666-6666-4666-8666-666666666666'
    expect(
      await refusal(
        service({ licensed: true }).requireById(
          teacherId,
          trilha.id,
          false,
          otherLearner,
          'course',
          teacher,
        ),
      ),
    ).toBeInstanceOf(AccessDeniedError)
  })

  test('a equipe do Sistema Zero (prévia) segue passando, como em todo curso publicado', async () => {
    const preview = await service({ licensed: false }).requireById(
      teacherId,
      trilha.id,
      true,
      teacherId,
      'course',
    )
    expect(preview.accessReason).toBe('staff')
  })
})
