import { liveLessonCompletionIssues } from '@sistemazero/core/course/modality'
import { ValidationError } from '@sistemazero/core/errors'
import { awaitWithSignal, ForbiddenError } from '@sistemazero/core/http'
import {
  defaultLessonSection,
  type LessonLearningReport,
  type LessonSection,
  lessonStudioProjectExampleIssues,
  playbackLessonStructure,
  publicInteractiveBlock,
  type SectionProjectLiveContext,
  SectionProjectLiveContextSchema,
  validateLessonSections,
} from '@sistemazero/core/learning'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import { studioSectionCompletionIssues } from '@sistemazero/studio/server-project-checks'
import type { LessonWithContent } from '../../domain/course/course'
import { LessonComingSoonError, LessonNotFoundError } from '../../domain/course/course.errors'
import type { CourseSession } from '../../domain/course/course-distribution'
import { hasComingSoonBlock } from '../../domain/course/lesson-block'
import { deterministicSourceId } from '../../domain/gamification/source-id'
import {
  isMaterialAccessCriterion,
  type LearningProgressInput,
  prepareLearningAttempt,
  prepareLearningProgress,
  sceneStartOf,
} from '../../domain/learning/activity-preparation'
import { needsFamilyInterests } from '../../domain/learning/family-interest-map'
import { LearningConflictError, LearningGateError } from '../../domain/learning/learning.errors'
import { legacyLessonFactKind } from '../../domain/learning/legacy-lesson-fact-kind'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { LearningOwner, LearningRepository } from '../../domain/ports/learning-repository.port'
import type { ProgressRepository } from '../../domain/ports/progress-repository.port'
import type { CheckAccessService } from '../access/check-access.service'
import { assertLessonUnlockedFromState } from '../lesson-locking/lesson-locking'
import type { TeacherThreadsService } from '../teacher-threads/teacher-threads.service'
import type { LearnerGateSubject, LessonSectionGate } from './lesson-section-gate'
import type { SectionProgressionService } from './section-progression.service'

export interface LearningActor extends LearningOwner {
  privileged: boolean
}
/**
 * Quem chama este serviço. Jornada única (J4c): o tipo do sujeito vem da sessão (`subjectKind`,
 * que as rotas tiram de `resolveLearnerSubjectKind`); o curso canônico serve adulto e criança.
 * Sem ele (chamada direta, sem sessão), vale a regra antiga do curso.
 */
export type LearningServiceActor = Pick<LearningActor, 'userId' | 'privileged'> & {
  accountId: string
} & Partial<Pick<LearningActor, 'subjectKind'>> & {
    /** Jornada única (J4c): a sessão atestada; sem ela, a régua de antes (público do curso). */
    session?: CourseSession
  }
export class LearningService {
  constructor(
    private readonly repository: LearningRepository,
    private readonly courses: CourseRepository,
    private readonly access: CheckAccessService,
    private readonly progress: ProgressRepository,
    private readonly clock: () => Date,
    private readonly teacherThreads: TeacherThreadsService,
    readonly sections: SectionProgressionService,
    /** Portão e assentamento nativos das partes (etapa 2 da A1+A2). */
    readonly gate: LessonSectionGate,
  ) {}

  /**
   * A aula autorizada e o dono dos fatos dela. Jornada única (J4c): o tipo do sujeito é o da
   * sessão; a prévia da equipe numa aula Kids grava como adulto, o tipo real de quem estuda. Sem
   * o tipo da sessão, vale o do curso (`legacyLessonFactKind`), a regra do preenchimento da 0243.
   */
  private async requireLesson(actor: LearningServiceActor, lessonId: string, signal?: AbortSignal) {
    const owned = <Value>(operation: () => Promise<Value>) =>
      signal ? awaitWithSignal(operation, signal) : operation()
    const lesson = await owned(() => this.courses.findLessonWithContent(lessonId))
    if (!lesson?.isPublished) throw new LessonNotFoundError()
    const { course } = await owned(() =>
      this.access.requireById(
        actor.accountId,
        lesson.courseId,
        actor.privileged,
        actor.userId,
        { lessonId },
        actor.session,
      ),
    )
    if (hasComingSoonBlock(lesson.blocks)) throw new LessonComingSoonError()
    const [completedLessonIds, outline] = await owned(() =>
      Promise.all([
        this.progress.listCompletedLessonIds(actor.userId, course.id),
        this.courses.findOutline(course.id, { publishedOnly: true }),
      ]),
    )
    assertLessonUnlockedFromState(
      course,
      lessonId,
      {
        completedLessonIds,
        orderedPublishedLessonIds: outline.flatMap((m) => m.lessons.map((l) => l.id)),
      },
      actor.privileged,
    )
    const owner: LearningActor = {
      userId: actor.userId,
      accountId: actor.accountId,
      privileged: actor.privileged,
      // A prévia da equipe mantém o tipo do curso até a J2b-3: a equipe pode ter vínculos antigos
      // do tipo do curso, e o vínculo ainda é de um tipo só por UUID e aula.
      subjectKind:
        actor.privileged || !actor.subjectKind ? legacyLessonFactKind(course) : actor.subjectKind,
    }
    return { lesson, owner }
  }

  async structure(lesson: LessonWithContent) {
    const structure = await this.repository.getStructure(lesson.id)
    return (
      structure ?? {
        revision: null,
        sections: [
          defaultLessonSection(
            lesson.id,
            lesson.title,
            lesson.blocks.map((b) => b.id),
          ),
        ],
      }
    )
  }
  async read(owner: LearningOwner, lesson: LessonWithContent) {
    // Conheça a aula: só quem tem o bloco paga a leitura dos temas já feitos em outras aulas.
    const temConheca = lesson.blocks.some((b) => b.content.kind === 'conheca')
    const [structure, saved, conhecaFeitos, familyInterests] = await Promise.all([
      this.structure(lesson).then((stored) => playbackLessonStructure(lesson, stored)),
      this.repository.getProgress(owner, lesson.id),
      temConheca ? this.repository.listConhecaTemasFeitos(owner) : Promise.resolve([]),
      needsFamilyInterests(owner, lesson)
        ? this.repository.getFamilyInterests(owner, lesson.courseId)
        : undefined,
    ])
    return {
      ...structure,
      conhecaFeitos,
      ...(familyInterests ? { familyInterests } : {}),
      progress: {
        sectionId: structure.sections.some((s) => s.id === saved.sectionId)
          ? saved.sectionId
          : null,
        blocks: saved.blocks.filter((p) =>
          lesson.blocks.some((b) => b.id === p.blockId && b.contentRevision === p.revision),
        ),
      },
    }
  }
  async navigation(
    actor: LearningServiceActor,
    subject: LearnerGateSubject,
    lessonId: string,
    sectionId: string,
    opening = false,
  ) {
    const { lesson, owner } = await this.requireLesson(actor, lessonId)
    // Avançar é o momento em que as partes "envio em dia" ANTES do destino são gravadas (o player
    // manda o rascunho para a conta logo antes). Ver `SectionSettle`.
    await this.gate.assertSection(subject, lesson, sectionId, { settle: { before: sectionId } })
    const structure = playbackLessonStructure(lesson, await this.structure(lesson))
    if (!structure.sections.some((s) => s.id === sectionId))
      throw new LessonNotFoundError('Seção não encontrada')
    await this.repository.saveNavigation(owner, lessonId, sectionId, { opening })
    return { ok: true }
  }
  /**
   * Origem conferida do pedido de ajuda da fase: aula publicada com acesso, seção alcançável e o
   * contexto que acompanha a dúvida. O roteamento da P1-14 decide o destino a partir daqui.
   */
  async helpOrigin(
    actor: LearningServiceActor,
    subject: LearnerGateSubject,
    lessonId: string,
    sectionId: string,
  ) {
    const { lesson } = await this.requireLesson(actor, lessonId)
    const progress = await this.gate.assertSection(subject, lesson, sectionId)
    const section = playbackLessonStructure(lesson, await this.structure(lesson)).sections.find(
      (s) => s.id === sectionId,
    )
    if (!section) throw new LessonNotFoundError('Seção não encontrada')
    const course = await this.courses.findCourseById(lesson.courseId)
    if (!course) throw new LessonNotFoundError()
    return {
      audience: course.audience,
      sharedJourney: course.origin === 'shared_journey',
      courseId: lesson.courseId,
      lessonId,
      title: `${lesson.title} · ${section.title}`.slice(0, 300),
      helpContext: {
        courseSlug: course.slug,
        lessonId,
        sectionId,
        sectionTitle: section.title,
        revision: progress?.revision ?? null,
        pending: progress?.sections.find((s) => s.id === sectionId)?.pending ?? [],
      },
    }
  }

  /**
   * Pedido de ajuda da fase do adulto (curso adulto e cursos para pais). `requestId` torna o
   * reenvio idempotente; `spoken` = falou e o servidor transcreveu. A criança não usa este caminho:
   * o pedido dela passa pelo roteamento (`/members/help-requests`, P1-14), que decide o destino.
   */
  async help(
    actor: LearningServiceActor,
    subject: LearnerGateSubject,
    lessonId: string,
    sectionId: string,
    body: string,
    options: { requestId?: string; spoken?: boolean } = {},
  ) {
    const { requestId, spoken } = options
    if ((await subject.storage.resolve()).kind === 'learner_profile')
      throw new ForbiddenError('O pedido de ajuda da criança passa pelo "Preciso de ajuda".')
    const origin = await this.helpOrigin(actor, subject, lessonId, sectionId)
    const threadId = await this.teacherThreads.studentPostByContext({
      dedupeId: requestId
        ? deterministicSourceId(
            '899563d8-62ce-4e0c-8c59-40da6e90d047',
            `${actor.userId}:${lessonId}:${sectionId}:${requestId}`,
          )
        : undefined,
      helpContext: origin.helpContext,
      userId: actor.userId,
      accountId: actor.accountId,
      // Jornada única (J4c): no canônico da Jornada (Kids com criança), quem pede ajuda por aqui é
      // o adulto; o curso para pais segue no público Kids, como antes.
      audience: origin.sharedJourney ? 'adult' : origin.audience,
      contextType: 'lesson_section',
      contextRef: `${lessonId}:${sectionId}`,
      lessonId,
      courseId: origin.courseId,
      title: origin.title,
      authorName: null,
      body,
      spoken: spoken === true,
    })
    return { threadId }
  }
  async save(
    actor: LearningServiceActor,
    subject: LearnerGateSubject,
    lessonId: string,
    blockId: string,
    input: LearningProgressInput,
  ) {
    const { lesson, owner } = await this.requireLesson(actor, lessonId)
    await this.gate.assertBlock(subject, lesson, blockId)
    const block = lesson.blocks.find((item) => item.id === blockId)
    const structure =
      block?.kind === 'ebook' ? playbackLessonStructure(lesson, await this.structure(lesson)) : null
    const saved =
      block?.content.kind === 'interactive' && sceneStartOf(block.content)
        ? (await this.repository.getProgress(owner, lessonId)).blocks.find(
            (item) => item.blockId === blockId && item.revision === input.revision,
          )
        : undefined
    const prepared = prepareLearningProgress(block, input, {
      saved,
      materialCriterion: structure ? isMaterialAccessCriterion(lesson, structure, blockId) : false,
      at: this.clock(),
    })
    if (prepared.state === 'replayed') return prepared.progress
    return this.repository.saveProgress({
      ...owner,
      lessonId,
      expectedExperienceSequence: prepared.expectedExperienceSequence,
      progress: prepared.progress,
    })
  }

  async attempt(
    actor: LearningServiceActor,
    subject: LearnerGateSubject,
    lessonId: string,
    blockId: string,
    input: Omit<LearningProgressInput, 'positionSeconds'> & { id: string },
  ) {
    const { lesson, owner } = await this.requireLesson(actor, lessonId)
    await this.gate.assertBlock(subject, lesson, blockId)
    const block = lesson.blocks.find((item) => item.id === blockId)
    const existing = await this.repository.findAttempt(owner, input.id)
    const saved =
      !existing && block?.content.kind === 'interactive' && sceneStartOf(block.content)
        ? (await this.repository.getProgress(owner, lessonId)).blocks.find(
            (item) => item.blockId === blockId && item.revision === input.revision,
          )
        : undefined
    const attempt = prepareLearningAttempt(block, input, { existing, saved, at: this.clock() })
    const progress = await this.repository.recordAttempt(owner, lessonId, attempt)
    const recorded = await this.repository.findAttempt(owner, input.id)
    if (!recorded) throw new LearningConflictError()
    return { attempt: recorded, progress, sectionProgress: await this.gate.read(subject, lesson) }
  }
  /** Ação da plataforma pelo caminho nativo; o `operationId` do cliente é o nonce (021/001). */
  async checkAction(
    actor: LearningServiceActor,
    subject: LearnerGateSubject,
    lessonId: string,
    sectionId: string,
    command: { revision: string; operationId: string },
  ) {
    const { lesson } = await this.requireLesson(actor, lessonId)
    return this.gate.checkAction(subject, lesson, {
      id: command.operationId,
      sectionId,
      revision: command.revision,
    })
  }
  /** O executor liga o contêiner da criança quando ela abre a parte (23/11/2026). */
  async warmProjectCheck(
    actor: LearningServiceActor,
    subject: LearnerGateSubject,
    lessonId: string,
    sectionId: string,
    revision: string,
    signal?: AbortSignal,
  ) {
    const capturedActor = {
      userId: actor.userId,
      accountId: actor.accountId,
      privileged: actor.privileged,
      // Jornada única (J4c): a mesma sessão do resto da aula (tipo do sujeito e destino).
      subjectKind: actor.subjectKind,
      session: actor.session,
    }
    const { lesson, owner } = await this.requireLesson(capturedActor, lessonId, signal)
    await this.gate.assertSection(subject, lesson, sectionId, { signal })
    return this.sections.warmProjectCheck(owner, lesson, sectionId, revision)
  }
  async checkProject(
    actor: LearningServiceActor,
    lessonId: string,
    sectionId: string,
    revision: string,
    project: unknown,
    options: { signal?: AbortSignal; liveContext?: SectionProjectLiveContext } = {},
  ) {
    const capturedProject = copyStudioProjectJson(project)
    const pythonProject =
      typeof capturedProject === 'object' &&
      capturedProject !== null &&
      'programmingLanguage' in capturedProject &&
      capturedProject.programmingLanguage === 'python'
    const signal = AbortSignal.any([
      AbortSignal.timeout(pythonProject ? 50_000 : 155_000),
      ...(options.signal ? [options.signal] : []),
    ])
    const capturedActor = {
      userId: actor.userId,
      accountId: actor.accountId,
      privileged: actor.privileged,
      // Jornada única (J4c): a mesma sessão do resto da aula (tipo do sujeito e destino).
      subjectKind: actor.subjectKind,
      session: actor.session,
    }
    const liveContext = options.liveContext
      ? SectionProjectLiveContextSchema.parse(options.liveContext)
      : undefined
    const { lesson, owner } = await this.requireLesson(capturedActor, lessonId, signal)
    const course = await awaitWithSignal(() => this.courses.findCourseById(lesson.courseId), signal)
    if (!course) throw new LessonNotFoundError()
    return awaitWithSignal(
      () =>
        this.sections.checkProject(owner, lesson, sectionId, revision, capturedProject, {
          signal,
          audience: course.audience,
          learner: course.learner,
          privileged: capturedActor.privileged,
          liveContext,
          authorizeLesson: async (authorizationSignal) =>
            (await this.requireLesson(capturedActor, lessonId, authorizationSignal)).lesson,
        }),
      signal,
    )
  }
  async assertComplete(owner: LearningOwner, lesson: LessonWithContent) {
    const required = lesson.blocks.filter(
      (b) => b.content.kind === 'interactive' && b.content.required,
    )
    if (required.length === 0) return
    const progress = await this.repository.getProgress(owner, lesson.id)
    if (
      required.some(
        (b) =>
          !progress.blocks.some(
            (p) => p.blockId === b.id && p.revision === b.contentRevision && p.result?.passed,
          ),
      )
    )
      throw new LearningGateError()
  }
  async adminStructure(lessonId: string) {
    const lesson = await this.courses.findLessonWithContent(lessonId)
    if (!lesson) throw new LessonNotFoundError()
    return this.structure(lesson)
  }
  async saveStructure(
    lessonId: string,
    expectedRevision: string | null,
    sections: LessonSection[],
  ) {
    const lesson = await this.courses.findLessonWithContent(lessonId, {
      includePrivateStudioAuthoring: true,
    })
    if (!lesson) throw new LessonNotFoundError()
    const invalid = validateLessonSections(sections, lesson.blocks)
    if (invalid) throw new ValidationError(invalid)
    const [exampleIssue] = lessonStudioProjectExampleIssues(sections, lesson.blocks)
    if (exampleIssue) throw new ValidationError(exampleIssue.message)
    if (lesson.isPublished && sections.some((s) => s.pendingMedia.length))
      throw new ValidationError('Despublique a aula antes de marcar mídias pendentes.')
    const saved = await this.repository.saveStructure(lessonId, expectedRevision, sections)
    if (!saved) throw new LearningConflictError()
    return saved
  }
  async report(owner: LearningOwner, lessonId: string): Promise<LessonLearningReport> {
    const lesson = await this.courses.findLessonWithContent(lessonId)
    if (!lesson) throw new LessonNotFoundError()
    const [current, attempts, sectionProgress, milestones, evidence] = await Promise.all([
      this.read(owner, lesson),
      this.repository.listAttempts(owner, lessonId),
      this.sections.read(owner, lesson),
      this.repository.getSectionProgress(owner, lessonId),
      this.evidencePage(owner, lessonId),
    ])
    return {
      ...current.progress,
      lessonId,
      lessonTitle: lesson.title,
      userId: owner.userId,
      attempts,
      sectionProgress,
      milestones,
      evidence: evidence.items,
      evidenceNextCursor: evidence.nextCursor,
      sections: current.sections,
      activities: lesson.blocks.flatMap((block) =>
        block.content.kind === 'interactive' && block.contentRevision
          ? [
              {
                id: block.id,
                revision: block.contentRevision,
                content: publicInteractiveBlock(block.content),
              },
            ]
          : [],
      ),
    }
  }
  async evidence(owner: LearningOwner, lessonId: string, id: string) {
    const evidence = await this.repository.getEvidence(owner, lessonId, id)
    if (!evidence) throw new LessonNotFoundError('Evidência não encontrada.')
    return evidence
  }
  async evidencePage(owner: LearningOwner, lessonId: string, beforeId?: string) {
    const rows = await this.repository.listEvidence(owner, lessonId, beforeId)
    const items = rows.slice(0, 100)
    return { items, nextCursor: rows.length > 100 ? (items.at(-1)?.id ?? null) : null }
  }
  async assertPublishable(lessonId: string) {
    const lesson = await this.courses.findLessonWithContent(lessonId, {
      includePrivateStudioAuthoring: true,
    })
    if (!lesson) throw new LessonNotFoundError()
    const course = await this.courses.findCourseById(lesson.courseId)
    const structure = await this.repository.getStructure(lessonId)
    if (course?.modality === 'live') {
      const issues = liveLessonCompletionIssues(lesson.blocks, structure?.sections ?? [])
      if (issues.length) throw new ValidationError(issues.map((issue) => issue.message).join(' '))
    }
    if (structure?.sections.some((s) => s.pendingMedia.length))
      throw new ValidationError('Produza e vincule as mídias pendentes antes de publicar a aula.')
    if (structure) {
      const issues = studioSectionCompletionIssues(structure.sections, lesson.blocks)
      if (issues.length) throw new ValidationError(issues.map((issue) => issue.message).join(' '))
    }
  }
}
