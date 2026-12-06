import type { CourseRepository } from '../../src/domain/ports/course-repository.port'
import type { LessonObjectiveReferenceReader } from '../../src/domain/ports/lesson-objective-reference-reader.port'

/** Mirrors the private boundary; the PostgreSQL suite separately verifies driver projection. */
export class InMemoryLessonObjectiveReferenceReader implements LessonObjectiveReferenceReader {
  constructor(private readonly courses: Pick<CourseRepository, 'findLessonWithContent'>) {}
  async read(input: Parameters<LessonObjectiveReferenceReader['read']>[0]) {
    const lesson = await this.courses.findLessonWithContent(input.lessonId, {
      includePrivateStudioAuthoring: true,
      includeAttachments: false,
    })
    const block = lesson?.blocks.find((value) => value.id === input.blockId)
    if (block?.content.kind !== 'studio' || block.contentRevision !== input.contentRevision)
      return null
    return { registry: block.content.projectExamples }
  }
}
