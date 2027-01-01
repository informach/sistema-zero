import type { CourseLearner } from '@sistemazero/core/course/learner'
import type { CourseModality } from '@sistemazero/core/course/modality'
import type { ModuleAnimation } from '@sistemazero/core/course/module-animation'
import type { ArtSlotCourseBlock } from '@sistemazero/core/learning'
import type {
  Course,
  CourseAudience,
  CourseLevel,
  CourseStatus,
  CourseTrack,
  Lesson,
  LessonAttachment,
  LessonBlock,
  Module,
} from '../course/course'
import type { CourseDistributionChoice } from '../course/course-distribution'
import type { LessonBlockContent, LessonBlockKind } from '../course/lesson-block'
import type { StudioChainCandidate } from '../studio/chain-environment'

// ── Inputs de autoria ───────────────────────────────────────────────────────

export interface CourseFields {
  /** Versão devolvida pelo GET/POST anterior; obrigatória no PATCH para evitar lost updates. */
  version?: number
  /**
   * Jornada única (J6): curso da Jornada compartilhada ou específico de um app. AUSENTE: no
   * CREATE vale a regra do público ("Para quem" criança no Kids vai para o Kids, o resto para o
   * Família); no UPDATE preserva a atual.
   */
  distribution?: CourseDistributionChoice
  slug: string
  title: string
  subtitle: string | null
  description: string | null
  coverImageUrl: string | null
  trailBadge?: string | null
  /**
   * Quem apresenta o curso (nome até 80, já normalizado pela rota) e a foto (URL http(s), a régua
   * da capa). AUSENTE (`undefined`) preserva no PATCH (build antigo do Admin não apaga); `null`
   * limpa. No create, ausente = sem.
   */
  presenterName?: string | null
  presenterPhotoUrl?: string | null
  /** Página de vendas (funil) — persiste em `metadata.salesPageUrl` (jsonb). */
  salesPageUrl: string | null
  /**
   * A oferta de venda do curso (slug no catálogo), em `metadata.salesOfferRef`. AUSENTE
   * (`undefined`) preserva a atual; `null` limpa.
   */
  salesOfferRef?: string | null
  /**
   * "Você vai entregar" (proposta visual do Arquiteto, 11/12/2026): o que a criança entrega no fim
   * do curso, em uma ou duas frases, em `metadata.deliverable`. AUSENTE preserva; `null` limpa.
   */
  deliverable?: string | null
  /**
   * "Situações e mudanças" do curso usado como desafio (proposta visual do Arquiteto): até 6 linhas
   * curtas ("Patrulha → vê a Bia → Perseguição"), em `metadata.situations`. AUSENTE preserva;
   * `null`/`[]` limpa.
   */
  situations?: string[] | null
  /**
   * Blocos que este curso LIBERA no Estúdio livre após conclusão, sem exigir Mural. Persiste em
   * `metadata.studioUnlockBlocks` (jsonb, sem migração).
   * ⚠️ AUSENTE (`undefined`) **PRESERVA** a lista atual (régua do `audience`/`level`,
   * não a do `salesPageUrl`): um PATCH de build antigo do admin não pode apagar o
   * currículo do Estúdio em silêncio. `null`/`[]` LIMPA de propósito.
   */
  studioUnlockBlocks?: string[] | null
  /**
   * Curso GRAVADO que pode ser usado em turma ao vivo (proposta Família, 08/12/2026), em
   * `metadata.liveCohortEligible`. AUSENTE preserva; só vale no gravado (o ao vivo já é de turma).
   * Desmarcar com turma do curso é recusado sob a trava do curso.
   */
  liveCohortEligible?: boolean
  status: CourseStatus
  /**
   * Audiência da plataforma. `null` = "não informado": no CREATE vira `adult`;
   * no UPDATE **preserva a atual** (≠ do `salesPageUrl`, que limpa quando ausente)
   * — um PATCH de build antigo do admin não pode rebaixar um curso kids em silêncio.
   */
  audience: CourseAudience | null
  /**
   * Trava sequencial (estilo Duolingo). `null` = "não informado": no CREATE vira
   * `true` (padrão LIGADO); no UPDATE **preserva a atual** (mesma régua do `audience`).
   */
  sequentialLock: boolean | null
  /**
   * Vídeo antes da atividade. `null` = "não informado": no CREATE vira `false` (padrão
   * DESLIGADO); no UPDATE **preserva a atual** (mesma régua do `sequentialLock`).
   */
  courseTools?: import('@sistemazero/core/course-tools').ToolConfig | null
  videoBeforeActivity: boolean | null
  /**
   * Carga horária em horas inteiras (1 a 200). `null` = "não informado": no CREATE vira `1`
   * (o mínimo e o padrão); no UPDATE **preserva a atual** (mesma régua do `videoBeforeActivity`).
   */
  workloadHours: number | null
  /**
   * Nível (dificuldade) do curso. `null` = "não informado": no CREATE vira
   * `iniciante`; no UPDATE **preserva a atual** (mesma régua do `audience`).
   */
  level: CourseLevel | null
  /**
   * Eixo 2D/3D (par com `level` = degrau pedagógico). `null` = "não informado":
   * no CREATE vira `2d`; no UPDATE **preserva o atual** (régua do `audience`).
   */
  track: CourseTrack | null
  /**
   * Gravado ou ao vivo (14/10/2026). `null` = "não informado": no CREATE vira `recorded`; no
   * UPDATE **preserva a atual** (régua do `audience`). Trocar exige um curso SEM turma.
   */
  modality: CourseModality | null
  /**
   * Para quem (14/11/2026). `null` = "não informado": no CREATE vira `child`; no UPDATE
   * **preserva o atual** (régua do `audience`).
   */
  learner: CourseLearner | null
}

export interface ModuleFields {
  title: string
  summary: string | null
  /** Ausente no PATCH preserva a animação atual; null remove. */
  animation?: ModuleAnimation | null
}

export interface LessonFields {
  slug: string
  title: string
  estimatedMinutes: number | null
  isPublished: boolean
}

export interface AttachmentFields {
  label: string
  url: string
  fileType: string | null
  sizeBytes: number | null
  zappyStudentNotebook?: boolean
}

export interface ListCoursesAdminFilter {
  catalog?: import('@sistemazero/core/course/distribution').CourseCatalog
  q?: string
  status?: CourseStatus
  audience?: CourseAudience
  modality?: CourseModality
  learner?: CourseLearner
  limit: number
  offset: number
}

/** Overrides do CLONE de curso para a outra plataforma (o resto copia da origem). */
export interface CloneCourseOverrides {
  /** Snapshot validado pelo service; o repo confere novamente DENTRO da transação. */
  expectedSourceVersion: number
  expectedSourceAudience: CourseAudience
  slug: string
  title: string
  audience: CourseAudience
  /** Modalidade do clone (o service resolve: ausente no pedido = a da origem). */
  modality: CourseModality
  /** Para quem do clone: curso para pais só existe no Kids, então o clone nasce `child`. */
  learner: CourseLearner
}

/**
 * Persistência de AUTORIA (CRUD de cursos/módulos/aulas/blocos/anexos) — separada
 * do `CourseRepository` (leitura do aluno). Slug duplicado (índice único) → lança
 * `DuplicateSlugError`. Ordenação reescrita por índice em transação. `delete*` conta
 * com `onDelete: cascade` no schema; cursos/aulas também podam `lesson_completions`.
 */
export interface ContentAdminRepository {
  // ── Cursos ──
  listCoursesAdmin(filter: ListCoursesAdminFilter): Promise<{ items: Course[]; total: number }>
  createCourse(fields: CourseFields): Promise<Course>
  /**
   * CLONA a árvore completa (curso → módulos → aulas → blocos → anexos) numa
   * TRANSAÇÃO, para a plataforma destino: o clone nasce `draft`,
   * `metadata.clonedFrom` = slug de origem;
   * sortOrders e `is_published` das aulas copiados; anexos apontam os MESMOS
   * storageRefs do R2 (objetos nunca são apagados por cascade — seguro). NÃO
   * copia dado de aluno (conclusões/entregas/ratings/threads). `null` = curso
   * de origem não existe; origem alterada → `CourseConflictError`; slug em uso →
   * `DuplicateSlugError`.
   */
  cloneCourseTree(sourceCourseId: string, overrides: CloneCourseOverrides): Promise<Course | null>
  /**
   * `UPDATE ... WHERE id = ? AND version = ?` → `false` se conflito. 23505 → DuplicateSlugError.
   * Trocar a `modality` de um curso que já tem turma das oficinas (`live_cohorts` com o
   * `courseId` no documento) → `CourseModalityLockedError`, conferido sob a trava do curso.
   */
  /**
   * `distribution` presente troca a origem e o destino (J6). Sair da Jornada compartilhada é
   * recusado, sob a trava da fonte curricular, quando o curso está no currículo publicado, é o
   * canônico de uma equivalência ou foi gerado pela Jornada.
   */
  updateCourse(course: Course, distribution?: CourseDistributionChoice): Promise<boolean>
  /**
   * Jornada única (J2b-2): o curso já tem fatos de aula gravados (conclusão, posição do vídeo,
   * entrega, opinião antiga ou download de material)? Com eles, o público não muda.
   */
  courseHasLearnerFacts(courseId: string): Promise<boolean>
  deleteCourse(id: string): Promise<boolean>
  /**
   * Aulas publicadas do curso (guard: curso `published` exige ≥1 aula publicada).
   * As exclusões respondem "quantas SOBRAM se eu tirar esta aula/este módulo" —
   * usadas pelos guards de despublicar/excluir a última aula publicada.
   */
  countPublishedLessons(
    courseId: string,
    opts?: { excludeLessonId?: string; excludeModuleId?: string },
  ): Promise<number>
  /**
   * Títulos das aulas PUBLICADAS do curso com bloco de Estúdio ou Pinta (ferramentas que só abrem
   * na sessão de uma criança). Um curso só vira "Para pais" sem nenhuma.
   */
  listPublishedLessonTitlesWithChildOnlyBlocks(courseId: string): Promise<string[]>

  // ── Módulos ──
  findModuleById(id: string): Promise<Module | null>
  createModule(courseId: string, fields: ModuleFields): Promise<Module>
  updateModule(id: string, fields: ModuleFields): Promise<Module | null>
  deleteModule(id: string): Promise<boolean>
  listModuleIds(courseId: string): Promise<string[]>
  reorderModules(courseId: string, orderedIds: string[]): Promise<void>

  // ── Aulas ──
  findLessonById(id: string): Promise<Lesson | null>
  createLesson(moduleId: string, courseId: string, fields: LessonFields): Promise<Lesson>
  updateLesson(id: string, fields: LessonFields): Promise<Lesson | null>
  deleteLesson(id: string): Promise<boolean>
  listLessonIds(moduleId: string): Promise<string[]>
  reorderLessons(moduleId: string, orderedIds: string[]): Promise<void>

  // ── Blocos ──
  createBlock(
    lessonId: string,
    kind: LessonBlockKind,
    content: LessonBlockContent,
  ): Promise<LessonBlock>
  updateBlock(
    id: string,
    kind: LessonBlockKind,
    content: LessonBlockContent,
  ): Promise<LessonBlock | null>
  deleteBlock(id: string): Promise<boolean>
  listBlockIds(lessonId: string): Promise<string[]>
  reorderBlocks(lessonId: string, orderedIds: string[]): Promise<void>
  /** Curso dono do bloco (join bloco→aula). */
  findBlockCourseId(id: string): Promise<string | null>
  /** Aula dona do bloco (join bloco→aula). */
  findBlockLessonId(id: string): Promise<string | null>
  /** Quantos blocos de certificado existem no curso (com exclusão p/ update). */
  countCertificateBlocks(courseId: string, opts?: { excludeBlockId?: string }): Promise<number>
  /** A aula contém algum bloco de certificado? (uma aula tem no máximo um certificado.) */
  lessonHasCertificateBlock(lessonId: string): Promise<boolean>
  /** A aula contém algum bloco que TRAVA a conclusão (estúdio, ou quiz com nota de corte)? */
  lessonHasGatingBlock(lessonId: string, opts?: { excludeBlockId?: string }): Promise<boolean>
  /**
   * Blocos de Pinta do curso que já usam a cadeia `chain` — em ordem de curso (módulo, aula),
   * com o TIPO do desenho inicial lido do snapshot. Usado pela autoria para recusar a cadeia
   * com tipos misturados (ver `PintaChainTypeMismatchError`).
   *
   * `assetKind` é `null` quando o snapshot é ilegível — a autoria trata como "não conflita",
   * porque um bloco quebrado não deve impedir o autor de consertar a cadeia.
   */
  listPintaChainBlocks(
    courseId: string,
    chain: string,
    opts?: { excludeBlockId?: string },
  ): Promise<{ blockId: string; lessonTitle: string; assetKind: string | null }[]>
  /**
   * Serializa a validação e a escrita de uma cadeia do Pinta. O callback recebe um
   * repositório preso à MESMA transação do lock; consultar pelo repositório externo
   * reabriria a janela de check-then-write.
   */
  withPintaChainLock<T>(
    courseId: string,
    chain: string,
    operation: (repository: ContentAdminRepository) => Promise<T>,
  ): Promise<T>

  /**
   * Blocos de Pinta e de Estúdio do curso que preenchem ou importam uma vaga de arte (aula
   * rascunho inclusa, bloco arquivado não), com a posição no curso e as imagens do jogo. É a
   * entrada da conferência `artSlotCourseIssues`; chame sob `withStudioAuthoringLock`.
   */
  listArtSlotBlocks(courseId: string): Promise<ArtSlotCourseBlock[]>

  /** Same course row lock/order used by draft publication; callback stays in its transaction. */
  withStudioAuthoringLock<T>(
    courseId: string,
    operation: (repository: ContentAdminRepository) => Promise<T>,
  ): Promise<T>
  /** Under the course lock, BEFORE replacing content. Retired chains keep their contract. */
  claimStudioChains(
    courseId: string,
    candidates: StudioChainCandidate[],
    retiring?: StudioChainCandidate[],
  ): Promise<void>
  /** Current block's chain, to preserve its contract when clearing/renaming/removing it. */
  findStudioBlockChain(blockId: string): Promise<StudioChainCandidate[]>

  // ── Anexos ──
  createAttachment(lessonId: string, fields: AttachmentFields): Promise<LessonAttachment>
  updateAttachment(id: string, fields: AttachmentFields): Promise<LessonAttachment | null>
  deleteAttachment(id: string): Promise<boolean>
  listAttachmentIds(lessonId: string): Promise<string[]>
  reorderAttachments(lessonId: string, orderedIds: string[]): Promise<void>
}
