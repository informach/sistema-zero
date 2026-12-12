import { createHash } from 'node:crypto'
import type { CourseRepository } from '../../src/domain/ports/course-repository.port'
import type { LessonObjectiveReferenceReader } from '../../src/domain/ports/lesson-objective-reference-reader.port'

export function projectPrivateSectionExamples(registry: unknown, sectionId: string) {
  const record = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value)
  if (!record(registry) || !record(registry.examples) || !record(registry.sections))
    return { registry }
  const associated = Object.hasOwn(registry.sections, sectionId)
  const binding = registry.sections[sectionId]
  const examples: Record<string, unknown> = {}
  if (record(binding))
    for (const role of ['entryExampleId', 'solutionExampleId']) {
      const id = binding[role]
      if (typeof id === 'string') examples[id] = registry.examples[id] ?? null
    }
  return {
    registry: {
      ...registry,
      examples,
      sections: associated ? { [sectionId]: binding } : {},
    },
  }
}

/** Mirrors the private boundary; the PostgreSQL suite separately verifies driver projection. */
export class InMemoryLessonObjectiveReferenceReader implements LessonObjectiveReferenceReader {
  constructor(private readonly courses: Pick<CourseRepository, 'findLessonWithContent'>) {}
  async isCurrent(input: Parameters<LessonObjectiveReferenceReader['isCurrent']>[0]) {
    const lesson = await this.courses.findLessonWithContent(input.lessonId, {
      includeAttachments: false,
      includePrivateStudioAuthoring: true,
    })
    const block = lesson?.blocks.find((value) => value.id === input.blockId)
    return (
      block?.content.kind === 'studio' &&
      block.contentRevision === input.contentRevision &&
      createHash('sha256').update(JSON.stringify(block.content)).digest('hex') ===
        input.referenceRevision
    )
  }
  async read(input: Parameters<LessonObjectiveReferenceReader['read']>[0]) {
    const lesson = await this.courses.findLessonWithContent(input.lessonId, {
      includePrivateStudioAuthoring: true,
      includeAttachments: false,
    })
    const block = lesson?.blocks.find((value) => value.id === input.blockId)
    if (block?.content.kind !== 'studio' || block.contentRevision !== input.contentRevision)
      return null
    const registry = block.content.projectExamples
    return {
      ...projectPrivateSectionExamples(registry, input.sectionId),
      referenceRevision: createHash('sha256').update(JSON.stringify(block.content)).digest('hex'),
    }
  }
}
