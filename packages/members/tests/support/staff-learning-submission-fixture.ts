import { randomUUID } from 'node:crypto'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import {
  canonicalLearnerProfiles,
  courses,
  learningLessonSubjects,
  lessonBlocks,
  lessons,
  modules,
  studioSubmissions,
} from '../../src/infrastructure/persistence/drizzle/schema'

/** SQL identity/content facts only; never a publication, curriculum, license or Auth authority proof. */
export async function seedStaffLearningSubmission(
  db: Database,
  clock: () => Date,
  sharedUuid = false,
) {
  const creator = randomUUID(),
    profileId = sharedUuid ? creator : randomUUID(),
    courseId = randomUUID(),
    moduleId = randomUUID(),
    lessonId = randomUUID(),
    blockId = randomUUID(),
    submissionId = randomUUID()
  await db
    .insert(canonicalLearnerProfiles)
    .values({ profileId, creatorAccountSnapshotId: creator, createdAt: clock() })
  await db.insert(courses).values({
    id: courseId,
    slug: courseId,
    title: 'Curso',
    audience: 'kids',
    status: 'published',
    createdAt: clock(),
    updatedAt: clock(),
  })
  await db
    .insert(modules)
    .values({ id: moduleId, courseId, title: 'Unidade', createdAt: clock(), updatedAt: clock() })
  await db.insert(lessons).values({
    id: lessonId,
    moduleId,
    courseId,
    slug: 'fase',
    title: 'Fase',
    createdAt: clock(),
    updatedAt: clock(),
  })
  await db.insert(lessonBlocks).values({
    id: blockId,
    lessonId,
    kind: 'studio',
    content: { kind: 'studio', initialProject: {} },
  })
  await db.insert(learningLessonSubjects).values({
    subjectKind: 'learner_profile',
    subjectId: profileId,
    creatorAccountSnapshotId: creator,
    lessonId,
    createdAt: clock(),
  })
  await db.insert(studioSubmissions).values({
    id: submissionId,
    userId: profileId,
    subjectKind: 'learner_profile',
    accountId: creator,
    courseId,
    lessonId,
    blockId,
    project: { name: 'Atual' },
    submittedAt: clock(),
    message: null,
    contentFingerprint: 'fixture-fingerprint',
  })
  return {
    profileId,
    creator,
    courseId,
    lessonId,
    blockId,
    submissionId,
    metadata: { courseId, lessonId, title: 'Fase' },
  }
}
