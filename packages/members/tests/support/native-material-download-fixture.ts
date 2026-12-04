import { createHash, randomUUID } from 'node:crypto'
import { defaultLessonSection } from '@sistemazero/core/learning'
import type {
  LearningOwnReadReceipt,
  LearningStorageContext,
} from '@sistemazero/core/learning-identity'
import { LearnerContentDownloadService } from '../../src/application/learning/learner-content-download.service'
import type { LearningCourseRequest } from '../../src/application/learning/learning-course-authorization'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import type { LearningSectionFacts } from '../../src/domain/ports/learning-section-facts-reader.port'
import { InMemoryCourseRepository } from '../fakes/in-memory'
import { InMemoryLearningRepository } from '../fakes/learning-in-memory'
import { InMemoryLearningActivityRepository } from '../fakes/native-learning-in-memory'
import { seedSampleCourse } from '../helpers'

/** Real application + native memory repository. Auth/course permission/section facts are explicit
 * synthetic sources; the SQL health test separately exercises persisted facts and bindings. */
export async function nativeMaterialDownloadFixture() {
  const courses = new InMemoryCourseRepository(),
    seeded = seedSampleCourse(courses),
    course = await courses.findCourseById(seeded.courseId),
    lesson = await courses.findLessonWithContent(seeded.lessonIds[0])
  if (!course || !lesson) throw new Error('Missing fixture course')
  const attachment = lesson.attachments[0]
  if (!attachment) throw new Error('Missing fixture attachment')
  const blockId = randomUUID(),
    requiredItem = randomUUID(),
    optionalItem = randomUUID(),
    revision = 'a'.repeat(32),
    accountId = randomUUID(),
    sessionId = randomUUID(),
    base = Date.parse('2026-06-02T12:00:00.000Z')
  let now = base
  lesson.blocks = [
    {
      id: blockId,
      lessonId: lesson.id,
      kind: 'materials',
      contentRevision: revision,
      sortOrder: 0,
      content: {
        kind: 'materials',
        items: [
          { id: requiredItem, kind: 'file', attachmentId: attachment.id, label: 'Required' },
          { id: optionalItem, kind: 'file', attachmentId: attachment.id, label: 'Optional' },
        ],
      },
    },
  ]
  const section = defaultLessonSection(lesson.id, lesson.title, [blockId])
  section.completion = {
    version: 1,
    blockIds: [blockId],
    materialItems: [{ blockId, itemIds: [requiredItem] }],
  }
  const facts: LearningSectionFacts = {
    structure: { revision: randomUUID(), legacyLayout: false, sections: [section] },
    lessonCompleted: false,
    records: [],
    learning: { sectionId: null, blocks: [] },
    quizzes: new Map(),
    submissions: new Map(),
    certificateIssued: false,
    drafts: new Map(),
    freeOrder: false,
    lessonState: { completedAt: null, positionSeconds: null },
    publication: {
      courseId: course.id,
      modality: 'recorded',
      structureRevision: null,
      blocks: [{ id: blockId, revision, kind: 'materials', sortOrder: 0 }],
    },
  }
  const window = {
      checkedAt: new Date(base).toISOString(),
      validUntil: new Date(base + 1500).toISOString(),
    },
    context: LearningStorageContext = { kind: 'adult_account', accountId, executionWindow: window },
    jwtExpiresAt = new Date(base + 3600000).toISOString(),
    receipt: LearningOwnReadReceipt = {
      authority: {
        actor: { userId: accountId, sessionId },
        subject: { kind: 'adult_account', accountId },
        sessionKind: 'regular',
        jwtExpiresAt,
      },
      ...window,
    },
    request: LearningCourseRequest = {
      actor: {
        userId: accountId,
        accountId,
        regularSessionId: sessionId,
        sessionExpiresAt: jwtExpiresAt,
        privileged: false,
      },
      storage: { resolve: async () => context },
    },
    memory = new InMemoryLearningRepository(),
    native = new InMemoryLearningActivityRepository(memory),
    writes: Array<{ context: LearningStorageContext; itemId: string }> = []
  const service = new LearnerContentDownloadService({
    clock: () => new Date(now),
    courses: { findLessonWithContent: async () => lesson },
    authorization: {
      course: async (input) => ({
        mode: 'study',
        context: await input.storage.resolve(),
        course,
        commerceAccessSource: null,
        liveLessonIds: null,
        readReceipt: receipt,
        period: null,
        window,
        access: { accessType: 'lifetime', expiresAt: null },
        assertCurrent: () => {
          if (now < base || now >= Date.parse(window.validUntil))
            throw new LearningIdentityUnavailableError()
          return now
        },
      }),
    },
    progress: {
      read: async () => ({
        course,
        modules: [],
        completedLessonIds: [],
        totalLessons: 0,
        completedLessons: 0,
        lastCompletedAt: null,
        lastAccess: null,
      }),
    },
    sections: { assertBlock: async () => ({ facts, sectionProgress: undefined }) },
    activities: {
      download: async (actual, input, publication) => {
        writes.push({ context: actual, itemId: input.itemId })
        return native.download(actual, input, publication)
      },
    },
  })
  const command = {
    courseSlug: course.slug,
    lessonId: lesson.id,
    attachmentId: attachment.id,
    blockId,
    itemId: requiredItem,
    expectedRevision: revision,
    expectedStorageRefHash: createHash('sha256').update(attachment.url).digest('hex'),
    readReceipt: receipt,
  }
  return {
    service,
    request,
    command,
    optionalItem,
    writes,
    memory,
    accountId,
    sessionId,
    jwtExpiresAt,
    setNow: (value: number) => {
      now = value
    },
    base,
  }
}
