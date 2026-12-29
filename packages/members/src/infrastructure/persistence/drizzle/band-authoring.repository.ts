import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import type {
  AgeBandSettingsOverride,
  AgeBandSettingsPatch,
  CourseBandMarkings,
  LearningAreaView,
} from '@sistemazero/core/band-authoring'
import {
  COURSE_PEDAGOGICAL_CLASSIFICATIONS_KEY,
  PedagogicalClassificationsSchema,
} from '@sistemazero/core/learning-difficulty'
import { and, asc, eq, isNotNull, isNull, sql } from 'drizzle-orm'
import type {
  BandAuthoringRepository,
  BandCourseBrief,
  LearningAreaRecord,
  StoredCourseBandMarkings,
} from '../../../domain/band-authoring/band-authoring'
import type { Database } from './db'
import {
  ageBandSettings,
  courseCurriculumRefs,
  courseSocioSkills,
  courses,
  editorialTrackItems,
  editorialTracks,
  learningAreas,
  lessonCurriculumRefs,
  lessons,
  modules,
} from './schema'
import { sqlFailureMatches } from './transient-sql-failure'

type AreaRow = typeof learningAreas.$inferSelect

function areaView(row: AreaRow): LearningAreaView {
  return {
    slug: row.slug,
    name: row.name,
    fromBand: row.fromBand,
    toBand: row.toBand,
    audience: row.audience,
    sortOrder: row.sortOrder,
    archived: row.archivedAt !== null,
  }
}

const BRIEF = {
  id: courses.id,
  title: courses.title,
  ageBand: courses.ageBand,
  learner: courses.learner,
  audience: courses.audience,
  modality: courses.modality,
  primaryArea: courses.primaryAreaSlug,
}

/** A aula que o aluno vê: publicada, fora do arquivo, num módulo fora do arquivo. */
const LIVE_LESSON = and(
  eq(lessons.isPublished, true),
  isNull(lessons.archivedAt),
  isNull(modules.archivedAt),
)

/** Trilhas por faixa (T5): faixas, áreas e marcações dos cursos. */
export class DrizzleBandAuthoringRepository implements BandAuthoringRepository {
  constructor(private readonly db: Database) {}

  async listAreas(): Promise<LearningAreaView[]> {
    const rows = await this.db
      .select()
      .from(learningAreas)
      .orderBy(asc(learningAreas.sortOrder), asc(learningAreas.slug))
    return rows.map(areaView)
  }

  async findArea(slug: string): Promise<LearningAreaView | null> {
    const [row] = await this.db.select().from(learningAreas).where(eq(learningAreas.slug, slug))
    return row ? areaView(row) : null
  }

  async createArea(area: LearningAreaRecord, actorId: string): Promise<boolean> {
    const rows = await this.db
      .insert(learningAreas)
      .values({
        slug: area.slug,
        name: area.name,
        fromBand: area.fromBand,
        toBand: area.toBand,
        audience: area.audience,
        sortOrder: area.sortOrder,
        archivedAt: area.archived ? new Date() : null,
        updatedBy: actorId,
      })
      .onConflictDoNothing({ target: learningAreas.slug })
      .returning({ slug: learningAreas.slug })
    return rows.length === 1
  }

  async updateArea(area: LearningAreaRecord, actorId: string): Promise<void> {
    await this.db
      .update(learningAreas)
      .set({
        name: area.name,
        fromBand: area.fromBand,
        toBand: area.toBand,
        sortOrder: area.sortOrder,
        // Arquivar guarda o instante da primeira vez; desarquivar limpa.
        archivedAt: area.archived ? sql`coalesce(${learningAreas.archivedAt}, now())` : null,
        updatedBy: actorId,
        updatedAt: sql`now()`,
      })
      .where(eq(learningAreas.slug, area.slug))
  }

  async bandOverrides(): Promise<Map<AgeBand, AgeBandSettingsOverride>> {
    const rows = await this.db.select().from(ageBandSettings)
    return new Map(
      rows.map((row) => [
        row.band,
        {
          displayName: row.displayName,
          color: row.color,
          phrase: row.phrase,
          suggestedGrades: row.suggestedGrades,
          guideCourseId: row.guideCourseId,
        },
      ]),
    )
  }

  async patchBandOverride(
    band: AgeBand,
    patch: AgeBandSettingsPatch,
    actorId: string,
  ): Promise<'ok' | 'missing-course'> {
    const fields = {
      ...(patch.displayName !== undefined ? { displayName: patch.displayName } : {}),
      ...(patch.color !== undefined ? { color: patch.color } : {}),
      ...(patch.phrase !== undefined ? { phrase: patch.phrase } : {}),
      ...(patch.suggestedGrades !== undefined
        ? { suggestedGrades: patch.suggestedGrades ? [...patch.suggestedGrades] : null }
        : {}),
      ...(patch.guideCourseId !== undefined ? { guideCourseId: patch.guideCourseId } : {}),
    }
    const stamp = { updatedBy: actorId, updatedAt: new Date() }
    try {
      await this.db
        .insert(ageBandSettings)
        .values({ band, ...fields, ...stamp })
        .onConflictDoUpdate({ target: ageBandSettings.band, set: { ...fields, ...stamp } })
      return 'ok'
    } catch (error) {
      if (sqlFailureMatches(error, ['23503'])) return 'missing-course'
      throw error
    }
  }

  async coursesSupportedBy(courseId: string): Promise<BandCourseBrief[]> {
    return this.db.select(BRIEF).from(courses).where(eq(courses.supportCourseId, courseId))
  }

  async coursesOutsideArea(
    slug: string,
    span: { fromBand: AgeBand; toBand: AgeBand; archived: boolean },
  ): Promise<number> {
    const covered = AGE_BANDS.slice(
      AGE_BANDS.indexOf(span.fromBand),
      AGE_BANDS.indexOf(span.toBand) + 1,
    )
    const outside = span.archived
      ? sql`true`
      : sql`(${courses.ageBand} is not null and ${courses.ageBand} not in (${sql.join(
          covered.map((band) => sql`${band}`),
          sql`, `,
        )}))`
    const [row] = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(courses)
      .where(and(eq(courses.primaryAreaSlug, slug), outside))
    return Number(row?.count ?? 0)
  }

  async courseBrief(courseId: string): Promise<BandCourseBrief | null> {
    const [row] = await this.db.select(BRIEF).from(courses).where(eq(courses.id, courseId))
    return row ?? null
  }

  async kidsTrackBandsOfCourse(courseId: string): Promise<AgeBand[]> {
    const rows = await this.db
      .selectDistinct({ band: editorialTracks.ageBand })
      .from(editorialTrackItems)
      .innerJoin(editorialTracks, eq(editorialTracks.id, editorialTrackItems.trackId))
      .where(
        and(
          eq(editorialTrackItems.courseId, courseId),
          eq(editorialTracks.audience, 'kids'),
          isNull(editorialTracks.archivedAt),
          isNotNull(editorialTracks.ageBand),
        ),
      )
    return rows.flatMap((row) => (row.band ? [row.band] : []))
  }

  async tracksOutsideArea(
    slug: string,
    span: { fromBand: AgeBand; toBand: AgeBand; archived: boolean },
  ): Promise<number> {
    const covered = AGE_BANDS.slice(
      AGE_BANDS.indexOf(span.fromBand),
      AGE_BANDS.indexOf(span.toBand) + 1,
    )
    const outside = span.archived
      ? sql`true`
      : sql`(${editorialTracks.ageBand} is not null and ${editorialTracks.ageBand} not in (${sql.join(
          covered.map((band) => sql`${band}`),
          sql`, `,
        )}))`
    const [row] = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(editorialTracks)
      .where(and(eq(editorialTracks.areaSlug, slug), isNull(editorialTracks.archivedAt), outside))
    return Number(row?.count ?? 0)
  }

  async courseMarkings(courseId: string): Promise<StoredCourseBandMarkings | null> {
    const [course] = await this.db
      .select({
        ...BRIEF,
        allAges: courses.allAges,
        supportCourseId: courses.supportCourseId,
        metadata: courses.metadata,
      })
      .from(courses)
      .where(eq(courses.id, courseId))
    if (!course) return null
    const [codes, skills, refs] = await Promise.all([
      this.db
        .select({ code: courseCurriculumRefs.code })
        .from(courseCurriculumRefs)
        .where(eq(courseCurriculumRefs.courseId, courseId))
        .orderBy(asc(courseCurriculumRefs.position)),
      this.db
        .select({ skill: courseSocioSkills.skill })
        .from(courseSocioSkills)
        .where(eq(courseSocioSkills.courseId, courseId))
        .orderBy(asc(courseSocioSkills.skill)),
      // A posição da aula no curso: a ordem dos módulos e, dentro deles, a das aulas.
      this.db
        .select({
          code: lessonCurriculumRefs.code,
          text: lessonCurriculumRefs.text,
          // Conta todas as aulas do curso até esta (também as sem habilidade).
          lessonPosition: sql<number>`(
            select count(*)::int from members.lessons l2
            join members.modules m2 on m2.id = l2.module_id
            where l2.course_id = ${lessons.courseId}
              and l2.is_published and l2.archived_at is null and m2.archived_at is null
              and (m2.sort_order, l2.sort_order, l2.id) <= (${modules.sortOrder}, ${lessons.sortOrder}, ${lessons.id}))`,
        })
        .from(lessonCurriculumRefs)
        .innerJoin(lessons, eq(lessons.id, lessonCurriculumRefs.lessonId))
        .innerJoin(modules, eq(modules.id, lessons.moduleId))
        .where(and(eq(lessons.courseId, courseId), LIVE_LESSON))
        .orderBy(
          asc(modules.sortOrder),
          asc(lessons.sortOrder),
          asc(lessonCurriculumRefs.position),
        ),
    ])
    const classifications = PedagogicalClassificationsSchema.safeParse(
      course.metadata?.[COURSE_PEDAGOGICAL_CLASSIFICATIONS_KEY],
    )
    return {
      course: {
        id: course.id,
        title: course.title,
        ageBand: course.ageBand,
        learner: course.learner,
        audience: course.audience,
        modality: course.modality,
        primaryArea: course.primaryArea,
      },
      allAges: course.allAges,
      // Um editor desta versão não pode devolver [] e apagar um contrato que não entende.
      ...(classifications.success ? { pedagogicalClassifications: classifications.data } : {}),
      primaryArea: course.primaryArea,
      supportCourseId: course.supportCourseId,
      courseCodes: codes.map((row) => row.code),
      socioSkills: skills.map((row) => row.skill),
      lessonRefs: refs.map(({ code, text, lessonPosition }) => ({ code, text, lessonPosition })),
    }
  }

  async saveCourseMarkings(
    courseId: string,
    markings: CourseBandMarkings,
  ): Promise<'ok' | 'missing-reference'> {
    try {
      await this.writeMarkings(courseId, markings)
      return 'ok'
    } catch (error) {
      if (sqlFailureMatches(error, ['23503'])) return 'missing-reference'
      throw error
    }
  }

  private async writeMarkings(courseId: string, markings: CourseBandMarkings): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx
        .update(courses)
        .set({
          ageBand: markings.ageBand,
          allAges: markings.allAges,
          primaryAreaSlug: markings.primaryArea,
          supportCourseId: markings.supportCourseId,
          ...(markings.pedagogicalClassifications !== undefined
            ? {
                // A expressão lê o JSONB atual sob a trava do UPDATE, sem desfazer outras chaves.
                metadata: sql`jsonb_set(coalesce(${courses.metadata}, '{}'::jsonb), ARRAY[${COURSE_PEDAGOGICAL_CLASSIFICATIONS_KEY}]::text[], ${JSON.stringify(markings.pedagogicalClassifications)}::jsonb, true)`,
              }
            : {}),
        })
        .where(eq(courses.id, courseId))
      await tx.delete(courseCurriculumRefs).where(eq(courseCurriculumRefs.courseId, courseId))
      if (markings.bnccCodes.length > 0)
        await tx
          .insert(courseCurriculumRefs)
          .values(markings.bnccCodes.map((code, position) => ({ courseId, code, position })))
      await tx.delete(courseSocioSkills).where(eq(courseSocioSkills.courseId, courseId))
      if (markings.socioSkills.length > 0)
        await tx
          .insert(courseSocioSkills)
          .values(markings.socioSkills.map((skill) => ({ courseId, skill })))
    })
  }
}
