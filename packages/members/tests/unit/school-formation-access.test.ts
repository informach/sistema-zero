import { describe, expect, test } from 'bun:test'
import { CheckAccessService } from '../../src/application/access/check-access.service'
import type { Course } from '../../src/domain/course/course'
import { LiveLessonClosedError } from '../../src/domain/course/course.errors'
import type { CourseSession } from '../../src/domain/course/course-distribution'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { EntitlementReadModel } from '../../src/domain/entitlement/entitlement-read-model'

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
      // A leitura comprovada (MP-13) é a porta que a trilha NÃO pode consultar.
      resolveCourseAccess: async () => {
        const found = await (options.findActive ?? (async () => null))()
        if (!found) return { status: 'inactive', reason: 'not-owned' }
        const entitlement = EntitlementReadModel.staff(found.userId, now)
        return entitlement.resolution.status === 'active'
          ? { status: 'active', entitlement, window: entitlement.resolution.window }
          : { status: 'inactive', reason: 'not-owned' }
      },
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

// Revisão da A4: o curso AO VIVO ia direto para a régua da vaga (`assertLive`) antes da régua do
// destino. O curso ao vivo com destino `escola` passa antes pela licença do professor (app Escola,
// vínculo atestado e contrato em vigor); os outros cursos ao vivo seguem como sempre.
describe('o curso ao vivo do Escola passa pela licença antes da vaga (revisão da A4)', () => {
  const aoVivo = { ...trilha, modality: 'live' } as unknown as Course
  const aula = '77777777-7777-4777-8777-777777777777'

  function live(options: { licensed: boolean; open?: string[] }) {
    const seats: string[] = []
    const licenses: string[][] = []
    const access = new CheckAccessService(
      { findCourseById: async () => aoVivo, findCourseBySlug: async () => aoVivo } as never,
      {
        resolveCourseAccess: async () => ({ status: 'inactive', reason: 'not-owned' }),
        listActiveByUser: async () => [],
      } as never,
      { courseState: async () => ({ locks: new Map(), courseContexts: new Map() }) } as never,
      () => now,
      {
        openLessons: async (input: { courseId: string }) => {
          seats.push(input.courseId)
          return (options.open ?? [aula]).map((lessonId) => ({
            lessonId,
            endsAt: new Date(now.getTime() + 3_600_000),
          }))
        },
      } as never,
      { courseState: async () => ({ locks: new Map(), courseContexts: new Map() }) } as never,
      { adultCopiesOf: async () => [], adultJourneyConverted: async () => true },
      {
        staffJourneyLicensed: async (user: string, ids: readonly string[]) => {
          licenses.push([user, ...ids])
          return options.licensed
        },
      },
    )
    return { access, seats, licenses }
  }

  test('no Família, no Kids, sem a sessão ou sem o vínculo: recusa sem procurar a vaga', async () => {
    const sessions: (CourseSession | undefined)[] = [
      { ...teacher, app: 'familia' },
      { ...teacher, app: 'kids' },
      { ...teacher, subjectKind: 'learner_profile', app: 'kids' },
      { ...teacher, schoolStaff: false, schoolStaffInstitutionIds: [] },
      undefined,
    ]
    for (const session of sessions) {
      const f = live({ licensed: true })
      expect(
        await refusal(
          f.access.requireById(teacherId, aoVivo.id, false, teacherId, 'course', session),
        ),
      ).toBeInstanceOf(AccessDeniedError)
      expect(f.seats).toEqual([])
    }
  })

  test('no Escola sem o contrato em vigor (licença fechada): recusa sem procurar a vaga', async () => {
    const f = live({ licensed: false })
    expect(
      await refusal(
        f.access.requireById(teacherId, aoVivo.id, false, teacherId, { lessonId: aula }, teacher),
      ),
    ).toBeInstanceOf(AccessDeniedError)
    expect(f.licenses).toEqual([[teacherId, ESCOLA]])
    expect(f.seats).toEqual([])
  })

  test('no Escola com a licença: segue a régua do ao vivo (a vaga da aula decide)', async () => {
    const f = live({ licensed: true })
    const opened = await f.access.requireById(
      teacherId,
      aoVivo.id,
      false,
      teacherId,
      { lessonId: aula },
      teacher,
    )
    expect(opened.entitlement.toSnapshot().id).toBe('virtual-live-seat')
    expect(f.seats).toEqual([aoVivo.id])
    const closed = live({ licensed: true, open: [] })
    expect(
      await refusal(
        closed.access.requireById(teacherId, aoVivo.id, false, teacherId, 'course', teacher),
      ),
    ).toBeInstanceOf(LiveLessonClosedError)
  })

  test('o curso ao vivo de outro destino segue a régua de sempre, sem perguntar a licença', async () => {
    const familia = { ...aoVivo, destination: 'familia' } as unknown as Course
    const licenses: string[][] = []
    const access = new CheckAccessService(
      { findCourseById: async () => familia, findCourseBySlug: async () => familia } as never,
      {
        resolveCourseAccess: async () => ({ status: 'inactive', reason: 'not-owned' }),
        listActiveByUser: async () => [],
      } as never,
      { courseState: async () => ({ locks: new Map(), courseContexts: new Map() }) } as never,
      () => now,
      {
        openLessons: async () => [{ lessonId: aula, endsAt: new Date(now.getTime() + 60_000) }],
      } as never,
      undefined,
      undefined,
      {
        staffJourneyLicensed: async (user: string) => {
          licenses.push([user])
          return false
        },
      },
    )
    const opened = await access.requireById(teacherId, familia.id, false, teacherId, 'course', {
      ...teacher,
      app: 'familia',
    })
    expect(opened.entitlement.toSnapshot().id).toBe('virtual-live-seat')
    expect(licenses).toEqual([])
  })

  test('a equipe do Sistema Zero segue pela régua do ao vivo', async () => {
    const f = live({ licensed: false })
    const staff = await f.access.requireById(teacherId, aoVivo.id, true, teacherId, 'course')
    expect(staff.course.id).toBe(aoVivo.id)
    expect(f.licenses).toEqual([])
  })
})
