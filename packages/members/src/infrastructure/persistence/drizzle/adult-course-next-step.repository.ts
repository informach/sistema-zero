import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type {
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { and, eq } from 'drizzle-orm'
import { LessonNotFoundError } from '../../../domain/course/course.errors'
import type {
  AdultCourseNextStep,
  AdultCourseNextStepRepository,
} from '../../../domain/ports/adult-course-next-step-repository.port'
import type { Database } from './db'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { lessons, adultCourseNextSteps as steps } from './schema'

/** Só a conta adulta tem a frase de retomada; o perfil da criança não chega aqui. */
function accountOf(identity: LearningStorageIdentity): string {
  if (identity.kind !== 'adult_account')
    throw new ForbiddenError('O próximo passo é da conta adulta.')
  return identity.accountId
}

const columns = {
  courseId: steps.courseId,
  lessonId: steps.lessonId,
  text: steps.text,
  spoken: steps.spoken,
  updatedAt: steps.updatedAt,
}

/**
 * A frase de retomada do adulto (Realizador, 12/12/2026), na mesma janela de identidade das
 * outras leituras do sujeito de estudo (`withLearningStorageRead/Write`).
 */
export class DrizzleAdultCourseNextStepRepository implements AdultCourseNextStepRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  get(context: LearningStorageContext, courseInput: string) {
    const courseId = IdentityUuidSchema.parse(courseInput)
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity, budget) => {
      await budget()
      const [row] = await tx
        .select(columns)
        .from(steps)
        .where(
          and(
            eq(steps.subjectKind, 'adult_account'),
            eq(steps.subjectId, accountOf(identity)),
            eq(steps.courseId, courseId),
          ),
        )
        .limit(1)
      return row ?? null
    })
  }

  put(context: LearningStorageContext, value: Omit<AdultCourseNextStep, 'updatedAt'>) {
    const courseId = IdentityUuidSchema.parse(value.courseId)
    const lessonId = value.lessonId === null ? null : IdentityUuidSchema.parse(value.lessonId)
    return withLearningStorageWrite(
      this.db,
      context,
      this.clock,
      async (tx, identity, _at, budget) => {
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
        const [row] = await tx
          .insert(steps)
          .values({
            accountId,
            courseId,
            lessonId,
            text: value.text,
            spoken: value.spoken,
            updatedAt,
          })
          .onConflictDoUpdate({
            target: [steps.subjectKind, steps.subjectId, steps.courseId],
            set: { lessonId, text: value.text, spoken: value.spoken, updatedAt },
          })
          .returning(columns)
        if (!row) throw new Error('O próximo passo não foi gravado.')
        return row
      },
    )
  }

  async remove(context: LearningStorageContext, courseInput: string) {
    const courseId = IdentityUuidSchema.parse(courseInput)
    await withLearningStorageWrite(this.db, context, this.clock, async (tx, identity) => {
      await tx
        .delete(steps)
        .where(
          and(
            eq(steps.subjectKind, 'adult_account'),
            eq(steps.subjectId, accountOf(identity)),
            eq(steps.courseId, courseId),
          ),
        )
    })
  }
}
