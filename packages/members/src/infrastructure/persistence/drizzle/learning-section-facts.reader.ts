import { type CohortCourseSource, cohortCourseSource } from '@sistemazero/core/course/modality'
import { ForbiddenError } from '@sistemazero/core/http'
import { playbackLessonStructure } from '@sistemazero/core/learning'
import type {
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { isCourseAccessible, type LessonWithContent } from '../../../domain/course/course'
import { CourseNotFoundError, LessonNotFoundError } from '../../../domain/course/course.errors'
import type { CreationDraftState } from '../../../domain/creations/creation'
import { needsFamilyInterests } from '../../../domain/learning/family-interest-map'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { courseInLearningSpace } from '../../../domain/learning/learning-space'
import { sectionDraftWorkspaces } from '../../../domain/learning/section-progress-calculation'
import type {
  LearningSectionFacts,
  LearningSectionFactsReader,
} from '../../../domain/ports/learning-section-facts-reader.port'
import { learningCertificateRecord, readCertificateFact } from './certificate-store'
import { readCreationDraftStateRows } from './creation-draft-state-store'
import { subjectCreationReadSelection } from './creation-source-gate'
import type { Database } from './db'
import {
  readConhecaTemasFeitos,
  readFamilyInterests,
  readLearningProgress,
} from './learning-activity-store'
import { assertLearningFactProvenance } from './learning-fact-provenance'
import { readLearningLessonSubject } from './learning-lesson-subject'
import { withLearningStorageRead } from './learning-storage-context'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
import { readLessonCompletion, readLessonVideoPosition } from './lesson-state-store'
import { readLessonStructure } from './lesson-structure'
import { readLiveMediatedSections } from './live-mediation-store'
import { readQuizSummaries } from './quiz-attempt-store'
import { courses, activeLessonBlocks as lessonBlocks, lessons } from './schema'
import { readSectionProgress } from './section-progress-store'
import { readSubmissionStates } from './studio-submission-store'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** O chamador já qualificou a autoridade e mantém a mesma transação de leitura. */
/**
 * Partes sem ordem: no curso ao vivo, sempre; no gravado marcado para turma, quando a aula foi dada
 * num encontro (há parte aberta pela professora com a criança na sala), porque o plano do encontro
 * escolhe e ordena as partes. Fora disso, a ordem das partes vale como sempre.
 */
export function cohortSectionsFreeOrder(
  source: CohortCourseSource | null,
  mediatedSectionIds: ReadonlySet<string> | undefined,
): boolean {
  return source === 'live' || (source === 'recorded' && (mediatedSectionIds?.size ?? 0) > 0)
}

export async function readQualifiedLearningSectionFacts(
  tx: Transaction,
  identity: LearningStorageIdentity,
  lesson: LessonWithContent,
  options: { historicalReport?: boolean } = {},
): Promise<LearningSectionFacts> {
  const binding = await readLearningLessonSubject(tx, identity, lesson.id)
  const [course] = await tx
    .select({
      id: courses.id,
      audience: courses.audience,
      learner: courses.learner,
      origin: courses.origin,
      modality: courses.modality,
      status: courses.status,
      // "Pode ser usado em turma ao vivo" (curso gravado marcado, `cohortCourseSource`).
      metadata: courses.metadata,
    })
    .from(lessons)
    .innerJoin(courses, eq(courses.id, lessons.courseId))
    .where(eq(lessons.id, lesson.id))
    .limit(1)
  if (!course) throw new LessonNotFoundError()
  if (!(options.historicalReport && binding) && !courseInLearningSpace(course, identity.kind))
    throw new ForbiddenError('Esta aula não pertence a este espaço de aprendizagem.')
  await assertLearningFactProvenance(tx, identity, [lesson.id])
  const owner = learningSubjectCoordinates(identity),
    metadata = { identity, course }
  if (!options.historicalReport && !isCourseAccessible(metadata.course.status))
    throw new CourseNotFoundError()
  const [current] = await tx
    .select({ published: lessons.isPublished, archived: lessons.archivedAt })
    .from(lessons)
    .where(eq(lessons.id, lesson.id))
  if (!current || (!options.historicalReport && (!current.published || current.archived)))
    throw new LessonNotFoundError()
  if (metadata.course.id !== lesson.courseId) throw new LearningConflictError()
  const blocks = await tx
    .select({
      id: lessonBlocks.id,
      revision: lessonBlocks.contentRevision,
      kind: lessonBlocks.kind,
      sortOrder: lessonBlocks.sortOrder,
    })
    .from(lessonBlocks)
    .where(eq(lessonBlocks.lessonId, lesson.id))
  const expected = new Map(lesson.blocks.map((block) => [block.id, block]))
  if (
    expected.size !== lesson.blocks.length ||
    blocks.length !== expected.size ||
    blocks.some((block) => {
      const previous = expected.get(block.id)
      return (
        !previous ||
        previous.contentRevision !== block.revision ||
        previous.kind !== block.kind ||
        previous.sortOrder !== block.sortOrder
      )
    })
  )
    throw new LearningConflictError()
  const storedStructure = await readLessonStructure(tx, lesson.id)
  const structure = playbackLessonStructure(lesson, storedStructure)
  const [completedAt, records, learning, quizzes, submissions, positionSeconds] = await Promise.all(
    [
      readLessonCompletion(tx, owner, lesson.id),
      readSectionProgress(tx, owner, lesson.id),
      readLearningProgress(tx, owner, lesson.id),
      readQuizSummaries(tx, owner, { kind: 'lesson', lessonId: lesson.id }),
      readSubmissionStates(tx, owner, { kind: 'lesson', lessonId: lesson.id }),
      readLessonVideoPosition(tx, owner, lesson.id),
    ],
  )
  const familyInterests =
    !options.historicalReport && needsFamilyInterests(owner, lesson)
      ? await readFamilyInterests(tx, owner, course.id)
      : undefined
  const conhecaFeitos = lesson.blocks.some((block) => block.kind === 'conheca')
    ? await readConhecaTemasFeitos(tx, owner)
    : []
  const certificate = lesson.blocks.some((block) => block.kind === 'certificate')
    ? await readCertificateFact(tx, owner.userId, metadata.course.id, metadata.identity)
    : null
  if (certificate) learningCertificateRecord(certificate, metadata.identity)
  const drafts = new Map<string, CreationDraftState>()
  if (!completedAt) {
    // Virada, lote V5: o "envio em dia" lê os rascunhos da aula do armazenamento da fonte (o V1
    // em `legacy` e `frozen`, como hoje; o canônico em `canonical`, para a família e o adulto).
    // Lote V6 (decisão): o perfil da escola lê os rascunhos canônicos dele (o "envio em dia").
    const selection = await subjectCreationReadSelection(tx, metadata.identity, undefined, {
      schoolProfile: 'canonical',
    })
    const workspaces = [...sectionDraftWorkspaces(structure, lesson, records).values()]
    for (const [kind, tool] of [
      ['studio', 'lesson-studio'],
      ['pinta', 'lesson-pinta'],
      ['molda', 'lesson-molda'],
      ['pensa', 'lesson-pensa'],
    ] as const) {
      const ids = workspaces
        .filter((workspace) => workspace.kind === kind)
        .map((workspace) => workspace.blockId)
      const rows = await readCreationDraftStateRows(
        tx,
        owner.userId,
        tool,
        ids,
        learningAudience(metadata.identity.kind),
        selection,
      )
      if (rows.some((row) => row.accountId !== owner.accountId)) throw new LearningConflictError()
      for (const row of rows)
        drafts.set(row.itemId, {
          itemId: row.itemId,
          fingerprint: row.fingerprint,
          syncedAt: row.syncedAt,
        })
    }
  }
  // Curso de turma (ao vivo, ou gravado marcado, 08/12/2026): a parte aberta pela professora com
  // a criança na sala dispensa o vídeo dela. Quiz, construção e objetivos seguem exigidos.
  const cohortSource = cohortCourseSource(metadata.course)
  const mediatedSectionIds =
    cohortSource !== null && !completedAt
      ? await readLiveMediatedSections(tx, owner.userId, lesson.id)
      : undefined
  return {
    publication: {
      courseId: metadata.course.id,
      modality: metadata.course.modality,
      structureRevision: storedStructure?.revision ?? null,
      blocks,
    },
    structure,
    lessonCompleted: completedAt !== null,
    lessonState: { completedAt, positionSeconds },
    records,
    learning,
    quizzes,
    submissions,
    certificateIssued: certificate !== null,
    drafts,
    freeOrder: cohortSectionsFreeOrder(cohortSource, mediatedSectionIds),
    ...(mediatedSectionIds?.size ? { mediatedSectionIds } : {}),
    ...(conhecaFeitos.length ? { conhecaFeitos } : {}),
    ...(familyInterests ? { familyInterests } : {}),
  }
}

/** Snapshot consistente dos fatos necessários ao cálculo da progressão. */
export class DrizzleLearningSectionFactsReader implements LearningSectionFactsReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async read(context: LearningStorageContext, lessonInput: LessonWithContent) {
    const lesson = structuredClone(lessonInput)
    return withLearningStorageRead(this.db, context, this.clock, (tx, identity) =>
      readQualifiedLearningSectionFacts(tx, identity, lesson),
    )
  }
}
