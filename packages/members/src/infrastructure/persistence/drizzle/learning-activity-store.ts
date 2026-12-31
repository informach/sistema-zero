import type { LearningAttemptView, LearningBlockProgress } from '@sistemazero/core/learning'
import {
  isConhecaTema,
  isLegacyLessonLayout,
  legacyLessonSections,
  mergeVideoWatchAnswers,
} from '@sistemazero/core/learning'
import { and, asc, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm'
import { LessonNotFoundError } from '../../../domain/course/course.errors'
import {
  confirmedFamilyInterests,
  confirmedFamilyPlan,
  familyMapCourse,
  familyMapLesson,
} from '../../../domain/learning/family-interest-map'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type {
  RecordLearningMaterialDownload,
  SaveLearningActivityProgress,
} from '../../../domain/ports/learning-activity-repository.port'
import { creatorAccountMatches } from './creator-account-matches'
import type { Database } from './db'
import type { assertLearningLessonPublication } from './learning-lesson-context'
import { readLessonStructure } from './lesson-structure'
import {
  courses,
  learningAttempts,
  lessonBlockProgress,
  activeLessonBlocks as lessonBlocks,
  lessonNavigation,
  lessons,
} from './schema'
import { assertLearningBlockRevision } from './section-progress-store'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type Coordinates = {
  userId: string
  accountId: string | null
  subjectKind: 'learner_profile' | 'adult_account'
}
const owned = (owner: Coordinates) =>
  and(
    eq(lessonBlockProgress.subjectKind, owner.subjectKind),
    eq(lessonBlockProgress.userId, owner.userId),
    creatorAccountMatches(lessonBlockProgress.accountId, owner.accountId),
  )
function progressView(row: typeof lessonBlockProgress.$inferSelect): LearningBlockProgress {
  return {
    blockId: row.blockId,
    revision: row.revision,
    positionSeconds: row.positionSeconds,
    answers: row.answers,
    hintsUsed: row.hintsUsed,
    attemptsCount: row.attemptsCount,
    result: row.result,
    updatedAt: row.updatedAt.toISOString(),
  }
}
export function attemptView(row: typeof learningAttempts.$inferSelect): LearningAttemptView {
  return {
    id: row.id,
    blockId: row.blockId,
    revision: row.revision,
    answers: row.answers,
    hintsUsed: row.hintsUsed,
    result: row.result,
    createdAt: row.createdAt.toISOString(),
  }
}

export async function readLearningProgress(
  db: Pick<Database, 'select'>,
  owner: Coordinates,
  lessonId: string,
) {
  const [navigation, blocks] = await Promise.all([
    db
      .select()
      .from(lessonNavigation)
      .where(
        and(
          eq(lessonNavigation.subjectKind, owner.subjectKind),
          eq(lessonNavigation.userId, owner.userId),
          creatorAccountMatches(lessonNavigation.accountId, owner.accountId),
          eq(lessonNavigation.lessonId, lessonId),
        ),
      )
      .limit(1),
    db
      .select()
      .from(lessonBlockProgress)
      .where(and(owned(owner), eq(lessonBlockProgress.lessonId, lessonId))),
  ])
  return { sectionId: navigation[0]?.sectionId ?? null, blocks: blocks.map(progressView) }
}
/**
 * Os temas do Conheça a aula que este dono já fez, em qualquer aula. A marca gravada é o próprio
 * tema (`answers.conheca`), conferido contra o bloco na gravação (`prepareLearningProgress`).
 */
export async function readConhecaTemasFeitos(
  db: Pick<Database, 'selectDistinct'>,
  owner: Coordinates,
): Promise<string[]> {
  const rows = await db
    .selectDistinct({ tema: sql<string | null>`${lessonBlockProgress.answers}->>'conheca'` })
    .from(lessonBlockProgress)
    .where(and(owned(owner), sql`${lessonBlockProgress.answers}->>'conheca' is not null`))
  return rows.flatMap((row) => (isConhecaTema(row.tema) ? [row.tema] : []))
}
export async function readFamilyInterests(
  db: Pick<Database, 'select'>,
  owner: Coordinates,
  courseId: string,
) {
  if (owner.subjectKind !== 'adult_account' || owner.accountId !== owner.userId) return
  const title = sql<string>`${lessonBlocks.content}->>'title'`
  const rows = await db
    .select({ answers: lessonBlockProgress.answers, title })
    .from(lessonBlockProgress)
    .innerJoin(lessons, eq(lessons.id, lessonBlockProgress.lessonId))
    .innerJoin(courses, eq(courses.id, lessons.courseId))
    .innerJoin(
      lessonBlocks,
      and(
        eq(lessonBlocks.id, lessonBlockProgress.blockId),
        eq(lessonBlocks.lessonId, lessons.id),
        eq(lessonBlocks.contentRevision, lessonBlockProgress.revision),
      ),
    )
    .where(
      and(
        owned(owner),
        eq(courses.id, courseId),
        eq(courses.slug, familyMapCourse),
        eq(lessons.isPublished, true),
        isNull(lessons.archivedAt),
        eq(lessonBlocks.kind, 'interactive'),
        or(
          and(eq(lessons.slug, familyMapLesson), sql`${title} = 'Mapa de interesses do meu filho'`),
          and(
            inArray(
              lessons.slug,
              Array.from({ length: 10 }, (_, index) => `${familyMapCourse}-aula-${index + 1}`),
            ),
            sql`${title} = 'Plano Telas Aliadas'`,
            sql`${lessonBlocks.content}->'activity'->>'html' like '%<main data-plano-telas="1"%'`,
          ),
        ),
      ),
    )
    .orderBy(desc(lessonBlockProgress.updatedAt), desc(lessonBlockProgress.blockId))
    .limit(11)
  const mapRow = rows.find((r) => r.title === 'Mapa de interesses do meu filho')
  const map = mapRow && confirmedFamilyInterests(mapRow.answers)
  const latest = rows.find((r) => r.title === 'Plano Telas Aliadas')
  const plan = latest && confirmedFamilyPlan(latest.answers)
  if (!plan) return map
  return { ...(map ?? { topics: [], uses: 0 }), plan }
}

export async function writeLearningNavigation(
  tx: Transaction,
  owner: Coordinates,
  lessonId: string,
  sectionId: string,
  opening: boolean,
  at: Date,
  validated?: Awaited<ReturnType<typeof assertLearningLessonPublication>>,
) {
  const structure = validated ? validated.structure : await readLessonStructure(tx, lessonId)
  let sections = structure?.sections
  if (isLegacyLessonLayout(lessonId, sections)) {
    const blocks = validated
      ? [...validated.blocks].sort((a, b) => a.sortOrder - b.sortOrder)
      : await tx
          .select({ id: lessonBlocks.id, kind: lessonBlocks.kind })
          .from(lessonBlocks)
          .where(eq(lessonBlocks.lessonId, lessonId))
          .orderBy(asc(lessonBlocks.sortOrder))
    sections = legacyLessonSections(lessonId, '', blocks)
  }
  if (!sections?.some((s) => s.id === sectionId)) throw new LearningConflictError()
  await tx
    .insert(lessonNavigation)
    .values({ ...owner, lessonId, sectionId, updatedAt: at })
    .onConflictDoUpdate({
      target: [lessonNavigation.subjectKind, lessonNavigation.userId, lessonNavigation.lessonId],
      // A abertura pode chegar depois de uma navegação explícita. Conserva a posição
      // válida sob o mesmo lock; só repara uma seção que saiu da publicação.
      set: {
        sectionId: opening
          ? sql`case when ${inArray(
              lessonNavigation.sectionId,
              sections.map((s) => s.id),
            )} then ${lessonNavigation.sectionId} else ${sectionId}::uuid end`
          : sectionId,
        updatedAt: at,
      },
      setWhere: creatorAccountMatches(lessonNavigation.accountId, owner.accountId),
    })
}
export async function writeLearningProgress(
  tx: Transaction,
  owner: Coordinates,
  input: SaveLearningActivityProgress,
) {
  const p = input.progress
  await assertLearningBlockRevision(tx, input.lessonId, p.blockId, p.revision)
  const [current] = await tx
    .select({ answers: lessonBlockProgress.answers, revision: lessonBlockProgress.revision })
    .from(lessonBlockProgress)
    .where(and(owned(owner), eq(lessonBlockProgress.blockId, p.blockId)))
  const answers =
    current?.revision === p.revision
      ? mergeVideoWatchAnswers(current.answers, p.answers)
      : p.answers
  // ⚠️ A versão da cena mora em `sceneCheckpoint`/`sceneSequence`. A chave se chamava só
  // `sequence` e colidia com outras respostas no mesmo namespace raso.
  if (input.expectedExperienceSequence !== undefined) {
    const sequence =
      current?.revision === p.revision && typeof current.answers.sceneSequence === 'number'
        ? current.answers.sceneSequence
        : null
    if (sequence !== input.expectedExperienceSequence) throw new LearningConflictError()
  }
  const [row] = await tx
    .insert(lessonBlockProgress)
    .values({
      ...input.progress,
      answers,
      userId: owner.userId,
      subjectKind: owner.subjectKind,
      accountId: owner.accountId,
      lessonId: input.lessonId,
      updatedAt: new Date(p.updatedAt),
    })
    .onConflictDoUpdate({
      target: [
        lessonBlockProgress.subjectKind,
        lessonBlockProgress.userId,
        lessonBlockProgress.blockId,
      ],
      set: {
        revision: p.revision,
        positionSeconds: p.positionSeconds,
        answers,
        hintsUsed: sql`case when ${lessonBlockProgress.revision} = ${p.revision} then greatest(${lessonBlockProgress.hintsUsed}, ${p.hintsUsed}) else ${p.hintsUsed} end`,
        updatedAt: new Date(p.updatedAt),
        result: sql`case when ${lessonBlockProgress.revision} = ${p.revision} then ${lessonBlockProgress.result} else null end`,
        attemptsCount: sql`case when ${lessonBlockProgress.revision} = ${p.revision} then ${lessonBlockProgress.attemptsCount} else 0 end`,
      },
      setWhere: creatorAccountMatches(lessonBlockProgress.accountId, owner.accountId),
    })
    .returning()
  if (!row) throw new LessonNotFoundError()
  return progressView(row)
}
export async function writeLearningMaterialDownload(
  tx: Transaction,
  owner: Coordinates,
  input: RecordLearningMaterialDownload,
) {
  await assertLearningBlockRevision(tx, input.lessonId, input.blockId, input.revision)
  const [current] = await tx
    .select()
    .from(lessonBlockProgress)
    .where(and(owned(owner), eq(lessonBlockProgress.blockId, input.blockId)))
  const answers = current?.revision === input.revision ? current.answers : {}
  const downloaded = Array.isArray(answers.downloadedMaterialItemIds)
    ? answers.downloadedMaterialItemIds.filter((id): id is string => typeof id === 'string')
    : []
  if (downloaded.includes(input.itemId) && current) return progressView(current)
  const [row] = await tx
    .insert(lessonBlockProgress)
    .values({
      userId: owner.userId,
      subjectKind: owner.subjectKind,
      accountId: owner.accountId,
      lessonId: input.lessonId,
      blockId: input.blockId,
      revision: input.revision,
      answers: { ...answers, downloadedMaterialItemIds: [...downloaded, input.itemId] },
      positionSeconds: current?.revision === input.revision ? current.positionSeconds : null,
      hintsUsed: current?.revision === input.revision ? current.hintsUsed : 0,
      attemptsCount: current?.revision === input.revision ? current.attemptsCount : 0,
      result: current?.revision === input.revision ? current.result : null,
      updatedAt: input.at,
    })
    .onConflictDoUpdate({
      target: [
        lessonBlockProgress.subjectKind,
        lessonBlockProgress.userId,
        lessonBlockProgress.blockId,
      ],
      set: {
        revision: input.revision,
        answers: { ...answers, downloadedMaterialItemIds: [...downloaded, input.itemId] },
        updatedAt: input.at,
        result: current?.revision === input.revision ? current?.result : null,
      },
      setWhere: creatorAccountMatches(lessonBlockProgress.accountId, owner.accountId),
    })
    .returning()
  if (!row) throw new LessonNotFoundError()
  return progressView(row)
}
export async function writeLearningAttempt(
  tx: Transaction,
  owner: Coordinates,
  lessonId: string,
  attempt: LearningAttemptView,
) {
  await assertLearningBlockRevision(tx, lessonId, attempt.blockId, attempt.revision)
  const [inserted] = await tx
    .insert(learningAttempts)
    .values({ ...attempt, ...owner, lessonId, createdAt: new Date(attempt.createdAt) })
    .onConflictDoNothing()
    .returning({ id: learningAttempts.id })
  if (!inserted) {
    const [existing] = await tx
      .select()
      .from(learningAttempts)
      .where(
        and(
          eq(learningAttempts.id, attempt.id),
          eq(learningAttempts.lessonId, lessonId),
          eq(learningAttempts.subjectKind, owner.subjectKind),
          eq(learningAttempts.userId, owner.userId),
          creatorAccountMatches(learningAttempts.accountId, owner.accountId),
          eq(learningAttempts.blockId, attempt.blockId),
        ),
      )
    if (!existing) throw new LessonNotFoundError()
    if (existing.revision !== attempt.revision) throw new LearningConflictError()
    const [row] = await tx
      .select()
      .from(lessonBlockProgress)
      .where(and(owned(owner), eq(lessonBlockProgress.blockId, attempt.blockId)))
    if (!row) throw new LearningConflictError()
    return progressView(row)
  }
  const [row] = await tx
    .insert(lessonBlockProgress)
    .values({
      ...owner,
      lessonId,
      blockId: attempt.blockId,
      revision: attempt.revision,
      positionSeconds: null,
      answers: attempt.answers,
      hintsUsed: attempt.hintsUsed,
      attemptsCount: 1,
      result: attempt.result,
      updatedAt: new Date(attempt.createdAt),
    })
    .onConflictDoUpdate({
      target: [
        lessonBlockProgress.subjectKind,
        lessonBlockProgress.userId,
        lessonBlockProgress.blockId,
      ],
      set: {
        revision: attempt.revision,
        // ⚠️⚠️ Este `case when` protege a SESSÃO DA CENA de ser atropelada por uma
        // tentativa: a criança mexe na cena (o controlador grava `sceneSequence` e o
        // checkpoint) e uma conferência que chegue depois não pode apagar isso.
        //
        // A condição comparava `answers->>'experienceVersion' = '3'`, chave do modelo
        // ANTERIOR. Com a reescrita das experiências ela deixou de existir, então o `case`
        // era SEMPRE falso e toda tentativa passou a sobrescrever a sessão guardada — a
        // proteção virou letra morta em silêncio. O `saveProgress` acima já tinha sido
        // migrado para `sceneSequence`; este ficou para trás.
        //
        // ⚠️ As DUAS pontas leem a mesma chave de propósito. Mexeu numa, mexa na outra.
        answers: sql`case when ${lessonBlockProgress.revision} = ${attempt.revision} and ${lessonBlockProgress.answers}->>'sceneSequence' is not null then ${lessonBlockProgress.answers} else ${JSON.stringify(attempt.answers)}::jsonb end`,
        hintsUsed: sql`case when ${lessonBlockProgress.revision} = ${attempt.revision} then greatest(${lessonBlockProgress.hintsUsed}, ${attempt.hintsUsed}) else ${attempt.hintsUsed} end`,
        attemptsCount: sql`case when ${lessonBlockProgress.revision} = ${attempt.revision} then ${lessonBlockProgress.attemptsCount} + 1 else 1 end`,
        result: sql`case when ${lessonBlockProgress.revision} = ${attempt.revision} and ${lessonBlockProgress.result}->>'passed' = 'true' then ${lessonBlockProgress.result} else ${JSON.stringify(attempt.result)}::jsonb end`,
        updatedAt: new Date(attempt.createdAt),
      },
      setWhere: creatorAccountMatches(lessonBlockProgress.accountId, owner.accountId),
    })
    .returning()
  if (!row) throw new LessonNotFoundError()
  return progressView(row)
}
export async function readLearningAttempts(
  db: Pick<Database, 'select'>,
  owner: Coordinates,
  lessonId: string,
) {
  return (
    await db
      .select()
      .from(learningAttempts)
      .where(
        and(
          eq(learningAttempts.subjectKind, owner.subjectKind),
          eq(learningAttempts.userId, owner.userId),
          creatorAccountMatches(learningAttempts.accountId, owner.accountId),
          eq(learningAttempts.lessonId, lessonId),
        ),
      )
      .orderBy(desc(learningAttempts.createdAt), desc(learningAttempts.id))
      .limit(200)
  ).map(attemptView)
}
export async function readLearningAttempt(
  db: Pick<Database, 'select'>,
  owner: Coordinates,
  lessonId: string,
  id: string,
) {
  const [row] = await db
    .select()
    .from(learningAttempts)
    .where(
      and(
        eq(learningAttempts.id, id),
        eq(learningAttempts.subjectKind, owner.subjectKind),
        eq(learningAttempts.userId, owner.userId),
        creatorAccountMatches(learningAttempts.accountId, owner.accountId),
        eq(learningAttempts.lessonId, lessonId),
      ),
    )
    .limit(1)
  return row ? attemptView(row) : null
}
