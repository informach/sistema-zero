import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import { AdultCourseNextStepService } from '../../src/application/learning/adult-course-next-step.service'
import type { LearningCourseRequest } from '../../src/application/learning/learning-course-authorization'
import { CourseNotFoundError } from '../../src/domain/course/course.errors'
import type {
  AdultCourseNextStep,
  AdultCourseNextStepRepository,
} from '../../src/domain/ports/adult-course-next-step-repository.port'
import { InMemoryCourseRepository } from '../fakes/in-memory'
import { seedSampleCourse } from '../helpers'

const ACCOUNT = randomUUID()
const request = (privileged = false) =>
  ({
    actor: { userId: ACCOUNT, accountId: ACCOUNT, privileged },
  }) as unknown as LearningCourseRequest

/** A frase de retomada em memória: uma por conta e curso. */
class MemorySteps implements AdultCourseNextStepRepository {
  rows = new Map<string, AdultCourseNextStep>()
  constructor(private readonly clock: () => Date) {}
  private key(context: { kind: string; accountId?: string }, courseId: string) {
    return `${context.accountId}:${courseId}`
  }
  async get(context: never, courseId: string) {
    return this.rows.get(this.key(context, courseId)) ?? null
  }
  async put(context: never, value: Omit<AdultCourseNextStep, 'updatedAt'>) {
    const row = { ...value, updatedAt: this.clock() }
    this.rows.set(this.key(context, value.courseId), row)
    return row
  }
  async remove(context: never, courseId: string) {
    this.rows.delete(this.key(context, courseId))
  }
}

function setup(kind: 'adult_account' | 'learner_profile' = 'adult_account') {
  const clock = () => new Date('2026-12-12T12:00:00.000Z')
  const courses = new InMemoryCourseRepository()
  const steps = new MemorySteps(clock)
  const own = {
    resolve: async () => ({
      sessionKind: 'regular',
      role: 'customer',
      assertCurrent: () => 0,
      authority: null,
      context:
        kind === 'adult_account'
          ? { kind, accountId: ACCOUNT }
          : { kind, profileId: randomUUID(), creatorAccountSnapshotId: ACCOUNT },
    }),
  } as never
  return { service: new AdultCourseNextStepService({ own, courses, steps }), courses, steps }
}

describe('o próximo passo do adulto num curso', () => {
  test('anota, troca a frase e apaga com texto vazio', async () => {
    const { service, courses } = setup()
    const course = seedSampleCourse(courses, 'vilao')
    expect(await service.get(request(), course.slug)).toEqual({ nextStep: null })
    const lessonId = randomUUID()
    const first = await service.put(request(), course.slug, {
      text: 'Testar o combinado do fim de semana',
      lessonId,
      spoken: false,
    })
    expect(first.nextStep?.text).toBe('Testar o combinado do fim de semana')
    expect(first.nextStep?.lessonId).toBe(lessonId)
    await service.put(request(), course.slug, { text: 'Voltar à aula 4', lessonId, spoken: true })
    const read = await service.get(request(), course.slug)
    expect(read.nextStep).toMatchObject({ text: 'Voltar à aula 4', spoken: true })
    await service.put(request(), course.slug, { text: null, lessonId: null, spoken: false })
    expect(await service.get(request(), course.slug)).toEqual({ nextStep: null })
  })

  test('o perfil da criança e a prévia da equipe não anotam', async () => {
    const child = setup('learner_profile')
    const course = seedSampleCourse(child.courses, 'vilao')
    await expect(child.service.get(request(), course.slug)).rejects.toBeInstanceOf(ForbiddenError)
    const adult = setup()
    const other = seedSampleCourse(adult.courses, 'vilao')
    await expect(adult.service.get(request(true), other.slug)).rejects.toBeInstanceOf(
      ForbiddenError,
    )
  })

  test('curso que a pessoa não enxerga é 404', async () => {
    const { service } = setup()
    await expect(service.get(request(), 'nao-existe')).rejects.toBeInstanceOf(CourseNotFoundError)
  })
})
