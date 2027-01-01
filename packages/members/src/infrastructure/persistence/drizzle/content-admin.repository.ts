import { randomUUID } from 'node:crypto'
import { DEFAULT_WORKLOAD_HOURS } from '@sistemazero/core/course/certificate'
import {
  LIVE_COHORT_ELIGIBLE_KEY,
  recordedCourseLiveCohortEligible,
} from '@sistemazero/core/course/modality'
import { remapTools } from '@sistemazero/core/course-tools'
import { ValidationError } from '@sistemazero/core/errors'
import {
  isPdfAttachment,
  lessonStudioProjectExampleIssues,
  remapStudioExampleContent,
} from '@sistemazero/core/learning'
import {
  preserveCoursePedagogicalClassifications,
  withoutCoursePedagogicalClassifications,
} from '@sistemazero/core/learning-difficulty'
import { and, asc, count, eq, inArray, isNull, ne, or, type SQL, sql } from 'drizzle-orm'
import { blockRevisionFingerprint } from '../../../domain/course/block-revision'
import {
  type Course,
  type Lesson,
  type LessonAttachment,
  type LessonBlock,
  type Module,
  normalizeSituations,
} from '../../../domain/course/course'
import {
  CloneSameAudienceError,
  CourseCohortSourceLockedError,
  CourseConflictError,
  CourseEquivalenceInUseError,
  CourseModalityLockedError,
  DuplicateSlugError,
  InvalidContentCommandError,
} from '../../../domain/course/course.errors'
import {
  appSpecificDistribution,
  type CourseDistributionChoice,
  distributionFromChoice,
} from '../../../domain/course/course-distribution'
import { curriculumParkingPositions } from '../../../domain/course/curriculum-order'
import {
  type LessonBlockContent,
  type LessonBlockKind,
  pintaAssetKindOf,
  remapBlockAttachmentIds,
} from '../../../domain/course/lesson-block'
import { quizGateFingerprint } from '../../../domain/course/quiz'
import {
  assertNoLegacyStudioExamples,
  preserveStudioExamplesForLegacyWrite,
} from '../../../domain/course/studio-project-examples'
import type {
  AttachmentFields,
  CloneCourseOverrides,
  ContentAdminRepository,
  CourseFields,
  LessonFields,
  ListCoursesAdminFilter,
  ModuleFields,
} from '../../../domain/ports/content-admin-repository.port'
import type { StudioAuthoringPolicy } from '../../../domain/studio/authoring-policy'
import type { StudioChainCandidate } from '../../../domain/studio/chain-environment'
import { listArtSlotBlocks } from './art-slots.repository'
import { grantPastCompletions } from './course-tool-grants'
import type { Database } from './db'
import { withEditorialPublicationInTransaction } from './editorial-publication-transaction'
import { lessonContentAvailable } from './lesson-availability'
import { lockLessonStructure, syncLessonStructure } from './lesson-structure'
import {
  courseEquivalences,
  courses,
  lessonAttachments,
  lessonBlocks,
  lessonCompletions,
  lessonStructures,
  lessons,
  liveCohorts,
  modules,
  quizAttempts,
} from './schema'
import {
  claimStudioChains,
  findStudioBlockChain,
  preserveStudioChainsForLessons,
} from './studio-chain.repository'
import {
  assertDraftStudioExampleTransport,
  assertPublishedStudioExamples,
} from './studio-examples-publication-gate'
import { JAVASCRIPT_TRIM_CHARACTERS } from './text-normalization'

type CourseRow = typeof courses.$inferSelect
type ModuleRow = typeof modules.$inferSelect
type LessonRow = typeof lessons.$inferSelect
type BlockRow = typeof lessonBlocks.$inferSelect
type AttachmentRow = typeof lessonAttachments.$inferSelect

const toCourse = (r: CourseRow): Course => ({
  id: r.id,
  version: r.version,
  slug: r.slug,
  title: r.title,
  subtitle: r.subtitle,
  description: r.description,
  trailBadge: r.trailBadge,
  coverImageUrl: r.coverImageUrl,
  presenterName: r.presenterName ?? null,
  presenterPhotoUrl: r.presenterPhotoUrl ?? null,
  status: r.status,
  audience: r.audience,
  sequentialLock: r.sequentialLock,
  courseTools: r.courseTools,
  videoBeforeActivity: r.videoBeforeActivity,
  workloadHours: r.workloadHours,
  modality: r.modality,
  learner: r.learner,
  level: r.level,
  track: r.track,
  metadata: r.metadata ?? null,
  publishedAt: r.publishedAt ?? null,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
})
const toModule = (r: ModuleRow): Module => ({
  id: r.id,
  courseId: r.courseId,
  title: r.title,
  summary: r.summary,
  animation: r.animation,
  sortOrder: r.sortOrder,
})
const toLesson = (r: LessonRow): Lesson => ({
  id: r.id,
  moduleId: r.moduleId,
  courseId: r.courseId,
  slug: r.slug,
  title: r.title,
  sortOrder: r.sortOrder,
  estimatedMinutes: r.estimatedMinutes,
  isPublished: r.isPublished,
})
const toBlock = (r: BlockRow): LessonBlock => ({
  id: r.id,
  lessonId: r.lessonId,
  kind: r.kind,
  sortOrder: r.sortOrder,
  content: r.content,
  contentRevision: r.contentRevision,
})
const toAttachment = (r: AttachmentRow): LessonAttachment => ({
  id: r.id,
  lessonId: r.lessonId,
  label: r.label,
  url: r.url,
  fileType: r.fileType,
  sizeBytes: r.sizeBytes,
  zappyStudentNotebook: r.zappyStudentNotebook,
  sortOrder: r.sortOrder,
})

/**
 * 23505 = unique_violation. O drizzle-orm (≥ 0.44) ENVELOPA o erro do driver em
 * `DrizzleQueryError`, com o `PostgresError` original em `cause` — checar só o
 * topo deixava a corrida de slug duplicado virar 500 em vez de 409 (mesmo gotcha
 * pego no auth contra Postgres real). Caminha a cadeia de `cause` (com teto).
 */
const SORT_ORDER_UNIQUE_CONSTRAINTS = new Set([
  'modules_course_sort_order_uq',
  'lessons_module_sort_order_uq',
  'lesson_blocks_lesson_sort_order_uq',
  'lesson_attachments_lesson_sort_order_uq',
])

const SLUG_UNIQUE_CONSTRAINTS = new Set(['courses_slug_uq', 'lessons_course_slug_uq'])

// Deslocamento p/ "estacionar" linhas num intervalo negativo disjunto durante a
// reordenação (ver os métodos `reorder*`). Maior que qualquer nº realista de
// irmãos (módulos/aulas/blocos/anexos) → o intervalo [-OFFSET, -OFFSET+n) nunca
// colide com a faixa final 0..n-1.
const REORDER_PARK_OFFSET = 1_000_000

function uniqueViolationConstraint(error: unknown): string | null {
  let current: unknown = error
  for (let depth = 0; depth < 5 && typeof current === 'object' && current !== null; depth++) {
    const candidate = current as { code?: unknown; constraint?: unknown }
    if (candidate.code === '23505') {
      return typeof candidate.constraint === 'string' ? candidate.constraint : ''
    }
    current = (current as { cause?: unknown }).cause
  }
  return null
}

/**
 * Metadata do curso no CREATE: só as chaves geridas pelo form. Sem nenhuma delas o
 * campo fica `null` (o jsonb é um saco de extras livres — nunca um objeto vazio).
 */
function buildCourseMetadata(fields: CourseFields): Record<string, unknown> | null {
  const metadata: Record<string, unknown> = {}
  if (fields.salesPageUrl) metadata.salesPageUrl = fields.salesPageUrl
  if (fields.salesOfferRef) metadata.salesOfferRef = fields.salesOfferRef
  if (fields.deliverable?.trim()) metadata.deliverable = fields.deliverable.trim()
  const situations = normalizeSituations(fields.situations)
  if (situations.length > 0) metadata.situations = situations
  // ⚠️ TRIM antes de guardar (e não só p/ filtrar): um id com espaço sobreviveria aqui e
  // nunca casaria com o catálogo do studio — bloco que a criança ganhou e nunca aparece.
  // Espelha o `normalizeUnlockBlocks` do caminho de UPDATE.
  const blocks = (fields.studioUnlockBlocks ?? [])
    .map((type) => type.trim())
    .filter((type) => type.length > 0)
  if (blocks.length > 0) metadata.studioUnlockBlocks = [...new Set(blocks)]
  // Só o curso gravado leva "pode ser usado em turma ao vivo" (o ao vivo já é de turma).
  if (fields.liveCohortEligible && (fields.modality ?? 'recorded') === 'recorded')
    metadata[LIVE_COHORT_ELIGIBLE_KEY] = true
  return Object.keys(metadata).length > 0 ? metadata : null
}

function isSlugUniqueViolation(error: unknown): boolean {
  const constraint = uniqueViolationConstraint(error)
  return constraint === '' || (constraint !== null && SLUG_UNIQUE_CONSTRAINTS.has(constraint))
}

function isSortOrderUniqueViolation(error: unknown): boolean {
  const constraint = uniqueViolationConstraint(error)
  return constraint !== null && SORT_ORDER_UNIQUE_CONSTRAINTS.has(constraint)
}

async function retrySortOrderCollision<T>(operation: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await operation()
    } catch (error) {
      if (!isSortOrderUniqueViolation(error) || attempt >= 4) throw error
    }
  }
}

/**
 * ⚠️ Editar um bloco NUNCA apaga `studio_submissions`. A entrega é TRABALHO do
 * aluno: é o "save na nuvem" que restaura o editor num navegador novo, a fonte
 * do carryover da cadeia e o registro da fila do professor. A regra antiga
 * ("qualquer mudança de conteúdo apaga as entregas do bloco") destruiu entregas
 * reais em produção (08/2026): o snapshot do `initialProject` re-serializado
 * pelo admin quase nunca é byte-igual ao salvo (normalizações/migrações do
 * editor embutido), então TODO salvar de bloco Estúdio descartava os projetos
 * enviados de TODOS os alunos do bloco — o aluno via "você ainda não enviou
 * nenhum projeto" e o professor perdia a fila.
 *
 * Quiz segue apagando as TENTATIVAS quando as questões/nota de corte mudam
 * (histórico de respostas de questões que não existem mais — não é trabalho
 * autoral). Estúdio e Pinta não têm correção na entrega (a auto-correção do bloco
 * saiu em 18/10/2026; os objetivos são da parte): editar o bloco não toca a entrega.
 */
// A régua mora no domínio (`quizGateFingerprint`), para o fake dos testes usar a MESMA.
export { quizGateFingerprint }

type DatabaseTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type DatabaseExecutor = Database | DatabaseTransaction

/**
 * Jornada única (J6): o curso está preso à Jornada pelo mesmo critério da regra única do banco
 * (`members.sync_course_distribution()`, 0250), que o devolveria à Jornada na publicação seguinte:
 * citado na última revisão do currículo, canônico de uma equivalência provada ou gerado pelo seed
 * (sem ser um clone). Lote FC2 (07/12/2026): o editor do currículo saiu, então a âncora é
 * permanente e a recusa diz o caminho de hoje (faixas e trilhas decidem quem vê o curso).
 */
async function sharedJourneyAnchor(
  tx: Pick<Database, 'execute'>,
  courseId: string,
  metadata: unknown,
): Promise<boolean> {
  const meta = metadata && typeof metadata === 'object' ? (metadata as Record<string, unknown>) : {}
  if ('creatorSeed' in meta && !('clonedFrom' in meta)) return true
  const [row] = await tx.execute<{ anchored: boolean }>(sql`
    select exists (
      select 1 from members.course_equivalences where canonical_course_id = ${courseId}
    ) or exists (
      select 1 from (
        select curriculum from members.creator_journey_curriculum_revisions
        order by version desc limit 1
      ) latest, jsonb_path_query(latest.curriculum, '$.** ? (@.type() == "string")') v
      where lower(v #>> '{}') = lower(${courseId})
    ) as anchored`)
  return row?.anchored === true
}

export class DrizzleContentAdminRepository implements ContentAdminRepository {
  constructor(
    private readonly db: DatabaseExecutor,
    private readonly studioPolicy?: StudioAuthoringPolicy,
  ) {}

  // ── Cursos ──────────────────────────────────────────────────────────────
  async listCoursesAdmin(
    filter: ListCoursesAdminFilter,
  ): Promise<{ items: Course[]; total: number }> {
    const clauses: SQL[] = []
    const q = filter.q?.trim()
    if (q) {
      // Escapa os curingas do LIKE (`%`/`_`) e o próprio escape (`\`) — um `q`
      // com `%` viraria match-tudo (busca literal, não padrão).
      const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`
      const m = sql`(${courses.title} ilike ${like} or ${courses.slug} ilike ${like} or ${courses.id}::text = ${q})`
      clauses.push(m)
    }
    if (filter.status) clauses.push(eq(courses.status, filter.status))
    if (filter.audience) clauses.push(eq(courses.audience, filter.audience))
    if (filter.modality) clauses.push(eq(courses.modality, filter.modality))
    if (filter.learner) clauses.push(eq(courses.learner, filter.learner))
    // Mesmo recorte na página e no total. Uma linha por curso, inclusive na Jornada.
    const catalog = filter.catalog
    if (catalog === 'legacy') clauses.push(eq(courses.origin, 'journey_copy'))
    else if (catalog === 'shared_journey') clauses.push(eq(courses.origin, 'shared_journey'))
    else if (catalog && catalog !== 'all') {
      clauses.push(
        sql`(${courses.origin}='shared_journey' or (${courses.origin}='app_specific' and ${courses.destination}=${catalog}))`,
      )
    }
    const where = clauses.length > 0 ? and(...clauses) : undefined

    const [rows, [counted]] = await Promise.all([
      this.db
        .select()
        .from(courses)
        .where(where)
        .orderBy(asc(courses.title), asc(courses.id))
        .limit(filter.limit)
        .offset(filter.offset),
      this.db.select({ c: count() }).from(courses).where(where),
    ])
    return { items: rows.map(toCourse), total: counted?.c ?? 0 }
  }

  async listPublishedLessonTitlesWithChildOnlyBlocks(courseId: string): Promise<string[]> {
    const rows = await this.db
      .selectDistinct({ title: lessons.title })
      .from(lessonBlocks)
      .innerJoin(lessons, eq(lessonBlocks.lessonId, lessons.id))
      .where(
        and(
          eq(lessons.courseId, courseId),
          eq(lessons.isPublished, true),
          isNull(lessonBlocks.archivedAt),
          inArray(lessonBlocks.kind, ['studio', 'pinta', 'molda', 'pensa']),
          lessonContentAvailable(lessons.id),
        ),
      )
    return rows.map((row) => row.title)
  }

  async createCourse(fields: CourseFields): Promise<Course> {
    const now = new Date()
    const row = {
      id: randomUUID(),
      version: 0,
      slug: fields.slug,
      title: fields.title,
      subtitle: fields.subtitle,
      description: fields.description,
      trailBadge: fields.trailBadge,
      coverImageUrl: fields.coverImageUrl,
      // Quem apresenta (0336): ausente no create = sem.
      presenterName: fields.presenterName ?? null,
      presenterPhotoUrl: fields.presenterPhotoUrl ?? null,
      status: fields.status,
      // O service normaliza `audience` no create; o `?? 'adult'` cobre chamadas diretas.
      audience: fields.audience ?? ('adult' as const),
      // Idem: o service normaliza; `?? true` cobre chamada direta (padrão LIGADO).
      sequentialLock: fields.sequentialLock ?? true,
      // Idem: `?? false` cobre chamada direta (padrão DESLIGADO).
      courseTools: fields.courseTools,
      videoBeforeActivity: fields.videoBeforeActivity ?? false,
      workloadHours: fields.workloadHours ?? DEFAULT_WORKLOAD_HOURS,
      // Idem: o service normaliza; `?? 'iniciante'` cobre chamada direta.
      level: fields.level ?? ('iniciante' as const),
      // Idem: `?? '2d'` cobre chamada direta.
      track: fields.track ?? ('2d' as const),
      // Idem: o service normaliza; `?? 'recorded'` cobre chamada direta.
      modality: fields.modality ?? ('recorded' as const),
      // Idem: o service normaliza; `?? 'child'` cobre chamada direta.
      learner: fields.learner ?? ('child' as const),
      // `salesPageUrl` e `studioUnlockBlocks` moram no metadata (jsonb) — as duas
      // chaves geridas pelo form do curso (a 2ª é o currículo do Estúdio livre).
      metadata: buildCourseMetadata(fields),
      // Primeira ida ao ar: o curso que já nasce publicado tem a data de agora.
      publishedAt: fields.status === 'published' ? now : null,
      createdAt: now,
      updatedAt: now,
    }
    const distribution = fields.distribution
      ? distributionFromChoice(fields.distribution)
      : appSpecificDistribution(row)
    try {
      await this.db.insert(courses).values({ ...row, ...distribution })
    } catch (error) {
      if (isSlugUniqueViolation(error))
        throw new DuplicateSlugError('Já existe um curso com esse slug')
      throw error
    }
    return toCourse({ ...row, ...distribution } as CourseRow)
  }

  async cloneCourseTree(
    sourceCourseId: string,
    overrides: CloneCourseOverrides,
  ): Promise<Course | null> {
    // Transação única: ou a árvore inteira nasce, ou nada. Queries SEQUENCIAIS
    // (mesma sessão do postgres.js — sem Promise.all dentro da txn).
    return this.db.transaction(async (tx) => {
      const [src] = await tx
        .select()
        .from(courses)
        .where(eq(courses.id, sourceCourseId))
        .limit(1)
        .for('update')
      if (!src) return null
      // As validações que dependem da origem pertencem à mesma transação que
      // materializa o fork; validar só no service deixava uma janela TOCTOU.
      if (src.audience === overrides.audience && src.modality === overrides.modality)
        throw new CloneSameAudienceError()
      if (
        src.version !== overrides.expectedSourceVersion ||
        src.audience !== overrides.expectedSourceAudience
      ) {
        throw new CourseConflictError()
      }

      const now = new Date()
      // O clone não leva o planejamento do seed da Jornada (`creatorSeed`, lote FC1): as aulas
      // planejadas não são mais conferidas e o clone, com `clonedFrom`, nunca foi da Jornada.
      const { creatorSeed: _creatorSeed, ...sourceMetadata } =
        (src.metadata as Record<string, unknown> | null) ?? {}
      const metadata: Record<string, unknown> = {
        ...withoutCoursePedagogicalClassifications(sourceMetadata),
        clonedFrom: src.slug,
      }

      const row = {
        id: randomUUID(),
        version: 0,
        slug: overrides.slug,
        title: overrides.title,
        subtitle: src.subtitle,
        description: src.description,
        trailBadge: src.trailBadge,
        coverImageUrl: src.coverImageUrl,
        // O clone leva quem apresenta, como a capa.
        presenterName: src.presenterName,
        presenterPhotoUrl: src.presenterPhotoUrl,
        status: 'draft' as const,
        audience: overrides.audience,
        sequentialLock: src.sequentialLock,
        courseTools: null as typeof src.courseTools,
        videoBeforeActivity: src.videoBeforeActivity,
        workloadHours: src.workloadHours,
        level: src.level,
        track: src.track,
        // A modalidade pedida (o service usa a da origem quando o pedido não diz).
        modality: overrides.modality,
        learner: overrides.learner,
        metadata,
        createdAt: now,
        updatedAt: now,
      }
      try {
        // O clone nunca herda a Jornada: nasce específico, como o cadastro.
        await tx.insert(courses).values({ ...row, ...appSpecificDistribution(row) })
      } catch (error) {
        if (isSlugUniqueViolation(error))
          throw new DuplicateSlugError('Já existe um curso com esse slug')
        throw error
      }

      const srcModules = await tx
        .select()
        .from(modules)
        .where(and(eq(modules.courseId, src.id), isNull(modules.archivedAt)))
      const srcLessons = await tx
        .select()
        .from(lessons)
        .where(and(eq(lessons.courseId, src.id), isNull(lessons.archivedAt)))
      const lessonIds = srcLessons.map((l) => l.id)
      for (const lessonId of [...lessonIds].sort()) await lockLessonStructure(tx, lessonId)
      const srcBlocks =
        lessonIds.length > 0
          ? await tx
              .select()
              .from(lessonBlocks)
              .where(
                and(isNull(lessonBlocks.archivedAt), inArray(lessonBlocks.lessonId, lessonIds)),
              )
          : []
      const srcAttachments =
        lessonIds.length > 0
          ? await tx
              .select()
              .from(lessonAttachments)
              .where(inArray(lessonAttachments.lessonId, lessonIds))
          : []

      const blockIdMap = new Map(srcBlocks.map((block) => [block.id, randomUUID()]))
      const moduleIdMap = new Map(srcModules.map((m) => [m.id, randomUUID()]))
      const lessonIdMap = new Map(srcLessons.map((l) => [l.id, randomUUID()]))
      if (src.courseTools) {
        row.courseTools = remapTools(src.courseTools, (id) => lessonIdMap.get(id))
        await tx.update(courses).set({ courseTools: row.courseTools }).where(eq(courses.id, row.id))
      }
      const structures =
        lessonIds.length > 0
          ? await tx
              .select()
              .from(lessonStructures)
              .where(inArray(lessonStructures.lessonId, lessonIds))
          : []
      const sectionIdMap = new Map(
        structures.flatMap((structure) =>
          structure.sections.map((section) => [section.id, randomUUID()] as const),
        ),
      )
      const clonedSectionId = (sectionId: string) => {
        const mapped = sectionIdMap.get(sectionId)
        if (!mapped) throw new Error('Parte ausente no mapa do clone')
        return mapped
      }
      // Os anexos ganham ids novos, e os blocos que os citam (e-book, materiais) acompanham.
      const attachmentIdMap = new Map(srcAttachments.map((a) => [a.id, randomUUID()]))
      const clonedContents = new Map(
        srcBlocks.map((block) => [
          block.id,
          remapBlockAttachmentIds(
            remapStudioExampleContent(block.content, (sectionId) => sectionIdMap.get(sectionId)),
            (id) => attachmentIdMap.get(id),
          ),
        ]),
      )
      // The full target context is checked before any cloned registry is persisted.
      for (const lesson of srcLessons) {
        const structure = structures.find((entry) => entry.lessonId === lesson.id)
        const targetSections = (structure?.sections ?? []).map((section) => ({
          id: clonedSectionId(section.id),
          workspaceBlockId: section.workspaceBlockId
            ? (blockIdMap.get(section.workspaceBlockId) ?? null)
            : null,
        }))
        const targetBlocks = srcBlocks
          .filter((block) => block.lessonId === lesson.id)
          .map((block) => ({
            id: blockIdMap.get(block.id) ?? '',
            content: clonedContents.get(block.id),
          }))
        const [issue] = lessonStudioProjectExampleIssues(targetSections, targetBlocks)
        if (issue) throw new ValidationError(issue.message)
      }
      if (srcModules.length > 0) {
        await tx.insert(modules).values(
          srcModules.map((m) => ({
            id: moduleIdMap.get(m.id) as string,
            courseId: row.id,
            title: m.title,
            summary: m.summary,
            animation: m.animation,
            sortOrder: m.sortOrder,
            createdAt: now,
            updatedAt: now,
          })),
        )
      }
      if (srcLessons.length > 0) {
        await tx.insert(lessons).values(
          srcLessons.map((l) => ({
            id: lessonIdMap.get(l.id) as string,
            moduleId: moduleIdMap.get(l.moduleId) as string,
            courseId: row.id,
            slug: l.slug,
            title: l.title,
            sortOrder: l.sortOrder,
            estimatedMinutes: l.estimatedMinutes,
            isPublished: l.isPublished,
            createdAt: now,
            updatedAt: now,
          })),
        )
      }
      if (srcBlocks.length > 0) {
        await tx.insert(lessonBlocks).values(
          srcBlocks.map((b) => ({
            id: blockIdMap.get(b.id) as string,
            lessonId: lessonIdMap.get(b.lessonId) as string,
            kind: b.kind,
            sortOrder: b.sortOrder,
            content: clonedContents.get(b.id) ?? b.content,
            // Conteúdo idêntico = mesma revisão (o Zappy não re-extrai à toa).
            contentRevision: b.contentRevision,
          })),
        )
      }
      if (lessonIds.length > 0) {
        for (const structure of structures) {
          const targetLessonId = lessonIdMap.get(structure.lessonId)
          if (!targetLessonId) throw new Error('Aula ausente no mapa do clone')
          await tx.insert(lessonStructures).values({
            lessonId: targetLessonId,
            revision: randomUUID(),
            sections: structure.sections.map((section) => ({
              ...section,
              id: clonedSectionId(section.id),
              blockIds: section.blockIds.map((id) => {
                const mapped = blockIdMap.get(id)
                if (!mapped) throw new Error('Bloco ausente no mapa do clone')
                return mapped
              }),
              ...(section.completion
                ? {
                    completion: {
                      ...section.completion,
                      blockIds: section.completion.blockIds.map((id) => {
                        const mapped = blockIdMap.get(id)
                        if (!mapped) throw new Error('Critério ausente no mapa do clone')
                        return mapped
                      }),
                      ...(section.completion.materialItems
                        ? {
                            materialItems: section.completion.materialItems.map((item) => {
                              const mapped = blockIdMap.get(item.blockId)
                              if (!mapped)
                                throw new Error('Material obrigatório ausente no mapa do clone')
                              return { ...item, blockId: mapped }
                            }),
                          }
                        : {}),
                    },
                  }
                : {}),
              workspaceBlockId: section.workspaceBlockId
                ? (blockIdMap.get(section.workspaceBlockId) ?? null)
                : null,
            })),
          })
        }
      }
      if (srcAttachments.length > 0) {
        await tx.insert(lessonAttachments).values(
          srcAttachments.map((a) => ({
            id: attachmentIdMap.get(a.id) as string,
            lessonId: lessonIdMap.get(a.lessonId) as string,
            label: a.label,
            url: a.url,
            fileType: a.fileType,
            sizeBytes: a.sizeBytes,
            zappyStudentNotebook: a.zappyStudentNotebook,
            sortOrder: a.sortOrder,
          })),
        )
      }
      for (const lessonId of [...lessonIdMap.values()].sort()) {
        await lockLessonStructure(tx, lessonId)
        await assertPublishedStudioExamples(tx, lessonId, this.studioPolicy, row.slug)
      }
      return toCourse(row as CourseRow)
    })
  }

  async updateCourse(course: Course, distribution?: CourseDistributionChoice): Promise<boolean> {
    // O caso de uso recebe a versão que o editor leu e a propaga até aqui. Não
    // reler a versão: isso aceitaria um payload velho e perderia a edição alheia.
    const expectedVersion = course.version
    try {
      return await this.db.transaction(async (tx) => {
        // A troca de origem segue a ordem da publicação da Jornada: a fonte curricular antes do
        // curso (a publicação pode citar este curso ao mesmo tempo).
        if (distribution)
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended('creator-journey-curriculum', 0))`,
          )
        const [previous] = await tx
          .select({
            status: courses.status,
            modality: courses.modality,
            slug: courses.slug,
            origin: courses.origin,
            courseTools: courses.courseTools,
            metadata: courses.metadata,
          })
          .from(courses)
          .where(eq(courses.id, course.id))
          .for('update')
        if (
          distribution &&
          distribution !== 'shared_journey' &&
          previous?.origin === 'shared_journey' &&
          (await sharedJourneyAnchor(tx, course.id, previous.metadata))
        )
          throw new InvalidContentCommandError(
            'Este curso é canônico (Kids, Família e Escola) e a origem dele não muda: ele está no último currículo da Jornada antiga, foi gerado por ela ou recebeu o histórico de uma cópia antiga. Para decidir quem o vê, use as faixas e as trilhas do curso.',
          )
        // Trocar a modalidade só sem turma: a turma das oficinas é feita das aulas do curso ao
        // vivo. Conferido sob a trava do curso (a turma guarda o `courseId` no documento).
        // A mesma régua vale para desmarcar "pode ser usado em turma ao vivo" num curso gravado:
        // a turma dele é feita das aulas desse curso.
        const modalityChanged = previous !== undefined && previous.modality !== course.modality
        const cohortSourceDropped =
          previous !== undefined &&
          !modalityChanged &&
          recordedCourseLiveCohortEligible({
            modality: previous.modality,
            metadata: previous.metadata,
          }) &&
          !recordedCourseLiveCohortEligible({
            modality: course.modality,
            metadata: course.metadata,
          })
        if (modalityChanged || cohortSourceDropped) {
          const [cohort] = await tx
            .select({ id: liveCohorts.id })
            .from(liveCohorts)
            .where(sql`${liveCohorts.document}->>'courseId' = ${course.id}`)
            .limit(1)
          if (cohort && modalityChanged) throw new CourseModalityLockedError()
          if (cohort) throw new CourseCohortSourceLockedError()
        }
        return withEditorialPublicationInTransaction(
          tx,
          { kind: 'course', id: course.id },
          course.status === 'published' ? { goingLive: previous?.status !== 'published' } : null,
          async () => {
            const updated = await tx
              .update(courses)
              .set({
                slug: course.slug,
                title: course.title,
                subtitle: course.subtitle,
                description: course.description,
                trailBadge: course.trailBadge,
                coverImageUrl: course.coverImageUrl,
                // Quem apresenta: o serviço já juntou com o guardado; o curso montado sem o campo
                // (ausente) não mexe na coluna.
                ...(course.presenterName !== undefined
                  ? { presenterName: course.presenterName }
                  : {}),
                ...(course.presenterPhotoUrl !== undefined
                  ? { presenterPhotoUrl: course.presenterPhotoUrl }
                  : {}),
                status: course.status,
                audience: course.audience,
                sequentialLock: course.sequentialLock,
                courseTools: course.courseTools,
                videoBeforeActivity: course.videoBeforeActivity,
                workloadHours: course.workloadHours,
                level: course.level,
                track: course.track,
                // Lote FC1: a posição antiga na Jornada sai ao salvar (o neutro que os CHECKs
                // aceitam). Nada mais grava uma posição; assim a troca de nível, eixo, público,
                // modalidade ou "Para quem" de um curso antigo nunca esbarra nos CHECKs da
                // posição (`courses_career_slot_check`, `courses_live_off_journey_check`,
                // `courses_parents_off_journey_check`) nem no índice único da posição.
                careerSlot: null,
                journeyRole: 'reward',
                modality: course.modality,
                learner: course.learner,
                // A classificação por faixa só muda na rota band-markings. O valor atual,
                // relido sob a trava, prevalece sobre o retrato antigo do formulário geral.
                metadata: preserveCoursePedagogicalClassifications(
                  course.metadata,
                  previous?.metadata,
                ),
                ...(distribution ? distributionFromChoice(distribution) : {}),
                // Primeira ida ao ar: grava só quando ainda não tem; republicar não muda a data.
                ...(course.status === 'published'
                  ? { publishedAt: sql`coalesce(${courses.publishedAt}, now())` }
                  : {}),
                updatedAt: new Date(),
                version: expectedVersion + 1,
              })
              .where(and(eq(courses.id, course.id), eq(courses.version, expectedVersion)))
              .returning({ id: courses.id })
            if (updated.length && course.courseTools?.enabled.length)
              await grantPastCompletions(
                tx,
                course.id,
                previous?.courseTools,
                course.courseTools,
                course.updatedAt,
              )
            if (updated.length && previous?.slug !== course.slug) {
              const courseLessons = await tx
                .select({ id: lessons.id })
                .from(lessons)
                .where(eq(lessons.courseId, course.id))
                .orderBy(asc(lessons.id))
              for (const lesson of courseLessons) {
                await lockLessonStructure(tx, lesson.id)
                await assertPublishedStudioExamples(tx, lesson.id, this.studioPolicy, course.slug)
                await assertDraftStudioExampleTransport(tx, lesson.id, course.slug)
              }
            }
            return updated.length > 0
          },
          (result) => result,
        )
      })
    } catch (error) {
      if (isSlugUniqueViolation(error))
        throw new DuplicateSlugError('Já existe um curso com esse slug')
      throw error
    }
  }

  async courseHasLearnerFacts(courseId: string): Promise<boolean> {
    const [row] = await this.db.execute<{ found: boolean }>(sql`select (
      exists (select 1 from members.lesson_completions where course_id = ${courseId}::uuid)
      or exists (select 1 from members.lesson_progress where course_id = ${courseId}::uuid)
      or exists (select 1 from members.studio_submissions where course_id = ${courseId}::uuid)
      or exists (select 1 from members.course_ratings where course_id = ${courseId}::uuid)
      or exists (select 1 from members.lesson_material_downloads where course_id = ${courseId}::uuid)
    ) as found`)
    return row?.found === true
  }

  async countPublishedLessons(
    courseId: string,
    opts?: { excludeLessonId?: string; excludeModuleId?: string },
  ): Promise<number> {
    const clauses: SQL[] = [eq(lessons.courseId, courseId), eq(lessons.isPublished, true)]
    if (opts?.excludeLessonId) clauses.push(ne(lessons.id, opts.excludeLessonId))
    if (opts?.excludeModuleId) clauses.push(ne(lessons.moduleId, opts.excludeModuleId))
    const [row] = await this.db
      .select({ c: count() })
      .from(lessons)
      .where(and(...clauses))
    return row?.c ?? 0
  }

  async deleteCourse(id: string): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      // Jornada única: a equivalência prende a cópia antiga e o curso canônico (FK restrict).
      const [equivalence] = await tx
        .select({ id: courseEquivalences.legacyCourseId })
        .from(courseEquivalences)
        .where(
          or(
            eq(courseEquivalences.legacyCourseId, id),
            eq(courseEquivalences.canonicalCourseId, id),
          ),
        )
        .limit(1)
      if (equivalence) throw new CourseEquivalenceInUseError()
      await tx.delete(lessonCompletions).where(eq(lessonCompletions.courseId, id))
      const deleted = await tx
        .delete(courses)
        .where(eq(courses.id, id))
        .returning({ id: courses.id })
      return deleted.length > 0
    })
  }

  // ── Módulos ─────────────────────────────────────────────────────────────
  async findModuleById(id: string): Promise<Module | null> {
    const [row] = await this.db
      .select()
      .from(modules)
      .where(and(eq(modules.id, id), isNull(modules.archivedAt)))
      .limit(1)
    return row ? toModule(row) : null
  }

  async createModule(courseId: string, fields: ModuleFields): Promise<Module> {
    return retrySortOrderCollision(async () => {
      const now = new Date()
      // `max+1` computado DENTRO do INSERT (1 statement). O índice único por
      // pai+sortOrder transforma a corrida concorrente em retry explícito.
      const [row] = await this.db
        .insert(modules)
        .values({
          id: randomUUID(),
          courseId,
          title: fields.title,
          summary: fields.summary,
          animation: fields.animation ?? null,
          sortOrder: sql`coalesce((select max(${modules.sortOrder}) + 1 from ${modules} where ${modules.courseId} = ${courseId} and ${modules.archivedAt} is null), 0)`,
          createdAt: now,
          updatedAt: now,
        })
        .returning()
      if (!row) throw new Error('insert de módulo não retornou a linha')
      return toModule(row)
    })
  }

  async updateModule(id: string, fields: ModuleFields): Promise<Module | null> {
    const [row] = await this.db
      .update(modules)
      .set({
        title: fields.title,
        summary: fields.summary,
        animation: fields.animation,
        updatedAt: new Date(),
      })
      .where(and(eq(modules.id, id), isNull(modules.archivedAt)))
      .returning()
    return row ? toModule(row) : null
  }

  async deleteModule(id: string): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [mod] = await tx
        .select({ courseId: modules.courseId })
        .from(modules)
        .where(eq(modules.id, id))
      const lessonRows = await tx
        .select({ id: lessons.id })
        .from(lessons)
        .where(eq(lessons.moduleId, id))
      const lessonIds = lessonRows.map((r) => r.id)
      if (mod) await preserveStudioChainsForLessons(tx, mod.courseId, lessonIds)
      if (lessonIds.length > 0) {
        await tx.delete(lessonCompletions).where(inArray(lessonCompletions.lessonId, lessonIds))
      }
      const deleted = await tx
        .delete(modules)
        .where(eq(modules.id, id))
        .returning({ id: modules.id })
      return deleted.length > 0
    })
  }

  async listModuleIds(courseId: string): Promise<string[]> {
    const rows = await this.db
      .select({ id: modules.id })
      .from(modules)
      .where(and(eq(modules.courseId, courseId), isNull(modules.archivedAt)))
      .orderBy(asc(modules.sortOrder))
    return rows.map((r) => r.id)
  }

  async reorderModules(courseId: string, orderedIds: string[]): Promise<void> {
    await this.db.transaction(async (tx) => {
      // O índice único (course_id, sort_order) é NÃO-deferível: o Postgres o checa
      // por LINHA, não no fim do statement. Reatribuir 0..n-1 com um UPDATE por
      // linha colidiria com o irmão ainda não movido (ex.: [a:0,b:1]→[b,a] tentaria
      // b:0 com `a` ainda em 0 → 23505 → 500). Fase 1: desloca TODAS as linhas (o
      // serviço garante orderedIds = conjunto completo via assertSameSet) p/ um
      // intervalo negativo abaixo também das grades arquivadas; fase 2 atribui a
      // ordem final. Linhas históricas não são movidas nem reativadas.
      const rows = await tx.select().from(modules).where(eq(modules.courseId, courseId))
      for (const row of curriculumParkingPositions(rows))
        await tx.update(modules).set({ sortOrder: row.sortOrder }).where(eq(modules.id, row.id))
      const now = new Date()
      for (let i = 0; i < orderedIds.length; i++) {
        await tx
          .update(modules)
          .set({ sortOrder: i, updatedAt: now })
          .where(and(eq(modules.id, orderedIds[i] as string), eq(modules.courseId, courseId)))
      }
    })
  }

  // ── Aulas ───────────────────────────────────────────────────────────────
  async findLessonById(id: string): Promise<Lesson | null> {
    const [row] = await this.db
      .select()
      .from(lessons)
      .where(and(eq(lessons.id, id), isNull(lessons.archivedAt)))
      .limit(1)
    return row ? toLesson(row) : null
  }

  async createLesson(moduleId: string, courseId: string, fields: LessonFields): Promise<Lesson> {
    return retrySortOrderCollision(async () => {
      const now = new Date()
      try {
        // `max+1` dentro do INSERT (1 statement) + retry em colisão — ver createModule.
        const [row] = await this.db
          .insert(lessons)
          .values({
            id: randomUUID(),
            moduleId,
            courseId,
            slug: fields.slug,
            title: fields.title,
            sortOrder: sql`coalesce((select max(${lessons.sortOrder}) + 1 from ${lessons} where ${lessons.moduleId} = ${moduleId} and ${lessons.archivedAt} is null), 0)`,
            estimatedMinutes: fields.estimatedMinutes,
            isPublished: fields.isPublished,
            createdAt: now,
            updatedAt: now,
          })
          .returning()
        if (!row) throw new Error('insert de aula não retornou a linha')
        return toLesson(row)
      } catch (error) {
        if (isSlugUniqueViolation(error)) {
          throw new DuplicateSlugError('Já existe uma aula com esse slug neste curso')
        }
        throw error
      }
    })
  }

  async updateLesson(id: string, fields: LessonFields): Promise<Lesson | null> {
    try {
      return await this.db.transaction(async (tx) => {
        const [existing] = await tx
          .select({ courseId: lessons.courseId, isPublished: lessons.isPublished })
          .from(lessons)
          .where(eq(lessons.id, id))
        await lockLessonStructure(tx, id)
        if (fields.isPublished) {
          const [structure] = await tx
            .select()
            .from(lessonStructures)
            .where(eq(lessonStructures.lessonId, id))
          if (structure?.sections.some((section) => section.pendingMedia.length))
            throw new InvalidContentCommandError(
              'Produza e vincule as mídias pendentes antes de publicar a aula.',
            )
        }
        return withEditorialPublicationInTransaction(
          tx,
          { kind: 'lesson', id },
          (fields.isPublished ?? existing?.isPublished)
            ? { goingLive: !existing?.isPublished }
            : null,
          async () => {
            const [row] = await tx
              .update(lessons)
              .set({
                slug: fields.slug,
                title: fields.title,
                estimatedMinutes: fields.estimatedMinutes,
                isPublished: fields.isPublished,
                updatedAt: new Date(),
              })
              .where(eq(lessons.id, id))
              .returning()
            if (row) await assertPublishedStudioExamples(tx, id, this.studioPolicy)
            return row ? toLesson(row) : null
          },
          (result) => result !== null,
        )
      })
    } catch (error) {
      if (isSlugUniqueViolation(error)) {
        throw new DuplicateSlugError('Já existe uma aula com esse slug neste curso')
      }
      throw error
    }
  }

  async deleteLesson(id: string): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ courseId: lessons.courseId })
        .from(lessons)
        .where(eq(lessons.id, id))
      if (existing) await preserveStudioChainsForLessons(tx, existing.courseId, [id])
      await tx.delete(lessonCompletions).where(eq(lessonCompletions.lessonId, id))
      const deleted = await tx
        .delete(lessons)
        .where(eq(lessons.id, id))
        .returning({ id: lessons.id })
      return deleted.length > 0
    })
  }

  async listLessonIds(moduleId: string): Promise<string[]> {
    const rows = await this.db
      .select({ id: lessons.id })
      .from(lessons)
      .where(and(eq(lessons.moduleId, moduleId), isNull(lessons.archivedAt)))
      .orderBy(asc(lessons.sortOrder))
    return rows.map((r) => r.id)
  }

  async reorderLessons(moduleId: string, orderedIds: string[]): Promise<void> {
    await this.db.transaction(async (tx) => {
      // Fase 1 estaciona em faixa negativa, fase 2 atribui a ordem final — sem
      // colidir com o índice único (module_id, sort_order). Ver reorderModules.
      const rows = await tx.select().from(lessons).where(eq(lessons.moduleId, moduleId))
      for (const row of curriculumParkingPositions(rows))
        await tx.update(lessons).set({ sortOrder: row.sortOrder }).where(eq(lessons.id, row.id))
      const now = new Date()
      for (let i = 0; i < orderedIds.length; i++) {
        await tx
          .update(lessons)
          .set({ sortOrder: i, updatedAt: now })
          .where(and(eq(lessons.id, orderedIds[i] as string), eq(lessons.moduleId, moduleId)))
      }
    })
  }

  // ── Blocos ──────────────────────────────────────────────────────────────
  async createBlock(
    lessonId: string,
    kind: LessonBlockKind,
    content: LessonBlockContent,
  ): Promise<LessonBlock> {
    assertNoLegacyStudioExamples(content)
    return retrySortOrderCollision(async () => {
      // Cada tentativa ganha uma transação própria — ou um SAVEPOINT quando este repositório
      // já está dentro de `withPintaChainLock`. Assim uma colisão 23505 não envenena a
      // transação externa antes de o retry recalcular `max+1`.
      return this.db.transaction(async (tx) => {
        // O lock é por AULA, que é exatamente o agregado da ordenação. Ele cobre também
        // cadeias diferentes e criações sem cadeia, eliminando a corrida de `max+1` entre
        // todos os escritores que passam por este repositório.
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`lesson-block-order:${lessonId}`}, 0))`,
        )
        const [row] = await tx
          .insert(lessonBlocks)
          .values({
            id: randomUUID(),
            lessonId,
            kind,
            sortOrder: sql`coalesce((select max(${lessonBlocks.sortOrder}) + 1 from ${lessonBlocks} where ${lessonBlocks.lessonId} = ${lessonId}), 0)`,
            content,
          })
          .returning()
        if (!row) throw new Error('insert de bloco não retornou a linha')
        await syncLessonStructure(tx, lessonId)
        await assertPublishedStudioExamples(tx, lessonId, this.studioPolicy)
        return toBlock(row)
      })
    })
  }

  async updateBlock(
    id: string,
    kind: LessonBlockKind,
    content: LessonBlockContent,
  ): Promise<LessonBlock | null> {
    return this.db.transaction(async (tx) => {
      const [linkage] = await tx
        .select({ courseId: lessons.courseId, lessonId: lessons.id })
        .from(lessonBlocks)
        .innerJoin(lessons, eq(lessons.id, lessonBlocks.lessonId))
        .where(and(isNull(lessonBlocks.archivedAt), eq(lessonBlocks.id, id)))
      if (linkage) await lockLessonStructure(tx, linkage.lessonId)
      const [current] = await tx
        .select()
        .from(lessonBlocks)
        .where(and(isNull(lessonBlocks.archivedAt), eq(lessonBlocks.id, id)))
        .limit(1)
      if (!current) return null

      content = preserveStudioExamplesForLegacyWrite(content, current.content)

      const quizGateChanged = quizGateFingerprint(current.content) !== quizGateFingerprint(content)
      const [row] = await tx
        .update(lessonBlocks)
        .set({
          kind,
          content,
          contentRevision:
            current.kind === kind &&
            blockRevisionFingerprint(current.content) === blockRevisionFingerprint(content)
              ? current.contentRevision
              : randomUUID().replaceAll('-', ''),
        })
        .where(and(isNull(lessonBlocks.archivedAt), eq(lessonBlocks.id, id)))
        .returning()
      if (!row) return null

      if (quizGateChanged) {
        await tx.delete(quizAttempts).where(eq(quizAttempts.blockId, id))
      }
      await syncLessonStructure(tx, row.lessonId)
      await assertPublishedStudioExamples(tx, row.lessonId, this.studioPolicy)
      return toBlock(row)
    })
  }

  async deleteBlock(id: string): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [block] = await tx
        .select({ lessonId: lessonBlocks.lessonId })
        .from(lessonBlocks)
        .where(and(isNull(lessonBlocks.archivedAt), eq(lessonBlocks.id, id)))
      if (!block) return false
      await lockLessonStructure(tx, block.lessonId)
      const deleted = await tx
        .update(lessonBlocks)
        .set({ archivedAt: new Date() })
        .where(and(isNull(lessonBlocks.archivedAt), eq(lessonBlocks.id, id)))
        .returning({ id: lessonBlocks.id })
      await syncLessonStructure(tx, block.lessonId)
      return deleted.length > 0
    })
  }

  async listBlockIds(lessonId: string): Promise<string[]> {
    const rows = await this.db
      .select({ id: lessonBlocks.id })
      .from(lessonBlocks)
      .where(and(isNull(lessonBlocks.archivedAt), eq(lessonBlocks.lessonId, lessonId)))
      .orderBy(asc(lessonBlocks.sortOrder))
    return rows.map((r) => r.id)
  }

  async reorderBlocks(lessonId: string, orderedIds: string[]): Promise<void> {
    await this.db.transaction(async (tx) => {
      await lockLessonStructure(tx, lessonId)
      // Fase 1 estaciona em faixa negativa, fase 2 atribui a ordem final — sem
      // colidir com o índice único (lesson_id, sort_order). Ver reorderModules.
      await tx
        .update(lessonBlocks)
        .set({ sortOrder: sql`${lessonBlocks.sortOrder} - ${REORDER_PARK_OFFSET}` })
        .where(and(isNull(lessonBlocks.archivedAt), eq(lessonBlocks.lessonId, lessonId)))
      for (let i = 0; i < orderedIds.length; i++) {
        await tx
          .update(lessonBlocks)
          .set({ sortOrder: i })
          .where(
            and(eq(lessonBlocks.id, orderedIds[i] as string), eq(lessonBlocks.lessonId, lessonId)),
          )
      }
      await syncLessonStructure(tx, lessonId, true)
    })
  }

  async findBlockCourseId(id: string): Promise<string | null> {
    const [row] = await this.db
      .select({ courseId: lessons.courseId })
      .from(lessonBlocks)
      .innerJoin(lessons, eq(lessonBlocks.lessonId, lessons.id))
      .where(and(isNull(lessonBlocks.archivedAt), eq(lessonBlocks.id, id)))
      .limit(1)
    return row?.courseId ?? null
  }

  async findBlockLessonId(id: string): Promise<string | null> {
    const [row] = await this.db
      .select({ lessonId: lessonBlocks.lessonId })
      .from(lessonBlocks)
      .where(and(isNull(lessonBlocks.archivedAt), eq(lessonBlocks.id, id)))
      .limit(1)
    return row?.lessonId ?? null
  }

  async lessonHasCertificateBlock(lessonId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ id: lessonBlocks.id })
      .from(lessonBlocks)
      .where(
        and(
          isNull(lessonBlocks.archivedAt),
          eq(lessonBlocks.lessonId, lessonId),
          eq(lessonBlocks.kind, 'certificate'),
        ),
      )
      .limit(1)
    return row !== undefined
  }

  async lessonHasGatingBlock(
    lessonId: string,
    opts: { excludeBlockId?: string } = {},
  ): Promise<boolean> {
    // Espelha `isCompletionGatingBlock` (domain) em SQL: estúdio, Pinta, Molda e "em breve" SEMPRE
    // travam; quiz só com `passingScore` (extração JSONB `->>` devolve NULL quando a
    // chave falta/é null). Mexeu num, mexa no outro — o fake in-memory usa a função do
    // domínio, então uma divergência aqui passaria batida nos testes.
    const gating = or(
      and(
        inArray(lessonBlocks.kind, ['studio', 'pinta', 'molda', 'pensa']),
        sql`coalesce(${lessonBlocks.content}->>'purpose', 'submission') <> 'experiment'`,
      ),
      and(eq(lessonBlocks.kind, 'interactive'), sql`${lessonBlocks.content}->>'required' = 'true'`),
      eq(lessonBlocks.kind, 'coming_soon'),
      and(
        eq(lessonBlocks.kind, 'quiz'),
        sql`${lessonBlocks.content} ->> 'passingScore' is not null`,
      ),
    ) as SQL
    const clauses: SQL[] = [
      isNull(lessonBlocks.archivedAt),
      eq(lessonBlocks.lessonId, lessonId),
      gating,
    ]
    if (opts.excludeBlockId) clauses.push(ne(lessonBlocks.id, opts.excludeBlockId))
    const [row] = await this.db
      .select({ id: lessonBlocks.id })
      .from(lessonBlocks)
      .where(and(...clauses))
      .limit(1)
    return row !== undefined
  }

  async listPintaChainBlocks(
    courseId: string,
    chain: string,
    opts: { excludeBlockId?: string } = {},
  ): Promise<{ blockId: string; lessonTitle: string; assetKind: string | null }[]> {
    // `trim` nos DOIS lados, mesma régua do carryover: o `chain` do serviço já vem trimado, e
    // sem o trim no valor armazenado uma cadeia autorada com espaço sobrando não casaria — a
    // guarda passaria batida e o estado quebrado nasceria mesmo assim.
    const clauses: SQL[] = [
      isNull(lessonBlocks.archivedAt),
      eq(lessons.courseId, courseId),
      eq(lessonBlocks.kind, 'pinta'),
      sql`btrim(${lessonBlocks.content}->>'chain', ${JAVASCRIPT_TRIM_CHARACTERS}) = ${chain}`,
    ]
    if (opts.excludeBlockId) clauses.push(ne(lessonBlocks.id, opts.excludeBlockId))
    // Use the domain classifier for complete model references and historical snapshots.
    // Project only the legacy kind, so this check never transfers old image payloads.
    // Draft lessons remain part of the authoring chain.
    const rows = await this.db
      .select({
        blockId: lessonBlocks.id,
        lessonTitle: lessons.title,
        initialAsset: sql<unknown>`case
          when ${lessonBlocks.content}->'initialAsset'->>'kind' = 'pinta-lesson-model'
            then ${lessonBlocks.content}->'initialAsset'
          else jsonb_build_object('kind', ${lessonBlocks.content}->'initialAsset'->>'kind')
        end`,
      })
      .from(lessonBlocks)
      .innerJoin(lessons, eq(lessonBlocks.lessonId, lessons.id))
      .innerJoin(modules, eq(lessons.moduleId, modules.id))
      .where(and(...clauses))
      .orderBy(asc(modules.sortOrder), asc(lessons.sortOrder), asc(lessonBlocks.sortOrder))
    return rows.map(({ initialAsset, ...row }) => ({
      ...row,
      assetKind: pintaAssetKindOf({ kind: 'pinta', initialAsset }),
    }))
  }

  async withPintaChainLock<T>(
    courseId: string,
    chain: string,
    operation: (repository: ContentAdminRepository) => Promise<T>,
  ): Promise<T> {
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`pinta-chain:${courseId}:${chain}`}, 0))`,
      )
      return operation(new DrizzleContentAdminRepository(tx, this.studioPolicy))
    })
  }

  listArtSlotBlocks(courseId: string) {
    return listArtSlotBlocks(this.db, courseId)
  }

  async withStudioAuthoringLock<T>(
    courseId: string,
    operation: (repository: ContentAdminRepository) => Promise<T>,
  ): Promise<T> {
    return this.db.transaction(async (tx) => {
      await tx
        .select({ id: courses.id })
        .from(courses)
        .where(eq(courses.id, courseId))
        .for('update')
      return operation(new DrizzleContentAdminRepository(tx, this.studioPolicy))
    })
  }

  claimStudioChains(
    courseId: string,
    candidates: StudioChainCandidate[],
    retiring: StudioChainCandidate[] = [],
  ) {
    return claimStudioChains(this.db, courseId, candidates, retiring)
  }

  findStudioBlockChain(blockId: string) {
    return findStudioBlockChain(this.db, blockId)
  }

  async countCertificateBlocks(
    courseId: string,
    opts: { excludeBlockId?: string } = {},
  ): Promise<number> {
    const clauses: SQL[] = [
      isNull(lessonBlocks.archivedAt),
      eq(lessons.courseId, courseId),
      eq(lessonBlocks.kind, 'certificate'),
    ]
    if (opts.excludeBlockId) clauses.push(ne(lessonBlocks.id, opts.excludeBlockId))
    const [row] = await this.db
      .select({ c: count() })
      .from(lessonBlocks)
      .innerJoin(lessons, eq(lessonBlocks.lessonId, lessons.id))
      .where(and(...clauses))
    return row?.c ?? 0
  }

  // ── Anexos ──────────────────────────────────────────────────────────────
  async createAttachment(lessonId: string, fields: AttachmentFields): Promise<LessonAttachment> {
    return retrySortOrderCollision(async () => {
      // `max+1` dentro do INSERT (1 statement) + retry em colisão — ver createModule.
      const [row] = await this.db
        .insert(lessonAttachments)
        .values({
          id: randomUUID(),
          lessonId,
          label: fields.label,
          url: fields.url,
          fileType: fields.fileType,
          sizeBytes: fields.sizeBytes,
          zappyStudentNotebook: fields.zappyStudentNotebook ?? false,
          sortOrder: sql`coalesce((select max(${lessonAttachments.sortOrder}) + 1 from ${lessonAttachments} where ${lessonAttachments.lessonId} = ${lessonId}), 0)`,
        })
        .returning()
      if (!row) throw new Error('insert de anexo não retornou a linha')
      return toAttachment(row)
    })
  }

  async updateAttachment(id: string, fields: AttachmentFields): Promise<LessonAttachment | null> {
    return this.db.transaction(async (tx) => {
      const [current] = await tx
        .select()
        .from(lessonAttachments)
        .where(eq(lessonAttachments.id, id))
        .for('update')
      if (!current) return null
      const zappyStudentNotebook = fields.zappyStudentNotebook ?? current.zappyStudentNotebook
      if (zappyStudentNotebook && !isPdfAttachment(fields))
        throw new ValidationError('O Caderno do aluno precisa ser um PDF.')
      const [row] = await tx
        .update(lessonAttachments)
        .set({ ...fields, zappyStudentNotebook })
        .where(eq(lessonAttachments.id, id))
        .returning()
      if (!row) throw new Error('update de anexo não retornou a linha')
      return toAttachment(row)
    })
  }

  async deleteAttachment(id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(lessonAttachments)
      .where(eq(lessonAttachments.id, id))
      .returning({ id: lessonAttachments.id })
    return deleted.length > 0
  }

  async listAttachmentIds(lessonId: string): Promise<string[]> {
    const rows = await this.db
      .select({ id: lessonAttachments.id })
      .from(lessonAttachments)
      .where(eq(lessonAttachments.lessonId, lessonId))
      .orderBy(asc(lessonAttachments.sortOrder))
    return rows.map((r) => r.id)
  }

  async reorderAttachments(lessonId: string, orderedIds: string[]): Promise<void> {
    await this.db.transaction(async (tx) => {
      // Fase 1 estaciona em faixa negativa, fase 2 atribui a ordem final — sem
      // colidir com o índice único (lesson_id, sort_order). Ver reorderModules.
      await tx
        .update(lessonAttachments)
        .set({ sortOrder: sql`${lessonAttachments.sortOrder} - ${REORDER_PARK_OFFSET}` })
        .where(eq(lessonAttachments.lessonId, lessonId))
      for (let i = 0; i < orderedIds.length; i++) {
        await tx
          .update(lessonAttachments)
          .set({ sortOrder: i })
          .where(
            and(
              eq(lessonAttachments.id, orderedIds[i] as string),
              eq(lessonAttachments.lessonId, lessonId),
            ),
          )
      }
    })
  }
}
