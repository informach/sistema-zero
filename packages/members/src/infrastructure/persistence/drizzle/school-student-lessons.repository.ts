import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import type { SchoolStudentLessonFacts } from '../../../domain/ports/school-student-lessons.port'
import type { Database } from './db'
import { lessonCompletions, lessonProgress } from './schema'

const SUBJECT = 'learner_profile' as const

/**
 * E6: os dois fatos da aula que o tablet da escola grava para o perfil sem conta: a conclusão e a
 * posição do vídeo, chaveados pelo perfil e pelo tipo do sujeito (`learner_profile`), os MESMOS
 * fatos que o caminho de sempre grava (a escola e a família leem igual). Sem XP, moedas nem
 * conquistas: a gamificação é da família.
 */
export class DrizzleSchoolStudentLessonFacts implements SchoolStudentLessonFacts {
  constructor(
    private readonly db: Database,
    private readonly id: () => string = randomUUID,
  ) {}

  async read(profileId: string, lessonId: string) {
    const [completion] = await this.db
      .select({ completedAt: lessonCompletions.completedAt })
      .from(lessonCompletions)
      .where(
        and(
          eq(lessonCompletions.userId, profileId),
          eq(lessonCompletions.subjectKind, SUBJECT),
          eq(lessonCompletions.lessonId, lessonId),
        ),
      )
      .limit(1)
    const [position] = await this.db
      .select({ positionSeconds: lessonProgress.positionSeconds })
      .from(lessonProgress)
      .where(
        and(
          eq(lessonProgress.userId, profileId),
          eq(lessonProgress.subjectKind, SUBJECT),
          eq(lessonProgress.lessonId, lessonId),
        ),
      )
      .limit(1)
    return {
      completedAt: completion?.completedAt ?? null,
      positionSeconds: position?.positionSeconds ?? null,
    }
  }

  async savePosition(input: {
    profileId: string
    lessonId: string
    courseId: string
    seconds: number
    now: Date
  }) {
    await this.db
      .insert(lessonProgress)
      .values({
        id: this.id(),
        userId: input.profileId,
        subjectKind: SUBJECT,
        lessonId: input.lessonId,
        courseId: input.courseId,
        positionSeconds: input.seconds,
        updatedAt: input.now,
      })
      .onConflictDoUpdate({
        target: [lessonProgress.userId, lessonProgress.subjectKind, lessonProgress.lessonId],
        set: { positionSeconds: input.seconds, updatedAt: input.now },
      })
  }

  async complete(input: { profileId: string; lessonId: string; courseId: string; now: Date }) {
    await this.db
      .insert(lessonCompletions)
      .values({
        id: this.id(),
        userId: input.profileId,
        subjectKind: SUBJECT,
        lessonId: input.lessonId,
        courseId: input.courseId,
        completedAt: input.now,
      })
      .onConflictDoNothing({
        target: [
          lessonCompletions.userId,
          lessonCompletions.subjectKind,
          lessonCompletions.lessonId,
        ],
      })
    const [row] = await this.db
      .select({ completedAt: lessonCompletions.completedAt })
      .from(lessonCompletions)
      .where(
        and(
          eq(lessonCompletions.userId, input.profileId),
          eq(lessonCompletions.subjectKind, SUBJECT),
          eq(lessonCompletions.lessonId, input.lessonId),
        ),
      )
      .limit(1)
    if (!row) throw new Error('A conclusão da aula não foi gravada.')
    return row.completedAt
  }
}
