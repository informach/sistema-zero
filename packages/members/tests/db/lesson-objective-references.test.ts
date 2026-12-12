import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  defaultLessonSection,
  readStudioProjectExamples,
  resolveStudioSectionExamples,
} from '@sistemazero/core/learning'
import { eq, sql } from 'drizzle-orm'
import { captureAuthoringPythonObjectiveReferences } from '../../src/application/studio/python-authoring-objective-references'
import { captureLessonPythonObjectiveReferences } from '../../src/application/studio/python-objective-references'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import { DrizzleLessonDraftRepository } from '../../src/infrastructure/persistence/drizzle/lesson-draft.repository'
import { DrizzleLessonObjectiveReferenceReader } from '../../src/infrastructure/persistence/drizzle/lesson-objective-reference.reader'
import {
  courses,
  lessonBlocks,
  lessonDrafts,
  lessons,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { parsePublishedLessonBlock } from '../../src/interfaces/http/lesson-draft.dtos'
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
      expect(mirrored?.registry).toEqual(selected?.registry)
      expect(selected?.referenceRevision).toMatch(/^\d+$/)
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
      const selected = await reader().read(input)
      if (!selected) throw new Error('Missing private revision')
      const pinned = { ...input, referenceRevision: selected.referenceRevision }
      expect(await reader().isCurrent(pinned)).toBe(true)
      const changed = structuredClone(registry)
      changed.examples[solutionId]!.name = 'Privately changed without resetting the learner'
      await db()
        .update(lessonBlocks)
        .set({
          content: sql`jsonb_set(${lessonBlocks.content}, '{projectExamples}', ${JSON.stringify(changed)}::jsonb)`,
        })
        .where(eq(lessonBlocks.id, input.blockId))
      expect(await reader().read(input)).not.toBeNull()
      expect(await reader().isCurrent(pinned)).toBe(false)
      await expect(lease.assertCurrent(new AbortController().signal)).rejects.toThrow()
      await db()
        .update(lessonBlocks)
        .set({ contentRevision: 'c'.repeat(32) })
        .where(eq(lessonBlocks.id, input.blockId))
      expect(await reader().isCurrent(pinned)).toBe(false)
      await expect(lease.assertCurrent(new AbortController().signal)).rejects.toThrow()
      const next = await reader().read({ ...input, contentRevision: 'c'.repeat(32) })
      if (!next) throw new Error('Missing current revision')
      const current = {
        ...input,
        contentRevision: 'c'.repeat(32),
        referenceRevision: next.referenceRevision,
      }
      expect(await reader().isCurrent(current)).toBe(true)
      await db()
        .update(lessonBlocks)
        .set({ archivedAt: new Date() })
        .where(eq(lessonBlocks.id, input.blockId))
      expect(await reader().isCurrent(current)).toBe(false)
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

    async function draftFixture(registry: unknown, sectionId = randomUUID()) {
      const published = await fixture(undefined, false)
      const { project } = await authoringFixture('python', 'pro')
      const scope = {
        lessonId: published.lessonId,
        blockId: published.blockId,
        sectionId,
        draftRevision: randomUUID(),
      }
      const document = {
        title: 'Authoring',
        slug: 'authoring',
        estimatedMinutes: null,
        blocks: [
          {
            id: scope.blockId,
            content: {
              kind: 'studio' as const,
              initialProject: project,
              projectExamples: registry,
            },
          },
        ],
        sections: [
          {
            ...defaultLessonSection(sectionId, 'Section', [scope.blockId]),
            workspaceBlockId: scope.blockId,
          },
        ],
        attachments: [],
        plannedVideos: [],
      }
      await db().insert(lessonDrafts).values({
        lessonId: scope.lessonId,
        revision: scope.draftRevision,
        publishedRevision: 'authoring-test',
        document,
      })
      return { scope, project, document }
    }
    const drafts = () => new DrizzleLessonDraftRepository(db(), parsePublishedLessonBlock)

    test('draft references return only the selected section and retire on revision changes without reading another draft', async () => {
      const sectionId = randomUUID(),
        solutionId = randomUUID(),
        otherId = randomUUID()
      const { project } = await authoringFixture('python', 'pro')
      const registry = {
        version: 1,
        examples: {
          [solutionId]: { ...project, name: 'DRAFT_PRIVATE_SOLUTION' },
          [otherId]: { ...project, name: 'OTHER_DRAFT_MODEL_MUST_NOT_CROSS_DRIVER' },
        },
        sections: {
          [sectionId]: { solutionExampleId: solutionId },
          [randomUUID()]: { solutionExampleId: otherId },
        },
      }
      const { scope } = await draftFixture(registry, sectionId)
      const selected = await drafts().readStudioObjectiveReferences(scope)
      const text = JSON.stringify(selected)
      expect(text).toContain('DRAFT_PRIVATE_SOLUTION')
      expect(text).not.toContain('OTHER_DRAFT_MODEL_MUST_NOT_CROSS_DRIVER')
      const lease = await captureAuthoringPythonObjectiveReferences({
        userId: randomUUID(),
        accountId: randomUUID(),
        scope,
        reader: drafts(),
        signal: new AbortController().signal,
        async assertContext() {},
      })
      expect((await lease.read(new AbortController().signal)).solution?.name).toBe(
        'DRAFT_PRIVATE_SOLUTION',
      )
      for (const wrong of [
        { ...scope, blockId: randomUUID() },
        { ...scope, sectionId: randomUUID() },
        { ...scope, draftRevision: randomUUID() },
        { ...scope, lessonId: randomUUID() },
      ]) {
        expect(await drafts().readStudioObjectiveReferences(wrong)).toBeNull()
        expect(await drafts().isStudioObjectiveReferencesCurrent(wrong)).toBe(false)
      }
      await db()
        .update(lessonDrafts)
        .set({ revision: randomUUID() })
        .where(eq(lessonDrafts.lessonId, scope.lessonId))
      expect(await drafts().isStudioObjectiveReferencesCurrent(scope)).toBe(false)
      await expect(lease.assertCurrent(new AbortController().signal)).rejects.toThrow()
    })

    test('draft invalid and dangling associations remain invalid instead of using published or initial examples', async () => {
      for (const value of [null, { version: 2, examples: {}, sections: {} }]) {
        const { scope } = await draftFixture(value)
        const selected = await drafts().readStudioObjectiveReferences(scope)
        expect(selected).not.toBeNull()
        expect(readStudioProjectExamples(selected?.registry).kind).toBe('invalid')
      }
      const sectionId = randomUUID()
      const { scope } = await draftFixture(
        {
          version: 1,
          examples: {},
          sections: { [sectionId]: { solutionExampleId: randomUUID() } },
        },
        sectionId,
      )
      const selected = await drafts().readStudioObjectiveReferences(scope)
      expect(readStudioProjectExamples(selected?.registry).kind).toBe('invalid')
    })
  },
)
