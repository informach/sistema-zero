import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  AccountSessionLearningStorageContextSchema,
  type LearningStorageContext,
} from '@sistemazero/core/learning-identity'
import { AdultCourseNextStepService } from '../../src/application/learning/adult-course-next-step.service'
import type { LearningCourseRequest } from '../../src/application/learning/learning-course-authorization'
import { LearningOwnIdentityService } from '../../src/application/learning/learning-own-identity.service'
import { CourseNotFoundError, LessonNotFoundError } from '../../src/domain/course/course.errors'
import type {
  AdultCourseNextStep,
  AdultCourseNextStepRepository,
} from '../../src/domain/ports/adult-course-next-step-repository.port'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'
import { InMemoryCourseRepository } from '../fakes/in-memory'
import { seedSampleCourse } from '../helpers'

/** Persistência substituída; capturador real sobre fatos Auth sintéticos explícitos. */
class MemorySteps implements AdultCourseNextStepRepository {
  rows = new Map<string, AdultCourseNextStep>()
  constructor(private readonly clock: () => Date) {}
  private key(context: LearningStorageContext, courseId: string) {
    if (context.kind !== 'adult_account')
      throw new Error('A escrita infantil não deve chegar aqui.')
    return `${context.accountId}:${courseId}`
  }
  async get(context: LearningStorageContext, courseId: string) {
    return this.rows.get(this.key(context, courseId)) ?? null
  }
  async put(context: LearningStorageContext, value: Omit<AdultCourseNextStep, 'updatedAt'>) {
    const row = { ...value, updatedAt: this.clock() }
    this.rows.set(this.key(context, value.courseId), row)
    return row
  }
  async remove(context: LearningStorageContext, courseId: string) {
    this.rows.delete(this.key(context, courseId))
  }
}

function setup(kind: 'adult_account' | 'learner_profile' = 'adult_account') {
  const clock = () => new Date('2026-12-12T12:00:00.000Z')
  const courses = new InMemoryCourseRepository()
  const steps = new MemorySteps(clock)
  const source = freeToolActorFixture({ clock, kind })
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
