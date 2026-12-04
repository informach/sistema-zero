import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { proveCourseEquivalence } from '../../src/domain/journey-unification/course-equivalence'
import {
  CourseEquivalenceConflictError,
  DrizzleCourseEquivalenceRepository,
} from '../../src/infrastructure/persistence/drizzle/course-equivalence.repository'
import { courseEquivalences, courses } from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Jornada única (J1) no PostgreSQL real, com a migration oficial 0239: a prova da cópia vira
 * equivalência imutável; repetir não muda nada; prova diferente é recusada sem escrita.
 */
describe.skipIf(!accessRightsDatabaseUrl)(
  'Equivalências da Jornada única no PostgreSQL real',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    let repository: DrizzleCourseEquivalenceRepository
    const now = new Date('2026-12-04T12:00:00.000Z')

    beforeAll(async () => {
      database = await openAccessRightsDatabase()
      repository = new DrizzleCourseEquivalenceRepository(database.connection.db)
    }, 120_000)
    afterAll(async () => {
      await database?.close()
    }, 30_000)

    async function pair() {
      const kidsId = randomUUID()
      const adultId = randomUUID()
      const sourceLesson = randomUUID()
      const copyLesson = randomUUID()
      await database.connection.db.insert(courses).values([
        {
          id: kidsId,
          slug: `jornada-unica-${kidsId}`,
          title: 'Curso de origem da Jornada',
          audience: 'kids',
          status: 'published',
          createdAt: now,
          updatedAt: now,
        },
        {
          id: adultId,
          slug: `jornada-unica-${kidsId}-adulto`,
          title: 'Cópia adulta antiga',
          audience: 'adult',
          status: 'published',
          metadata: {
            contentMirror: {
              version: 1,
              sourceCourseId: kidsId,
              modules: {},
              lessons: { [sourceLesson]: copyLesson },
              blocks: {},
              sections: {},
              attachments: {},
            },
          },
          createdAt: now,
          updatedAt: now,
        },
      ])
      const found = await repository.findCourses([kidsId, adultId])
      return { kidsId, adultId, sourceLesson, copyLesson, found }
    }

    test('a prova da cópia é gravada uma vez e repetir não muda nada', async () => {
      const { kidsId, adultId, sourceLesson, copyLesson, found } = await pair()
      const result = proveCourseEquivalence({
        legacy: found.get(adultId)!,
        canonical: found.get(kidsId)!,
        legacyLessonIds: [copyLesson],
      })
      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(await repository.record(result.proof, 'jornada-unica-teste')).toBe('recorded')
      expect(await repository.record(result.proof, 'jornada-unica-teste')).toBe('unchanged')
      const rows = (await repository.listEquivalences()).filter(
        (row) => row.legacyCourseId === adultId,
      )
      expect(rows).toHaveLength(1)
      expect(rows[0]?.canonicalCourseId).toBe(kidsId)
      expect(
        (rows[0]?.proof as { maps: { lessons: Record<string, string> } }).maps.lessons,
      ).toEqual({
        [copyLesson]: sourceLesson,
      })
    })

    test('prova diferente para a mesma cópia é recusada sem alterar a gravada', async () => {
      const { kidsId, adultId, copyLesson, found } = await pair()
      const first = proveCourseEquivalence({
        legacy: found.get(adultId)!,
        canonical: found.get(kidsId)!,
        legacyLessonIds: [copyLesson],
      })
      const changed = proveCourseEquivalence({
        legacy: found.get(adultId)!,
        canonical: found.get(kidsId)!,
        legacyLessonIds: [copyLesson, randomUUID()],
      })
      if (!first.ok || !changed.ok) throw new Error('prova esperada')
      await repository.record(first.proof, 'jornada-unica-teste')
      const error = await repository.record(changed.proof, 'jornada-unica-teste').then(
        () => null,
        (reason: unknown) => reason,
      )
      expect(error).toBeInstanceOf(CourseEquivalenceConflictError)
      const [row] = await database.connection.db
        .select({ proof: courseEquivalences.proof })
        .from(courseEquivalences)
        .where(eq(courseEquivalences.legacyCourseId, adultId))
      expect((row?.proof as { unmappedLegacyLessonIds: string[] }).unmappedLegacyLessonIds).toEqual(
        [],
      )
    })

    test('o banco recusa equivalência de um curso com ele mesmo', async () => {
      const { kidsId } = await pair()
      const error = await database.connection.db
        .insert(courseEquivalences)
        .values({
          legacyCourseId: kidsId,
          canonicalCourseId: kidsId,
          source: 'content_mirror',
          proof: {},
          proofHash: 'a'.repeat(64),
          recordedBy: 'teste',
        })
        .then(
          () => null,
          (reason: unknown) => reason,
        )
      expect(error).not.toBeNull()
    })
  },
)
