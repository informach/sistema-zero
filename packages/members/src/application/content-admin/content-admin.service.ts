import {
  DEFAULT_WORKLOAD_HOURS,
  isWorkloadHours,
  MAX_WORKLOAD_HOURS,
  signatureCredentialsIssue,
} from '@sistemazero/core/course/certificate'
import { defaultCourseDestination } from '@sistemazero/core/course/distribution'
import { type CourseModality, LIVE_COHORT_ELIGIBLE_KEY } from '@sistemazero/core/course/modality'
import {
  coursePresenterNameIssue,
  isCoursePresenterPhotoUrl,
} from '@sistemazero/core/course/presenter'
import { ValidationError } from '@sistemazero/core/errors'
import {
  artSlotCourseIssues,
  conhecaBlockIssue,
  isInteractiveBlock,
  isPdfAttachment,
  lessonBriefIssue,
  moldaLessonBlockIssue,
  newArtSlotCourseIssues,
  pensaLessonBlockIssue,
  pintaArtSlotIssue,
  readStudioProjectExamples,
  studioArtSlotsIssue,
  studioProjectExampleEnvironmentIssues,
} from '@sistemazero/core/learning'
import { PintaLessonModelSchema } from '@sistemazero/core/learning/pinta-lesson-model'
import {
  isQuizQuestionSpeech,
  isQuizVozes,
  isSceneVozes,
  SCENE_IDS,
  type SceneId,
  sceneUnknownSetupGoals,
} from '@sistemazero/core/learning/scene'
import { isFaiscaGameActivityCompleta } from '@sistemazero/core/learning/servidor'
import { isStudioProTemplateId, STUDIO_PROJECT_FORMAT_VERSION } from '@sistemazero/core/studio'
import { StudioProjectDocumentSchema } from '@sistemazero/core/studio/project-document'
import { STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION } from '@sistemazero/core/studio/project-format'
import {
  STUDIO_RECORDED_VOICE_TEAM_REFUSAL,
  studioProjectHasRecordedVoice,
} from '@sistemazero/core/studio/recorded-voice'
import {
  STUDIO_UNRELEASED_EXTENSION_REFUSAL,
  studioProjectUsesUnreleasedExtension,
} from '@sistemazero/core/studio/unreleased-extensions'
import { pintaAssetFromWire, pintaAssetToWire } from '@sistemazero/pinta/assets'
import { pythonCourseUnlockIssue } from '@sistemazero/studio/python-course-unlocks'
import { hasArtSlots } from '../../domain/course/art-slot-course'
import { type CourseAudience, normalizeSituations } from '../../domain/course/course'
import {
  ArtSlotConflictError,
  CloneSameAudienceError,
  ContentNotFoundError,
  CourseConflictError,
  CourseNotFoundError,
  InvalidContentCommandError,
  LessonNotFoundError,
  NoPublishedLessonError,
  PintaChainTypeMismatchError,
} from '../../domain/course/course.errors'
import {
  distributionChoiceOf,
  distributionChoiceRefusal,
} from '../../domain/course/course-distribution'
import {
  isCompletionGatingBlock,
  type LessonBlockContent,
  MAX_PINTA_ASSET_CHARS,
  MAX_STUDIO_PROJECT_CHARS,
  PINTA_ASSET_KIND_LABELS,
  type PintaAssetKindName,
  type PintaBlock,
  pintaAssetKindOf,
  pintaLessonLimitIssue,
  type StudioBlock,
} from '../../domain/course/lesson-block'
import { validateQuizAuthoring } from '../../domain/course/quiz'
import { assertNoLegacyStudioExamples } from '../../domain/course/studio-project-examples'
import type {
  AttachmentFields,
  ContentAdminRepository,
  CourseFields,
  LessonFields,
  ListCoursesAdminFilter,
  ModuleFields,
} from '../../domain/ports/content-admin-repository.port'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import {
  type EditorialPublicationGate,
  NO_EDITORIAL_GATE,
} from '../../domain/ports/editorial-repository.port'
import {
  isStagingPublicationEnvironment,
  type StagingPublicationEnvironment,
} from '../../domain/shared/staging-publication-environment'
import type { StudioAuthoringPolicy } from '../../domain/studio/authoring-policy'
import { studioChainCandidate } from '../../domain/studio/chain-environment'
import { isCenaVivaExperiment } from '../../domain/studio/lesson-project-assets'
import type { LearningService } from '../learning/learning.service'
import {
  type AttachmentView,
  type BlockView,
  type CourseTreeView,
  type CourseView,
  type LessonContentView,
  type LessonView,
  type ModuleView,
  toAttachmentView,
  toBlockView,
  toCourseTreeView,
  toCourseView,
  toLessonContentView,
  toLessonView,
  toModuleView,
} from '../mappers/admin-content-views'

/** Reordenação só vale se os ids enviados forem EXATAMENTE os filhos atuais (sem furos). */
function assertSameSet(current: string[], provided: string[]): void {
  if (current.length !== provided.length) {
    throw new InvalidContentCommandError('A reordenação precisa conter exatamente os itens atuais')
  }
  const set = new Set(current)
  // Sem checar duplicatas, `[a,a]` passaria por `[a,b]` (mesmo tamanho, ambos ∈ set):
  // o reorder gravaria a→0,a→1 e NUNCA tocaria `b` → sortOrder colidido/furado.
  const seen = new Set<string>()
  for (const id of provided) {
    if (!set.has(id)) throw new InvalidContentCommandError('Id desconhecido na reordenação')
    if (seen.has(id)) throw new InvalidContentCommandError('Id repetido na reordenação')
    seen.add(id)
  }
}

// ── Cursos ──────────────────────────────────────────────────────────────────
export class CourseAdminService {
  constructor(
    private readonly content: ContentAdminRepository,
    private readonly courses: CourseRepository,
    /** Trava da Publicação: curso com item na esteira só publica qualificado. */
    private readonly editorial: EditorialPublicationGate = NO_EDITORIAL_GATE,
    private readonly publicationEnvironment: StagingPublicationEnvironment = {},
  ) {}

  async list(
    filter: ListCoursesAdminFilter,
  ): Promise<{ items: CourseView[]; total: number; limit: number; offset: number }> {
    const { items, total } = await this.content.listCoursesAdmin(filter)
    return {
      items: items.map((course) => toCourseView(course)),
      total,
      limit: filter.limit,
      offset: filter.offset,
    }
  }

  /**
   * CLONA o curso para a plataforma destino (o substituto da "audiência Ambas"):
   * o clone é um curso INDEPENDENTE — entra na chave-mestra/XP da plataforma dele
   * sem nenhuma regra nova — e edições NÃO sincronizam (fork, avisado na UI). Nasce
   * `draft`; `metadata.clonedFrom` guarda a proveniência.
   */
  async clone(
    courseId: string,
    input: { audience: CourseAudience; slug?: string; title?: string; modality?: CourseModality },
  ): Promise<CourseView> {
    const source = await this.courses.findCourseById(courseId)
    if (!source) throw new ContentNotFoundError('Curso não encontrado')
    // Ausente = a modalidade da origem. O clone vale para a OUTRA plataforma ou para a OUTRA
    // modalidade (cursos ao vivo, 14/10/2026: o mesmo tema gravado e ao vivo são dois cursos, e
    // o clone ajuda a começar um a partir do outro); igual nos dois é só duplicar.
    const modality = input.modality ?? source.modality
    if (source.audience === input.audience && source.modality === modality)
      throw new CloneSameAudienceError()
    const suffix =
      source.audience !== input.audience
        ? input.audience === 'kids'
          ? 'kids'
          : 'adulto'
        : modality === 'live'
          ? 'ao-vivo'
          : 'gravado'
    const slug = input.slug?.trim() || `${source.slug}-${suffix}`
    const cloned = await this.content.cloneCourseTree(source.id, {
      expectedSourceVersion: source.version,
      expectedSourceAudience: source.audience,
      slug,
      title: input.title?.trim() || source.title,
      audience: input.audience,
      modality,
      // Curso para pais só existe no Kids e começa do zero: o clone sempre nasce para a criança.
      learner: 'child',
    })
    if (!cloned) throw new ContentNotFoundError('Curso não encontrado')
    return toCourseView(cloned)
  }

  async create(fields: CourseFields): Promise<CourseView> {
    fields = structuredClone(fields)
    assertPythonCourseUnlocks(fields.studioUnlockBlocks)
    // Curso novo nasce sem aulas → nunca pode nascer `published`.
    if (
      fields.status === 'published' &&
      !isStagingPublicationEnvironment(this.publicationEnvironment)
    )
      throw new NoPublishedLessonError()
    // Audiência ausente → `adult`; trava sequencial ausente → `true` (padrão LIGADO).
    const normalized = {
      ...fields,
      audience: fields.audience ?? 'adult',
      sequentialLock: fields.sequentialLock ?? true,
      videoBeforeActivity: fields.videoBeforeActivity ?? false,
      workloadHours: fields.workloadHours ?? DEFAULT_WORKLOAD_HOURS,
      level: fields.level ?? 'iniciante',
      track: fields.track ?? '2d',
      modality: fields.modality ?? 'recorded',
      learner: fields.learner ?? 'child',
    }
    assertParentsCourse(normalized)
    assertPrimeirosPassosIn2d(normalized)
    assertWorkloadHours(normalized.workloadHours)
    assertCoursePresenter(normalized)
    const refusal = normalized.distribution
      ? distributionChoiceRefusal(normalized, normalized.distribution)
      : null
    if (refusal) throw new InvalidContentCommandError(refusal)
    if (normalized.distribution === 'shared_journey')
      throw new InvalidContentCommandError(
        'Escolha Kids, Família ou Escola. A Jornada anterior só preserva acessos existentes.',
      )
    return toCourseView(await this.content.createCourse(normalized))
  }

  async get(id: string): Promise<CourseTreeView> {
    const course = await this.courses.findCourseById(id)
    if (!course) throw new CourseNotFoundError()
    const outline = await this.courses.findOutline(id)
    return toCourseTreeView(course, outline)
  }

  async update(id: string, fields: CourseFields): Promise<CourseView> {
    fields = structuredClone(fields)
    assertPythonCourseUnlocks(fields.studioUnlockBlocks)
    const existing = await this.courses.findCourseById(id)
    if (!existing) throw new CourseNotFoundError()
    if (fields.version === undefined || fields.version !== existing.version) {
      throw new CourseConflictError()
    }
    // Guard: curso `published` exige ≥1 aula publicada (visível ao aluno).
    if (
      fields.status === 'published' &&
      !isStagingPublicationEnvironment(this.publicationEnvironment) &&
      (await this.content.countPublishedLessons(id)) === 0
    ) {
      throw new NoPublishedLessonError()
    }
    // `salesPageUrl` vive em `metadata` (jsonb): atualiza SÓ essa chave,
    // preservando as demais; objeto que ficou vazio volta a `null`.
    // `audience` AUSENTE preserva a atual (≠ do salesPageUrl, que limpa): um
    // PATCH de build antigo do admin sem o campo não rebaixa curso kids → adult.
    // `sequentialLock` AUSENTE também PRESERVA a atual (mesma régua do audience).
    // `videoBeforeActivity` AUSENTE idem. `workloadHours` AUSENTE idem.
    // `level` AUSENTE idem (build antigo do admin sem o campo não rebaixa a dificuldade).
    // `track` AUSENTE idem (build antigo sem o eixo 2D/3D não re-tagueia o curso).
    const {
      salesPageUrl,
      salesOfferRef,
      deliverable,
      situations,
      studioUnlockBlocks,
      liveCohortEligible,
      audience,
      sequentialLock,
      videoBeforeActivity,
      workloadHours,
      level,
      track,
      modality,
      learner,
      distribution,
      trailBadge,
      presenterName,
      presenterPhotoUrl,
      version: _version,
      ...rest
    } = fields
    // Jornada única (J6): a origem muda só com o curso em rascunho (num curso publicado, quem já
    // começou num app perderia o acesso). A cópia antiga da Jornada não muda de origem.
    const currentChoice = distributionChoiceOf(existing)
    // O destino do curso específico do Kids ou do Família acompanha o público pela regra do banco:
    // o pedido que só repete essa troca (o Admin manda a escolha em todo salvamento) não é troca.
    const followsAudience =
      (distribution === 'kids' || distribution === 'familia') &&
      (currentChoice === 'kids' || currentChoice === 'familia') &&
      currentChoice === defaultCourseDestination(existing) &&
      distribution ===
        defaultCourseDestination({
          audience: audience ?? existing.audience,
          learner: learner ?? existing.learner,
        })
    const distributionChange =
      distribution !== undefined && distribution !== currentChoice && !followsAudience
        ? distribution
        : undefined
    if (
      distributionChange === 'shared_journey' ||
      (distributionChange && existing.origin === 'shared_journey')
    )
      throw new InvalidContentCommandError('A Jornada anterior só preserva acessos existentes.')
    if (existing.status !== 'draft' && audience !== undefined && audience !== existing.audience)
      throw new InvalidContentCommandError(
        'Para mudar o aplicativo, revise os acessos do curso antes da transferência.',
      )
    if (distributionChange) {
      if (existing.origin === 'journey_copy')
        throw new InvalidContentCommandError(
          'Esta é uma cópia antiga da Jornada e não muda de origem: ela sai do catálogo quando os apps passam a ler o curso da Jornada.',
        )
      if (existing.status !== 'draft')
        throw new InvalidContentCommandError(
          'Para mudar a origem do curso, deixe-o em rascunho primeiro: quem já começou em um app perderia o acesso.',
        )
    }
    const nextModality = modality ?? existing.modality
    const nextLearner = learner ?? existing.learner
    // Jornada única (J2b-2): o tipo do sujeito dos fatos antigos sai do público e do "Para quem"
    // do curso. Trocá-los com progresso gravado faria o mesmo aluno gravar com o outro tipo e
    // ficar com o histórico em duas partes. Para outro público, o caminho é duplicar o curso.
    if (
      ((audience ?? existing.audience) !== existing.audience || nextLearner !== existing.learner) &&
      (await this.content.courseHasLearnerFacts(id))
    )
      throw new InvalidContentCommandError(
        'Este curso já tem progresso de alunos, então o público e o "Para quem" não mudam mais. Para outro público, duplique o curso.',
      )
    // Trocar "Para quem" só com o curso em rascunho: num curso publicado, quem já começou (as
    // crianças, ou o responsável) perderia o acesso na hora.
    if (nextLearner !== existing.learner && existing.status !== 'draft')
      throw new InvalidContentCommandError(
        'Para trocar "Para quem", deixe o curso em rascunho primeiro: quem já começou o curso perderia o acesso.',
      )
    if (nextLearner === 'parents' && existing.learner !== 'parents') {
      // As aulas JÁ publicadas não passam de novo pela conferência da publicação: um Estúdio,
      // Pinta ou Molda nelas travaria o responsável na aula (essas ferramentas só abrem para a criança).
      const childOnly = await this.content.listPublishedLessonTitlesWithChildOnlyBlocks(id)
      if (childOnly.length)
        throw new InvalidContentCommandError(
          `Curso para pais não usa Estúdio, Pinta nem Molda. Tire essas atividades destas aulas antes: ${childOnly.join('; ')}.`,
        )
    }
    const merged = {
      ...existing,
      ...rest,
      audience: audience ?? existing.audience,
      sequentialLock: sequentialLock ?? existing.sequentialLock,
      videoBeforeActivity: videoBeforeActivity ?? existing.videoBeforeActivity,
      workloadHours: workloadHours ?? existing.workloadHours,
      level: level ?? existing.level,
      track: track ?? existing.track,
      // `modality` AUSENTE preserva a atual (régua do audience). A troca só vale num curso sem
      // turma: quem confere é o `updateCourse`, sob a trava do curso (mandar o MESMO valor, como o
      // Admin faz em todo PATCH, nunca é troca).
      modality: nextModality,
      // `learner` AUSENTE preserva o atual (régua do audience).
      learner: nextLearner,
      // Selo da trilha e apresentação: AUSENTE preserva (build antigo do Admin não apaga); `null` limpa.
      trailBadge: trailBadge === undefined ? existing.trailBadge : trailBadge,
      presenterName: presenterName === undefined ? (existing.presenterName ?? null) : presenterName,
      presenterPhotoUrl:
        presenterPhotoUrl === undefined ? (existing.presenterPhotoUrl ?? null) : presenterPhotoUrl,
      metadata: withCourseMetadata(existing.metadata, {
        salesPageUrl,
        salesOfferRef,
        deliverable,
        situations,
        studioUnlockBlocks,
        liveCohortEligible,
        modality: nextModality,
      }),
    }
    assertParentsCourse(merged)
    assertPrimeirosPassosIn2d(merged)
    assertWorkloadHours(merged.workloadHours)
    assertCoursePresenter(merged)
    // A escolha nova, a Jornada compartilhada e o Escola continuam conferidos depois de trocar o
    // público ou o "Para quem". O específico do Kids e do Família acompanha o público sozinho (a
    // regra do banco da J4).
    const finalChoice = distributionChange ?? currentChoice
    const shapeChanged =
      merged.audience !== existing.audience ||
      merged.learner !== existing.learner ||
      merged.modality !== existing.modality
    const refusal =
      finalChoice &&
      (distributionChange ||
        (shapeChanged && (finalChoice === 'shared_journey' || finalChoice === 'escola')))
        ? distributionChoiceRefusal(merged, finalChoice)
        : null
    if (refusal) throw new InvalidContentCommandError(refusal)
    // Sem item na esteira, nada muda (cursos gravados seguem publicando como sempre).
    const publishing = merged.status === 'published' && existing.status !== 'published'
    if (publishing) await this.editorial.assertReady('course', id, { goingLive: true })
    const ok = await this.content.updateCourse(merged, distributionChange)
    if (!ok) throw new CourseConflictError()
    const fresh = await this.courses.findCourseById(id)
    return toCourseView(fresh ?? merged)
  }

  async remove(id: string): Promise<{ ok: true }> {
    if (!(await this.content.deleteCourse(id))) throw new CourseNotFoundError()
    return { ok: true }
  }
}

/** Carga horária do certificado: horas inteiras de 1 a 200 (padrão e mínimo 1). */
/** Quem apresenta (Mesa da família, lote 4): nome até 80 e foto com a régua da capa. */
function assertCoursePresenter(course: {
  presenterName?: string | null
  presenterPhotoUrl?: string | null
}): void {
  const issue = coursePresenterNameIssue(course.presenterName)
  if (issue) throw new InvalidContentCommandError(issue)
  if (course.presenterPhotoUrl && !isCoursePresenterPhotoUrl(course.presenterPhotoUrl))
    throw new InvalidContentCommandError(
      'A foto de quem apresenta precisa ser um endereço de imagem começando com https://.',
    )
}

function assertWorkloadHours(hours: number): void {
  if (!isWorkloadHours(hours))
    throw new InvalidContentCommandError(
      `A carga horária é um número inteiro de horas, de 1 a ${MAX_WORKLOAD_HOURS}.`,
    )
}

/**
 * Curso para pais (14/11/2026): só Kids e só gravado (quem faz é o responsável, na área dos pais),
 * e não libera blocos no Estúdio das crianças. O CHECK `courses_parents_off_journey_check` do banco
 * guarda o público e a modalidade.
 */
function assertParentsCourse(course: {
  learner: string
  audience: string
  modality: string
  studioUnlockBlocks?: readonly string[] | null
  metadata?: Record<string, unknown> | null
}): void {
  if (course.learner !== 'parents') return
  if (course.audience !== 'kids')
    throw new InvalidContentCommandError('Curso para pais existe só no Kids.')
  if (course.modality !== 'recorded')
    throw new InvalidContentCommandError('Curso para pais é sempre gravado.')
  const unlocks =
    course.studioUnlockBlocks ??
    (Array.isArray(course.metadata?.studioUnlockBlocks)
      ? (course.metadata?.studioUnlockBlocks as unknown[])
      : [])
  if (unlocks.length > 0)
    throw new InvalidContentCommandError(
      'Curso para pais não libera blocos no Estúdio das crianças. Tire os blocos para continuar.',
    )
}

/**
 * O nível Primeiros Passos existe só no eixo 2D. O select do Admin nunca oferece o par com o 3D;
 * isto barra o pedido feito à mão (o CHECK `courses_career_slot_check` do banco também o recusa,
 * mas como erro do servidor).
 */
function assertPrimeirosPassosIn2d(course: { level: string; track: string }): void {
  if (course.level === 'primeiros-passos' && course.track !== '2d')
    throw new InvalidContentCommandError('Primeiros Passos existe somente no eixo 2D')
}

/**
 * Substitui só as chaves conhecidas do `metadata` do curso, preservando as demais
 * (o metadata é um saco de extras livres — não pode ser sobrescrito inteiro pelo
 * form). Objeto que ficou vazio → `null`.
 *
 * ⚠️ As duas chaves têm réguas DIFERENTES de propósito:
 * - `salesPageUrl`: ausente/vazio LIMPA (comportamento histórico do form).
 * - `studioUnlockBlocks`: ausente (`undefined`) **PRESERVA** — é currículo do
 *   Estúdio, e um PATCH de build antigo do admin (que nem conhece o campo) não pode
 *   tirar da criança blocos que o professor liberou. `null`/`[]` limpa de propósito.
 */
function withCourseMetadata(
  metadata: Record<string, unknown> | null,
  patch: {
    salesPageUrl: string | null
    salesOfferRef?: string | null
    deliverable?: string | null
    situations?: string[] | null
    studioUnlockBlocks?: string[] | null
    liveCohortEligible?: boolean
    modality: CourseModality
  },
): Record<string, unknown> | null {
  const next: Record<string, unknown> = { ...(metadata ?? {}) }
  if (patch.salesPageUrl) next.salesPageUrl = patch.salesPageUrl
  else delete next.salesPageUrl
  // `salesOfferRef`: ausente preserva (régua do currículo do Estúdio), `null` limpa.
  if (patch.salesOfferRef !== undefined) {
    if (patch.salesOfferRef) next.salesOfferRef = patch.salesOfferRef
    else delete next.salesOfferRef
  }
  // "Você vai entregar": a mesma régua (ausente preserva, vazio ou `null` limpa).
  if (patch.deliverable !== undefined) {
    if (patch.deliverable?.trim()) next.deliverable = patch.deliverable.trim()
    else delete next.deliverable
  }
  if (patch.situations !== undefined) {
    const lines = normalizeSituations(patch.situations)
    if (lines.length > 0) next.situations = lines
    else delete next.situations
  }
  if (patch.studioUnlockBlocks !== undefined) {
    const blocks = normalizeUnlockBlocks(patch.studioUnlockBlocks)
    if (blocks.length > 0) next.studioUnlockBlocks = blocks
    else delete next.studioUnlockBlocks
  }
  // "Pode ser usado em turma ao vivo": ausente preserva; só fica no curso gravado (o ao vivo já é
  // de turma, e virar ao vivo apaga a marcação).
  if (patch.liveCohortEligible !== undefined) {
    if (patch.liveCohortEligible) next[LIVE_COHORT_ELIGIBLE_KEY] = true
    else delete next[LIVE_COHORT_ELIGIBLE_KEY]
  }
  if (patch.modality !== 'recorded') delete next[LIVE_COHORT_ELIGIBLE_KEY]
  return Object.keys(next).length > 0 ? next : null
}

/** Tira repetido e vazio, preservando a ordem em que o professor montou a lista. */
function assertPythonCourseUnlocks(blocks: readonly string[] | null | undefined): void {
  if (!blocks) return
  const issue = pythonCourseUnlockIssue(blocks)
  if (issue) throw new InvalidContentCommandError(issue)
}

function normalizeUnlockBlocks(blocks: string[] | null): string[] {
  if (!blocks) return []
  const seen = new Set<string>()
  for (const type of blocks) {
    const trimmed = type.trim()
    if (trimmed.length > 0) seen.add(trimmed)
  }
  return [...seen]
}

// ── Módulos ─────────────────────────────────────────────────────────────────
export class ModuleAdminService {
  constructor(
    private readonly content: ContentAdminRepository,
    private readonly courses: CourseRepository,
  ) {}

  async create(courseId: string, fields: ModuleFields): Promise<ModuleView> {
    if (!(await this.courses.findCourseById(courseId))) throw new CourseNotFoundError()
    return toModuleView(await this.content.createModule(courseId, fields))
  }

  async update(id: string, fields: ModuleFields): Promise<ModuleView> {
    const updated = await this.content.updateModule(id, fields)
    if (!updated) throw new ContentNotFoundError('Módulo não encontrado')
    return toModuleView(updated)
  }

  async remove(id: string): Promise<{ ok: true }> {
    const mod = await this.content.findModuleById(id)
    if (!mod) throw new ContentNotFoundError('Módulo não encontrado')
    // Guard simétrico ao de publicar o curso: excluir o módulo que contém as
    // ÚLTIMAS aulas publicadas de um curso `published` o deixaria à venda vazio.
    const course = await this.courses.findCourseById(mod.courseId)
    if (course?.status === 'published') {
      const remaining = await this.content.countPublishedLessons(mod.courseId, {
        excludeModuleId: id,
      })
      const total = await this.content.countPublishedLessons(mod.courseId)
      if (remaining === 0 && total > 0) {
        throw new NoPublishedLessonError(
          'Este módulo contém as últimas aulas publicadas — despublique o curso antes de excluí-lo',
        )
      }
    }
    // Excluir o módulo leva junto os desenhos que os jogos de outros módulos importam.
    await this.content.withStudioAuthoringLock(mod.courseId, (repository) =>
      guardArtSlots(repository, mod.courseId, async () => {
        if (!(await repository.deleteModule(id)))
          throw new ContentNotFoundError('Módulo não encontrado')
      }),
    )
    return { ok: true }
  }

  async reorder(courseId: string, orderedIds: string[]): Promise<{ ok: true }> {
    await this.content.withStudioAuthoringLock(courseId, (repository) =>
      guardArtSlots(repository, courseId, async () => {
        assertSameSet(await repository.listModuleIds(courseId), orderedIds)
        await repository.reorderModules(courseId, orderedIds)
      }),
    )
    return { ok: true }
  }
}

// ── Aulas ───────────────────────────────────────────────────────────────────
export class LessonAdminService {
  constructor(
    private readonly content: ContentAdminRepository,
    private readonly courses: CourseRepository,
    private readonly learning: LearningService,
    /** Trava da Publicação: aula com item na esteira só publica qualificada. */
    private readonly editorial: EditorialPublicationGate = NO_EDITORIAL_GATE,
  ) {}

  async create(moduleId: string, fields: LessonFields): Promise<LessonView> {
    const mod = await this.content.findModuleById(moduleId)
    if (!mod) throw new ContentNotFoundError('Módulo não encontrado')
    return toLessonView(await this.content.createLesson(moduleId, mod.courseId, fields))
  }

  async update(id: string, fields: LessonFields): Promise<LessonView> {
    const existing = await this.content.findLessonById(id)
    if (!existing) throw new LessonNotFoundError()
    // Despublicar a ÚLTIMA aula publicada de um curso `published` o deixaria à
    // venda vazio — o mesmo invariante do guard de publicar o curso, pelo avesso.
    if (existing.isPublished && !fields.isPublished) {
      await this.assertNotLastPublished(existing.courseId, id)
    }
    if (fields.isPublished) await this.learning.assertPublishable(id)
    if (fields.isPublished && !existing.isPublished)
      await this.editorial.assertReady('lesson', id, { goingLive: true })
    // Publicar ou despublicar muda de quem a criança recebe o desenho de cada vaga de arte (só de
    // aula publicada): passa pela mesma conferência do curso, sob a trava dele.
    const updated =
      existing.isPublished === Boolean(fields.isPublished)
        ? await this.content.updateLesson(id, fields)
        : await this.content.withStudioAuthoringLock(existing.courseId, (repository) =>
            guardArtSlots(repository, existing.courseId, () => repository.updateLesson(id, fields)),
          )
    if (!updated) throw new LessonNotFoundError()
    return toLessonView(updated)
  }

  async remove(id: string): Promise<{ ok: true }> {
    const existing = await this.content.findLessonById(id)
    if (!existing) throw new LessonNotFoundError()
    if (existing.isPublished) {
      await this.assertNotLastPublished(existing.courseId, id)
    }
    await this.content.withStudioAuthoringLock(existing.courseId, (repository) =>
      guardArtSlots(repository, existing.courseId, async () => {
        if (!(await repository.deleteLesson(id))) throw new LessonNotFoundError()
      }),
    )
    return { ok: true }
  }

  /** Lança se remover/despublicar `lessonId` zerar as aulas publicadas de um curso `published`. */
  private async assertNotLastPublished(courseId: string, lessonId: string): Promise<void> {
    const course = await this.courses.findCourseById(courseId)
    if (course?.status !== 'published') return
    const remaining = await this.content.countPublishedLessons(courseId, {
      excludeLessonId: lessonId,
    })
    if (remaining === 0) {
      throw new NoPublishedLessonError(
        'Esta é a última aula publicada — despublique o curso antes de removê-la',
      )
    }
  }

  async reorder(moduleId: string, orderedIds: string[]): Promise<{ ok: true }> {
    const mod = await this.content.findModuleById(moduleId)
    if (!mod) throw new ContentNotFoundError('Módulo não encontrado')
    await this.content.withStudioAuthoringLock(mod.courseId, (repository) =>
      guardArtSlots(repository, mod.courseId, async () => {
        assertSameSet(await repository.listLessonIds(moduleId), orderedIds)
        await repository.reorderLessons(moduleId, orderedIds)
      }),
    )
    return { ok: true }
  }

  async getContent(lessonId: string): Promise<LessonContentView> {
    const lesson = await this.courses.findLessonWithContent(lessonId, {
      includePrivateStudioAuthoring: true,
    })
    if (!lesson) throw new LessonNotFoundError()
    return toLessonContentView(lesson)
  }
}

// ── Blocos ──────────────────────────────────────────────────────────────────

/** Os ids de objetivo que o caso cita e a cena escolhida não conhece. */
function metasQueACenaNaoTem(content: LessonBlockContent): string[] {
  const activity = (content as { activity?: { scene?: unknown; setup?: { goals?: unknown } } })
    .activity
  const scene = activity?.scene
  if (!SCENE_IDS.some((id) => id === scene)) return []
  return sceneUnknownSetupGoals(scene as SceneId, activity?.setup?.goals)
}

/** Coerência semântica do bloco (além do shape TypeBox). Quiz/estúdio incoerente → 400. */
export function assertBlockCoherent(
  content: LessonBlockContent,
  studioPolicy?: StudioAuthoringPolicy,
): void {
  if (content.kind === 'certificate') {
    // Formação e registro do ministrante: o PDF tem lugar para 2 linhas embaixo do nome.
    for (const signature of content.signatures ?? []) {
      const issue =
        signature.credentials === undefined
          ? null
          : signatureCredentialsIssue(signature.credentials)
      if (issue) throw new InvalidContentCommandError(issue)
    }
  }
  if ((content.kind === 'studio' || content.kind === 'pinta') && content.gallery !== undefined) {
    if (
      !isGalleryDeliveryConfig(content.gallery, content.kind) ||
      content.chain ||
      (content.kind === 'studio' && content.showcase?.enabled) ||
      content.purpose === 'experiment'
    )
      throw new InvalidContentCommandError(
        'A entrega pela galeria precisa de limites válidos e não usa cadeia, vitrine incorporada nem modo de exploração.',
      )
  }
  if (content.kind === 'interactive' && !isInteractiveBlock(content)) {
    // ⚠️⚠️ O objetivo que a cena não tem sai NOMEADO, na mesma voz do editor (M3 do full review 2 de
    // dados, 17/09/2026). O rascunho guarda o caso assim, e quem recusa é a publicação: com a frase
    // genérica a professora lia "configure a atividade" sobre um bloco em que só um id estava
    // errado, e não tinha como saber qual.
    const semNaCena = metasQueACenaNaoTem(content)
    if (semNaCena.length)
      throw new InvalidContentCommandError(
        `Este caso cita ${semNaCena.length === 1 ? 'um objetivo que não existe' : 'objetivos que não existem'} nesta cena: ${semNaCena.join(', ')}. Confira se a cena certa está escolhida e tire do caso.`,
      )
    const atividade = (content as { activity?: { type?: unknown } }).activity
    if (atividade?.type === 'faisca-game') throw new InvalidContentCommandError(FAISCA_INVALIDO)
    throw new InvalidContentCommandError(
      'Configure a atividade e sua verificação. Experimentos e HTML essenciais precisam de uma pergunta de verificação.',
    )
  }
  // A forma passou acima; a régua completa do motor (config e solução de cada rodada) só existe no
  // servidor, e roda aqui antes de publicar.
  if (
    content.kind === 'interactive' &&
    content.activity.type === 'faisca-game' &&
    !isFaiscaGameActivityCompleta(content.activity)
  )
    throw new InvalidContentCommandError(FAISCA_INVALIDO)
  // ⚠⚠ A voz do Zappy do BALÃO passa pela MESMA régua da cena (`isSceneVozes`): chave normalizada,
  // endereço `https://` ou do próprio site, teto de entradas. Na cena quem cobra é o
  // `isInteractiveBlock` acima; aqui o `dialogue` não tem guard de core, e sem esta linha o DTO
  // deixaria passar um dicionário que o player nunca encontraria — um balão mudo, sem erro nenhum.
  if (content.kind === 'dialogue' && !isSceneVozes(content.vozes))
    throw new InvalidContentCommandError('A voz deste recado está inválida. Gere a voz de novo.')
  if (
    (content.kind === 'studio' || content.kind === 'pinta') &&
    content.purpose === 'experiment' &&
    ((content.kind === 'studio' && content.showcase?.enabled) ||
      (content.chain?.trim() && (content.kind !== 'studio' || !isCenaVivaExperiment(content))))
  )
    throw new InvalidContentCommandError(
      'Experimentos não publicam no Mural. Só o Estúdio da Cena Viva em blocos pode continuar um experimento.',
    )
  // A Proposta da parte (Visionário, 18/12/2026): a régua do core. O Molda passa pela mesma
  // função dentro do `moldaLessonBlockIssue`.
  if (content.kind === 'pinta') {
    const issue = lessonBriefIssue(content.brief)
    if (issue) throw new InvalidContentCommandError(issue)
  }
  // Vaga de arte (29/10/2026). O Pinta que a preenche precisa de uma ENTREGA do próprio desenho:
  // a galeria entrega criações de fora da aula e o experimento não entrega nada.
  if (content.kind === 'pinta' && content.artSlot !== undefined) {
    const issue = pintaArtSlotIssue(content.artSlot)
    if (issue) throw new InvalidContentCommandError(issue)
    if (content.gallery !== undefined || content.purpose === 'experiment')
      throw new InvalidContentCommandError(
        'A vaga de arte precisa do desenho feito e enviado neste bloco: sem entrega pela galeria e sem modo de exploração.',
      )
    // A legacy seed cannot carry its other drawings. A verified complete model carries
    // the entire dependency closure and uses the same regional target admission as the player.
    if (
      pintaAssetKindOf(content) === 'tilemap' &&
      !PintaLessonModelSchema.safeParse(content.initialAsset).success
    )
      throw new InvalidContentCommandError(
        'Um mapa não vira imagem do jogo sozinho. Use a vaga de arte num personagem, num cenário ou em peças.',
      )
  }
  // Molda (29/11/2026): a régua inteira é a do core (forma, modelo pronto, faixa, teto, vaga com
  // entrega). O DTO só confere o envelope; o manifesto portátil passa pela mesma função.
  if (content.kind === 'pensa') {
    const issue = pensaLessonBlockIssue(content)
    if (issue) throw new InvalidContentCommandError(issue)
    return
  }
  if (content.kind === 'molda') {
    const issue = moldaLessonBlockIssue(content)
    if (issue) throw new InvalidContentCommandError(issue)
    return
  }
  // Conheça a aula (11/12/2026): só o tema, pela régua do core.
  if (content.kind === 'conheca') {
    const issue = conhecaBlockIssue(content)
    if (issue) throw new InvalidContentCommandError(issue)
    return
  }
  if (content.kind === 'studio' && content.artSlots !== undefined) {
    const issue = studioArtSlotsIssue(content.artSlots)
    if (issue) throw new InvalidContentCommandError(issue)
    if (content.gallery !== undefined)
      throw new InvalidContentCommandError(
        'A entrega pela galeria traz um jogo pronto de fora da aula e não importa vagas de arte.',
      )
  }
  if (content.kind === 'quiz') {
    const problem = validateQuizAuthoring(content)
    if (problem) throw new InvalidContentCommandError(problem)
    // A mesma régua da voz do balão: um dicionário torto publicaria um quiz mudo, sem erro.
    if (
      !isQuizVozes(content.vozes) ||
      !content.questions.every((q) => isQuizQuestionSpeech(q.zappySpeech))
    )
      throw new InvalidContentCommandError('A voz deste quiz está inválida. Gere a voz de novo.')
    return
  }
  // Estúdio: limita o peso no jsonb e valida o discriminante crítico do projeto
  // Pro. O restante do snapshot continua defensivo e é sanitizado pelo Studio.
  if (content.kind === 'studio') {
    assertStudioBlockProject(content, content.initialProject, studioPolicy)
    if (Object.hasOwn(content, 'solutionProject'))
      throw new InvalidContentCommandError(
        'Converta o gabarito global antigo para exemplos por parte.',
      )
    const examples = readStudioProjectExamples(content.projectExamples)
    if (examples.kind === 'invalid')
      throw new InvalidContentCommandError(examples.issues[0]?.message ?? 'Exemplos inválidos.')
    if (examples.kind === 'valid') {
      if (content.gallery)
        throw new InvalidContentCommandError('Galerias não têm exemplos de um Estúdio incorporado.')
      const [environmentIssue] = studioProjectExampleEnvironmentIssues(
        examples.value,
        content.initialProject,
      )
      if (environmentIssue) throw new InvalidContentCommandError(environmentIssue.message)
      for (const project of Object.values(examples.value.examples)) {
        try {
          assertStudioBlockProject(content, project, studioPolicy)
        } catch (error) {
          throw new InvalidContentCommandError(
            `Exemplo "${project.name}": ${error instanceof Error ? error.message : 'ambiente inválido.'}`,
          )
        }
      }
    }
  }
}

/** The same catalog, dependency and curation contract applies to the initial and private examples. */
function assertStudioBlockProject(
  content: StudioBlock,
  project: unknown,
  studioPolicy?: StudioAuthoringPolicy,
): void {
  assertCurrentStudioAuthoring(project)
  // Extensão ainda em construção (Multiplayer, 06/12/2026): não vira modelo nem exemplo de aula,
  // no formato 2 e no 3, no inicial e em cada exemplo, e por tabela na publicação do rascunho.
  if (studioProjectUsesUnreleasedExtension(project))
    throw new InvalidContentCommandError(STUDIO_UNRELEASED_EXTENSION_REFUSAL)
  // Proteção do menor (07/12/2026): uma fala gravada no microfone do Estúdio não vira modelo nem
  // exemplo de aula (chegaria a todas as crianças). Vale no rascunho, na publicação da aula e no
  // portão da galeria de exemplos (`studio-examples-publication-gate.ts`, por `assertBlockCoherent`).
  if (studioProjectHasRecordedVoice(project))
    throw new InvalidContentCommandError(STUDIO_RECORDED_VOICE_TEAM_REFUSAL)
  if (JSON.stringify(project).length > MAX_STUDIO_PROJECT_CHARS)
    throw new InvalidContentCommandError('Projeto inicial excede o tamanho máximo permitido')
  if (
    project &&
    typeof project === 'object' &&
    'formatVersion' in project &&
    project.formatVersion === STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION
  ) {
    if (!studioPolicy)
      throw new InvalidContentCommandError(
        'O catálogo de ambientes ainda não está configurado para publicar este projeto.',
      )
    const { level, pythonLevel, allowBlocks, allowCategories, allowedModes, allowLevelReveal } =
      content
    studioPolicy.assert(StudioProjectDocumentSchema.parse(project), {
      level,
      pythonLevel,
      allowBlocks,
      allowCategories,
      allowedModes,
      allowLevelReveal,
    })
  }
  if (
    project &&
    typeof project === 'object' &&
    'kind' in project &&
    project.kind === 'pro' &&
    !('programmingLanguage' in project && project.programmingLanguage === 'python')
  ) {
    const tree = 'tree' in project ? project.tree : undefined
    const meta = 'proMeta' in project ? project.proMeta : undefined
    const templateId =
      meta && typeof meta === 'object' && 'templateId' in meta ? meta.templateId : undefined
    if (
      !tree ||
      typeof tree !== 'object' ||
      Array.isArray(tree) ||
      !isStudioProTemplateId(templateId)
    )
      throw new InvalidContentCommandError('Escolha um modelo Pro válido')
  }
}

/** Escritores antigos não podem reintroduzir projetos históricos nas aulas. */
export function assertCurrentStudioAuthoring(project: unknown): void {
  if (
    project &&
    typeof project === 'object' &&
    (project as { formatVersion?: unknown }).formatVersion ===
      STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION
  ) {
    if (!StudioProjectDocumentSchema.safeParse(project).success)
      throw new InvalidContentCommandError(
        'O ambiente e os arquivos do projeto inicial são inválidos.',
      )
    return
  }
  if (
    !project ||
    typeof project !== 'object' ||
    (project as { formatVersion?: unknown }).formatVersion !== STUDIO_PROJECT_FORMAT_VERSION ||
    ('programmingLanguage' in project && project.programmingLanguage !== 'javascript') ||
    'runtime' in project ||
    'python' in project
  )
    throw new InvalidContentCommandError(
      'Abra o projeto no Studio atualizado antes de salvar a aula.',
    )
}

/** Valida e estabiliza o desenho inicial antes de qualquer regra ou escrita no repositório. */
export function canonicalizeBlockContent(
  content: LessonBlockContent,
  studioPolicy?: StudioAuthoringPolicy,
): LessonBlockContent {
  if ((content.kind === 'studio' || content.kind === 'pinta') && content.gallery !== undefined) {
    assertBlockCoherent(content, studioPolicy)
    return content
  }
  if (content.kind !== 'pinta') return content
  const candidate = content.initialAsset
  if (
    candidate &&
    typeof candidate === 'object' &&
    'kind' in candidate &&
    candidate.kind === 'pinta-lesson-model'
  ) {
    const model = PintaLessonModelSchema.safeParse(candidate)
    if (!model.success)
      throw new InvalidContentCommandError(
        'O modelo completo precisa manter sua referência original.',
      )
    const canonical = { ...content, initialAsset: model.data },
      chain = content.chain?.trim()
    if (chain) canonical.chain = chain
    else delete canonical.chain
    return canonical
  }
  if (candidate == null)
    throw new InvalidContentCommandError(
      'Abra o Pinta e guarde o desenho completo antes de publicar a aula.',
    )
  const asset = pintaAssetFromWire(content.initialAsset)
  if (!asset) throw new InvalidContentCommandError('O desenho inicial do Pinta é inválido')
  if (pintaLessonLimitIssue(asset)) {
    throw new InvalidContentCommandError(
      'O desenho inicial excede os limites do Pinta para esta aula',
    )
  }
  const initialAsset = pintaAssetToWire(asset)
  if (JSON.stringify(initialAsset).length > MAX_PINTA_ASSET_CHARS) {
    throw new InvalidContentCommandError('Desenho inicial excede o tamanho máximo permitido')
  }
  const canonical = { ...content, initialAsset }
  const chain = canonical.chain?.trim()
  if (chain) canonical.chain = chain
  else delete canonical.chain
  return canonical
}

async function assertSingleCertificateBlock(
  content: ContentAdminRepository,
  courseId: string,
  excludeBlockId?: string,
): Promise<void> {
  if ((await content.countCertificateBlocks(courseId, { excludeBlockId })) > 0) {
    throw new InvalidContentCommandError('O curso já possui um bloco de certificado')
  }
}

// No CRUD legado sem estrutura de seções, a aula do certificado pode ter conteúdo livre
// (vídeo/texto/imagem de encerramento). O editor por rascunho usa certificateLessonIssues,
// que permite revisão por quiz em seção anterior. Aqui seguem as restrições legadas:
// mas NÃO blocos que travam a conclusão (quiz com nota de corte / estúdio / "em breve"):
// a emissão conclui essa aula DIRETO, sem passar pelos gates de mark-lesson-complete — um
// gate ali seria pulado (o aluno emitiria o diploma sem fazer a atividade, ou com a aula
// ainda em produção). Ver isCompletionGatingBlock.
const CERTIFICATE_LESSON_NO_GATES =
  'A aula do certificado não pode ter blocos que travam a conclusão (quiz com nota de corte, estúdio ou "em breve").'

/**
 * A cadeia do Pinta só aceita UM tipo de desenho. Recusa nomeando a aula que já a usa e o tipo
 * dela — o autor troca o tipo (ou o nome da cadeia) e salva de novo.
 *
 * ⚠️ Bloco com snapshot ilegível (`assetKind: null`) NÃO conflita, dos dois lados: recusar por
 * causa de um bloco quebrado prenderia o autor justamente quando ele está consertando.
 */
export async function assertPintaChainTypeMatches(
  content: ContentAdminRepository,
  courseId: string,
  block: PintaBlock,
  excludeBlockId?: string,
): Promise<void> {
  const chain = block.chain?.trim()
  if (!chain) return
  const kind = pintaAssetKindOf(block)
  if (!kind) return
  const siblings = await content.listPintaChainBlocks(courseId, chain, { excludeBlockId })
  const conflict = siblings.find((s) => s.assetKind !== null && s.assetKind !== kind)
  if (!conflict) return
  const theirs =
    PINTA_ASSET_KIND_LABELS[conflict.assetKind as PintaAssetKindName] ?? conflict.assetKind
  // ⚠️ A frase não manda "troque o tipo no select": na EDIÇÃO o tipo não tem select (o desenho
  // já existe e pixel↔vetor não converte). Nomear o estado e as duas saídas serve aos dois fluxos.
  throw new PintaChainTypeMismatchError(
    `A aula "${conflict.lessonTitle}" já usa a cadeia "${chain}" com ${theirs}, e todos os ` +
      'desenhos de uma cadeia precisam ser do mesmo tipo. Deixe os dois com o mesmo tipo de ' +
      'desenho, ou dê outro nome para esta cadeia.',
  )
}

/**
 * A conferência das vagas de arte do curso em volta de uma gravação (etapa 2 de
 * `docs/plans/2026-10-29-desenho-da-crianca-no-jogo-design.md`). Lê as vagas antes, grava, lê de
 * novo e recusa o problema que a gravação CRIOU; o que já existia antes não prende ninguém.
 *
 * ⚠️ Chame com o repositório da transação de `withStudioAuthoringLock`: a trava do curso fecha a
 * corrida entre duas gravações, e o erro desfaz a escrita junto.
 */
export async function guardArtSlots<T>(
  repository: ContentAdminRepository,
  courseId: string,
  write: () => Promise<T>,
): Promise<T> {
  const confirm = await startArtSlotGuard(repository, courseId)
  const result = await write()
  await confirm()
  return result
}

/**
 * A mesma conferência em dois tempos, para quem grava em vários passos (a publicação do
 * rascunho): lê as vagas agora e devolve a confirmação, que roda depois da última escrita.
 */
export async function startArtSlotGuard(
  repository: ContentAdminRepository,
  courseId: string,
): Promise<() => Promise<void>> {
  const before = artSlotCourseIssues(await repository.listArtSlotBlocks(courseId))
  return async () => {
    const after = artSlotCourseIssues(await repository.listArtSlotBlocks(courseId))
    const [created] = newArtSlotCourseIssues(before, after)
    if (created) throw new ArtSlotConflictError(created.message)
  }
}

export class BlockAdminService {
  constructor(
    private readonly content: ContentAdminRepository,
    private readonly studioPolicy?: StudioAuthoringPolicy,
  ) {}

  async create(lessonId: string, content: LessonBlockContent): Promise<BlockView> {
    assertNoLegacyStudioExamples(content)
    const canonicalContent = canonicalizeBlockContent(content, this.studioPolicy)
    assertBlockCoherent(canonicalContent, this.studioPolicy)
    const lesson = await this.content.findLessonById(lessonId)
    if (!lesson) throw new LessonNotFoundError()
    if (canonicalContent.kind === 'certificate') {
      await assertSingleCertificateBlock(this.content, lesson.courseId)
      // Conteúdo livre convive com o certificado; bloco travante (quiz-com-nota/estúdio) não.
      if (await this.content.lessonHasGatingBlock(lessonId)) {
        throw new InvalidContentCommandError(CERTIFICATE_LESSON_NO_GATES)
      }
    } else if (
      isCompletionGatingBlock(canonicalContent) &&
      (await this.content.lessonHasCertificateBlock(lessonId))
    ) {
      throw new InvalidContentCommandError(CERTIFICATE_LESSON_NO_GATES)
    }
    if (canonicalContent.kind === 'pinta') {
      const chain = canonicalContent.chain?.trim()
      const write = async (repository: ContentAdminRepository) =>
        chain
          ? repository.withPintaChainLock(lesson.courseId, chain, async (locked) => {
              await assertPintaChainTypeMatches(locked, lesson.courseId, canonicalContent)
              return toBlockView(
                await locked.createBlock(lessonId, canonicalContent.kind, canonicalContent),
              )
            })
          : toBlockView(
              await repository.createBlock(lessonId, canonicalContent.kind, canonicalContent),
            )
      // Trava do curso ANTES da trava da cadeia: a mesma ordem da edição e da publicação.
      if (hasArtSlots(canonicalContent))
        return this.content.withStudioAuthoringLock(lesson.courseId, (repository) =>
          guardArtSlots(repository, lesson.courseId, () => write(repository)),
        )
      return write(this.content)
    }
    // Molda com vaga de arte: a mesma conferência do curso, sob a trava do curso (sem cadeia).
    if (canonicalContent.kind === 'molda' && hasArtSlots(canonicalContent))
      return this.content.withStudioAuthoringLock(lesson.courseId, (repository) =>
        guardArtSlots(repository, lesson.courseId, async () =>
          toBlockView(
            await repository.createBlock(lessonId, canonicalContent.kind, canonicalContent),
          ),
        ),
      )
    if (canonicalContent.kind === 'studio') {
      return this.content.withStudioAuthoringLock(lesson.courseId, async (repository) => {
        const write = async () => {
          await repository.claimStudioChains(
            lesson.courseId,
            studioChainCandidate(canonicalContent),
          )
          return toBlockView(
            await repository.createBlock(lessonId, canonicalContent.kind, canonicalContent),
          )
        }
        return hasArtSlots(canonicalContent)
          ? guardArtSlots(repository, lesson.courseId, write)
          : write()
      })
    }
    return toBlockView(
      await this.content.createBlock(lessonId, canonicalContent.kind, canonicalContent),
    )
  }

  async update(id: string, content: LessonBlockContent): Promise<BlockView> {
    assertNoLegacyStudioExamples(content)
    const canonicalContent = canonicalizeBlockContent(content, this.studioPolicy)
    assertBlockCoherent(canonicalContent, this.studioPolicy)
    const courseId = await this.content.findBlockCourseId(id)
    if (!courseId) throw new ContentNotFoundError('Bloco não encontrado')
    return this.content.withStudioAuthoringLock(courseId, (repository) =>
      // A versão de ANTES também conta: tirar a vaga de um desenho deixa sem desenho o jogo que
      // a importava.
      guardArtSlots(repository, courseId, async () => {
        await repository.claimStudioChains(
          courseId,
          studioChainCandidate(canonicalContent),
          await repository.findStudioBlockChain(id),
        )
        return new BlockAdminService(repository, this.studioPolicy).updateInTransaction(
          id,
          canonicalContent,
        )
      }),
    )
  }

  private async updateInTransaction(
    id: string,
    canonicalContent: LessonBlockContent,
  ): Promise<BlockView> {
    let pintaCourseId: string | null = null
    if (canonicalContent.kind === 'pinta') {
      pintaCourseId = await this.content.findBlockCourseId(id)
      if (!pintaCourseId) throw new ContentNotFoundError('Bloco não encontrado')
    }
    if (canonicalContent.kind === 'certificate') {
      const courseId = await this.content.findBlockCourseId(id)
      if (!courseId) throw new ContentNotFoundError('Bloco não encontrado')
      await assertSingleCertificateBlock(this.content, courseId, id)
      // Virar certificado só é permitido se a aula não tiver blocos TRAVANTES (os outros ok).
      const lessonId = await this.content.findBlockLessonId(id)
      if (lessonId && (await this.content.lessonHasGatingBlock(lessonId, { excludeBlockId: id }))) {
        throw new InvalidContentCommandError(CERTIFICATE_LESSON_NO_GATES)
      }
    } else if (isCompletionGatingBlock(canonicalContent)) {
      // Virar um bloco em gate (quiz-com-nota/estúdio) numa aula que TEM certificado → barra.
      const lessonId = await this.content.findBlockLessonId(id)
      if (lessonId && (await this.content.lessonHasCertificateBlock(lessonId))) {
        throw new InvalidContentCommandError(CERTIFICATE_LESSON_NO_GATES)
      }
    }
    const pintaChain =
      canonicalContent.kind === 'pinta' ? canonicalContent.chain?.trim() : undefined
    if (canonicalContent.kind === 'pinta' && pintaCourseId && pintaChain) {
      return this.content.withPintaChainLock(pintaCourseId, pintaChain, async (repository) => {
        // Exclui a SI MESMO: reeditar o bloco não pode conflitar com a versão anterior dele.
        await assertPintaChainTypeMatches(repository, pintaCourseId, canonicalContent, id)
        const updated = await repository.updateBlock(id, canonicalContent.kind, canonicalContent)
        if (!updated) throw new ContentNotFoundError('Bloco não encontrado')
        return toBlockView(updated)
      })
    }
    const updated = await this.content.updateBlock(id, canonicalContent.kind, canonicalContent)
    if (!updated) throw new ContentNotFoundError('Bloco não encontrado')
    return toBlockView(updated)
  }

  async remove(id: string): Promise<{ ok: true }> {
    const courseId = await this.content.findBlockCourseId(id)
    if (!courseId) throw new ContentNotFoundError('Bloco não encontrado')
    await this.content.withStudioAuthoringLock(courseId, (repository) =>
      guardArtSlots(repository, courseId, async () => {
        await repository.claimStudioChains(courseId, [], await repository.findStudioBlockChain(id))
        if (!(await repository.deleteBlock(id)))
          throw new ContentNotFoundError('Bloco não encontrado')
      }),
    )
    return { ok: true }
  }

  async reorder(lessonId: string, orderedIds: string[]): Promise<{ ok: true }> {
    const lesson = await this.content.findLessonById(lessonId)
    if (!lesson) throw new LessonNotFoundError()
    // A ordem dos blocos é parte da ordem do curso: o desenho precisa vir antes do jogo.
    await this.content.withStudioAuthoringLock(lesson.courseId, (repository) =>
      guardArtSlots(repository, lesson.courseId, async () => {
        assertSameSet(await repository.listBlockIds(lessonId), orderedIds)
        await repository.reorderBlocks(lessonId, orderedIds)
      }),
    )
    return { ok: true }
  }
}

// ── Anexos ──────────────────────────────────────────────────────────────────
export class AttachmentAdminService {
  constructor(private readonly content: ContentAdminRepository) {}

  async create(lessonId: string, fields: AttachmentFields): Promise<AttachmentView> {
    if (!(await this.content.findLessonById(lessonId))) throw new LessonNotFoundError()
    if (fields.zappyStudentNotebook && !isPdfAttachment(fields))
      throw new ValidationError('O Caderno do aluno precisa ser um PDF.')
    return toAttachmentView(await this.content.createAttachment(lessonId, fields))
  }

  async update(id: string, fields: AttachmentFields): Promise<AttachmentView> {
    if (fields.zappyStudentNotebook && !isPdfAttachment(fields))
      throw new ValidationError('O Caderno do aluno precisa ser um PDF.')
    const updated = await this.content.updateAttachment(id, fields)
    if (!updated) throw new ContentNotFoundError('Anexo não encontrado')
    return toAttachmentView(updated)
  }

  async remove(id: string): Promise<{ ok: true }> {
    if (!(await this.content.deleteAttachment(id)))
      throw new ContentNotFoundError('Anexo não encontrado')
    return { ok: true }
  }

  async reorder(lessonId: string, orderedIds: string[]): Promise<{ ok: true }> {
    assertSameSet(await this.content.listAttachmentIds(lessonId), orderedIds)
    await this.content.reorderAttachments(lessonId, orderedIds)
    return { ok: true }
  }
}

import { isGalleryDeliveryConfig } from '@sistemazero/core/learning'

const FAISCA_INVALIDO =
  'Confira o jogo da Faísca: cada momento precisa de uma rodada válida, com a solução, e o bloco não leva pergunta anexa.'
