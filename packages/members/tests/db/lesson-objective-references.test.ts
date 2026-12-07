import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readStudioProjectExamples, resolveStudioSectionExamples } from '@sistemazero/core/learning'
import { eq } from 'drizzle-orm'
import { captureLessonPythonObjectiveReferences } from '../../src/application/studio/python-objective-references'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import { DrizzleLessonObjectiveReferenceReader } from '../../src/infrastructure/persistence/drizzle/lesson-objective-reference.reader'
import {
  courses,
  lessonBlocks,
  lessons,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { InMemoryLessonObjectiveReferenceReader } from '../fakes/lesson-objective-reference-reader'
import { authoringFixture } from '../fakes/studio-authoring-policy'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const snapshot = (name: string, code = '') => ({
  formatVersion: 2 as const,
  name,
  installedExtensions: [],
  files: { 'index.html': '', 'style.css': '', 'script.js': code },
  nullableMetadata: { value: null },
})

describe.skipIf(!accessRightsDatabaseUrl)(
  'private objective references on actual PostgreSQL',
  () => {
    let harness: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    beforeAll(async () => {
      harness = await openAccessRightsDatabase()
    }, 120_000)
    afterAll(async () => {
      await harness?.close()
    }, 30_000)
    const db = () => harness.connection.db
    async function fixture(registry: unknown, include = true) {
      const courseId = randomUUID(),
        moduleId = randomUUID(),
        lessonId = randomUUID(),
        blockId = randomUUID(),
        revision = 'a'.repeat(32),
        now = new Date()
      await db()
        .insert(courses)
        .values({
          id: courseId,
          slug: `private-${courseId}`,
          title: 'Private references',
          status: 'published',
          audience: 'kids',
          createdAt: now,
          updatedAt: now,
        })
      await db().insert(modules).values({
        id: moduleId,
        courseId,
        title: 'Module',
        sortOrder: 0,
        createdAt: now,
        updatedAt: now,
      })
      await db().insert(lessons).values({
        id: lessonId,
        moduleId,
        courseId,
        slug: 'lesson',
        title: 'Lesson',
        sortOrder: 0,
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      })
      await db()
        .insert(lessonBlocks)
        .values({
          id: blockId,
          lessonId,
          kind: 'studio',
          sortOrder: 0,
          contentRevision: revision,
          content: {
            kind: 'studio',
            initialProject: snapshot('Inicial'),
            ...(include ? { projectExamples: registry } : {}),
          },
        })
      return { lessonId, blockId, contentRevision: revision }
    }
    const reader = () => new DrizzleLessonObjectiveReferenceReader(db())
    const parsed = async (input: Parameters<ReturnType<typeof reader>['read']>[0]) => {
      const selected = await reader().read(input)
      if (!selected) throw new Error('Missing expected block revision')
      return readStudioProjectExamples(selected.registry)
    }

    test('returns exactly this section snapshots, preserves nulls and keeps the public projection private', async () => {
      const sectionId = randomUUID(),
        otherSection = randomUUID(),
        entryId = randomUUID(),
        solutionId = randomUUID(),
        otherId = randomUUID()
      const entry = snapshot('Entrada privada'),
        solution = snapshot('Solução privada'),
        other = snapshot('Outro gabarito', 'x'.repeat(20_000))
      const registry = {
        version: 1,
        examples: { [entryId]: entry, [solutionId]: solution, [otherId]: other },
        sections: {
          [sectionId]: { entryExampleId: entryId, solutionExampleId: solutionId },
          [otherSection]: { solutionExampleId: otherId },
        },
      }
      const input = { ...(await fixture(registry)), sectionId }
      const selected = await reader().read(input)
      const mirrored = await new InMemoryLessonObjectiveReferenceReader(
        new DrizzleCourseRepository(db()),
      ).read(input)
      expect(mirrored).toEqual(selected)
      const result = await parsed(input)
      if (result.kind !== 'valid') throw new Error('Invalid selected registry')
      expect(Object.keys(result.value.examples).sort()).toEqual([entryId, solutionId].sort())
      expect(result.value.examples[entryId]).toEqual(entry)
      expect(result.value.examples[solutionId]).toEqual(solution)
      expect(JSON.stringify(selected)).not.toContain('Outro gabarito')
      expect(JSON.stringify(selected).length).toBeLessThan(2_000)
      expect(resolveStudioSectionExamples(result.value, sectionId)).toMatchObject({
        kind: 'resolved',
        entry,
        solution,
      })
      const publicLesson = await new DrizzleCourseRepository(db()).findLessonWithContent(
        input.lessonId,
      )
      expect(JSON.stringify(publicLesson)).not.toContain('Entrada privada')
      expect(JSON.stringify(publicLesson)).not.toContain('Solução privada')
      const [unchanged] = await db()
        .select({ content: lessonBlocks.content })
        .from(lessonBlocks)
        .where(eq(lessonBlocks.id, input.blockId))
      expect(unchanged?.content.kind === 'studio' && unchanged.content.projectExamples).toEqual(
        registry,
      )
    })

    test('revision, block ownership and archival are checked before exposing private references', async () => {
      const input = {
        ...(await fixture({ version: 1, examples: {}, sections: {} })),
        sectionId: randomUUID(),
      }
      expect(await reader().read({ ...input, contentRevision: 'b'.repeat(32) })).toBeNull()
      expect(await reader().read({ ...input, lessonId: randomUUID() })).toBeNull()
      expect(await reader().read({ ...input, blockId: randomUUID() })).toBeNull()
      await db()
        .update(lessonBlocks)
        .set({ archivedAt: new Date() })
        .where(eq(lessonBlocks.id, input.blockId))
      expect(await reader().read(input)).toBeNull()
    })

    test('an absent registry and an intentionally unassociated section remain absent', async () => {
      const sectionId = randomUUID()
      const absent = { ...(await fixture(undefined, false)), sectionId }
      expect((await parsed(absent)).kind).toBe('absent')
      const empty = { ...(await fixture({ version: 1, examples: {}, sections: {} })), sectionId }
      const result = await parsed(empty)
      if (result.kind !== 'valid') throw new Error('Expected an empty valid selection')
      expect(resolveStudioSectionExamples(result.value, sectionId).kind).toBe('absent')
    })

    test('Python models remain private and a scalar revision fence retires the prepared lease', async () => {
      const sectionId = randomUUID(),
        entryId = randomUUID(),
        solutionId = randomUUID()
      const { project } = await authoringFixture('python', 'pro')
      if (project.programmingLanguage !== 'python' || project.kind !== 'pro')
        throw new Error('Expected Python model')
      project.name = 'PRIVATE PYTHON SOLUTION'
      project.python.entrypoint = 'main.py'
      project.tree = {
        'main.py': { kind: 'file', content: 'private_model_only = True\n' },
        'requirements.txt': { kind: 'file', content: '' },
      }
      const registry = {
        version: 1,
        examples: {
          [entryId]: { ...project, name: 'Private Python entry' },
          [solutionId]: project,
        },
        sections: { [sectionId]: { entryExampleId: entryId, solutionExampleId: solutionId } },
      }
      const input = { ...(await fixture(registry)), sectionId }
      const lease = await captureLessonPythonObjectiveReferences({
        userId: randomUUID(),
        accountId: randomUUID(),
        ...input,
        structureRevision: 'd'.repeat(32),
        reader: reader(),
        signal: new AbortController().signal,
        async assertContext() {},
      })
      const models = await lease.read(new AbortController().signal)
      expect(models.solution?.name).toBe('PRIVATE PYTHON SOLUTION')
      const visible = await new DrizzleCourseRepository(db()).findLessonWithContent(input.lessonId)
      expect(JSON.stringify(visible)).not.toContain('PRIVATE PYTHON SOLUTION')
      expect(JSON.stringify(visible)).not.toContain('private_model_only')
      expect(await reader().isCurrent(input)).toBe(true)
      await db()
        .update(lessonBlocks)
        .set({ contentRevision: 'c'.repeat(32) })
        .where(eq(lessonBlocks.id, input.blockId))
      expect(await reader().isCurrent(input)).toBe(false)
      await expect(lease.assertCurrent(new AbortController().signal)).rejects.toThrow()
      expect(await reader().isCurrent({ ...input, contentRevision: 'c'.repeat(32) })).toBe(true)
      await db()
        .update(lessonBlocks)
        .set({ archivedAt: new Date() })
        .where(eq(lessonBlocks.id, input.blockId))
      expect(await reader().isCurrent({ ...input, contentRevision: 'c'.repeat(32) })).toBe(false)
    })

    test('invalid headers, versions, associations and dangling references never become absence', async () => {
      const sectionId = randomUUID(),
        exampleId = randomUUID()
      const invalid: unknown[] = [
        null,
        [],
        'bad',
        { version: 1, examples: {} },
        { version: 2, examples: {}, sections: {} },
        { version: 1, examples: {}, sections: {}, extra: true },
        { version: 1, examples: {}, sections: { [sectionId]: null } },
        { version: 1, examples: {}, sections: { [sectionId]: { solutionExampleId: exampleId } } },
      ]
      for (const registry of invalid) {
        const input = { ...(await fixture(registry)), sectionId }
        expect((await parsed(input)).kind).toBe('invalid')
      }
    })
  },
)
