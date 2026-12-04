import type { SectionProgressRecord } from '@sistemazero/core/learning'
import { and, eq, sql } from 'drizzle-orm'
import { LessonNotFoundError } from '../../../domain/course/course.errors'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { SaveLearningSectionProgress } from '../../../domain/ports/learning-section-progress-repository.port'
import type { Database } from './db'
import type { LessonFactOwner } from './learning-subject-coordinates'
import { upsertLessonFact } from './lesson-fact-key-transition'
import {
  activeLessonBlocks as lessonBlocks,
  lessonEvidence,
  lessonSectionProgress,
  lessonStructures,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type Coordinates = {
  userId: string
  accountId: string
  subjectKind: LessonFactOwner['subjectKind']
}

/** SQL primitives only: callers supply lifecycle and subject transaction; writes also hold the lesson advisory. */
export async function readSectionProgress(
  db: Pick<Database, 'select'>,
  owner: Coordinates,
  lessonId: string,
): Promise<SectionProgressRecord[]> {
  const rows = await db
    .select()
    .from(lessonSectionProgress)
    .where(
      and(
        eq(lessonSectionProgress.subjectKind, owner.subjectKind),
        eq(lessonSectionProgress.userId, owner.userId),
        eq(lessonSectionProgress.accountId, owner.accountId),
        eq(lessonSectionProgress.lessonId, lessonId),
      ),
    )
  return rows.map((r) => ({
    sectionId: r.sectionId,
    revision: r.revision,
    completedAt: r.completedAt?.toISOString() ?? null,
    projectPassed: r.projectPassed,
    objectiveResults: r.objectiveResults ?? null,
  }))
}
export async function writeSectionProgress(
  tx: Transaction,
  owner: Coordinates,
  input: SaveLearningSectionProgress,
) {
  const { lessonId, structureRevision, records, blockRevisions, evidence } = input
  const [structure] = await tx
    .select()
    .from(lessonStructures)
    .where(eq(lessonStructures.lessonId, lessonId))
  if (
    !structure ||
    structure.revision !== structureRevision ||
    records.some((r) => !structure.sections.some((s) => s.id === r.sectionId))
  )
    throw new LearningConflictError()
  for (const b of blockRevisions) await assertLearningBlockRevision(tx, lessonId, b.id, b.revision)
  if (evidence)
    await tx
      .insert(lessonEvidence)
      .values({ ...evidence, ...owner, lessonId, createdAt: new Date(evidence.createdAt) })
  for (const r of records) {
    await upsertLessonFact(tx, (fact) =>
      fact
        .insert(lessonSectionProgress)
        .values({
          ...owner,
          lessonId,
          sectionId: r.sectionId,
          revision: r.revision,
          projectPassed: r.projectPassed,
          completedAt: r.completedAt ? new Date(r.completedAt) : null,
          objectiveResults: r.objectiveResults ?? null,
        })
        .onConflictDoUpdate({
          target: [
            lessonSectionProgress.subjectKind,
            lessonSectionProgress.userId,
            lessonSectionProgress.lessonId,
            lessonSectionProgress.sectionId,
          ],
          set: {
            revision: r.revision,
            completedAt: r.completedAt ? new Date(r.completedAt) : null,
            projectPassed: sql`case when ${lessonSectionProgress.revision} = ${r.revision} then ${lessonSectionProgress.projectPassed} or ${r.projectPassed} else ${r.projectPassed} end`,
            // Só a verificação escreve o último resultado; quem só conclui a parte o mantém
            // (na mesma revisão). Revisão nova: o resultado guardado era de outra regra.
            objectiveResults:
              r.objectiveResults === null
                ? sql`null`
                : r.objectiveResults !== undefined
                  ? sql`${JSON.stringify(r.objectiveResults)}::jsonb`
                  : sql`case when ${lessonSectionProgress.revision} = ${r.revision} then ${lessonSectionProgress.objectiveResults} else null end`,
          },
          setWhere: and(
            eq(lessonSectionProgress.accountId, owner.accountId),
            sql`${lessonSectionProgress.completedAt} is null`,
          ),
        }),
    )
    // A memória da lista segue a criança DEPOIS de a parte fechar: ela continua verificando
    // (um extra, por exemplo), e a parte concluída nunca é reaberta por isto. Só na mesma
    // revisão, que é a da regra que gerou o resultado.
    if (r.objectiveResults !== undefined)
      await tx
        .update(lessonSectionProgress)
        .set({ objectiveResults: r.objectiveResults })
        .where(
          and(
            eq(lessonSectionProgress.subjectKind, owner.subjectKind),
            eq(lessonSectionProgress.userId, owner.userId),
            eq(lessonSectionProgress.accountId, owner.accountId),
            eq(lessonSectionProgress.lessonId, lessonId),
            eq(lessonSectionProgress.sectionId, r.sectionId),
            eq(lessonSectionProgress.revision, r.revision),
            sql`${lessonSectionProgress.completedAt} is not null`,
          ),
        )
  }
}
export async function assertLearningBlockRevision(
  tx: Transaction,
  lessonId: string,
  blockId: string,
  revision: string,
) {
  const [block] = await tx
    .select({ revision: lessonBlocks.contentRevision })
    .from(lessonBlocks)
    .where(and(eq(lessonBlocks.id, blockId), eq(lessonBlocks.lessonId, lessonId)))
    .for('share')
  if (!block) throw new LessonNotFoundError()
  if (block.revision !== revision) throw new LearningConflictError()
}
