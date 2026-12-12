import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import type {
  GuardianLessonInvestigation,
  LessonInvestigationRepository,
  RecentLessonInvestigation,
  StoredLessonInvestigation,
} from '../../../domain/ports/lesson-learner-investigation-repository.port'
import type { Database } from './db'
import { courses, lessonLearnerInvestigations, lessonStructures, lessons } from './schema'

const t = lessonLearnerInvestigations
const columns = {
  id: t.id,
  lessonId: t.lessonId,
  sectionId: t.sectionId,
  caso: t.caso,
  esperava: t.esperava,
  hipotese: t.hipotese,
  rotulo: t.rotulo,
  mudanca: t.mudanca,
  resultado: t.resultado,
  estado: t.estado,
  spoken: t.spoken,
  createdAt: t.createdAt,
  updatedAt: t.updatedAt,
}
const newest = [desc(t.updatedAt), desc(t.id)] as const

/** O diário de testes do Inventor, na conta (`lesson_learner_investigations`, members 0328). */
export class DrizzleLessonInvestigationRepository implements LessonInvestigationRepository {
  constructor(private readonly db: Database) {}

  async listForLesson(profileId: string, lessonId: string): Promise<StoredLessonInvestigation[]> {
    return this.db
      .select(columns)
      .from(t)
      .where(and(eq(t.profileId, profileId), eq(t.lessonId, lessonId)))
      .orderBy(...newest)
  }

  /**
   * O id vem da tela: gravar de novo troca o teste, mas só quando a linha é do mesmo perfil e da
   * mesma aula (o `setWhere` deixa a linha de outro dono intacta e o `returning` volta vazio). A
   * data de início fica a da primeira gravação. Na mesma transação, o perfil volta ao teto.
   */
  async upsert(
    profileId: string,
    lessonId: string,
    id: string,
    input: Parameters<LessonInvestigationRepository['upsert']>[3],
  ) {
    return this.db.transaction(async (tx) => {
      const fields = {
        sectionId: input.sectionId,
        caso: input.caso,
        esperava: input.esperava,
        hipotese: input.hipotese,
        rotulo: input.rotulo,
        mudanca: input.mudanca,
        resultado: input.resultado,
        estado: input.estado,
        spoken: input.spoken,
      }
      const [row] = await tx
        .insert(t)
        .values({
          id,
          profileId,
          lessonId,
          ...fields,
          createdAt: input.createdAt,
          updatedAt: input.now,
        })
        .onConflictDoUpdate({
          target: t.id,
          set: { ...fields, updatedAt: input.now },
          setWhere: and(eq(t.profileId, profileId), eq(t.lessonId, lessonId)),
        })
        .returning(columns)
      if (!row) return null
      const excess = tx
        .select({ id: t.id })
        .from(t)
        .where(eq(t.profileId, profileId))
        .orderBy(...newest)
        .offset(input.maxPerProfile)
      await tx.delete(t).where(and(eq(t.profileId, profileId), inArray(t.id, excess)))
      return row
    })
  }

  async recentForProfile(profileId: string, limit: number): Promise<RecentLessonInvestigation[]> {
    return this.db
      .select({ ...columns, lessonTitle: lessons.title, courseSlug: courses.slug })
      .from(t)
      .innerJoin(lessons, eq(lessons.id, t.lessonId))
      .innerJoin(courses, eq(courses.id, lessons.courseId))
      .where(eq(t.profileId, profileId))
      .orderBy(...newest)
      .limit(limit)
  }

  async totals(profileId: string) {
    const [row] = await this.db
      .select({
        testes: sql<number>`count(*)::int`,
        confirmadas: sql<number>`(count(*) filter (where ${t.estado} = 'confirmada'))::int`,
      })
      .from(t)
      .where(eq(t.profileId, profileId))
    return { testes: Number(row?.testes ?? 0), confirmadas: Number(row?.confirmadas ?? 0) }
  }

  async recentForGuardian(
    profileId: string,
    limit: number,
  ): Promise<GuardianLessonInvestigation[]> {
    const rows = await this.db
      .select({ ...columns, lessonTitle: lessons.title, courseTitle: courses.title })
      .from(t)
      .innerJoin(lessons, eq(lessons.id, t.lessonId))
      .innerJoin(courses, eq(courses.id, lessons.courseId))
      .where(eq(t.profileId, profileId))
      .orderBy(...newest)
      .limit(limit)
    const lessonIds = [...new Set(rows.filter((row) => row.sectionId).map((row) => row.lessonId))]
    const structures = lessonIds.length
      ? await this.db
          .select({ lessonId: lessonStructures.lessonId, sections: lessonStructures.sections })
          .from(lessonStructures)
          .where(inArray(lessonStructures.lessonId, lessonIds))
      : []
    const titles = new Map(
      structures.flatMap((structure) =>
        structure.sections.map(
          (section) => [`${structure.lessonId}:${section.id}`, section.title] as const,
        ),
      ),
    )
    return rows.map((row) => ({
      ...row,
      sectionTitle: row.sectionId
        ? titles.get(`${row.lessonId}:${row.sectionId}`)?.trim() || null
        : null,
    }))
  }
}
