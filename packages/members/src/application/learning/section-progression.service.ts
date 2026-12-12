import { createHash, randomUUID } from 'node:crypto'
import type { CourseLearner } from '@sistemazero/core/course/learner'
import type { CourseModality } from '@sistemazero/core/course/modality'
import { ValidationError } from '@sistemazero/core/errors'
import { awaitWithSignal } from '@sistemazero/core/http'
import {
  type ExecutionObjectiveRequest,
  executionNeeds3dNavigation,
  executionProjectChecks,
  hasSectionProgression,
  isExecutionRule,
  isFinalProjectSection,
  isLegacyMaterialLesson,
  isVideoOnlySection,
  type LessonSection,
  lessonCompletionRequirements,
  PLATFORM_ACTION_LABELS,
  type ProjectObjectiveResult,
  ProjectSymbolResolutionError,
  playbackLessonStructure,
  readStudioProjectExamples,
  requiredProjectChecks,
  resolveStudioSectionExamples,
  type SectionPendingItem,
  type SectionProgressRecord,
  type SectionProgressView,
  type SectionProjectLiveContext,
  SectionProjectLiveContextSchema,
  type SectionPythonProjectCheck,
  STUDIO_PROJECT_EXAMPLE_LIMITS,
  sectionCompletionIssues,
  sectionProgressView,
  sectionProjectChecksEnvironmentIssue,
  submissionFreshness,
  submissionUpToDateWorkspace,
  summarizeSectionObjectives,
} from '@sistemazero/core/learning'
import { isStudioAuthoringProject } from '@sistemazero/core/studio/authoring-project'
import { lessonStudioProjectId } from '@sistemazero/core/studio/lesson-project-id'
import type { StudioProjectCuration } from '@sistemazero/core/studio/project-capabilities'
import { StudioProjectCurationSchema } from '@sistemazero/core/studio/project-capabilities'
import { studioProjectContinuityIssue } from '@sistemazero/core/studio/project-continuity'
import { StudioProjectDocumentSchema } from '@sistemazero/core/studio/project-document'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import type { StudioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'
import { studioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'
import { prepareStudioSectionObjectives } from '@sistemazero/studio/server-project-checks'
import type { CourseAudience, LessonWithContent } from '../../domain/course/course'
import { LessonNotFoundError } from '../../domain/course/course.errors'
import {
  hasComingSoonBlock,
  isSubmissionBlockKind,
  MAX_STUDIO_PROJECT_CHARS,
} from '../../domain/course/lesson-block'
import type { CreationDraftState } from '../../domain/creations/creation'
import {
  LearningConflictError,
  ProjectCheckRejectedError,
  ProjectCheckUnavailableError,
  SectionLockedError,
  StudioProjectSyncingError,
} from '../../domain/learning/learning.errors'
import type { CreationsRepository } from '../../domain/ports/creations-repository.port'
import type { LearningOwner, LearningRepository } from '../../domain/ports/learning-repository.port'
import type { LessonObjectiveReferenceReader } from '../../domain/ports/lesson-objective-reference-reader.port'
import type { ProgressRepository } from '../../domain/ports/progress-repository.port'
import type {
  ProjectExecutionChecker,
  ProjectExecutionCheckOutput,
} from '../../domain/ports/project-execution-checker.port'
import type { QuizAttemptRepository } from '../../domain/ports/quiz-attempt-repository.port'
import type { StudioLessonBindingRepository } from '../../domain/ports/studio-lesson-binding-repository.port'
import type { StudioSubmissionRepository } from '../../domain/ports/studio-submission-repository.port'
import { stableJson } from '../../domain/shared/stable-json'
import { pythonCheckOwnerSha256 } from '../../domain/studio/python-check-owner'
import { StudioPythonProjectCheckUnavailableError } from '../../domain/studio/python-project-check.errors'
import type { AwardGamificationService } from '../gamification/award-gamification.service'
import type { LiveWorkspaceService } from '../live/live-workspace.service'
import type { GamificationDeltaView } from '../mappers/views'
import {
  captureLessonPythonObjectiveReferences,
  type PythonObjectiveReferenceLease,
} from '../studio/python-objective-references'
import type { PythonProjectCheckerService } from '../studio/python-project-checker.service'
import type { PlatformActionService } from './platform-action.service'

/**
 * Quando uma parte com o critério "envio em dia" pode virar CONCLUÍDA de verdade (gravada).
 *
 * ⚠️ A parte concluída fica congelada, e a leitura grava em qualquer chamada (até no progresso do
 * vídeo). Se a parte marcada fosse gravada numa leitura qualquer, a última alteração da criança,
 * ainda na fila do navegador, nunca pediria o reenvio. Por isso ela só é gravada ao AVANÇAR
 * (`before`: as partes antes da que a criança abre) ou ao concluir a fase (`all`), e o player manda
 * o rascunho para a conta logo antes. Numa leitura passiva ela aparece concluída na tela (o botão
 * de seguir acende), e nada depois dela é gravado.
 */
export type SectionSettle = 'all' | { before: string }

export class SectionProgressionService {
  constructor(
    private readonly repository: Pick<
      LearningRepository,
      'getStructure' | 'getSectionProgress' | 'getProgress' | 'saveSectionProgress'
    >,
    private readonly progress: Pick<ProgressRepository, 'listCompletedLessonIds'>,
    private readonly quizzes: Pick<QuizAttemptRepository, 'summarizeByBlockIds'>,
    private readonly submissions: Pick<StudioSubmissionRepository, 'summarizeByBlockIds'>,
    private readonly clock: () => Date,
    private readonly actions: PlatformActionService,
    private readonly certificates: {
      findByUserAndCourse(userId: string, courseId: string): Promise<unknown | null>
    },
    /** Os rascunhos da fase guardados na conta (o "envio em dia"). Sem eles, o critério deixa passar. */
    private readonly drafts?: Pick<CreationsRepository, 'getDraftStates'>,
    /**
     * A modalidade do curso da aula. No curso AO VIVO nenhuma parte tranca a seguinte: na sala
     * quem abre as partes é a professora (uma parte aberta antes de a criança concluir a anterior
     * não pode ser recusada com `SECTION_LOCKED`), e depois do encontro tudo fica livre.
     */
    private readonly courseModality?: (courseId: string) => Promise<CourseModality>,
    /** O prêmio dos objetivos (`studio_passed` + `objective_extra`). Sem ele, verificar não premia. */
    private readonly rewards?: Pick<AwardGamificationService, 'awardSectionObjectives'>,
    /**
     * Quem RODA o jogo para os objetivos de execução (o `studio-runtime`). Sem ele, uma parte com
     * esses objetivos responde "não consegui testar agora" e nada é guardado.
     */
    private readonly executor?: ProjectExecutionChecker,
    private readonly courseAudience?: (courseId: string) => Promise<CourseAudience>,
    private readonly python?: {
      checker: Pick<PythonProjectCheckerService, 'grade'>
      bindings: Pick<StudioLessonBindingRepository, 'find'>
      live?: Pick<LiveWorkspaceService, 'forSession'>
    },
    private readonly objectiveReferences?: LessonObjectiveReferenceReader,
  ) {}

  /** Same project evaluator and runtime configuration, with an explicit complete storage backend. */
  forStorage(input: {
    repository: Pick<
      LearningRepository,
      'getStructure' | 'getSectionProgress' | 'getProgress' | 'saveSectionProgress'
    >
    progress: Pick<ProgressRepository, 'listCompletedLessonIds'>
    quizzes: Pick<QuizAttemptRepository, 'summarizeByBlockIds'>
    submissions: Pick<StudioSubmissionRepository, 'summarizeByBlockIds'>
    certificates: { findByUserAndCourse(userId: string, courseId: string): Promise<unknown | null> }
    drafts: Pick<CreationsRepository, 'getDraftStates'>
    rewards: Pick<AwardGamificationService, 'awardSectionObjectives'>
    bindings: Pick<StudioLessonBindingRepository, 'find'>
  }) {
    return new SectionProgressionService(
      input.repository,
      input.progress,
      input.quizzes,
      input.submissions,
      this.clock,
      this.actions,
      input.certificates,
      input.drafts,
      this.courseModality,
      input.rewards,
      this.executor,
      this.courseAudience,
      this.python ? { ...this.python, bindings: input.bindings, live: undefined } : undefined,
      this.objectiveReferences,
    )
  }

  /**
   * Roda os objetivos de execução no executor. O tipo e o modelo Pro vêm do projeto INICIAL do
   * bloco (o que a autora montou), nunca do que a criança mandou.
   */
  private async runExecution(
    checks: readonly { id: string; rule: { type: string } }[],
    project: unknown,
    initialProject: unknown,
    requester: string,
    screenshots = false,
  ): Promise<ProjectExecutionCheckOutput | undefined> {
    const objectives = executionProjectChecks(checks).flatMap(
      (check): ExecutionObjectiveRequest[] =>
        isExecutionRule(check.rule) ? [{ id: check.id, rule: check.rule }] : [],
    )
    if (!objectives.length) return undefined
    if (!this.executor) throw new ProjectCheckUnavailableError()
    const reference = initialProject ?? project
    const kind = projectKind(reference)
    const templateId =
      kind === 'pro' &&
      typeof reference === 'object' &&
      reference !== null &&
      typeof (reference as { proMeta?: { templateId?: unknown } }).proMeta?.templateId === 'string'
        ? ((reference as { proMeta: { templateId: string } }).proMeta.templateId as string)
        : undefined
    if (kind === 'pro' && !templateId)
      throw new ValidationError('O modelo Pro desta parte não foi escolhido.')
    return this.executor.check({
      requester,
      project,
      kind,
      ...(templateId ? { templateId } : {}),
      objectives,
      ...(screenshots ? { screenshots } : {}),
    })
  }

  /**
   * Aquecimento do "Verificar projeto" (23/11/2026): a criança abriu uma parte com objetivos que
   * rodam o jogo, e o executor já liga o contêiner dela. A mesma conferência da verificação (parte
   * aberta para quem não é da equipe, revisão de agora); nada é guardado nem premiado. Python não
   * usa esse contêiner.
   */
  async warmProjectCheck(
    owner: LearningOwner,
    lesson: LessonWithContent,
    sectionId: string,
    revision: string,
    privileged: boolean,
    signal?: AbortSignal,
  ): Promise<{ warming: boolean }> {
    const executor = this.executor
    if (!executor?.warm) return { warming: false }
    if (!privileged) await this.assertSection(owner, lesson, sectionId, false, { signal })
    const structure = await this.repository.getStructure(lesson.id)
    if (!structure || structure.revision !== revision) throw new LearningConflictError()
    const section = structure.sections.find((s) => s.id === sectionId)
    const checks = (section?.completion?.projectChecks ?? []).filter(
      (check) => check.programmingLanguage !== 'python',
    )
    const objectives = executionProjectChecks(checks).flatMap((check) =>
      isExecutionRule(check.rule) ? [{ rule: check.rule }] : [],
    )
    if (!objectives.length) return { warming: false }
    executor.warm({ requester: owner.userId, threeD: executionNeeds3dNavigation(objectives) })
    return { warming: true }
  }

  /**
   * "Testar agora" da autoria: os objetivos (estrutura e execução) contra um projeto, sem guardar
   * nada nem premiar. A equipe recebe o motivo de cada objetivo e as capturas da tela.
   */
  async testPythonObjectives(input: {
    checks: readonly SectionPythonProjectCheck[]
    project: unknown
    references: PythonObjectiveReferenceLease
    userId: string
    accountId: string
    signal?: AbortSignal
    authorize(signal: AbortSignal, subject: StudioRuntimeSubject): Promise<StudioProjectCuration>
  }) {
    if (!this.python) throw new StudioPythonProjectCheckUnavailableError()
    let project = StudioProjectDocumentSchema.parse(copyStudioProjectJson(input.project))
    const checks = structuredClone(input.checks)
    const references = input.references
    const signal = AbortSignal.any([
      AbortSignal.timeout(155_000),
      ...(input.signal ? [input.signal] : []),
    ])
    if (project.programmingLanguage !== 'python')
      throw new ValidationError('Escolha um projeto Python para estes objetivos.')
    if (
      references.identity.kind !== 'authoring' ||
      references.ownerSha256 !==
        pythonCheckOwnerSha256({ userId: input.userId, accountId: input.accountId })
    )
      throw new StudioPythonProjectCheckUnavailableError()
    const { initial } = await references.read(signal)
    if (!initial) throw new StudioPythonProjectCheckUnavailableError()
    const issue = studioProjectContinuityIssue(project, initial)
    if (issue)
      throw new ValidationError(
        'O projeto de teste precisa usar o mesmo ambiente do projeto inicial.',
      )
    project = { ...project, id: initial.id }
    const authorize = input.authorize
    const captured = project,
      subject = studioRuntimeSubject(project)
    return this.python.checker.grade({
      userId: input.userId,
      accountId: input.accountId,
      project: captured,
      checks,
      references,
      signal,
      authorize: (signal) => authorize(signal, subject),
    })
  }

  /**
   * Os objetivos Python fora de uma aula (desafios do Arquipélago, C02, 30/10/2026): o MESMO
   * `PythonProjectCheckerService.grade` do "Verificar esta parte", sem vínculo de aula. Quem chama
   * decide a curadoria (o desafio não tem bloco de Estúdio) e o projeto inicial do desafio fixa o
   * ambiente; a política de runtime continua conferindo release, modo e extensões. Nada é
   * guardado nem premiado. As falhas sobem como erro de domínio: nunca viram aprovação.
   */
  async evaluatePythonObjectives(input: {
    checks: readonly SectionPythonProjectCheck[]
    project: unknown
    userId: string
    accountId: string | null
    curation: StudioProjectCuration
    references: PythonObjectiveReferenceLease
    authorize(signal: AbortSignal): Promise<void>
    signal?: AbortSignal
  }) {
    if (!this.python) throw new StudioPythonProjectCheckUnavailableError()
    const curation = StudioProjectCurationSchema.parse(input.curation)
    const checks = structuredClone(input.checks)
    const authorize = input.authorize
    const graded = await this.python.checker.grade({
      userId: input.userId,
      accountId: input.accountId,
      project: input.project,
      checks,
      references: input.references,
      ...(input.signal ? { signal: input.signal } : {}),
      async authorize(signal) {
        signal.throwIfAborted()
        await authorize(signal)
        signal.throwIfAborted()
        return curation
      },
    })
    const byId = new Map(graded.results.map((item) => [item.checkId, item.passed]))
    if (checks.some((check) => !byId.has(check.id)))
      throw new StudioPythonProjectCheckUnavailableError()
    const evaluation = summarizeSectionObjectives(
      checks.map((check) => ({
        checkId: check.id,
        passed: byId.get(check.id) === true,
        optional: Boolean(check.optional),
      })),
    )
    return {
      results: evaluation.results.map((r) => ({ id: r.checkId, passed: r.passed })),
      passed: evaluation.passed,
    }
  }

  /**
   * O verificador único dos objetivos JavaScript (estrutura no members, execução no executor),
   * sem guardar nada nem premiar. Usado pelo "Testar agora" da autoria (`testObjectives`, com as
   * capturas) e pelos desafios do Arquipélago (sem capturas, para o cache do executor valer).
   * As falhas do executor sobem como erro de domínio: nunca viram aprovação.
   */
  async evaluateObjectives(input: {
    checks: readonly {
      id: string
      rule: import('@sistemazero/core/learning').SectionObjectiveRule
      optional?: true
    }[]
    project: unknown
    initialProject?: unknown
    /** Private references selected by the owning server context, never the learner payload. */
    referenceProjects?: readonly unknown[]
    requester: string
    screenshots: boolean
    signal?: AbortSignal
  }) {
    input.signal?.throwIfAborted()
    const prepared = prepareStudioSectionObjectives(
      input.checks,
      input.project,
      input.initialProject,
      input.referenceProjects,
    )
    const run = () =>
      this.runExecution(
        prepared.executionChecks,
        input.project,
        input.initialProject,
        input.requester,
        input.screenshots,
      )
    // Shared executor requests may have other live callers. Cancel this waiter;
    // the shared bounded request retains its existing ownership and cache lifetime.
    const executed = await (input.signal ? awaitWithSignal(run, input.signal) : run())
    input.signal?.throwIfAborted()
    const evaluation = prepared.finish(
      executed ? new Map(executed.results.map((r) => [r.id, r.passed])) : undefined,
    )
    const details = new Map(executed?.results.map((r) => [r.id, r.detail]) ?? [])
    return {
      results: evaluation.results.map((r) => ({
        id: r.checkId,
        passed: r.passed,
        ...(details.get(r.checkId) ? { detail: details.get(r.checkId) } : {}),
      })),
      passed: evaluation.passed,
      ...(executed?.screenshots ? { screenshots: executed.screenshots } : {}),
    }
  }

  async testObjectives(input: {
    checks: readonly {
      id: string
      rule: import('@sistemazero/core/learning').SectionObjectiveRule
      optional?: true
    }[]
    project: unknown
    initialProject?: unknown
    referenceProjects?: readonly unknown[]
    requester: string
  }) {
    // O gabarito precisa ser do mesmo tipo (e do mesmo modelo Pro) que o projeto inicial: a
    // criança vai receber o inicial, e um teste que passa num modelo diferente não prova nada.
    if (input.initialProject !== undefined) {
      if (projectKind(input.initialProject) !== projectKind(input.project))
        throw new ValidationError('O gabarito é de outro tipo de projeto que o inicial.')
      const template = (project: unknown) =>
        typeof project === 'object' && project !== null
          ? (project as { proMeta?: { templateId?: unknown } }).proMeta?.templateId
          : undefined
      if (
        projectKind(input.initialProject) === 'pro' &&
        template(input.initialProject) !== template(input.project)
      )
        throw new ValidationError('O gabarito usa outro modelo Pro que o projeto inicial.')
    }
    let referenceProjects: readonly unknown[] | undefined
    if (input.referenceProjects !== undefined) {
      try {
        const captured = copyStudioProjectJson(input.referenceProjects, {
          nodes: 500_000,
          textChars: STUDIO_PROJECT_EXAMPLE_LIMITS.maxLessonBytes,
          depth: 40_064,
        })
        if (
          !Array.isArray(captured) ||
          captured.length > 2 ||
          captured.some(
            (reference: unknown) =>
              !isStudioAuthoringProject(reference) ||
              reference.bridgeCodeAhead === true ||
              JSON.stringify(reference).length > MAX_STUDIO_PROJECT_CHARS ||
              studioProjectContinuityIssue(reference, input.initialProject ?? input.project) !==
                null,
          )
        )
          throw new Error('Invalid private authoring references')
        referenceProjects = captured
      } catch {
        throw new ValidationError(
          'As referências privadas precisam conter apenas os exemplos válidos desta parte e do mesmo ambiente.',
        )
      }
    }
    try {
      return await this.evaluateObjectives({ ...input, referenceProjects, screenshots: true })
    } catch (error) {
      // A equipe precisa do MOTIVO da recusa (a criança só lê "não consegui testar").
      if (error instanceof ProjectCheckRejectedError) throw new ValidationError(error.reason)
      throw error
    }
  }

  /** Impressão e hora do rascunho guardado de cada espaço de trabalho das partes marcadas. */
  private async draftStates(
    userId: string,
    workspaces: ReadonlyArray<{ blockId: string; kind: 'studio' | 'pinta' | 'molda' }>,
    audience: CourseAudience,
  ): Promise<Map<string, CreationDraftState>> {
    const states = new Map<string, CreationDraftState>()
    if (!this.drafts || workspaces.length === 0) return states
    const studio = workspaces.filter((w) => w.kind === 'studio').map((w) => w.blockId)
    const pinta = workspaces.filter((w) => w.kind === 'pinta').map((w) => w.blockId)
    const molda = workspaces.filter((w) => w.kind === 'molda').map((w) => w.blockId)
    const found = await Promise.all([
      studio.length ? this.drafts.getDraftStates(userId, 'lesson-studio', studio, audience) : [],
      pinta.length ? this.drafts.getDraftStates(userId, 'lesson-pinta', pinta, audience) : [],
      molda.length ? this.drafts.getDraftStates(userId, 'lesson-molda', molda, audience) : [],
    ])
    for (const state of found.flat()) states.set(state.itemId, state)
    return states
  }

  private revision(section: LessonSection, lesson: LessonWithContent) {
    return createHash('md5')
      .update(
        stableJson({
          completion: section.completion,
          blocks: lesson.blocks
            .filter((b) => section.blockIds.includes(b.id) || b.id === section.workspaceBlockId)
            .map((b) => [b.id, b.contentRevision]),
        }),
      )
      .digest('hex')
  }

  private blockRevisions(lesson: LessonWithContent) {
    return lesson.blocks.map((block) => {
      if (!block.contentRevision) throw new LearningConflictError()
      return { id: block.id, revision: block.contentRevision }
    })
  }
  /**
   * O certificado do curso já foi emitido para este perfil? Só consulta quando a aula tem o bloco.
   * Os requisitos calculados BLOCO A BLOCO (equipe, que não tem progresso por seção, e aula sem
   * critério de seção) precisam disto: sem o estado, o bloco de certificado ficava pendente para
   * sempre e o "Concluir aula" nunca destravava, mesmo depois de emitido.
   */
  async certificateIssued(userId: string, lesson: LessonWithContent): Promise<boolean> {
    if (!lesson.blocks.some((block) => block.kind === 'certificate')) return false
    return (await this.certificates.findByUserAndCourse(userId, lesson.courseId)) !== null
  }

  async isCriterion(lessonId: string, blockId: string) {
    const structure = await this.repository.getStructure(lessonId)
    return (
      structure?.sections.some((section) => section.completion?.blockIds.includes(blockId)) ?? false
    )
  }

  async read(
    owner: LearningOwner,
    lesson: LessonWithContent,
    options: { settle?: SectionSettle; signal?: AbortSignal } = {},
  ): Promise<SectionProgressView | undefined> {
    const signal = options.signal
    const owned = <Value>(operation: () => Promise<Value>) =>
      signal ? awaitWithSignal(operation, signal) : operation()
    signal?.throwIfAborted()
    if (hasComingSoonBlock(lesson.blocks)) return undefined
    const structure = playbackLessonStructure(
      lesson,
      await owned(() => this.repository.getStructure(lesson.id)),
    )
    if (!hasSectionProgression(structure.sections)) return undefined
    const freeOrder =
      (await owned(() => this.courseModality?.(lesson.courseId) ?? Promise.resolve(undefined))) ===
      'live'
    const hasCertificateCriterion = structure.sections.some((section) =>
      section.completion?.blockIds.some((id) =>
        lesson.blocks.some((block) => block.id === id && block.kind === 'certificate'),
      ),
    )
    const [completedLessons, records, learning, quizzes, submissions, certificate] = await owned(
      () =>
        Promise.all([
          this.progress.listCompletedLessonIds(owner.userId, lesson.courseId),
          this.repository.getSectionProgress(owner, lesson.id),
          this.repository.getProgress(owner, lesson.id),
          this.quizzes.summarizeByBlockIds(
            owner.userId,
            lesson.blocks.filter((b) => b.kind === 'quiz').map((b) => b.id),
          ),
          this.submissions.summarizeByBlockIds(
            owner.userId,
            lesson.blocks.filter((b) => isSubmissionBlockKind(b.kind)).map((b) => b.id),
          ),
          hasCertificateCriterion
            ? this.certificates.findByUserAndCourse(owner.userId, lesson.courseId)
            : Promise.resolve(null),
        ]),
    )
    const completed = new Set(
      structure.legacyLayout ? [] : records.filter((r) => r.completedAt).map((r) => r.sectionId),
    )
    // A memória da lista: o último resultado de cada objetivo, só o da revisão atual da parte
    // (mudou a regra ou um bloco da parte, o resultado guardado era de outra pergunta).
    const objectiveResults = new Map<string, ProjectObjectiveResult[]>()
    for (const section of structure.sections) {
      const saved = records.find(
        (r) => r.sectionId === section.id && r.revision === this.revision(section, lesson),
      )
      if (saved?.objectiveResults?.length) objectiveResults.set(section.id, saved.objectiveResults)
    }
    if (completedLessons.includes(lesson.id)) {
      return sectionProgressView(
        structure.revision,
        structure.sections,
        new Set(structure.sections.map((s) => s.id)),
        new Map(),
        { objectiveResults },
      )
    }
    const issues = structure.legacyLayout
      ? []
      : sectionCompletionIssues(structure.sections, lesson.blocks)
    const upToDateWorkspaces = new Map(
      structure.sections.flatMap((section) => {
        if (!section.completion?.submissionUpToDate || completed.has(section.id)) return []
        const workspace = submissionUpToDateWorkspace(structure.sections, lesson.blocks, section.id)
        return workspace ? [[section.id, workspace] as const] : []
      }),
    )
    const drafts = await owned(async () =>
      this.draftStates(
        owner.userId,
        [...upToDateWorkspaces.values()],
        (await this.courseAudience?.(lesson.courseId)) ?? 'kids',
      ),
    )
    const settle = options.settle
    const settleBefore =
      settle === 'all'
        ? structure.sections.length
        : settle
          ? structure.sections.findIndex((s) => s.id === settle.before)
          : -1
    const pending = new Map<string, SectionPendingItem[]>()
    const newlyComplete: SectionProgressRecord[] = []
    let reachable = true
    // Depois de uma parte "envio em dia" que fechou só na tela, nada mais é gravado nesta leitura.
    let persist = true
    for (const [index, section] of structure.sections.entries()) {
      if (completed.has(section.id)) continue
      const revision = this.revision(section, lesson)
      const criteria = section.completion
      const blocks = lesson.blocks
        .filter((b) => section.blockIds.includes(b.id) && criteria?.blockIds.includes(b.id))
        .map((b) => ({
          ...b,
          blockRevision: b.contentRevision,
          content:
            !structure.legacyLayout &&
            b.content.kind === 'interactive' &&
            criteria?.blockIds.includes(b.id)
              ? { ...b.content, required: true }
              : b.content,
          quizState: { passed: quizzes.get(b.id)?.everPassed ?? false },
          studioState: { submitted: submissions.has(b.id) },
          pintaState: { submitted: submissions.has(b.id) },
          moldaState: { submitted: submissions.has(b.id) },
          certificateState: { issued: certificate !== null },
        }))
      const missing: SectionPendingItem[] = lessonCompletionRequirements({
        completed: false,
        blocks,
        learningProgress: learning,
        videoBlockIds: structure.legacyLayout
          ? isVideoOnlySection(section, lesson.blocks)
            ? criteria?.blockIds
            : []
          : criteria?.blockIds.filter((id) =>
              lesson.blocks.some((block) => block.id === id && block.kind === 'video'),
            ),
        materialItems: criteria?.materialItems,
        materialBlockIds:
          (structure.legacyLayout && isLegacyMaterialLesson(lesson.blocks)) ||
          (!structure.legacyLayout && section.intent === 'material')
            ? criteria?.blockIds
            : [],
      })
        .filter((r) => !r.complete)
        .map((r) => ({ kind: r.reason, text: r.action }))
      // ⚠️ Mensagem de AUTORIA (`authoring`): é para o professor; a faixa do rodapé a troca por
      // "Esta parte ainda está sendo preparada" fora do ensaio do admin.
      if (
        !structure.legacyLayout &&
        (!criteria ||
          (!criteria.blockIds.length &&
            !requiredProjectChecks(criteria.projectChecks ?? []).length &&
            !criteria.platformAction &&
            !criteria.submissionUpToDate))
      )
        missing.push({
          kind: 'authoring',
          text: 'A verificação desta seção precisa ser configurada pelo professor.',
        })
      if (criteria?.platformAction)
        missing.push({
          kind: 'platform-action',
          // Os rótulos das ações são infinitivos ("Personalizar o avatar"): a frase os leva sem
          // conjugar, e o botão citado é o do `SectionPlatformAction` do member-shell.
          text: `Depois de ${minuscula(PLATFORM_ACTION_LABELS[criteria.platformAction])}, toque em "Verificar minha ação"`,
        })
      // Só os OBRIGATÓRIOS trancam: uma parte só com desafios extras (mais outro critério, como
      // um quiz) fecharia nunca, porque sem obrigatório a verificação nunca "passa".
      if (
        requiredProjectChecks(criteria?.projectChecks ?? []).length &&
        !records.some(
          (r) => r.sectionId === section.id && r.revision === revision && r.projectPassed,
        )
      )
        missing.push({
          kind: 'project-check',
          // Neutro: o botão é "Verificar esta parte" no Kids e "Verificar esta etapa" no adulto.
          text: 'Cumpra os objetivos e verifique o seu projeto',
        })
      const workspace = upToDateWorkspaces.get(section.id)
      if (workspace) {
        const sent = submissions.get(workspace.blockId)
        const freshness = submissionFreshness({
          submission: sent
            ? { fingerprint: sent.contentFingerprint ?? null, submittedAt: sent.submittedAt }
            : null,
          draft: drafts.get(workspace.blockId) ?? null,
        })
        const trabalho =
          workspace.kind === 'studio'
            ? 'projeto'
            : workspace.kind === 'molda'
              ? 'modelo 3D'
              : 'desenho'
        if (freshness === 'missing')
          missing.push({
            kind:
              workspace.kind === 'studio'
                ? 'STUDIO_GATE_NOT_SUBMITTED'
                : workspace.kind === 'molda'
                  ? 'MOLDA_GATE_NOT_SUBMITTED'
                  : 'PINTA_GATE_NOT_SUBMITTED',
            text: `Envie seu ${trabalho} para o professor`,
          })
        else if (freshness === 'outdated')
          missing.push({
            kind: 'submission-outdated',
            text: `Você mudou o ${trabalho} depois de enviar. Envie de novo`,
          })
      }
      missing.push(
        ...issues
          .filter((i) => i.sectionId === section.id)
          .map((i) => ({ kind: 'authoring' as const, text: i.message })),
      )
      pending.set(section.id, missing)
      if (reachable && !missing.length) {
        completed.add(section.id)
        const settles = !workspace || index < settleBefore
        if (persist && settles)
          newlyComplete.push({
            sectionId: section.id,
            revision,
            completedAt: this.clock().toISOString(),
            projectPassed: requiredProjectChecks(criteria?.projectChecks ?? []).length > 0,
          })
        if (!settles) persist = false
      } else if (!freeOrder) reachable = false
    }
    // Persist validated evidence, never the current navigation position. CAS prevents stale publication writes.
    if (!structure.legacyLayout && newlyComplete.length)
      await owned(() =>
        this.repository.saveSectionProgress(
          owner,
          lesson.id,
          structure.revision,
          newlyComplete,
          this.blockRevisions(lesson),
        ),
      )
    return sectionProgressView(structure.revision, structure.sections, completed, pending, {
      freeOrder,
      objectiveResults,
    })
  }

  async assertSection(
    owner: LearningOwner,
    lesson: LessonWithContent,
    sectionId: string,
    privileged = false,
    options: { settle?: SectionSettle; signal?: AbortSignal } = {},
  ) {
    const state = await this.read(owner, lesson, options)
    if (!state || privileged) return state
    const section = state.sections.find((s) => s.id === sectionId)
    if (!section) throw new LessonNotFoundError('Seção não encontrada')
    if (section.status === 'locked') throw new SectionLockedError()
    return state
  }

  async accessibleBlockIds(
    lesson: LessonWithContent,
    state: SectionProgressView,
    signal?: AbortSignal,
  ) {
    const read = () => this.repository.getStructure(lesson.id)
    const structure = playbackLessonStructure(
      lesson,
      await (signal ? awaitWithSignal(read, signal) : read()),
    )
    if (structure.revision !== state.revision) throw new LearningConflictError()
    const ids = new Set<string>()
    for (const s of structure.sections) {
      if (state.sections.some((p) => p.id === s.id && p.status !== 'locked')) {
        for (const id of s.blockIds) ids.add(id)
        if (s.workspaceBlockId) ids.add(s.workspaceBlockId)
      }
    }
    return ids
  }

  async assertBlock(
    owner: LearningOwner,
    lesson: LessonWithContent,
    blockId: string,
    privileged = false,
    submission = false,
    options: { signal?: AbortSignal } = {},
  ) {
    const signal = options.signal
    const owned = <Value>(operation: () => Promise<Value>) =>
      signal ? awaitWithSignal(operation, signal) : operation()
    signal?.throwIfAborted()
    if (privileged) return
    const state = await this.read(owner, lesson, { signal })
    if (!state) return
    if (submission) {
      const structure = playbackLessonStructure(
        lesson,
        await owned(() => this.repository.getStructure(lesson.id)),
      )
      if (structure.revision !== state.revision) throw new LearningConflictError()
      const section = structure.sections.find((s) => s.blockIds.includes(blockId))
      if (
        !section ||
        !isFinalProjectSection(structure.sections, section.id) ||
        state.sections.find((s) => s.id === section.id)?.status === 'locked'
      )
        throw new SectionLockedError()
    } else if (!(await this.accessibleBlockIds(lesson, state, signal)).has(blockId))
      throw new SectionLockedError()
  }

  async checkAction(
    owner: LearningOwner,
    lesson: LessonWithContent,
    sectionId: string,
    revision: string,
    audience: import('../../domain/course/course').CourseAudience,
  ) {
    await this.assertSection(owner, lesson, sectionId)
    const structure = await this.repository.getStructure(lesson.id)
    if (!structure || structure.revision !== revision) throw new LearningConflictError()
    const section = structure.sections.find((s) => s.id === sectionId)
    const action = section?.completion?.platformAction
    if (!section || !action)
      throw new ValidationError('Esta seção não possui uma ação da plataforma.')
    if (sectionCompletionIssues([section], lesson.blocks).length)
      throw new ValidationError('Os critérios desta seção precisam ser ajustados pelo professor.')
    const result = await this.actions.check(owner.userId, audience, action)
    await this.repository.saveSectionProgress(
      owner,
      lesson.id,
      revision,
      [
        {
          sectionId,
          revision: this.revision(section, lesson),
          completedAt: result.passed ? this.clock().toISOString() : null,
          projectPassed: false,
        },
      ],
      this.blockRevisions(lesson),
      {
        id: randomUUID(),
        kind: 'platform_action',
        blockId: null,
        sectionId,
        revision: this.revision(section, lesson),
        createdAt: this.clock().toISOString(),
        payload: { ...result, sectionTitle: section.title, structureRevision: revision },
      },
    )
    return { ...result, sectionProgress: await this.read(owner, lesson) }
  }

  /**
   * "Verificar esta parte": confere no SERVIDOR cada objetivo da parte no projeto enviado. A parte
   * passa quando todos os OBRIGATÓRIOS passam numa mesma verificação (`projectPassed`, pegajoso
   * dentro da revisão); os extras nunca trancam. O último resultado de cada objetivo fica guardado
   * (a lista se lembra ao reabrir a fase) e a criança recebe só `{id, passed}`, nunca a regra.
   */
  async checkProject(
    owner: LearningOwner,
    lesson: LessonWithContent,
    sectionId: string,
    revision: string,
    project: unknown,
    context: {
      audience: CourseAudience
      privileged: boolean
      /** Curso para pais (14/11/2026): verificar a parte não dá XP nem moedas. */
      learner?: CourseLearner
      signal?: AbortSignal
      liveContext?: SectionProjectLiveContext
      authorizeLesson?(signal: AbortSignal): Promise<LessonWithContent>
    },
  ): Promise<{
    results: ProjectObjectiveResult[]
    passed: boolean
    sectionProgress: SectionProgressView | undefined
    gamification: GamificationDeltaView | null
  }> {
    let capturedProject: ReturnType<typeof copyStudioProjectJson>
    try {
      capturedProject = copyStudioProjectJson(project)
    } catch {
      throw new ValidationError('Projeto inválido ou muito grande.')
    }
    const serializedProject = JSON.stringify(capturedProject)
    if (
      typeof serializedProject !== 'string' ||
      serializedProject.length > MAX_STUDIO_PROJECT_CHARS
    )
      throw new ValidationError('Projeto inválido ou muito grande.')
    // One bounded project check; retirement always precedes accepting progress.
    const signal = AbortSignal.any([
      AbortSignal.timeout(155_000),
      ...(context.signal ? [context.signal] : []),
    ])
    const owned = <Value>(operation: () => Promise<Value>) => awaitWithSignal(operation, signal)
    if (!context.privileged)
      await owned(() => this.assertSection(owner, lesson, sectionId, false, { signal }))
    const structure = await owned(() => this.repository.getStructure(lesson.id))
    if (!structure || structure.revision !== revision) throw new LearningConflictError()
    const section = structure.sections.find((s) => s.id === sectionId)
    const checks = section?.completion?.projectChecks
      ? structuredClone(section.completion.projectChecks)
      : undefined
    if (!section || !checks?.length)
      throw new ValidationError('Esta seção não possui verificação de projeto.')
    const initialWorkspace = lesson.blocks.find((block) => block.id === section.workspaceBlockId)
    const initialProject =
      initialWorkspace?.content.kind === 'studio'
        ? initialWorkspace.content.initialProject
        : undefined
    if (
      initialProject !== undefined &&
      projectKind(initialProject) !== projectKind(capturedProject)
    )
      throw new ValidationError('Este projeto não é do tipo desta parte.')
    if (
      typeof capturedProject === 'object' &&
      capturedProject !== null &&
      (capturedProject as { bridgeCodeAhead?: unknown }).bridgeCodeAhead
    )
      throw new StudioProjectSyncingError()
    const sectionRevision = this.revision(section, lesson)
    const blockRevisions = this.blockRevisions(lesson)
    const workspaceId = section.workspaceBlockId
    const issue = sectionProjectChecksEnvironmentIssue(checks, initialProject)
    if (issue) throw new ValidationError(issue)
    const pythonChecks = checks.filter((check) => check.programmingLanguage === 'python')
    let reauthorizePython:
      | ((
          authorizationSignal?: AbortSignal,
        ) => Promise<import('@sistemazero/core/studio/project-capabilities').StudioProjectCuration>)
      | undefined
    if (pythonChecks.length) {
      const dependencies = this.python
      const authorizeLesson = context.authorizeLesson
      if (!dependencies || !authorizeLesson || !workspaceId)
        throw new StudioPythonProjectCheckUnavailableError()
      const parsed = StudioProjectDocumentSchema.safeParse(capturedProject)
      if (!parsed.success || parsed.data.programmingLanguage !== 'python')
        throw new ValidationError('Envie um projeto Python válido para estes objetivos.')
      const parsedProject = parsed.data
      const liveContext = context.liveContext
        ? SectionProjectLiveContextSchema.parse(context.liveContext)
        : undefined
      let baselineId: string | undefined
      reauthorizePython = async (authorizationSignal = signal) => {
        const authorizeOwned = <Value>(operation: () => Promise<Value>) =>
          awaitWithSignal(operation, authorizationSignal)
        const fresh = await authorizeOwned(() => authorizeLesson(authorizationSignal))
        if (fresh.id !== lesson.id || fresh.courseId !== lesson.courseId || !fresh.isPublished)
          throw new LearningConflictError()
        const currentStructure = await authorizeOwned(() => this.repository.getStructure(fresh.id))
        const currentSection = currentStructure?.sections.find((item) => item.id === sectionId)
        const currentWorkspace = fresh.blocks.find((block) => block.id === workspaceId)
        if (
          currentStructure?.revision !== revision ||
          !currentSection ||
          currentSection.workspaceBlockId !== workspaceId ||
          this.revision(currentSection, fresh) !== sectionRevision ||
          stableJson(currentSection.completion?.projectChecks) !== stableJson(checks) ||
          currentWorkspace?.content.kind !== 'studio' ||
          currentWorkspace.contentRevision !== initialWorkspace?.contentRevision ||
          currentWorkspace.content.gallery
        )
          throw new LearningConflictError()
        if (!context.privileged)
          await authorizeOwned(() =>
            this.assertSection(owner, fresh, sectionId, false, { signal: authorizationSignal }),
          )
        let configuration: import('@sistemazero/core/studio/project-capabilities').StudioProjectCuration
        let admittedBaseline: string
        if (liveContext) {
          if (!dependencies.live || liveContext.context.blockId !== workspaceId)
            throw new LearningConflictError()
          const live = await authorizeOwned(() =>
            dependencies
              .live!.forSession(liveContext.context.sessionId ?? undefined)
              .runtimeContext(
                { id: owner.userId, accountId: owner.accountId, staff: false, name: '' },
                {
                  ...liveContext,
                  subject: studioRuntimeSubject(parsedProject),
                  operation: 'analyze',
                },
              ),
          )
          if (
            !live.author ||
            !live.binding ||
            live.binding.lessonId !== fresh.id ||
            live.binding.courseId !== fresh.courseId ||
            live.workspace.learnerId !== owner.userId ||
            live.workspace.accountId !== owner.accountId
          )
            throw new LearningConflictError()
          admittedBaseline = live.binding.baselineId
          configuration = StudioProjectCurationSchema.parse(live.binding.curation)
        } else {
          const binding = await authorizeOwned(() => dependencies.bindings.find(owner, workspaceId))
          if (
            !binding ||
            binding.workspaceId ||
            binding.baseline.lessonId !== fresh.id ||
            binding.baseline.courseId !== fresh.courseId ||
            parsedProject.id !== lessonStudioProjectId(workspaceId, owner.userId) ||
            studioProjectContinuityIssue(
              parsedProject,
              binding.baseline.configuration.initialProject,
            )
          )
            throw new LearningConflictError()
          admittedBaseline = binding.baseline.id
          configuration = binding.baseline.configuration
        }
        if (baselineId !== undefined && baselineId !== admittedBaseline)
          throw new LearningConflictError()
        baselineId = admittedBaseline
        const { level, pythonLevel, allowBlocks, allowCategories, allowedModes, allowLevelReveal } =
          configuration
        return StudioProjectCurationSchema.parse({
          level,
          pythonLevel,
          allowBlocks,
          allowCategories,
          allowedModes,
          allowLevelReveal,
        })
      }
    }
    const submittedIssue = sectionProjectChecksEnvironmentIssue(checks, capturedProject)
    if (submittedIssue) throw new ValidationError(submittedIssue)
    let evaluation: {
      results: { checkId: string; passed: boolean; optional: boolean }[]
      passed: boolean
    }
    let assertReferencesCurrent: (() => Promise<void>) | undefined
    if (pythonChecks.length) {
      const checker = this.python?.checker
      const reader = this.objectiveReferences
      const authorize = reauthorizePython
      const contentRevision = initialWorkspace?.contentRevision
      if (!checker || !reader || !authorize || !workspaceId)
        throw new StudioPythonProjectCheckUnavailableError()
      if (!contentRevision) throw new LearningConflictError()
      const references = await owned(() =>
        captureLessonPythonObjectiveReferences({
          userId: owner.userId,
          accountId: owner.accountId,
          reader,
          lessonId: lesson.id,
          blockId: workspaceId,
          sectionId: section.id,
          contentRevision,
          structureRevision: revision,
          initialProject,
          signal,
          async assertContext(authorizationSignal, expected) {
            if (
              expected.lessonId !== lesson.id ||
              expected.blockId !== workspaceId ||
              expected.sectionId !== section.id ||
              expected.contentRevision !== contentRevision ||
              expected.structureRevision !== revision
            )
              throw new LearningConflictError()
            await authorize(authorizationSignal)
          },
        }),
      )
      const result = await owned(() =>
        checker.grade({
          userId: owner.userId,
          accountId: owner.accountId,
          project: capturedProject,
          checks: pythonChecks,
          references,
          signal,
          authorize,
        }),
      )
      const byId = new Map(result.results.map((item) => [item.checkId, item.passed]))
      if (checks.some((check) => !byId.has(check.id)))
        throw new StudioPythonProjectCheckUnavailableError()
      evaluation = summarizeSectionObjectives(
        checks.map((check) => ({
          checkId: check.id,
          passed: byId.get(check.id) === true,
          optional: Boolean(check.optional),
        })),
      )
    } else {
      const javascriptChecks = checks.filter((check) => check.programmingLanguage !== 'python')
      let registry: unknown =
        initialWorkspace?.content.kind === 'studio'
          ? initialWorkspace.content.projectExamples
          : undefined
      const referenceReader = this.objectiveReferences
      if (referenceReader && initialWorkspace) {
        const contentRevision = initialWorkspace.contentRevision
        if (!contentRevision) throw new LearningConflictError()
        const selected = await owned(() =>
          referenceReader.read({
            lessonId: lesson.id,
            blockId: initialWorkspace.id,
            sectionId: section.id,
            contentRevision,
          }),
        )
        if (!selected) throw new LearningConflictError()
        const privateScope = {
          lessonId: lesson.id,
          blockId: initialWorkspace.id,
          sectionId: section.id,
          contentRevision,
          referenceRevision: selected.referenceRevision,
        }
        assertReferencesCurrent = async () => {
          if (!(await owned(() => referenceReader.isCurrent(privateScope))))
            throw new LearningConflictError()
        }
        await assertReferencesCurrent()
        registry = selected.registry
      }
      const parsedExamples = readStudioProjectExamples(registry)
      if (parsedExamples.kind === 'invalid') throw new ProjectSymbolResolutionError()
      const examples =
        parsedExamples.kind === 'valid'
          ? resolveStudioSectionExamples(parsedExamples.value, section.id)
          : undefined
      if (examples?.kind === 'invalid') throw new ProjectSymbolResolutionError()
      const references =
        examples?.kind === 'resolved'
          ? [examples.entry, examples.solution].filter((project) => project !== undefined)
          : []
      const prepared = prepareStudioSectionObjectives(
        javascriptChecks,
        capturedProject,
        initialProject,
        references,
      )
      const executed = await owned(() =>
        this.runExecution(prepared.executionChecks, capturedProject, initialProject, owner.userId),
      )
      evaluation = prepared.finish(
        executed ? new Map(executed.results.map((r) => [r.id, r.passed])) : undefined,
      )
    }
    if (reauthorizePython) await owned(reauthorizePython)
    else if (context.authorizeLesson) {
      const fresh = await owned(() => context.authorizeLesson!(signal))
      if (fresh.id !== lesson.id || fresh.courseId !== lesson.courseId || !fresh.isPublished)
        throw new LearningConflictError()
      const current = await owned(() => this.repository.getStructure(fresh.id))
      const freshSection = current?.sections.find((item) => item.id === sectionId)
      if (
        current?.revision !== revision ||
        !freshSection ||
        this.revision(freshSection, fresh) !== sectionRevision
      )
        throw new LearningConflictError()
      if (!context.privileged)
        await owned(() => this.assertSection(owner, fresh, sectionId, false, { signal }))
    }
    await assertReferencesCurrent?.()
    const results = evaluation.results.map((r) => ({ id: r.checkId, passed: r.passed }))
    // Ensaio da equipe: usa a regra publicada e a mesma avaliação, mas não cria
    // evidência, conclusão ou XP de aluno. A autorização vem do ator do servidor.
    if (context.privileged)
      return { results, passed: evaluation.passed, sectionProgress: undefined, gamification: null }
    await owned(() =>
      this.repository.saveSectionProgress(
        owner,
        lesson.id,
        revision,
        [
          {
            sectionId,
            revision: sectionRevision,
            completedAt: null,
            projectPassed: evaluation.passed,
            objectiveResults: results,
          },
        ],
        blockRevisions,
        {
          id: randomUUID(),
          kind: 'section_project',
          blockId: workspaceId ?? null,
          sectionId,
          revision: sectionRevision,
          createdAt: this.clock().toISOString(),
          payload: {
            sectionTitle: section.title,
            project: capturedProject,
            checks,
            results: evaluation.results,
            passed: evaluation.passed,
            structureRevision: revision,
          },
        },
      ),
    )
    // The ledger deduplicates retries, including a reward retry after progress
    // was saved successfully but an earlier award attempt failed.
    const extraPassed = evaluation.results
      .filter((r) => r.optional && r.passed)
      .map((r) => r.checkId)
    const requiredPassed = evaluation.passed
    const gamification =
      this.rewards && context.learner !== 'parents' && (requiredPassed || extraPassed.length)
        ? await owned(() =>
            this.rewards!.awardSectionObjectives({
              userId: owner.userId,
              accountId: owner.accountId,
              lessonId: lesson.id,
              sectionId,
              workspaceBlockId: workspaceId ?? null,
              requiredPassed,
              extraPassed,
              audience: context.audience,
              privileged: context.privileged,
            }),
          )
        : null
    return {
      results,
      passed: evaluation.passed,
      sectionProgress: await owned(() => this.read(owner, lesson, { signal })),
      gamification,
    }
  }
}

function projectKind(value: unknown): 'classic' | 'pro' {
  return typeof value === 'object' && value !== null && (value as { kind?: unknown }).kind === 'pro'
    ? 'pro'
    : 'classic'
}

/** "Personalizar o avatar" → "personalizar o avatar", para entrar no meio da frase. */
function minuscula(texto: string) {
  return texto.charAt(0).toLowerCase() + texto.slice(1)
}
