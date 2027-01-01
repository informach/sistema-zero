import { randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { SectionProjectLiveContext } from '@sistemazero/core/learning'
import { playbackLessonStructure } from '@sistemazero/core/learning'
import { PintaLessonModelSchema } from '@sistemazero/core/learning/pinta-lesson-model'
import {
  AccountSessionLearningStorageContextSchema,
  type LearningDeliveryActor,
  type LearningShowcaseRequest,
  LearningShowcaseRequestSchema,
  type LearningShowcaseSource,
  LearningShowcaseSourceSchema,
  type LearningStorageContext,
} from '@sistemazero/core/learning-identity'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import {
  type StudioLessonRuntimeRequest,
  StudioLessonRuntimeRequestSchema,
} from '@sistemazero/core/studio/runtime-authorization'
import {
  LessonLockedError,
  LessonNotFoundError,
  submissionBlockNotFoundError,
} from '../../domain/course/course.errors'
import { courseMatchesAudience, courseMatchesRead } from '../../domain/course/course-distribution'
import type { SubmissionBlockKind } from '../../domain/course/lesson-block'
import { hasComingSoonBlock } from '../../domain/course/lesson-block'
import type { QuizAnswers } from '../../domain/course/quiz'
import { deterministicSourceId } from '../../domain/gamification/source-id'
import type { LearningProgressInput } from '../../domain/learning/activity-preparation'
import { captureLearningEventLifecycle } from '../../domain/learning/learning-event-lifecycle'
import {
  LearningIdentityUnavailableError,
  LearningNavigationConfirmationExpiredError,
  LearningProgressConfirmationExpiredError,
} from '../../domain/learning/learning-identity.errors'
import {
  legacyLessonFactKind,
  lessonFactAudience,
} from '../../domain/learning/legacy-lesson-fact-kind'
import { isSchoolOriginLearningStorageContext } from '../../domain/learning/school-origin-learning-storage-context'
import type {
  CreationSourceMode,
  CreationSourceModeReader,
} from '../../domain/ports/creation-source-mode.port'
import type { LearningConversationRepository } from '../../domain/ports/learning-conversation-repository.port'
import type { LearningCourseProgressReader } from '../../domain/ports/learning-course-progress-reader.port'
import type { LearningEventDeliveryLifecycleSource } from '../../domain/ports/learning-event-delivery-lifecycle.port'
import type { LearningLessonAssetsReader } from '../../domain/ports/learning-lesson-assets-reader.port'
import type { LearningRepository } from '../../domain/ports/learning-repository.port'
import type { LearningStudioConfirmation } from '../../domain/ports/learning-studio-binding-repository.port'
import type { LearningSubmissionRepository } from '../../domain/ports/learning-submission-repository.port'
import type { SchoolLessonAssignmentSource } from '../../domain/ports/school-lesson-assignment.port'
import type { SchoolOriginAdmissionReader } from '../../domain/ports/school-origin-admission.port'
import { computeProgress } from '../../domain/progress/progress'
import { SchoolPublicationClosedError } from '../../domain/school-access/school-access.errors'
import {
  schoolLessonTabletCompletion,
  schoolTabletLessonDrafts,
} from '../../domain/school-access/school-lesson'
import { studioLessonBaseline } from '../../domain/studio/lesson-baseline'
import type { StudioRuntimePolicy } from '../../domain/studio/runtime-policy'
import {
  buildLessonBaseView,
  decorateLessonDetailView,
} from '../get-lesson/lesson-detail-projection'
import { assertLessonUnlockedFromState, usesSequentialLock } from '../lesson-locking/lesson-locking'
import { toCourseProgressView, toGamificationDeltaView } from '../mappers/views'
import type { SchoolLearningAdmissionService } from '../school-access/school-learning-admission.service'
import type { SchoolLessonAuthorization } from '../school-access/school-lesson-authorization'
import { AuthorizeLessonRuntimeService } from '../studio/authorize-lesson-runtime.service'
import type { SubmitStudioProjectOptions } from '../submit-studio-project/submit-studio-project.service'
import type { LearnerActivityService } from './learner-activity.service'
import type { LearnerLessonStateService } from './learner-lesson-state.service'
import type { LearnerLessonViewService } from './learner-lesson-view.service'
import type { LearnerProjectCheckService } from './learner-project-check.service'
import type { LearnerQuizService } from './learner-quiz.service'
import type { LearnerSectionProgressionService } from './learner-section-progression.service'
import type { LearnerStudioBindingService } from './learner-studio-binding.service'
import type { LearnerSubmissionInput, LearnerSubmissionService } from './learner-submission.service'
import type {
  NativeLearningExecutionRequest as LearningExecutionRequest,
  LearningLessonExecutionAuthorization,
  SchoolLearningExecutionRequest,
} from './learning-execution-request'
import { isSchoolLearningExecutionRequest } from './learning-execution-request'
import type {
  AuthorizedLearningLesson,
  LearningLessonAuthorization,
} from './learning-lesson-authorization'

export type { LearningExecutionRequest } from './learning-execution-request'

import type { SectionProgressionService } from './section-progression.service'

/** Jornada única (J4c) ou tipo do curso (curso dos pais na Família, conta adulta). */
function courseServesAudience(
  course: Parameters<typeof courseMatchesAudience>[0] & Parameters<typeof legacyLessonFactKind>[0],
  audience: 'kids' | 'adult',
): boolean {
  return (
    courseMatchesAudience(course, audience) ||
    lessonFactAudience(legacyLessonFactKind(course)) === audience
  )
}

/** Public lesson operations over native subject repositories. No legacy writer or owner fallback. */
export class LearningExecutionService implements LearningLessonExecutionAuthorization {
  constructor(
    private readonly deps: {
      authorization: Pick<LearningLessonAuthorization, 'lesson'>
      parentAdmission?: (
        actor: Extract<LearningDeliveryActor, { kind: 'adult_account' }>,
        assertLesson: () => number,
      ) => Promise<void>
      schoolAuthorization?: Pick<SchoolLessonAuthorization, 'lesson'>
      /**
       * C2: the badge's explicit admission. Every school write goes through it after the lesson
       * authorization and before the canonical writer; reads never admit (no profile on a GET).
       */
      schoolAdmission?: Pick<SchoolLearningAdmissionService, 'prepare'>
      /**
       * Revisão do C2: a atividade que a professora mandou é a autoridade da sequência no tablet.
       * Só a confirmação do serviço das escolas (servidor a servidor) tira a trava da aula do
       * crachá; sem ela, com erro ou sem resposta, a trava continua. A conta nunca pergunta.
       */
      schoolAssignments?: Pick<SchoolLessonAssignmentSource, 'assigned'>
      /**
       * Revisão do C3: o modo da fonte global das criações, para o tablet dizer se o perfil da
       * família guarda os rascunhos da aula. Sem a porta, vale o modo antigo (o mais restritivo).
       * Galeria da aula em casa (09/12/2026): o mesmo leitor diz `creationSource` ao perfil de
       * origem da escola em casa (ver `schoolOriginCreationSource`).
       */
      creationSource?: CreationSourceModeReader
      /**
       * Revisão do C3b: em casa, o perfil assumido da escola só recebe o escritor canônico dos
       * rascunhos da aula quando já foi admitido (C3 ou crachá); antes disso o player diz que o
       * perfil está sendo preparado. Só lê. Sem a porta, vale o mais restritivo (preparando).
       */
      schoolOriginAdmission?: Pick<SchoolOriginAdmissionReader, 'admitted'>
      /**
       * Virada, lote V5: o modo da fonte global para a família e o adulto dizerem a pausa da virada
       * (`lessonDraftSource: 'migrating'`). Sem a porta, ou com a leitura falhando, nada muda.
       */
      creationSourceGate?: CreationSourceModeReader
      sections: LearnerSectionProgressionService
      activities: LearnerActivityService
      view: LearnerLessonViewService
      states: LearnerLessonStateService
      quizzes: LearnerQuizService
      progress: LearningCourseProgressReader
      content: Pick<LearningRepository, 'getStructure'>
      conversations: Pick<LearningConversationRepository, 'post'>
      projects: Pick<LearnerProjectCheckService, 'check'>
      projectWarmup: Pick<SectionProgressionService, 'warmProjectCheck'>
      submissions: Pick<LearningSubmissionRepository, 'find'>
      assets: LearningLessonAssetsReader
      lifecycle: LearningEventDeliveryLifecycleSource
      runtimePolicy?: StudioRuntimePolicy
      bindings: LearnerStudioBindingService
      submissionDelivery: Pick<LearnerSubmissionService, 'execute'>

      clock: () => Date
      id?: () => string
    },
  ) {}

  /** Composição interna de entregas; não é DTO nem uma autorização transferível ao navegador. */
  authorizeLesson(
    request: LearningExecutionRequest,
    lessonId: string,
    action: 'read' | 'continue' | 'execute' = 'read',
    expectedCourseSlug?: string,
  ): Promise<AuthorizedLearningLesson> {
    return this.authorize(request, lessonId, action, expectedCourseSlug)
  }

  submit(
    request: LearningExecutionRequest,
    input: LearnerSubmissionInput,
    options: Pick<SubmitStudioProjectOptions, 'signal' | 'gallery' | 'pintaDocument'> = {},
  ) {
    const { project, ...metadata } = input
    const captured = { ...structuredClone(metadata), project: copyStudioProjectJson(project) }
    return this.deps.submissionDelivery.execute(
      () => this.writable(request, captured.lessonId, 'execute'),
      captured,
      options,
    )
  }

  async carryover(
    request: LearningExecutionRequest,
    lessonId: string,
    blockInput: string,
    kind: 'studio' | 'pinta' = 'studio',
  ) {
    const blockId = IdentityUuidSchema.parse(blockInput),
      scope = await this.authorize(request, lessonId)
    if (scope.privileged) {
      scope.assertCurrent()
      return { project: null }
    }
    const { facts } = await this.deps.sections.assertBlock(scope.context, scope.lesson, blockId),
      result = await this.deps.assets.carryover(
        scope.context,
        { lessonId: scope.lesson.id, blockId, publication: facts.publication },
        kind,
      )
    scope.assertCurrent()
    return result
  }

  async artSlots(request: LearningExecutionRequest, lessonId: string, blockInput: string) {
    const blockId = IdentityUuidSchema.parse(blockInput),
      scope = await this.authorize(request, lessonId)
    if (scope.privileged) {
      scope.assertCurrent()
      return { slots: [] }
    }
    const { facts } = await this.deps.sections.assertBlock(scope.context, scope.lesson, blockId),
      result = await this.deps.assets.artSlots(scope.context, {
        lessonId: scope.lesson.id,
        blockId,
        publication: facts.publication,
      })
    scope.assertCurrent()
    return result
  }

  async showcase(request: LearningExecutionRequest, lessonId: string, blockInput: string) {
    return (await this.showcaseRead(request, lessonId, blockInput)).payload
  }

  async showcaseSource(
    request: LearningExecutionRequest,
    input: LearningShowcaseRequest,
  ): Promise<LearningShowcaseSource> {
    const command = LearningShowcaseRequestSchema.parse(input),
      { scope, payload } = await this.showcaseRead(request, command.lessonId, command.blockId),
      context = AccountSessionLearningStorageContextSchema.parse(scope.context),
      actor = command.actor,
      window = context.executionWindow
    if (
      !window ||
      (actor.kind === 'learner_profile'
        ? context.kind !== 'learner_profile' ||
          canonicalJson(actor.actor) !== canonicalJson(context.scope.actor)
        : context.kind !== 'adult_account' ||
          actor.accountId !== context.accountId ||
          actor.sessionId !== request.actor.regularSessionId)
    )
      throw new LearningIdentityUnavailableError()
    let deadline = Math.min(Date.parse(window.validUntil), Date.parse(actor.sessionExpiresAt))
    if (scope.assertCurrent() >= deadline) throw new LearningIdentityUnavailableError()
    const lifecycleRequest = {
        purpose: 'learning_event_delivery_lifecycle' as const,
        operationId: this.deps.id?.() ?? randomUUID(),
        subjects: [
          context.kind === 'adult_account'
            ? { kind: 'adult_account' as const, accountId: context.accountId }
            : { kind: 'learner_profile' as const, profileId: context.scope.identity.profileId },
        ],
      },
      lifecycle = captureLearningEventLifecycle(
        await this.deps.lifecycle.read(lifecycleRequest),
        lifecycleRequest,
        this.deps.clock,
      ),
      record = lifecycle.facts.records[0]
    let learnerProfileCreatedAt: string | null = null
    if (context.kind === 'learner_profile') {
      if (
        record?.kind !== 'learner_profile' ||
        !record.profile ||
        record.profile.profileId !== context.scope.identity.profileId ||
        record.profile.creatorAccountSnapshotId !==
          context.scope.identity.creatorAccountSnapshotId ||
        record.profile.status !== 'active' ||
        record.profile.admissionState !== 'ready' ||
        (record.profile.custody?.kind === 'family_account'
          ? record.profile.custody.familyId
          : null) !== context.scope.verifiedActor.familyId
      )
        throw new LearningIdentityUnavailableError()
      learnerProfileCreatedAt = record.profile.createdAt
    } else if (
      record?.kind !== 'adult_account' ||
      record.accountId !== context.accountId ||
      !record.account?.active
    )
      throw new LearningIdentityUnavailableError()
    deadline = Math.min(deadline, Date.parse(lifecycle.facts.validUntil))
    lifecycle.assertCurrent()
    if (scope.assertCurrent() >= deadline) throw new LearningIdentityUnavailableError()
    const result = LearningShowcaseSourceSchema.parse({
      learnerProfileCreatedAt,
      request: command,
      identity:
        context.kind === 'adult_account'
          ? { kind: context.kind, accountId: context.accountId }
          : context.scope.identity,
      checkedAt: window.checkedAt,
      validUntil: new Date(deadline).toISOString(),
      payload,
    })
    if (scope.assertCurrent() >= deadline) throw new LearningIdentityUnavailableError()
    return result
  }

  private async showcaseRead(
    request: LearningExecutionRequest,
    lessonId: string,
    blockInput: string,
  ) {
    // C2b: a publicação além da entrega da aula (Mural dos Criadores, galeria pública, Hub, remix,
    // links de jogar) não abre à sessão do crachá. C4: o mural da ESCOLA tem caminho próprio (o
    // serviço das escolas, com a aprovação da professora presa à revisão do rascunho canônico da
    // aula); nada dele passa por aqui. Recusa explícita antes de ler qualquer coisa.
    if (isSchoolLearningExecutionRequest(request)) throw new SchoolPublicationClosedError()
    const blockId = IdentityUuidSchema.parse(blockInput),
      scope = await this.authorize(request, lessonId)
    if (scope.privileged || hasComingSoonBlock(scope.lesson.blocks)) {
      scope.assertCurrent()
      return {
        scope,
        payload: {
          eligible: false,
          title: '',
          summary: '',
          defaultCoverUrl: null,
          chain: null,
          courseId: scope.course.id,
          audience: scope.course.audience,
        },
      }
    }
    const { facts } = await this.deps.sections.assertBlock(scope.context, scope.lesson, blockId),
      result = await this.deps.assets.showcase(scope.context, {
        lessonId: scope.lesson.id,
        blockId,
        publication: facts.publication,
      })
    scope.assertCurrent()
    return { scope, payload: result }
  }

  async lessonRuntime(
    request: LearningExecutionRequest,
    lessonId: string,
    blockInput: string,
    audience: 'kids' | 'adult',
    input: StudioLessonRuntimeRequest,
  ) {
    const command = StudioLessonRuntimeRequestSchema.parse({
        ...input,
        subject: copyStudioProjectJson(input.subject),
      }),
      blockId = IdentityUuidSchema.parse(blockInput),
      // Authorizing a runtime only reads the bound baseline: it never admits the badge.
      scope = await this.authorize(request, lessonId, 'execute')
    if (scope.privileged) throw new ForbiddenError('A prévia da equipe não executa como aluno.')
    // Junção: o curso serve o público pela Jornada única (J4c) ou pelo tipo do curso (Família, curso
    // dos pais); o público vem do tipo do sujeito da sessão.
    if (
      !courseServesAudience(scope.course, audience) ||
      lessonFactAudience(scope.context.kind) !== audience
    )
      throw new LessonNotFoundError()
    const baseline = await this.deps.bindings.open(scope.context, scope.lesson, blockId),
      runtime = new AuthorizeLessonRuntimeService(
        { execute: async () => baseline },
        this.deps.runtimePolicy,
        () => this.deps.clock().getTime(),
      ),
      result = await runtime.execute(
        { ...request.actor, subjectKind: scope.context.kind, audience, readOnly: false },
        { lessonId: scope.lesson.id, blockId },
        command,
      )
    scope.assertCurrent()
    return result
  }

  async pintaModel(
    request: LearningExecutionRequest,
    lessonId: string,
    blockInput: string,
    signal?: AbortSignal,
  ) {
    const blockId = IdentityUuidSchema.parse(blockInput),
      scope = await this.authorize(request, lessonId)
    signal?.throwIfAborted()
    if (hasComingSoonBlock(scope.lesson.blocks)) throw new LessonNotFoundError()
    if (!scope.privileged)
      await this.deps.sections.assertBlock(scope.context, scope.lesson, blockId, false, { signal })
    const block = scope.lesson.blocks.find((item) => item.id === blockId),
      model = PintaLessonModelSchema.safeParse(
        block?.content.kind === 'pinta' ? block.content.initialAsset : null,
      )
    if (!model.success) throw new LessonNotFoundError('Esta atividade não tem um modelo completo.')
    scope.assertCurrent()
    signal?.throwIfAborted()
    return { model: model.data }
  }

  async ownSubmission(
    request: LearningExecutionRequest,
    lessonId: string,
    blockInput: string,
    kind: SubmissionBlockKind = 'studio',
  ) {
    const blockId = IdentityUuidSchema.parse(blockInput),
      scope = await this.authorize(request, lessonId),
      block = scope.lesson.blocks.find((item) => item.id === blockId)
    if (!scope.privileged)
      await this.deps.sections.assertBlock(scope.context, scope.lesson, blockId)
    if (block?.content.kind !== kind) throw submissionBlockNotFoundError(kind)
    const submission = scope.privileged
      ? null
      : await this.deps.submissions.find(scope.context, scope.lesson.id, blockId)
    scope.assertCurrent()
    return { project: submission?.project ?? null }
  }

  async studioContext(
    request: LearningExecutionRequest,
    lessonId: string,
    blockInput: string,
    audience: 'kids' | 'adult',
    confirmation?: LearningStudioConfirmation,
  ) {
    const captured = confirmation ? structuredClone(confirmation) : undefined,
      blockId = IdentityUuidSchema.parse(blockInput),
      // Only the confirmation binds (writes) the project; opening the block is a read.
      scope = captured
        ? await this.writable(request, lessonId, 'execute')
        : await this.authorize(request, lessonId, 'execute'),
      block = scope.lesson.blocks.find((item) => item.id === blockId)
    if (
      (scope.privileged
        ? !courseMatchesAudience(scope.course, audience)
        : !courseServesAudience(scope.course, audience) ||
          lessonFactAudience(scope.context.kind) !== audience) ||
      block?.content.kind !== 'studio'
    )
      throw new LessonNotFoundError()
    if (scope.privileged) {
      if (captured) throw new ForbiddenError('A prévia da equipe não vincula projeto de aluno.')
      scope.assertCurrent()
      return {
        ...studioLessonBaseline({
          blockId,
          lessonId: scope.lesson.id,
          courseId: scope.course.id,
          configuration: block.content,
        }),
        bound: false,
        readOnly: true,
      }
    }
    const result = await this.deps.bindings.open(scope.context, scope.lesson, blockId, captured)
    scope.assertCurrent()
    return result
  }

  projectCheck(
    request: LearningExecutionRequest,
    lessonId: string,
    sectionId: string,
    revision: string,
    project: unknown,
    options: { signal?: AbortSignal; liveContext?: SectionProjectLiveContext },
  ) {
    return this.deps.projects.check(
      () => this.writable(request, lessonId, 'execute'),
      sectionId,
      revision,
      project,
      options,
    )
  }

  async warmProject(
    request: LearningExecutionRequest,
    lessonId: string,
    sectionId: string,
    revision: string,
    signal?: AbortSignal,
  ) {
    const scope = await this.authorize(request, lessonId, 'execute')
    signal?.throwIfAborted()
    if (!scope.privileged)
      await this.deps.sections.assertSection(scope.context, scope.lesson, sectionId, { signal })
    const owner =
        scope.context.kind === 'adult_account'
          ? {
              userId: scope.context.accountId,
              accountId: scope.context.accountId,
              subjectKind: 'adult_account' as const,
            }
          : {
              userId: scope.context.scope.identity.profileId,
              accountId: scope.context.scope.identity.creatorAccountSnapshotId,
              subjectKind: 'learner_profile' as const,
            },
      result = await this.deps.projectWarmup.warmProjectCheck(
        owner,
        scope.lesson,
        sectionId,
        revision,
      )
    scope.assertCurrent()
    return result
  }

  async checkAction(
    request: LearningExecutionRequest,
    lessonId: string,
    sectionId: string,
    commandInput: { revision: string; operationId: string },
  ) {
    const command = {
        id: IdentityUuidSchema.parse(commandInput.operationId),
        sectionId: IdentityUuidSchema.parse(sectionId),
        revision: commandInput.revision,
      },
      scope = await this.writable(request, lessonId, 'execute')
    if (scope.privileged) throw new ForbiddenError('A prévia da equipe não registra ação do aluno.')
    const result = await this.deps.sections.checkAction(scope.context, scope.lesson, command)
    scope.assertCurrent()
    return result
  }

  /** Server-only origin inspection for routed help. Does not post, settle or invent a learner. */
  async helpOrigin(request: LearningExecutionRequest, lessonId: string, sectionId: string) {
    const sectionKey = IdentityUuidSchema.parse(sectionId),
      scope = await this.authorize(request, lessonId, 'read')
    if (scope.privileged) throw new ForbiddenError('A prévia da equipe não pede ajuda como aluno.')
    const { facts, sectionProgress } = await this.deps.sections.assertSection(
        scope.context,
        scope.lesson,
        sectionKey,
      ),
      section = facts.structure.sections.find((item) => item.id === sectionKey)
    if (!section) throw new LessonNotFoundError('Seção não encontrada')
    scope.assertCurrent()
    return {
      audience: scope.course.audience,
      courseId: scope.course.id,
      lessonId: scope.lesson.id,
      title: `${scope.lesson.title} · ${section.title}`.slice(0, 300),
      helpContext: {
        courseSlug: scope.course.slug,
        lessonId: scope.lesson.id,
        sectionId: sectionKey,
        sectionTitle: section.title,
        revision: sectionProgress?.revision ?? null,
        pending: sectionProgress?.sections.find((item) => item.id === sectionKey)?.pending ?? [],
      },
      context: scope.context,
      assertCurrent: scope.assertCurrent,
    }
  }

  async help(
    request: LearningExecutionRequest,
    lessonId: string,
    sectionId: string,
    bodyInput: string,
    options: { requestId?: string; spoken?: boolean; videoSecond?: number } = {},
  ) {
    const captured = { body: bodyInput, ...options },
      id = captured.requestId
        ? deterministicSourceId(
            '899563d8-62ce-4e0c-8c59-40da6e90d047',
            `${request.actor.userId}:${lessonId}:${sectionId}:${captured.requestId}`,
          )
        : (this.deps.id ?? randomUUID)(),
      sectionKey = IdentityUuidSchema.parse(sectionId),
      scope = await this.authorize(request, lessonId, 'continue')
    if (scope.context.kind === 'learner_profile')
      throw new ForbiddenError('O pedido de ajuda da criança passa pelo "Preciso de ajuda".')
    if (scope.privileged) throw new ForbiddenError('A prévia da equipe não envia ajuda como aluno.')
    const { facts, sectionProgress } = await this.deps.sections.assertSection(
        scope.context,
        scope.lesson,
        sectionKey,
      ),
      section = facts.structure.sections.find((item) => item.id === sectionKey)
    if (!section) throw new LessonNotFoundError('Seção não encontrada')
    const result = await this.deps.conversations.post(
      scope.context,
      { audience: scope.course.audience, scopeKey: 'profile' },
      {
        id,
        target: {
          kind: 'context',
          contextType: 'lesson_section',
          contextRef: `${scope.lesson.id}:${sectionKey}`,
        },
        body: captured.body,
        spoken: captured.spoken === true,
        authorName: null,
        helpContext: {
          courseSlug: scope.course.slug,
          lessonId: scope.lesson.id,
          sectionId: sectionKey,
          sectionTitle: section.title,
          revision: sectionProgress?.revision ?? null,
          pending: sectionProgress?.sections.find((item) => item.id === sectionKey)?.pending ?? [],
        },
        // O minuto do vídeo em que a pessoa ficou com dúvida (a triagem agrupa por ele). Só entra
        // quando veio: um pedido gravado antes do minuto existir continua igual na repetição.
        ...(captured.videoSecond !== undefined ? { videoSecond: captured.videoSecond } : {}),
      },
      {
        courseId: scope.course.id,
        lessonId: scope.lesson.id,
        title: `${scope.lesson.title} · ${section.title}`.slice(0, 300),
      },
    )
    scope.assertCurrent()
    return { threadId: result.conversationId }
  }

  private async authorize(
    request: LearningExecutionRequest,
    lessonId: string,
    action: 'read' | 'continue' | 'execute' = 'read',
    expectedCourseSlug?: string,
  ): Promise<AuthorizedLearningLesson & { sequenceByAssignment?: true }> {
    let scope: AuthorizedLearningLesson
    if (isSchoolLearningExecutionRequest(request)) {
      if (!this.deps.schoolAuthorization)
        throw new ForbiddenError('A execução escolar está indisponível.')
      scope = await this.deps.schoolAuthorization.lesson(
        request,
        lessonId,
        action,
        expectedCourseSlug,
      )
    } else {
      scope = await this.deps.authorization.lesson(
        request.actor,
        request.storage,
        lessonId,
        action,
        expectedCourseSlug,
      )
    }
    let sequenceByAssignment = false
    if (!scope.privileged && usesSequentialLock(scope.course)) {
      const progress = await this.deps.progress.read(scope.context, scope.course.id)
      try {
        assertLessonUnlockedFromState(
          scope.course,
          scope.lesson.id,
          {
            completedLessonIds: progress.completedLessonIds,
            orderedPublishedLessonIds: progress.modules.flatMap((module) =>
              module.lessons.map((lesson) => lesson.id),
            ),
          },
          false,
        )
      } catch (error) {
        // Revisão do C2: só a sequência cede, e só com a atividade confirmada pelo serviço das
        // escolas. A vaga, a licença e o curso já foram conferidos acima e continuam valendo.
        if (
          !(error instanceof LessonLockedError) ||
          !isSchoolLearningExecutionRequest(request) ||
          !(await this.assignedBySchool(request, scope.lesson.id))
        )
          throw error
        sequenceByAssignment = true
      }
    }
    scope.assertCurrent()
    return sequenceByAssignment ? { ...scope, sequenceByAssignment: true } : scope
  }

  /** A professora mandou esta aula ao aluno da sessão do crachá? Na dúvida, não (fail closed). */
  private async assignedBySchool(request: SchoolLearningExecutionRequest, lessonId: string) {
    if (!this.deps.schoolAssignments) return false
    try {
      const { institutionId, profileId } = request.actor.school
      return (
        (await this.deps.schoolAssignments.assigned({ institutionId, profileId, lessonId })) ===
        true
      )
    } catch {
      return false
    }
  }

  /**
   * C2: the authorization of a write. The badge is admitted explicitly here, after the lesson,
   * the seat and the sequence lock were authorized and before the canonical writer runs, inside
   * the same short Auth window. A parent lesson also admits a new adult before its first fact.
   */
  private async writable(
    request: LearningExecutionRequest,
    lessonId: string,
    action: 'continue' | 'execute',
    expectedCourseSlug?: string,
  ) {
    const scope = await this.authorize(request, lessonId, action, expectedCourseSlug)
    if (!isSchoolLearningExecutionRequest(request)) {
      if (
        !scope.privileged &&
        scope.course.learner === 'parents' &&
        scope.context.kind === 'adult_account' &&
        this.deps.parentAdmission
      ) {
        const { regularSessionId, sessionExpiresAt } = request.actor
        if (!regularSessionId || !sessionExpiresAt) throw new LearningIdentityUnavailableError()
        await this.deps.parentAdmission(
          {
            kind: 'adult_account',
            accountId: scope.context.accountId,
            sessionId: regularSessionId,
            sessionExpiresAt,
          },
          scope.assertCurrent,
        )
        scope.assertCurrent()
      }
      return scope
    }
    if (!this.deps.schoolAdmission)
      throw new ForbiddenError('A execução escolar está indisponível.')
    await this.deps.schoolAdmission.prepare(request)
    scope.assertCurrent()
    return scope
  }

  async open(
    request: LearningExecutionRequest,
    courseSlug: string,
    lessonId: string,
    audience?: 'kids' | 'adult',
  ) {
    const scope = await this.authorize(request, lessonId, 'read', courseSlug)
    if (
      scope.course.slug !== courseSlug ||
      !courseMatchesRead(
        scope.course,
        audience,
        isSchoolLearningExecutionRequest(request) ? undefined : request.actor.session,
      )
    )
      throw new LessonNotFoundError()
    if (scope.privileged) {
      // Staff preview is content only. Never read child facts with the staff account's UUID.
      const structure = playbackLessonStructure(
        scope.lesson,
        await this.deps.content.getStructure(lessonId),
      )
      const view = buildLessonBaseView({
        lesson: scope.lesson,
        course: scope.course,
        completed: false,
        positionSeconds: null,
        summaries: new Map(),
        studioSummaries: new Map(),
        now: this.deps.clock(),
        privileged: true,
      })
      const result = decorateLessonDetailView({
        view: { ...view, commerceAccessSource: null },
        lesson: scope.lesson,
        course: scope.course,
        completed: false,
        structure: { ...structure, progress: { sectionId: null, blocks: [] } },
        sectionProgress: undefined,
        accessible: null,
        certificateIssued: false,
        privileged: true,
      })
      scope.assertCurrent()
      return result
    }
    // Revisão do C3b: a leitura da admissão de casa vai junto com a da aula, na mesma janela. A
    // galeria da aula em casa: a fonte das criações do perfil de origem da escola também.
    const [view, lessonDraftSource, creationSource] = await Promise.all([
      this.deps.view.read(scope.context, scope.lesson, {
        // A autorização devolve o curso sem a trava quando a aula abriu só pela vaga.
        sequenceSettled:
          scope.sequenceByAssignment === true ||
          (!scope.privileged && !usesSequentialLock(scope.course)),
      }),
      this.lessonDraftSource(request, scope.context),
      this.schoolOriginCreationSource(request, scope.context),
    ])
    const result = { ...view, commerceAccessSource: scope.commerceAccessSource }
    if (isSchoolLearningExecutionRequest(request)) {
      // Revisão do C2: se a aula conclui no tablet sai da estrutura GUARDADA, a mesma régua do
      // cartão da professora (`SchoolTeachingService`), nunca da vista que esconde as partes
      // trancadas. O tablet usa só este campo. C3: o perfil criado pela família não guarda os
      // rascunhos da aula no tablet (`schoolTabletLessonDrafts`): o editor não abre e a entrega
      // obrigatória de um editor também fecha a conclusão.
      const tabletLessonDrafts =
        scope.context.kind === 'learner_profile'
          ? schoolTabletLessonDrafts(
              scope.context.scope.identity,
              (await this.deps.creationSource?.mode()) ?? 'legacy',
            )
          : 'family_profile'
      const tabletCompletion = schoolLessonTabletCompletion(
        scope.lesson,
        await this.deps.content.getStructure(scope.lesson.id),
        { lessonDrafts: tabletLessonDrafts === 'available' ? 'open' : 'closed' },
      )
      scope.assertCurrent()
      return { ...result, tabletCompletion, tabletLessonDrafts }
    }
    scope.assertCurrent()
    const sourced = lessonDraftSource ? { ...result, lessonDraftSource } : result
    return creationSource ? { ...sourced, creationSource } : sourced
  }

  /**
   * Galeria da aula em casa (decisão de 09/12/2026): a fonte das criações livres do perfil de
   * origem da escola (o que a família assumiu), só com a fonte global em `canonical`
   * (`canonical_subject`, o valor da porta da V6). É o mesmo leitor (com o registro da ativação) e
   * a mesma régua que abrem a galeria de sempre dele em casa (`LearnerGalleryDeliveryService`, lote
   * V8): com o campo, o player de casa troca a galeria da aula do D3 pela galeria de sempre, que
   * lista do canônico. Em `legacy` e `frozen`, sem a porta ou com a leitura falhando, nada (a
   * galeria do D3, como antes, e a resposta igual). O crachá nunca recebe: o tablet segue no D3.
   * Para os outros sujeitos, `lessonDraftSource` já diz a fonte.
   */
  private async schoolOriginCreationSource(
    request: LearningExecutionRequest,
    context: AuthorizedLearningLesson['context'],
  ) {
    if (isSchoolLearningExecutionRequest(request) || !isSchoolOriginLearningStorageContext(context))
      return undefined
    const reader = this.deps.creationSource
    if (!reader) return undefined
    try {
      return (await reader.mode()) === 'canonical' ? ('canonical_subject' as const) : undefined
    } catch {
      return undefined
    }
  }

  /**
   * Virada, lote V5: `lessonDraftSource` para todo sujeito de uma sessão de conta.
   *
   * - O perfil de origem institucional: a regra do C3b, igual (abaixo).
   * - A família e o adulto: `migrating` com a fonte em `frozen` (a pausa da virada; a fila guarda e
   *   o V1 responde 503 com `retry-after`) e, lote V6, `canonical_subject` com a fonte em
   *   `canonical` (o cliente usa o transporte canônico de todo sujeito). Em `legacy`, sem o campo,
   *   como antes. O valor é distinto de `canonical`, que leva ao transporte da casa da escola. A
   *   leitura do modo vai junto com a da aula; se falha, fica sem o campo.
   */
  private async lessonDraftSource(
    request: LearningExecutionRequest,
    context: AuthorizedLearningLesson['context'],
  ) {
    if (isSchoolLearningExecutionRequest(request)) return undefined
    if (isSchoolOriginLearningStorageContext(context))
      return this.schoolOriginLessonDraftSource(request, context)
    const gate = this.deps.creationSourceGate
    if (!gate) return undefined
    let mode: CreationSourceMode
    try {
      mode = await gate.mode()
    } catch {
      return undefined
    }
    if (mode === 'frozen') return 'migrating' as const
    return mode === 'canonical' ? ('canonical_subject' as const) : undefined
  }

  /**
   * C3b: o perfil de origem institucional (o que a família assumiu da escola) guarda os rascunhos
   * da aula em casa no escritor canônico, o mesmo do tablet. A decisão é do servidor, pela
   * proveniência que o Auth atesta; o perfil criado pela família segue no V1 (sem o campo).
   * Revisão do C3b: o escritor canônico só vale com a admissão já feita (ele nunca admite e o V1
   * recusa esses perfis). Antes dela, `school_origin_preparing`: o player diz que o perfil está
   * sendo preparado em vez de abrir um editor que não guardaria.
   */
  private async schoolOriginLessonDraftSource(
    request: LearningExecutionRequest,
    context: AuthorizedLearningLesson['context'],
  ) {
    if (isSchoolLearningExecutionRequest(request) || !isSchoolOriginLearningStorageContext(context))
      return undefined
    const admitted = (await this.deps.schoolOriginAdmission?.admitted(context)) === true
    return admitted ? ('canonical' as const) : ('school_origin_preparing' as const)
  }

  async complete(request: LearningExecutionRequest, lessonId: string) {
    const scope = await this.writable(request, lessonId, 'continue')
    if (scope.privileged)
      throw new ForbiddenError('A prévia da equipe não registra conclusão do aluno.')
    const completion = await this.deps.states.complete(scope.context, scope.lesson)
    const progress = await this.deps.progress.read(scope.context, scope.course.id),
      gamification = completion.award ? toGamificationDeltaView(completion.award) : null,
      showcaseBlock = scope.lesson.blocks.find(
        (block) => block.content.kind === 'studio' && block.content.showcase?.enabled === true,
      ),
      showcase =
        showcaseBlock?.content.kind === 'studio'
          ? {
              blockId: showcaseBlock.id,
              title: showcaseBlock.content.showcase?.title?.trim() || scope.lesson.title,
            }
          : null
    scope.assertCurrent()
    return {
      ...toCourseProgressView(
        computeProgress(progress.completedLessons, progress.totalLessons),
        progress.lastCompletedAt,
      ),
      gamification: gamification
        ? { ...gamification, unitCompleted: completion.unitCompleted }
        : null,
      ...(completion.releasedTools?.length ? { releasedTools: completion.releasedTools } : {}),
      showcase,
    }
  }

  async position(
    request: LearningExecutionRequest,
    courseSlug: string,
    lessonId: string,
    seconds: number,
  ) {
    const scope = await this.writable(request, lessonId, 'continue', courseSlug)
    if (scope.course.slug !== courseSlug) throw new LessonNotFoundError()
    if (scope.privileged)
      throw new ForbiddenError('A prévia da equipe não grava a retomada do aluno.')
    const result = await this.deps.states.savePosition(scope.context, scope.lesson, seconds)
    scope.assertCurrent()
    return result
  }

  async quiz(
    request: LearningExecutionRequest,
    lessonId: string,
    blockId: string,
    answers: QuizAnswers,
    operationId: string,
    revision: string,
    questionId?: string,
    explanation?: string,
  ) {
    const captured = structuredClone(answers),
      id = IdentityUuidSchema.parse(operationId),
      scope = await this.writable(request, lessonId, 'execute'),
      block = scope.lesson.blocks.find((item) => item.id === IdentityUuidSchema.parse(blockId))
    if (!block?.contentRevision) {
      await this.deps.sections.assertBlock(scope.context, scope.lesson, blockId)
      throw new LessonNotFoundError()
    }
    if (scope.privileged)
      throw new ForbiddenError('A prévia da equipe não registra tentativa do aluno.')
    const result = await this.deps.quizzes.check(scope.context, scope.lesson, blockId, {
        id,
        revision,
        answers: captured,
        ...(questionId === undefined ? {} : { questionId }),
        ...(explanation === undefined ? {} : { explanation }),
      }),
      gamification =
        result.state !== 'observation' && result.award
          ? toGamificationDeltaView(result.award)
          : null
    scope.assertCurrent()
    return {
      score: result.score,
      passed: result.passed,
      passingScore: result.passingScore,
      attemptsCount: result.attemptsCount,
      retryAvailableAt: result.retryAvailableAt,
      questions: result.questions,
      gamification,
    }
  }

  async navigate(
    request: LearningExecutionRequest,
    lessonId: string,
    sectionId: string,
    opening = false,
  ) {
    const scope = await this.authorizeProgress(request, lessonId, 'continue')
    if (scope.privileged)
      throw new ForbiddenError('A prévia da equipe não grava navegação do aluno.')
    try {
      const result = await this.deps.activities.navigate(
        scope.context,
        scope.lesson,
        sectionId,
        opening,
      )
      scope.assertCurrent()
      return result
    } catch (error) {
      if (!(error instanceof LearningNavigationConfirmationExpiredError)) throw error
      const fresh = await this.recheckConfirmedWrite(
        request,
        lessonId,
        'continue',
        scope.context,
        error,
      )
      const { facts } = await this.deps.sections.assertSectionReadOnly(
        fresh.context,
        fresh.lesson,
        sectionId,
      )
      if (
        facts.learning.sectionId !== sectionId ||
        canonicalJson(facts.publication) !== canonicalJson(error.publication)
      )
        throw error
      fresh.assertCurrent()
      return { ok: true as const }
    }
  }

  private canRecheckProgress(request: LearningExecutionRequest) {
    return (
      !isSchoolLearningExecutionRequest(request) &&
      !request.actor.privileged &&
      !request.actor.contentPreview &&
      request.actor.session?.app === 'kids' &&
      request.actor.session.subjectKind === 'learner_profile'
    )
  }

  /** A prova do perfil pode vencer enquanto o banco confirma a auditoria. Antes de
   * gravar, uma única reconferência completa pelo mesmo provider (que fixa a identidade).
   * Não renovar decisões, repetir o salvamento ou tentar de novo após um commit incerto. */
  private async authorizeProgress(
    request: LearningExecutionRequest,
    lessonId: string,
    action: 'continue' | 'execute',
  ) {
    const check = () => this.writable(request, lessonId, action)
    if (!this.canRecheckProgress(request)) return check()
    const start = this.deps.clock().getTime()
    try {
      return await check()
    } catch (error) {
      if (!(error instanceof LearningIdentityUnavailableError)) throw error
      const elapsed = this.deps.clock().getTime() - start
      // Janela de autoridade de 2 s. Evitar amplificar falhas imediatas ou uma indisponibilidade longa.
      if (!(elapsed >= 2_000 && elapsed < 5_000)) throw error
      return check()
    }
  }

  private async recheckConfirmedWrite(
    request: LearningExecutionRequest,
    lessonId: string,
    action: 'continue' | 'execute',
    original: LearningStorageContext,
    error: LearningProgressConfirmationExpiredError | LearningNavigationConfirmationExpiredError,
  ) {
    if (
      original.kind !== 'learner_profile' ||
      !('actor' in original.scope) ||
      !this.canRecheckProgress(request)
    )
      throw error
    const fresh = await this.writable(request, lessonId, action)
    const context = fresh.context
    if (
      fresh.privileged ||
      context.kind !== 'learner_profile' ||
      !('actor' in context.scope) ||
      canonicalJson(original.scope.actor) !== canonicalJson(context.scope.actor) ||
      canonicalJson(original.scope.identity) !== canonicalJson(context.scope.identity) ||
      original.scope.authorizationVersion !== context.scope.authorizationVersion ||
      original.scope.verifiedActor.familyId !== context.scope.verifiedActor.familyId
    )
      throw error
    return fresh
  }

  async save(
    request: LearningExecutionRequest,
    lessonId: string,
    blockId: string,
    command: LearningProgressInput,
  ) {
    const captured = structuredClone(command)
    const scope = await this.authorizeProgress(request, lessonId, 'execute')
    if (scope.privileged)
      throw new ForbiddenError('A prévia da equipe não grava progresso do aluno.')
    try {
      const result = await this.deps.activities.save(scope.context, scope.lesson, blockId, captured)
      scope.assertCurrent()
      return result
    } catch (error) {
      // Não repetir a gravação. Se o COMMIT foi confirmado, só uma nova leitura
      // autorizada pode dizer se aquela mesma edição continua disponível.
      if (!(error instanceof LearningProgressConfirmationExpiredError)) throw error
      const fresh = await this.recheckConfirmedWrite(
        request,
        lessonId,
        'execute',
        scope.context,
        error,
      )
      const context = fresh.context
      const { facts } = await this.deps.sections.assertBlockReadOnly(context, fresh.lesson, blockId)
      const saved = facts.learning.blocks.find((b) => b.blockId === blockId)
      if (
        !saved ||
        saved.revision !== captured.revision ||
        saved.updatedAt !== error.updatedAt ||
        saved.positionSeconds !== captured.positionSeconds ||
        saved.hintsUsed < captured.hintsUsed ||
        canonicalJson(saved.answers) !== canonicalJson(captured.answers)
      )
        throw error
      fresh.assertCurrent()
      return saved
    }
  }

  async attempt(
    request: LearningExecutionRequest,
    lessonId: string,
    blockId: string,
    command: Omit<LearningProgressInput, 'positionSeconds'> & { id: string },
  ) {
    const captured = structuredClone(command)
    const scope = await this.writable(request, lessonId, 'execute')
    if (scope.privileged)
      throw new ForbiddenError('A prévia da equipe não grava tentativa do aluno.')
    const result = await this.deps.activities.attempt(
      scope.context,
      scope.lesson,
      blockId,
      captured,
    )
    scope.assertCurrent()
    return result
  }
}
