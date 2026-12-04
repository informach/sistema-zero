import type { CourseLearner } from '@sistemazero/core/course/learner'
import type { CourseModality } from '@sistemazero/core/course/modality'
import type { ModuleAnimation } from '@sistemazero/core/course/module-animation'
import type {
  Course,
  Lesson,
  LessonAttachment,
  LessonBlock,
  LessonWithContent,
  Module,
  ModuleWithLessons,
} from '../../domain/course/course'
import type { CourseDestination, CourseOrigin } from '../../domain/course/course-distribution'
import { CreatorSeedMetadataSchema } from '../../domain/course/creator-seed-metadata'
import { resolveSalesOfferRef, resolveSalesPageUrl, resolveStudioUnlockBlocks } from './views'

/** Views ADMIN de AUTORIA (CRUD de conteúdo). Datas → ISO. */

export interface CourseView {
  id: string
  /** Envie este valor no próximo PATCH para detectar edição concorrente. */
  version: number
  slug: string
  title: string
  subtitle: string | null
  description: string | null
  coverImageUrl: string | null
  /** Página de vendas (funil) — de `metadata.salesPageUrl`; `null` se não setada. */
  salesPageUrl: string | null
  /** A oferta de venda do curso no catálogo (`metadata.salesOfferRef`); `null` sem ela. */
  salesOfferRef: string | null
  status: string
  /** Slug do curso de ORIGEM quando este é um clone (`metadata.clonedFrom`); senão null. */
  clonedFrom: string | null
  /** Plataforma do curso (`adult` | `kids`). */
  audience: string
  /** Dificuldade do curso (`iniciante` | `intermediario` | `avancado`). */
  level: string
  /** Eixo 2D/3D do curso (`2d` | `3d`) — par com `level` = degrau pedagógico. */
  track: string
  /** Posição na etapa da jornada; `null` = bônus ou extra. */
  careerSlot: number | null
  journeyRole: string
  /** Trava sequencial das aulas (estilo Duolingo) ligada para este curso. */
  sequentialLock: boolean
  /** Atividade da seção abre só depois que o aluno assiste ao vídeo uma vez. */
  videoBeforeActivity: boolean
  /** Carga horária do certificado, em horas inteiras (1 a 200). */
  workloadHours: number
  /** Gravado (`recorded`) ou ao vivo (`live`): o ao vivo só existe em Oficinas, fora da Jornada. */
  modality: CourseModality
  /** Para quem: criança (`child`) ou pais (`parents`, só Kids, fora da Jornada e da gamificação). */
  learner: CourseLearner
  /**
   * Blocos que este curso LIBERA no Estúdio livre quando o aluno satisfaz o critério
   * atual (bônus Kids: conclusão; demais: conclusão + Mural). Vem de
   * `metadata.studioUnlockBlocks`; vazio = não libera nada.
   */
  studioUnlockBlocks: string[]
  /**
   * Na listagem, para toda posição obrigatória Kids: tem aula publicada com
   * bloco de Estúdio de vitrine (`showcase.enabled`)? Ausente = não verificado.
   */
  hasShowcaseBlock?: boolean
  creatorPlanning?: { requiredLessonCount: number | null }
  /** Jornada única (J6): de onde vem o curso e para qual app ele vai. */
  origin?: CourseOrigin
  destination?: CourseDestination | null
  createdAt: string
  updatedAt: string
}

function resolveClonedFrom(c: Course): string | null {
  const value = c.metadata?.clonedFrom
  return typeof value === 'string' && value.length > 0 ? value : null
}

export function toCourseView(c: Course, hasShowcaseBlock?: boolean): CourseView {
  const planning = c.metadata?.creatorSeed
  const parsedPlanning = CreatorSeedMetadataSchema.safeParse(planning)
  return {
    id: c.id,
    version: c.version,
    slug: c.slug,
    title: c.title,
    subtitle: c.subtitle,
    description: c.description,
    coverImageUrl: c.coverImageUrl,
    salesPageUrl: resolveSalesPageUrl(c),
    salesOfferRef: resolveSalesOfferRef(c),
    status: c.status,
    audience: c.audience,
    level: c.level,
    track: c.track,
    careerSlot: c.careerSlot,
    journeyRole: c.journeyRole,
    sequentialLock: c.sequentialLock,
    videoBeforeActivity: c.videoBeforeActivity,
    workloadHours: c.workloadHours,
    modality: c.modality,
    learner: c.learner,
    studioUnlockBlocks: resolveStudioUnlockBlocks(c),
    clonedFrom: resolveClonedFrom(c),
    ...(c.origin ? { origin: c.origin, destination: c.destination ?? null } : {}),
    ...(hasShowcaseBlock === undefined ? {} : { hasShowcaseBlock }),
    ...(planning === undefined
      ? {}
      : {
          creatorPlanning: {
            requiredLessonCount: parsedPlanning.success
              ? parsedPlanning.data.requiredLessonIds.length
              : null,
          },
        }),
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  }
}

export interface ModuleView {
  id: string
  courseId: string
  title: string
  summary: string | null
  animation?: ModuleAnimation | null
  sortOrder: number
}

export function toModuleView(m: Module): ModuleView {
  return {
    id: m.id,
    courseId: m.courseId,
    title: m.title,
    summary: m.summary,
    animation: m.animation ?? null,
    sortOrder: m.sortOrder,
  }
}

export interface LessonView {
  id: string
  moduleId: string
  courseId: string
  slug: string
  title: string
  sortOrder: number
  estimatedMinutes: number | null
  isPublished: boolean
}

export function toLessonView(l: Lesson): LessonView {
  return {
    id: l.id,
    moduleId: l.moduleId,
    courseId: l.courseId,
    slug: l.slug,
    title: l.title,
    sortOrder: l.sortOrder,
    estimatedMinutes: l.estimatedMinutes,
    isPublished: l.isPublished,
  }
}

export interface BlockView {
  id: string
  lessonId: string
  kind: string
  sortOrder: number
  content: unknown
  blockRevision: string
}

export function toBlockView(b: LessonBlock): BlockView {
  if (!b.contentRevision) throw new Error('Revisão do conteúdo do bloco ausente')
  return {
    id: b.id,
    lessonId: b.lessonId,
    kind: b.kind,
    sortOrder: b.sortOrder,
    content: b.content,
    blockRevision: b.contentRevision,
  }
}

export interface AttachmentView {
  id: string
  lessonId: string
  label: string
  url: string
  fileType: string | null
  sizeBytes: number | null
  zappyStudentNotebook: boolean
  sortOrder: number
}

export function toAttachmentView(a: LessonAttachment): AttachmentView {
  return {
    id: a.id,
    lessonId: a.lessonId,
    label: a.label,
    url: a.url,
    fileType: a.fileType,
    sizeBytes: a.sizeBytes,
    zappyStudentNotebook: a.zappyStudentNotebook,
    sortOrder: a.sortOrder,
  }
}

/** Árvore do curso p/ o editor: curso + módulos (ordenados) + aulas (resumidas). */
export interface CourseTreeView extends CourseView {
  modules: (ModuleView & { lessons: LessonView[] })[]
}

export function toCourseTreeView(course: Course, outline: ModuleWithLessons[]): CourseTreeView {
  return {
    ...toCourseView(course),
    modules: outline.map((m) => ({ ...toModuleView(m), lessons: m.lessons.map(toLessonView) })),
  }
}

/** Conteúdo completo da aula p/ o editor: blocos (ordenados) + anexos. */
export interface LessonContentView extends LessonView {
  blocks: BlockView[]
  attachments: AttachmentView[]
}

export function toLessonContentView(lesson: LessonWithContent): LessonContentView {
  return {
    ...toLessonView(lesson),
    blocks: lesson.blocks.map(toBlockView),
    attachments: lesson.attachments.map(toAttachmentView),
  }
}
