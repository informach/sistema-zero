import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type {
  CourseNextStepKind,
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { and, desc, eq, sql } from 'drizzle-orm'
import { LessonNotFoundError } from '../../../domain/course/course.errors'
import type {
  AdultCourseNextStep,
  AdultCourseNextStepRepository,
  AdultCourseNextStepWrite,
} from '../../../domain/ports/adult-course-next-step-repository.port'
import type { Database } from './db'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { adultCourseHomeIdeas as ideas, lessons, adultCourseNextSteps as steps } from './schema'

/** Só a conta adulta tem a frase de retomada; o perfil da criança não chega aqui. */
function accountOf(identity: LearningStorageIdentity): string {
  if (identity.kind !== 'adult_account')
    throw new ForbiddenError('O próximo passo é da conta adulta.')
  return identity.accountId
}

const stepColumns = {
  courseId: steps.courseId,
  lessonId: steps.lessonId,
  text: steps.text,
  spoken: steps.spoken,
  updatedAt: steps.updatedAt,
}

const ideaColumns = {
  courseId: ideas.courseId,
  lessonId: ideas.lessonId,
  text: ideas.text,
  spoken: ideas.spoken,
  updatedAt: ideas.updatedAt,
  doneAt: ideas.doneAt,
}

type StepRow = Omit<AdultCourseNextStep, 'kind' | 'doneAt'>
type IdeaRow = Omit<AdultCourseNextStep, 'kind'>

const asStep = (row: StepRow): AdultCourseNextStep => ({
  kind: 'onde_parei',
  ...row,
  doneAt: null,
})
const asIdea = (row: IdeaRow): AdultCourseNextStep => ({ kind: 'ideia', ...row })

/**
 * As anotações do adulto (Realizador, 12/12/2026; a ideia para casa no lote 4 da Mesa da família,
 * 16/12/2026), na mesma janela de identidade das outras leituras do sujeito de estudo
 * (`withLearningStorageRead/Write`). O `onde_parei` mora em `adult_course_next_steps` e a `ideia`
 * em `adult_course_home_ideas`.
 */
export class DrizzleAdultCourseNextStepRepository implements AdultCourseNextStepRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  get(
    context: LearningStorageContext,
    courseInput: string,
    kind: CourseNextStepKind = 'onde_parei',
  ) {
    const courseId = IdentityUuidSchema.parse(courseInput)
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity, budget) => {
      await budget()
      const accountId = accountOf(identity)
      if (kind === 'ideia') {
        const [row] = await tx
          .select(ideaColumns)
          .from(ideas)
          .where(and(eq(ideas.accountId, accountId), eq(ideas.courseId, courseId)))
          .limit(1)
        return row ? asIdea(row) : null
      }
      const [row] = await tx
        .select(stepColumns)
        .from(steps)
        .where(and(eq(steps.accountId, accountId), eq(steps.courseId, courseId)))
        .limit(1)
      return row ? asStep(row) : null
    })
  }

  list(context: LearningStorageContext, limit: number) {
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity, budget) => {
      const accountId = accountOf(identity)
      await budget()
      const where = await tx
        .select(stepColumns)
        .from(steps)
        .where(eq(steps.accountId, accountId))
        .orderBy(desc(steps.updatedAt), steps.courseId)
        .limit(limit)
      await budget()
      const home = await tx
        .select(ideaColumns)
        .from(ideas)
        .where(eq(ideas.accountId, accountId))
        .orderBy(desc(ideas.updatedAt), ideas.courseId)
        .limit(limit)
      return [...where.map(asStep), ...home.map(asIdea)].sort(
        (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime(),
      )
    })
  }

  put(context: LearningStorageContext, value: AdultCourseNextStepWrite) {
    const courseId = IdentityUuidSchema.parse(value.courseId)
    const lessonId = value.lessonId === null ? null : IdentityUuidSchema.parse(value.lessonId)
    const kind = value.kind ?? 'onde_parei'
    return withLearningStorageWrite(
      this.db,
      context,
      this.clock,
      async (tx, identity, _at, budget): Promise<AdultCourseNextStep> => {
        const accountId = accountOf(identity)
        if (lessonId !== null) {
          await budget()
          const [lesson] = await tx
            .select({ id: lessons.id })
            .from(lessons)
            .where(
              and(
                eq(lessons.id, lessonId),
                eq(lessons.courseId, courseId),
                eq(lessons.isPublished, true),
              ),
            )
            .for('share')
          if (!lesson) throw new LessonNotFoundError()
        }
        await budget()
        const updatedAt = this.clock()
        const fields = { lessonId, text: value.text, spoken: value.spoken, updatedAt }
        if (kind === 'ideia') {
          // Guardar de novo troca a ideia e a devolve a "por fazer".
          const [row] = await tx
            .insert(ideas)
            .values({ accountId, courseId, ...fields, doneAt: null })
            .onConflictDoUpdate({
              target: [ideas.accountId, ideas.courseId],
              set: { ...fields, doneAt: null },
            })
            .returning(ideaColumns)
          if (!row) throw new Error('A ideia para casa não foi gravada.')
          return asIdea(row)
        }
        const [row] = await tx
          .insert(steps)
          .values({ accountId, courseId, ...fields })
          .onConflictDoUpdate({ target: [steps.accountId, steps.courseId], set: fields })
          .returning(stepColumns)
        if (!row) throw new Error('O próximo passo não foi gravado.')
        return asStep(row)
      },
    )
  }

  setIdeaDone(context: LearningStorageContext, courseInput: string, done: boolean) {
    const courseId = IdentityUuidSchema.parse(courseInput)
    return withLearningStorageWrite(
      this.db,
      context,
      this.clock,
      async (tx, identity, _at, budget): Promise<AdultCourseNextStep | null> => {
        const accountId = accountOf(identity)
        await budget()
        // Marcar de novo conserva a primeira data; desfazer volta a "por fazer".
        const at = this.clock().toISOString()
        const [row] = await tx
          .update(ideas)
          .set({ doneAt: done ? sql`coalesce(${ideas.doneAt}, ${at}::timestamptz)` : null })
          .where(and(eq(ideas.accountId, accountId), eq(ideas.courseId, courseId)))
          .returning(ideaColumns)
        return row ? asIdea(row) : null
      },
    )
  }

  async remove(
    context: LearningStorageContext,
    courseInput: string,
    kind: CourseNextStepKind = 'onde_parei',
  ) {
    const courseId = IdentityUuidSchema.parse(courseInput)
    await withLearningStorageWrite(this.db, context, this.clock, async (tx, identity) => {
      const accountId = accountOf(identity)
      if (kind === 'ideia')
        await tx
          .delete(ideas)
          .where(and(eq(ideas.accountId, accountId), eq(ideas.courseId, courseId)))
      else
        await tx
          .delete(steps)
          .where(and(eq(steps.accountId, accountId), eq(steps.courseId, courseId)))
    })
  }
}
