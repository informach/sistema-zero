import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AwardXpEventInput } from '../../src/domain/ports/gamification-repository.port'
import { buildApp, grantAllKidsCourses, grantLifetime, seedSampleCourse } from '../helpers'

/**
 * Lote FC1 (07/12/2026): o contrato do curso sem a Jornada. Nenhum curso trava pela posição, as
 * respostas não têm `careerSlot`, `journeyRole`, `careerLock` nem `curriculum`, os marcos (o selo)
 * vêm do ledger e o acesso ao curso Kids confere só o registro do perfil na conta (a política da
 * Jornada publicada não importa mais).
 */
const USER = '77777777-7777-4777-8777-777777777777'
const ACCOUNT = '88888888-8888-4888-8888-888888888888'
const NOW = new Date('2026-06-02T12:00:00.000Z')
const headers = {
  'x-auth-user-id': USER,
  'x-auth-account-id': ACCOUNT,
}
const JOURNEY_FIELDS = ['careerSlot', 'journeyRole', 'careerLock', 'curriculum'] as const

async function award(
  gamification: ReturnType<typeof buildApp>['gamification'],
  courseId: string,
  sourceTypes: AwardXpEventInput['sourceType'][],
  { userId = USER, audience = 'kids' }: { userId?: string; audience?: 'kids' | 'adult' } = {},
) {
  await gamification.award({
    userId,
    accountId: ACCOUNT,
    audience,
    events: sourceTypes.map((sourceType) => ({ sourceType, sourceId: courseId, amount: 0 })),
    today: '2026-06-02',
    now: NOW,
    privileged: false,
  })
}

/** O app com o perfil admitido nesta conta (a linha da admissão). */
function app() {
  const env = buildApp()
  env.kidsJourneySnapshots.owners.set(USER, ACCOUNT)
  return env
}

async function json(app: ReturnType<typeof buildApp>['app'], path: string, extra = {}) {
  const response = await app.handle(
    new Request(`http://localhost${path}`, { headers: { ...headers, ...extra } }),
  )
  return { status: response.status, body: (await response.json()) as Record<string, any> }
}

describe('lote FC1 — o curso Kids sem a Jornada', () => {
  test('a assinatura abre todo curso Kids, em qualquer nível e eixo, sem campos da Jornada', async () => {
    const { app: http, courses, entitlements } = app()
    seedSampleCourse(courses, 'entrada', 'published', 'kids', false, 'primeiros-passos', '2d')
    seedSampleCourse(courses, 'avancado-3d', 'published', 'kids', false, 'avancado', '3d')
    grantAllKidsCourses(entitlements, { userId: ACCOUNT })

    for (const slug of ['entrada', 'avancado-3d']) {
      const detail = await json(http, `/members/courses/${slug}`)
      expect(detail.status).toBe(200)
      for (const field of JOURNEY_FIELDS) expect(field in detail.body).toBe(false)
    }
    for (const path of ['/members/catalog?audience=kids', '/members/courses?audience=kids']) {
      const listing = await json(http, path)
      expect(listing.status).toBe(200)
      expect(listing.body.courses).toHaveLength(2)
      for (const course of listing.body.courses)
        for (const field of JOURNEY_FIELDS) expect(field in course).toBe(false)
    }
  })

  test('a compra avulsa abre só o curso comprado', async () => {
    const { app: http, courses, entitlements } = app()
    const cade = seedSampleCourse(courses, 'cade-todo-mundo', 'published', 'kids')
    const url = '/members/courses/cade-todo-mundo'
    expect((await json(http, url)).status).toBe(403)
    grantLifetime(entitlements, { userId: ACCOUNT, courseRef: 'cade-todo-mundo' })
    expect((await json(http, url)).status).toBe(200)
    expect((await json(http, `${url}/lessons/${cade.lessonIds[0]}`)).status).toBe(200)
  })

  test('perfil não admitido: 503 no catálogo, nos meus cursos e no curso (como antes)', async () => {
    const env = app()
    seedSampleCourse(env.courses, 'curso', 'published', 'kids')
    grantAllKidsCourses(env.entitlements, { userId: ACCOUNT })
    env.kidsJourneySnapshots.unavailableProfiles.add(USER)
    for (const path of [
      '/members/catalog?audience=kids',
      '/members/courses/curso',
      '/members/courses?audience=kids',
    ])
      expect((await json(env.app, path)).status).toBe(503)
  })

  test('perfil de outra conta: 503 no curso; a conta sem perfil no curso da criança: 403', async () => {
    const env = app()
    seedSampleCourse(env.courses, 'curso', 'published', 'kids')
    grantAllKidsCourses(env.entitlements, { userId: ACCOUNT })
    env.kidsJourneySnapshots.owners.set(USER, randomUUID())
    expect((await json(env.app, '/members/courses/curso')).status).toBe(503)

    const account = await env.app.handle(
      new Request('http://localhost/members/courses/curso', {
        headers: { 'x-auth-user-id': ACCOUNT },
      }),
    )
    expect(account.status).toBe(403)
  })
})

/**
 * Os marcos NA VIEW (o selo do card): concluído e publicado separados, do ledger da pessoa na
 * vitrine pedida (para quem aprende e para a equipe).
 */
describe('marcos do curso nas listagens', () => {
  test('separa concluído de concluído+publicado no catálogo e nos meus cursos', async () => {
    const { app: http, courses, entitlements, gamification } = app()
    const base = seedSampleCourse(courses, 'base-2d', 'published', 'kids')
    const segundo = seedSampleCourse(courses, 'segundo-2d', 'published', 'kids')
    seedSampleCourse(courses, 'intocado-2d', 'published', 'kids')
    grantAllKidsCourses(entitlements, { userId: ACCOUNT })
    await award(gamification, base.courseId, ['course_complete', 'course_showcased'])
    await award(gamification, segundo.courseId, ['course_complete'])

    for (const path of ['/members/catalog?audience=kids', '/members/courses?audience=kids']) {
      const { body } = await json(http, path)
      const bySlug = new Map(
        (body.courses as Record<string, any>[]).map((course) => [course.courseSlug, course]),
      )
      expect(bySlug.get('base-2d')?.milestones).toEqual({ completed: true, showcased: true })
      expect(bySlug.get('segundo-2d')?.milestones).toEqual({ completed: true, showcased: false })
      expect(bySlug.get('intocado-2d')?.milestones).toEqual({ completed: false, showcased: false })
    }
  })

  test('a equipe também recebe os próprios marcos', async () => {
    const { app: http, courses, entitlements, gamification } = app()
    const base = seedSampleCourse(courses, 'base-2d', 'published', 'kids')
    grantAllKidsCourses(entitlements, { userId: ACCOUNT })
    await award(gamification, base.courseId, ['course_complete', 'course_showcased'])
    const { body } = await json(http, '/members/catalog?audience=kids', {
      'x-auth-user-role': 'staff',
      'x-auth-user-status': 'active',
    })
    expect(
      (body.courses as Record<string, any>[]).find((course) => course.courseSlug === 'base-2d')
        ?.milestones,
    ).toEqual({ completed: true, showcased: true })
  })

  test.each([
    'kids',
    'adult',
  ] as const)('vitrine adulta só mostra marcos adultos: origem %s', async (audience) => {
    const { app: http, courses, gamification } = app()
    const adulto = seedSampleCourse(courses, 'curso-adulto', 'published', 'adult')
    await award(gamification, adulto.courseId, ['course_complete', 'course_showcased'], {
      userId: ACCOUNT,
      audience,
    })
    const response = await http.handle(
      new Request('http://localhost/members/catalog?audience=adult', {
        headers: { 'x-auth-user-id': ACCOUNT },
      }),
    )
    const body = (await response.json()) as { courses: Record<string, any>[] }
    expect(body.courses.find((course) => course.courseSlug === 'curso-adulto')?.milestones).toEqual(
      { completed: audience === 'adult', showcased: audience === 'adult' },
    )
  })
})
