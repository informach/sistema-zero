import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  AccountSessionLearningStorageContextSchema,
  type CourseNextStepKind,
  CourseNextStepsResponseSchema,
  type LearningStorageContext,
} from '@sistemazero/core/learning-identity'
import { AdultCourseNextStepService } from '../../src/application/learning/adult-course-next-step.service'
import type { LearningCourseRequest } from '../../src/application/learning/learning-course-authorization'
import { LearningOwnIdentityService } from '../../src/application/learning/learning-own-identity.service'
import { CourseNotFoundError, LessonNotFoundError } from '../../src/domain/course/course.errors'
import { CourseIdeaNotFoundError } from '../../src/domain/learning/course-next-step.errors'
import type {
  AdultCourseNextStep,
  AdultCourseNextStepRepository,
  AdultCourseNextStepWrite,
} from '../../src/domain/ports/adult-course-next-step-repository.port'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'
import { InMemoryCourseRepository } from '../fakes/in-memory'
import { seedSampleCourse } from '../helpers'

/** Persistência substituída; capturador real sobre fatos Auth sintéticos explícitos. */
class MemorySteps implements AdultCourseNextStepRepository {
  rows = new Map<string, AdultCourseNextStep>()
  constructor(private readonly clock: () => Date) {}
  private key(context: LearningStorageContext, courseId: string, kind: CourseNextStepKind) {
    if (context.kind !== 'adult_account')
      throw new Error('A escrita infantil não deve chegar aqui.')
    return `${context.accountId}:${courseId}:${kind}`
  }
  async get(
    context: LearningStorageContext,
    courseId: string,
    kind: CourseNextStepKind = 'onde_parei',
  ) {
    return this.rows.get(this.key(context, courseId, kind)) ?? null
  }
  async put(context: LearningStorageContext, value: AdultCourseNextStepWrite) {
    const kind = value.kind ?? 'onde_parei'
    const row: AdultCourseNextStep = {
      kind,
      courseId: value.courseId,
      lessonId: value.lessonId,
      text: value.text,
      spoken: value.spoken,
      updatedAt: this.clock(),
      doneAt: null,
    }
    this.rows.set(this.key(context, value.courseId, kind), row)
    return row
  }
  async remove(
    context: LearningStorageContext,
    courseId: string,
    kind: CourseNextStepKind = 'onde_parei',
  ) {
    this.rows.delete(this.key(context, courseId, kind))
  }
  async list(context: LearningStorageContext, limit: number) {
    if (context.kind !== 'adult_account') throw new Error('Só a conta adulta.')
    const mine = [...this.rows.entries()]
      .filter(([key]) => key.startsWith(`${context.accountId}:`))
      .map(([, row]) => row)
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    return [
      ...mine.filter((row) => row.kind === 'onde_parei').slice(0, limit),
      ...mine.filter((row) => row.kind === 'ideia').slice(0, limit),
    ].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
  }
  async setIdeaDone(context: LearningStorageContext, courseId: string, done: boolean) {
    const key = this.key(context, courseId, 'ideia')
    const row = this.rows.get(key)
    if (!row) return null
    const next = { ...row, doneAt: done ? (row.doneAt ?? this.clock()) : null }
    this.rows.set(key, next)
    return next
  }
}

function setup(
  kind: 'adult_account' | 'learner_profile' = 'adult_account',
  role: 'customer' | 'admin' = 'customer',
) {
  const clockRef = { now: new Date('2026-12-12T12:00:00.000Z') }
  const clock = () => clockRef.now
  const courses = new InMemoryCourseRepository()
  const steps = new MemorySteps(clock)
  const source = freeToolActorFixture({ clock, kind, role })
  const actor = source.actor
  if (actor.kind !== 'adult_account' && actor.kind !== 'learner_profile')
    throw new Error('Fixture inesperada.')
  // The public branch has no owned-profile capture API. Project only its actual
  // accepted regular/Study frame through the existing strict storage contract.
  const frame = source.frames
  const executionWindow = { checkedAt: source.checkedAt, validUntil: source.validUntil }
  const context = AccountSessionLearningStorageContextSchema.parse(
    frame.kind === 'adult_account'
      ? { kind: 'adult_account', accountId: frame.session.accountId, executionWindow }
      : { kind: 'learner_profile', scope: frame.study, executionWindow },
  )
  const own = new LearningOwnIdentityService({
    clock,
    regular: {
      read: async () => {
        if (source.frames.kind !== 'adult_account') throw new Error('Study não lê sessão regular.')
        return source.frames.session
      },
    },
  })
  const request = (privileged = false): LearningCourseRequest => ({
    actor: {
      userId: actor.kind === 'learner_profile' ? actor.actor.profileId : actor.accountId,
      accountId: actor.kind === 'learner_profile' ? actor.actor.userId : actor.accountId,
      ...(actor.kind === 'adult_account' ? { regularSessionId: actor.sessionId } : {}),
      sessionExpiresAt: actor.sessionExpiresAt,
      privileged,
    },
    storage: {
      resolve: async () => context,
    },
  })
  return {
    service: new AdultCourseNextStepService({ own, courses, steps }),
    courses,
    steps,
    request,
    clockRef,
  }
}

describe('o próximo passo do adulto num curso', () => {
  test('anota, troca a frase e apaga com texto vazio', async () => {
    const { service, courses, request } = setup()
    const course = seedSampleCourse(courses, 'vilao')
    expect(await service.get(request(), course.slug)).toEqual({ nextStep: null })
    const lessonId = course.lessonIds[0]
    const first = await service.put(request(), course.slug, {
      text: 'Testar o combinado do fim de semana',
      lessonId,
      spoken: false,
    })
    expect(first.nextStep?.text).toBe('Testar o combinado do fim de semana')
    expect(first.nextStep?.lessonId).toBe(lessonId)
    await service.put(request(), course.slug, { text: 'Voltar à aula 4', lessonId, spoken: true })
    expect((await service.get(request(), course.slug)).nextStep).toMatchObject({
      text: 'Voltar à aula 4',
      spoken: true,
    })
    await service.put(request(), course.slug, { text: null, lessonId: null, spoken: false })
    expect(await service.get(request(), course.slug)).toEqual({ nextStep: null })
  })

  test('a anotação não aceita aula inexistente, de outro curso ou sem publicação', async () => {
    const { service, courses, steps, request } = setup()
    const course = seedSampleCourse(courses, 'primeiro')
    const other = seedSampleCourse(courses, 'outro')
    const unpublished = courses.lessons.find((lesson) => lesson.id === course.lessonIds[1])
    if (!unpublished) throw new Error('Fixture sem aula.')
    unpublished.isPublished = false
    for (const lessonId of [randomUUID(), other.lessonIds[0], unpublished.id]) {
      await expect(
        service.put(request(), course.slug, { text: 'Retomar esta aula', lessonId, spoken: false }),
      ).rejects.toBeInstanceOf(LessonNotFoundError)
      expect(steps.rows.size).toBe(0)
    }
  })

  test('equipe anota apenas na própria sessão do Família', async () => {
    const { service, request, courses } = setup('adult_account', 'admin')
    const course = seedSampleCourse(courses, 'curso')
    const own = request()
    await expect(service.list(own)).rejects.toBeInstanceOf(ForbiddenError)
    own.actor.session = { app: 'familia', subjectKind: 'adult_account', schoolStaff: false }
    await service.put(own, course.slug, {
      text: 'Rever o exercício',
      lessonId: null,
      spoken: false,
    })
    expect((await service.get(own, course.slug)).nextStep?.text).toBe('Rever o exercício')
    expect((await service.list(own)).nextSteps).toHaveLength(1)
    await expect(
      service.list({ ...own, actor: { ...own.actor, contentPreview: true } }),
    ).rejects.toBeInstanceOf(ForbiddenError)
    await expect(
      service.list({ ...own, actor: { ...own.actor, accountId: crypto.randomUUID() } }),
    ).rejects.toThrow()
  })

  test('o perfil da criança e a prévia da equipe não anotam', async () => {
    const child = setup('learner_profile')
    const course = seedSampleCourse(child.courses, 'vilao')
    await expect(child.service.get(child.request(), course.slug)).rejects.toBeInstanceOf(
      ForbiddenError,
    )
    const adult = setup()
    const other = seedSampleCourse(adult.courses, 'vilao')
    await expect(adult.service.get(adult.request(true), other.slug)).rejects.toBeInstanceOf(
      ForbiddenError,
    )
  })

  test('curso que a pessoa não enxerga é 404', async () => {
    const { service, request } = setup()
    await expect(service.get(request(), 'nao-existe')).rejects.toBeInstanceOf(CourseNotFoundError)
  })
})

describe('onde parei e ideia para casa (Mesa da família, lote 4)', () => {
  test('a ideia é guardada à parte e não troca o onde parei; a leitura antiga segue igual', async () => {
    const { service, courses, request } = setup()
    const course = seedSampleCourse(courses, 'vilao')
    const where = await service.put(request(), course.slug, {
      text: 'Testar a frase de acolhimento',
      lessonId: course.lessonIds[1],
      spoken: false,
    })
    // Sem `kind` no pedido, a resposta tem a forma de antes.
    expect(where.nextStep).not.toHaveProperty('kind')
    const idea = await service.put(request(), course.slug, {
      text: 'Combinar um horário fixo para o Kids',
      lessonId: course.lessonIds[0],
      spoken: false,
      kind: 'ideia',
    })
    expect(idea.nextStep).toMatchObject({ kind: 'ideia', doneAt: null })
    const old = await service.get(request(), course.slug)
    expect(old.nextStep?.text).toBe('Testar a frase de acolhimento')
    expect(old.nextStep).not.toHaveProperty('kind')
    // Apagar a ideia (texto vazio com o tipo) não apaga o onde parei.
    await service.put(request(), course.slug, {
      text: null,
      lessonId: null,
      spoken: false,
      kind: 'ideia',
    })
    expect((await service.get(request(), course.slug)).nextStep?.text).toBe(
      'Testar a frase de acolhimento',
    )
  })

  test('marcar como feita guarda a primeira data, desfaz e guardar de novo volta a por fazer', async () => {
    const { service, courses, request, clockRef } = setup()
    const course = seedSampleCourse(courses, 'vilao')
    await expect(
      service.markIdeaDone(request(), course.slug, { done: true }),
    ).rejects.toBeInstanceOf(CourseIdeaNotFoundError)
    await service.put(request(), course.slug, {
      text: 'Uma coisa para tentar',
      lessonId: null,
      spoken: false,
      kind: 'ideia',
    })
    const doneAt = clockRef.now.toISOString()
    expect(
      (await service.markIdeaDone(request(), course.slug, { done: true })).nextStep,
    ).toMatchObject({ kind: 'ideia', doneAt })
    // Dentro da janela de 2 s da sessão sintética.
    clockRef.now = new Date(clockRef.now.getTime() + 500)
    expect(
      (await service.markIdeaDone(request(), course.slug, { done: true })).nextStep?.doneAt,
    ).toBe(doneAt)
    expect(
      (await service.markIdeaDone(request(), course.slug, { done: false })).nextStep?.doneAt,
    ).toBeNull()
    await service.markIdeaDone(request(), course.slug, { done: true })
    const again = await service.put(request(), course.slug, {
      text: 'Outra coisa para tentar',
      lessonId: null,
      spoken: false,
      kind: 'ideia',
    })
    expect(again.nextStep?.doneAt).toBeNull()
  })

  test('a lista traz curso, número e título da aula, mais recentes primeiro, e esconde o invisível', async () => {
    const { service, courses, request, clockRef } = setup()
    const a = seedSampleCourse(courses, 'curso-a')
    const b = seedSampleCourse(courses, 'curso-b')
    const hidden = seedSampleCourse(courses, 'curso-c')
    expect(await service.list(request())).toEqual({ nextSteps: [] })
    const t0 = clockRef.now.getTime()
    clockRef.now = new Date(t0)
    await service.put(request(), a.slug, {
      text: 'Onde parei em A',
      lessonId: a.lessonIds[1],
      spoken: false,
    })
    clockRef.now = new Date(t0 + 100)
    await service.put(request(), b.slug, {
      text: 'Ideia de B',
      lessonId: b.lessonIds[0],
      spoken: true,
      kind: 'ideia',
    })
    clockRef.now = new Date(t0 + 200)
    await service.put(request(), hidden.slug, { text: 'Some', lessonId: null, spoken: false })
    clockRef.now = new Date(t0 + 300)
    await service.put(request(), a.slug, {
      text: 'Ideia de A, sem aula',
      lessonId: null,
      spoken: false,
      kind: 'ideia',
    })
    await service.markIdeaDone(request(), a.slug, { done: true })
    // O curso que a pessoa deixou de enxergar some da lista (a linha fica).
    const course = courses.courses.find((item) => item.id === hidden.courseId)
    if (!course) throw new Error('Fixture sem curso.')
    course.status = 'draft'
    // A aula que saiu do ar fica com o id, sem número nem título.
    const lesson = courses.lessons.find((item) => item.id === b.lessonIds[0])
    if (!lesson) throw new Error('Fixture sem aula.')
    lesson.isPublished = false

    const body = CourseNextStepsResponseSchema.parse(await service.list(request()))
    expect(body.nextSteps).toEqual([
      {
        kind: 'ideia',
        courseId: a.courseId,
        courseSlug: 'curso-a',
        courseTitle: 'Curso Demo',
        lessonId: null,
        lessonNumber: null,
        lessonTitle: null,
        text: 'Ideia de A, sem aula',
        spoken: false,
        updatedAt: new Date(t0 + 300).toISOString(),
        doneAt: new Date(t0 + 300).toISOString(),
      },
      {
        kind: 'ideia',
        courseId: b.courseId,
        courseSlug: 'curso-b',
        courseTitle: 'Curso Demo',
        lessonId: b.lessonIds[0],
        lessonNumber: null,
        lessonTitle: null,
        text: 'Ideia de B',
        spoken: true,
        updatedAt: new Date(t0 + 100).toISOString(),
        doneAt: null,
      },
      {
        kind: 'onde_parei',
        courseId: a.courseId,
        courseSlug: 'curso-a',
        courseTitle: 'Curso Demo',
        lessonId: a.lessonIds[1],
        lessonNumber: 2,
        lessonTitle: 'Aula 2',
        text: 'Onde parei em A',
        spoken: false,
        updatedAt: new Date(t0).toISOString(),
        doneAt: null,
      },
    ])
  })

  test('a lista, a ideia e o marcar são só da conta adulta', async () => {
    const child = setup('learner_profile')
    const course = seedSampleCourse(child.courses, 'vilao')
    await expect(child.service.list(child.request())).rejects.toBeInstanceOf(ForbiddenError)
    await expect(
      child.service.markIdeaDone(child.request(), course.slug, { done: true }),
    ).rejects.toBeInstanceOf(ForbiddenError)
    const adult = setup()
    await expect(adult.service.list(adult.request(true))).rejects.toBeInstanceOf(ForbiddenError)
    await expect(
      adult.service.markIdeaDone(adult.request(), 'nao-existe', { done: true }),
    ).rejects.toBeInstanceOf(CourseNotFoundError)
  })

  test('outra conta não lê as anotações de ninguém', async () => {
    const { service, courses, steps, request } = setup()
    const course = seedSampleCourse(courses, 'vilao')
    steps.rows.set(`${randomUUID()}:${course.courseId}:ideia`, {
      kind: 'ideia',
      courseId: course.courseId,
      lessonId: null,
      text: 'De outra pessoa',
      spoken: false,
      updatedAt: new Date(),
      doneAt: null,
    })
    expect(await service.list(request())).toEqual({ nextSteps: [] })
  })
})
