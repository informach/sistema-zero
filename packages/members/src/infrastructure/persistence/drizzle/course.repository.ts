import type { CourseLearner } from '@sistemazero/core/course/learner'
import { and, asc, count, desc, eq, inArray, isNull, sql } from 'drizzle-orm'
import { type ArtSlotFiller, artSlotFillers } from '../../../domain/course/art-slot-course'
import type {
  Course,
  CourseAudience,
  CourseLevel,
  CourseTrack,
  Lesson,
  LessonAttachment,
  LessonBlock,
  LessonWithContent,
  Module,
  ModuleWithLessons,
} from '../../../domain/course/course'
import { ACCESSIBLE_COURSE_STATUSES } from '../../../domain/course/course'
import type { CertificateBlock } from '../../../domain/course/lesson-block'
import type { AdultJourneyReading } from '../../../domain/learning/course-enrollment'
import type { CourseRepository } from '../../../domain/ports/course-repository.port'
import { listArtSlotBlocks } from './art-slots.repository'
import type { Database } from './db'
import { lessonContentAvailable } from './lesson-availability'
import { memberStudioContentProjection } from './member-studio-content-projection'
import { publishedLessonPredicate } from './published-lesson-predicate'
import {
  courses,
  lessonAttachments,
  activeLessonBlocks as lessonBlocks,
  lessons,
  modules,
  studioLessonBaselines,
  studioLessonBindings,
} from './schema'
import { JAVASCRIPT_TRIM_CHARACTERS } from './text-normalization'

function toCourse(row: typeof courses.$inferSelect): Course {
  return {
    id: row.id,
    version: row.version,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    description: row.description,
    coverImageUrl: row.coverImageUrl,
    status: row.status,
    audience: row.audience,
    sequentialLock: row.sequentialLock,
    videoBeforeActivity: row.videoBeforeActivity,
    workloadHours: row.workloadHours,
    modality: row.modality,
    learner: row.learner,
    // Jornada única (J4c): a distribuição decide onde o curso vale.
    origin: row.origin,
    destination: row.destination ?? null,
    level: row.level,
    track: row.track,
    careerSlot: row.careerSlot,
    journeyRole: row.journeyRole,
    metadata: row.metadata ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

function toModule(row: typeof modules.$inferSelect): Module {
  return {
    id: row.id,
    courseId: row.courseId,
    title: row.title,
    summary: row.summary,
    animation: row.animation,
    sortOrder: row.sortOrder,
  }
}

function toLesson(row: typeof lessons.$inferSelect): Lesson {
  return {
    id: row.id,
    moduleId: row.moduleId,
    courseId: row.courseId,
    slug: row.slug,
    title: row.title,
    sortOrder: row.sortOrder,
    estimatedMinutes: row.estimatedMinutes,
    isPublished: row.isPublished,
  }
}

function toBlock(row: typeof lessonBlocks.$inferSelect): LessonBlock {
  return {
    id: row.id,
    lessonId: row.lessonId,
    kind: row.kind,
    sortOrder: row.sortOrder,
    content: row.content,
    contentRevision: row.contentRevision,
  }
}

function toAttachment(row: typeof lessonAttachments.$inferSelect): LessonAttachment {
  return {
    id: row.id,
    lessonId: row.lessonId,
    label: row.label,
    url: row.url,
    fileType: row.fileType,
    sizeBytes: row.sizeBytes,
    zappyStudentNotebook: row.zappyStudentNotebook,
    sortOrder: row.sortOrder,
  }
}

/** Jornada única (J5/J7): há uma conversão do histórico aplicada (os adultos estão no canônico). */
const adultJourneyConverted = sql`exists (
  select 1 from members.journey_history_conversion_runs r where r.state = 'applied'
)`

export class DrizzleCourseRepository implements CourseRepository {
  constructor(
    private readonly db: Database | Parameters<Parameters<Database['transaction']>[0]>[0],
    private readonly beforeSql: () => Promise<void> = async () => {},
  ) {}

  async listMaterialLessonIds(courseId: string): Promise<string[]> {
    const rows = await this.db
      .select({ lessonId: lessons.id })
      .from(lessonBlocks)
      .innerJoin(lessons, eq(lessonBlocks.lessonId, lessons.id))
      .innerJoin(modules, eq(lessons.moduleId, modules.id))
      .where(
        and(
          eq(lessons.courseId, courseId),
          eq(lessons.isPublished, true),
          eq(lessonBlocks.kind, 'ebook'),
          lessonContentAvailable(lessons.id),
        ),
      )
      .orderBy(asc(modules.sortOrder), asc(lessons.sortOrder), asc(lessonBlocks.sortOrder))
    return [...new Set(rows.map((row) => row.lessonId))]
  }

  async listShowcaseLessonIds(courseId: string): Promise<string[]> {
    const rows = await this.db
      .select({ lessonId: lessons.id })
      .from(lessonBlocks)
      .innerJoin(lessons, eq(lessonBlocks.lessonId, lessons.id))
      .innerJoin(modules, eq(lessons.moduleId, modules.id))
      .where(
        and(
          eq(lessons.courseId, courseId),
          eq(lessons.isPublished, true),
          eq(lessonBlocks.kind, 'studio'),
          sql`${lessonBlocks.content} -> 'showcase' ->> 'enabled' = 'true'`,
          lessonContentAvailable(lessons.id),
        ),
      )
      .orderBy(asc(modules.sortOrder), asc(lessons.sortOrder), asc(lessonBlocks.sortOrder))
    return [...new Set(rows.map((row) => row.lessonId))]
  }

  async findPublishedCertificateBlock(courseId: string): Promise<CertificateBlock | null> {
    const [row] = await this.db
      .select({ content: lessonBlocks.content })
      .from(lessonBlocks)
      .innerJoin(lessons, eq(lessonBlocks.lessonId, lessons.id))
      .innerJoin(modules, eq(lessons.moduleId, modules.id))
      .where(
        and(
          eq(lessons.courseId, courseId),
          eq(lessons.isPublished, true),
          eq(lessonBlocks.kind, 'certificate'),
          lessonContentAvailable(lessons.id),
        ),
      )
      .orderBy(asc(modules.sortOrder), asc(lessons.sortOrder), asc(lessonBlocks.sortOrder))
      .limit(1)
    return row?.content.kind === 'certificate' ? row.content : null
  }

  async findCourseBySlug(slug: string): Promise<Course | null> {
    await this.beforeSql()
    const [row] = await this.db.select().from(courses).where(eq(courses.slug, slug)).limit(1)
    return row ? toCourse(row) : null
  }

  async findCourseById(id: string): Promise<Course | null> {
    await this.beforeSql()
    const [row] = await this.db.select().from(courses).where(eq(courses.id, id)).limit(1)
    return row ? toCourse(row) : null
  }

  async findLesson(lessonId: string): Promise<Lesson | null> {
    const [row] = await this.db
      .select()
      .from(lessons)
      .where(and(eq(lessons.id, lessonId), isNull(lessons.archivedAt)))
      .limit(1)
    return row ? toLesson(row) : null
  }

  async findBlockLessonId(blockId: string): Promise<string | null> {
    const [row] = await this.db
      .select({ lessonId: lessonBlocks.lessonId })
      .from(lessonBlocks)
      .where(eq(lessonBlocks.id, blockId))
      .limit(1)
    return row?.lessonId ?? null
  }

  async findAccessibleCoursesBySlugs(
    slugs: string[],
    learner: CourseLearner = 'child',
  ): Promise<Course[]> {
    if (slugs.length === 0) return []
    await this.beforeSql()
    const rows = await this.db
      .select()
      .from(courses)
      .where(
        and(
          inArray(courses.slug, slugs),
          inArray(courses.status, [...ACCESSIBLE_COURSE_STATUSES]),
          // Curso ao vivo não se libera por matrícula: fica fora de "meus cursos".
          eq(courses.modality, 'recorded'),
          // Curso para pais só aparece na área dos pais; o da criança, só na da criança.
          eq(courses.learner, learner),
        ),
      )
      // Mesma régua da vitrine: mais antigos primeiro (antes era ordem indefinida).
      .orderBy(asc(courses.createdAt))
    return rows.map(toCourse)
  }

  async findCoursesBySlugs(slugs: string[]): Promise<Course[]> {
    if (slugs.length === 0) return []
    const rows = await this.db.select().from(courses).where(inArray(courses.slug, slugs))
    return rows.map(toCourse)
  }

  async findCoursesByIds(ids: string[]): Promise<Course[]> {
    if (ids.length === 0) return []
    await this.beforeSql()
    const rows = await this.db.select().from(courses).where(inArray(courses.id, ids))
    return rows.map(toCourse)
  }

  async adultJourneyReading(): Promise<AdultJourneyReading> {
    await this.beforeSql()
    const [state] = await this.db.execute<{ converted: boolean }>(
      sql`select ${adultJourneyConverted} as converted`,
    )
    if (!state?.converted) return { converted: false, aliases: new Map() }
    const rows = await this.db.execute<{ copy: string; canonical: string }>(sql`
      select legacy.slug as copy, canonical.slug as canonical
      from members.course_equivalences e
      join members.courses legacy on legacy.id = e.legacy_course_id
      join members.courses canonical on canonical.id = e.canonical_course_id
      where legacy.origin = 'journey_copy' and canonical.origin = 'shared_journey'`)
    return { converted: true, aliases: new Map(rows.map((row) => [row.copy, row.canonical])) }
  }

  async listPublishedCourses(
    audience: CourseAudience,
    learner: CourseLearner = 'child',
  ): Promise<Course[]> {
    await this.beforeSql()
    const rows = await this.db
      .select()
      .from(courses)
      .where(
        and(
          eq(courses.status, 'published'),
          // Jornada única (J7): depois da conversão do histórico, a vitrine adulta lê o curso
          // canônico da Jornada no lugar da cópia antiga `-adulto`.
          audience === 'adult'
            ? sql`((${courses.audience} = 'adult' and not (${courses.origin} = 'journey_copy' and ${adultJourneyConverted}))
                or (${courses.origin} = 'shared_journey' and ${adultJourneyConverted}))`
            : eq(courses.audience, audience),
          // Curso ao vivo só existe em Oficinas: fora do catálogo e da chave-mestra.
          eq(courses.modality, 'recorded'),
          // Curso para pais só existe em "Cursos para pais": fora das vitrines da criança.
          eq(courses.learner, learner),
        ),
      )
      // Ordem PADRÃO das vitrines: jornada de criação (mais antigos primeiro) —
      // decisão da usuária 13/07. A→Z virou opção do seletor no front.
      .orderBy(asc(courses.createdAt))
    return rows.map(toCourse)
  }

  async hasPublishedFoundationCourse(
    audience: CourseAudience,
    level: CourseLevel,
    track: CourseTrack,
  ): Promise<boolean> {
    // Índice `courses_career_slot_uq (audience, level, track, career_slot)` cobre
    // este lookup — `limit 1` só confere existência.
    const [row] = await this.db
      .select({ id: courses.id })
      .from(courses)
      .where(
        and(
          eq(courses.status, 'published'),
          eq(courses.audience, audience),
          eq(courses.level, level),
          eq(courses.track, track),
          eq(courses.careerSlot, 1),
          eq(courses.modality, 'recorded'),
        ),
      )
      .limit(1)
    return row !== undefined
  }

  async findOutline(
    courseId: string,
    opts?: { publishedOnly?: boolean },
  ): Promise<ModuleWithLessons[]> {
    const lessonWhere = opts?.publishedOnly
      ? and(
          eq(lessons.courseId, courseId),
          isNull(lessons.archivedAt),
          eq(lessons.isPublished, true),
        )
      : and(eq(lessons.courseId, courseId), isNull(lessons.archivedAt))
    const [mods, less] = await Promise.all([
      this.db
        .select()
        .from(modules)
        .where(and(eq(modules.courseId, courseId), isNull(modules.archivedAt)))
        .orderBy(asc(modules.sortOrder)),
      this.db.select().from(lessons).where(lessonWhere).orderBy(asc(lessons.sortOrder)),
    ])
    const byModule = new Map<string, Lesson[]>()
    for (const l of less) {
      const arr = byModule.get(l.moduleId) ?? []
      arr.push(toLesson(l))
      byModule.set(l.moduleId, arr)
    }
    return mods.map((m) => ({ ...toModule(m), lessons: byModule.get(m.id) ?? [] }))
  }

  async findOutlinesByCourseIds(
    courseIds: string[],
    opts?: { publishedOnly?: boolean },
  ): Promise<Map<string, ModuleWithLessons[]>> {
    if (courseIds.length === 0) return new Map()
    const lessonWhere = opts?.publishedOnly
      ? and(
          inArray(lessons.courseId, courseIds),
          isNull(lessons.archivedAt),
          eq(lessons.isPublished, true),
        )
      : and(inArray(lessons.courseId, courseIds), isNull(lessons.archivedAt))
    await this.beforeSql()
    const mods = await this.db
      .select()
      .from(modules)
      .where(and(inArray(modules.courseId, courseIds), isNull(modules.archivedAt)))
      .orderBy(asc(modules.sortOrder))
    await this.beforeSql()
    const less = await this.db
      .select()
      .from(lessons)
      .where(lessonWhere)
      .orderBy(asc(lessons.sortOrder))
    // Aulas por módulo (a ordenação global por sortOrder preserva a relativa por módulo).
    const lessonsByModule = new Map<string, Lesson[]>()
    for (const l of less) {
      const arr = lessonsByModule.get(l.moduleId) ?? []
      arr.push(toLesson(l))
      lessonsByModule.set(l.moduleId, arr)
    }
    const out = new Map<string, ModuleWithLessons[]>()
    for (const m of mods) {
      const arr = out.get(m.courseId) ?? []
      arr.push({ ...toModule(m), lessons: lessonsByModule.get(m.id) ?? [] })
      out.set(m.courseId, arr)
    }
    return out
  }

  async findLessonWithContent(
    lessonId: string,
    opts?: { includeAttachments?: boolean; includePrivateStudioAuthoring?: boolean },
  ): Promise<LessonWithContent | null> {
    const [lesson] = await this.db
      .select()
      .from(lessons)
      .where(and(eq(lessons.id, lessonId), isNull(lessons.archivedAt)))
      .limit(1)
    if (!lesson) return null
    const wantAttachments = opts?.includeAttachments !== false
    const [blocks, attachments] = await Promise.all([
      this.db
        .select({
          id: lessonBlocks.id,
          lessonId: lessonBlocks.lessonId,
          kind: lessonBlocks.kind,
          sortOrder: lessonBlocks.sortOrder,
          archivedAt: lessonBlocks.archivedAt,
          contentRevision: lessonBlocks.contentRevision,
          content: opts?.includePrivateStudioAuthoring
            ? lessonBlocks.content
            : memberStudioContentProjection(lessonBlocks.content),
        })
        .from(lessonBlocks)
        .where(eq(lessonBlocks.lessonId, lessonId))
        .orderBy(asc(lessonBlocks.sortOrder)),
      // Leituras que só usam blocos (GETs lazy do Studio) pedem `false` → pula a query.
      wantAttachments
        ? this.db
            .select()
            .from(lessonAttachments)
            .where(eq(lessonAttachments.lessonId, lessonId))
            .orderBy(asc(lessonAttachments.sortOrder))
        : Promise.resolve([]),
    ])
    return {
      ...toLesson(lesson),
      blocks: blocks.map(toBlock),
      attachments: attachments.map(toAttachment),
    }
  }

  async countLessons(courseId: string): Promise<number> {
    const [row] = await this.db
      .select({ c: count() })
      .from(lessons)
      .where(and(eq(lessons.courseId, courseId), isNull(lessons.archivedAt)))
    return row?.c ?? 0
  }

  async countPublishedLessons(courseId: string): Promise<number> {
    const [row] = await this.db
      .select({ c: count() })
      .from(lessons)
      .where(
        and(
          eq(lessons.courseId, courseId),
          isNull(lessons.archivedAt),
          eq(lessons.isPublished, true),
        ),
      )
    return row?.c ?? 0
  }

  async listPublishedLessonIds(moduleId: string): Promise<string[]> {
    const rows = await this.db
      .select({ id: lessons.id })
      .from(lessons)
      .where(
        and(
          eq(lessons.moduleId, moduleId),
          isNull(lessons.archivedAt),
          eq(lessons.isPublished, true),
        ),
      )
    return rows.map((r) => r.id)
  }

  async findPrecedingChainBlock(
    courseId: string,
    lessonId: string,
    chain: string,
    kind: 'studio' | 'pinta',
    owner?: { userId: string; accountId: string | null },
  ): Promise<{ blockId: string; lessonId: string } | null> {
    // Posição da aula atual no curso: (module.sortOrder, lesson.sortOrder).
    const [cur] = await this.db
      .select({ modSort: modules.sortOrder, lessonSort: lessons.sortOrder })
      .from(lessons)
      .innerJoin(modules, eq(lessons.moduleId, modules.id))
      .where(and(eq(lessons.id, lessonId), isNull(lessons.archivedAt)))
      .limit(1)
    if (!cur) return null

    // Coalesce the whole configuration, not its chain: a bound default/absent chain
    // must stay absent even if the author later puts the block into another project.
    const configuration =
      kind === 'studio' && owner
        ? sql`coalesce((
      select ${studioLessonBaselines.configuration} from ${studioLessonBindings}
      inner join ${studioLessonBaselines} on ${studioLessonBaselines.id} = ${studioLessonBindings.baselineId}
      where ${studioLessonBindings.userId} = ${owner.userId}
        and ${studioLessonBindings.accountId} = ${owner.accountId}
        and ${studioLessonBindings.blockId} = ${lessonBlocks.id}
        and ${studioLessonBaselines.courseId} = ${courseId}
        and ${studioLessonBindings.workspaceId} is null
    ), ${lessonBlocks.content})`
        : sql`${lessonBlocks.content}`

    // Bloco do MESMO kind e da MESMA cadeia, em aula PUBLICADA do curso, ANTES da posição
    // atual (comparação de tupla row-value do Postgres). O mais próximo "para trás".
    const [row] = await this.db
      .select({ blockId: lessonBlocks.id, lessonId: lessons.id })
      .from(lessonBlocks)
      .innerJoin(lessons, eq(lessonBlocks.lessonId, lessons.id))
      .innerJoin(modules, eq(lessons.moduleId, modules.id))
      .where(
        and(
          eq(lessons.courseId, courseId),
          eq(lessons.isPublished, true),
          eq(lessonBlocks.kind, kind),
          // `trim` nos DOIS lados: o `chain` do serviço já vem trimado; sem o `trim` no
          // valor armazenado, um `chain` autorado com espaço sobrando nunca casaria e o
          // carryover cairia silenciosamente no `initialProject` (perdendo o WIP do aluno).
          sql`btrim(${configuration}->>'chain', ${JAVASCRIPT_TRIM_CHARACTERS}) = ${chain}`,
          sql`(${modules.sortOrder}, ${lessons.sortOrder}) < (${cur.modSort}, ${cur.lessonSort})`,
        ),
      )
      .orderBy(desc(modules.sortOrder), desc(lessons.sortOrder), desc(lessonBlocks.sortOrder))
      .limit(1)
    return row ? { blockId: row.blockId, lessonId: row.lessonId } : null
  }

  async findArtSlotFillers(
    courseId: string,
    names: readonly string[],
  ): Promise<Map<string, ArtSlotFiller>> {
    if (!names.length) return new Map()
    // A mesma leitura da conferência do curso: sem blocos arquivados e com a parte da aula.
    return artSlotFillers(await listArtSlotBlocks(this.db, courseId), names)
  }

  async countLessonsByCourseIds(courseIds: string[]): Promise<Map<string, number>> {
    if (courseIds.length === 0) return new Map()
    const rows = await this.db
      .select({ courseId: lessons.courseId, c: count() })
      .from(lessons)
      .where(and(inArray(lessons.courseId, courseIds), isNull(lessons.archivedAt)))
      .groupBy(lessons.courseId)
    return new Map(rows.map((r) => [r.courseId, r.c]))
  }

  async countPublishedLessonsByCourseIds(courseIds: string[]): Promise<Map<string, number>> {
    if (courseIds.length === 0) return new Map()
    await this.beforeSql()
    const rows = await this.db
      .select({ courseId: lessons.courseId, c: count() })
      .from(lessons)
      .innerJoin(modules, eq(modules.id, lessons.moduleId))
      .where(and(inArray(lessons.courseId, courseIds), publishedLessonPredicate()))
      .groupBy(lessons.courseId)
    return new Map(rows.map((r) => [r.courseId, r.c]))
  }
}
