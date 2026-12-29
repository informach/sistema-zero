import { describe, expect, test } from 'bun:test'
import { CourseAdminService } from '../../src/application/content-admin/content-admin.service'
import { InMemoryCourseRepository } from '../fakes/in-memory'

/**
 * Jornada única (J2b-2): o tipo do sujeito dos fatos antigos sai do público e do "Para quem" do
 * curso. Com progresso gravado, eles não mudam (o aluno ficaria com o histórico em duas partes).
 */
describe('público do curso com progresso de alunos', () => {
  async function draftCourse() {
    const courses = new InMemoryCourseRepository()
    const service = new CourseAdminService(courses, courses)
    const created = await service.create({
      slug: 'curso-com-progresso',
      title: 'Curso',
      subtitle: null,
      description: null,
      coverImageUrl: null,
      salesPageUrl: null,
      status: 'draft',
      audience: 'kids',
      sequentialLock: null,
      videoBeforeActivity: null,
      workloadHours: null,
      level: null,
      track: null,
      modality: null,
      learner: null,
    })
    return { courses, service, created }
  }

  test('sem progresso, o público muda; com progresso, é recusado com orientação', async () => {
    const { courses, service, created } = await draftCourse()
    const base = {
      slug: created.slug,
      title: created.title,
      subtitle: null,
      description: null,
      coverImageUrl: null,
      salesPageUrl: null,
      status: 'draft' as const,
      sequentialLock: null,
      videoBeforeActivity: null,
      workloadHours: null,
      level: null,
      track: null,
      modality: null,
      learner: null,
    }
    const changed = await service.update(created.id, {
      ...base,
      version: created.version,
      audience: 'adult',
    })
    expect(changed.audience).toBe('adult')

    courses.coursesWithLearnerFacts.add(created.id)
    const refused = await service
      .update(created.id, { ...base, version: changed.version, audience: 'kids' })
      .then(
        () => null,
        (reason: unknown) => reason,
      )
    expect(refused).toBeInstanceOf(Error)
    expect((refused as Error).message).toContain('duplique o curso')

    // O resto do curso continua editável.
    const renamed = await service.update(created.id, {
      ...base,
      title: 'Curso novo',
      version: changed.version,
      audience: 'adult',
    })
    expect(renamed.title).toBe('Curso novo')
  })
})
