import { ValidationError } from '@sistemazero/core/errors'
import {
  isSectionCompletion,
  SectionPythonProjectTestRequestSchema,
} from '@sistemazero/core/learning'
import { StudioProjectDocumentSchema } from '@sistemazero/core/studio/project-document'
import { StudioAuthoringRuntimeRequestSchema } from '@sistemazero/core/studio/runtime-authorization'
import { studioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'
import { Elysia, t } from 'elysia'
import type { LearningService } from '../../../application/learning/learning.service'
import type { LearningExecutionService } from '../../../application/learning/learning-execution.service'
import type {
  LearningGalleryExecution,
  LearningPintaDeliveryExecution,
} from '../../../application/learning/learning-gallery-execution'
import type { LearningImportService } from '../../../application/learning/learning-import.service'
import type { LessonInvestigationsService } from '../../../application/learning/lesson-learner-investigations.service'
import type { LessonLearnerNotesService } from '../../../application/learning/lesson-learner-notes.service'
import type { PintaLessonModelAuthoringService } from '../../../application/learning/pinta-lesson-model-authoring.service'
import type { ResolveLearnerExecutionService } from '../../../application/learning/resolve-learner-execution.service'
import type { LearningPreferencesService } from '../../../application/profile-preferences/learning-preferences.service'
import type { AuthorizeAuthoringRuntimeService } from '../../../application/studio/authorize-authoring-runtime.service'
import { captureAuthoringPythonObjectiveReferences } from '../../../application/studio/python-authoring-objective-references'
import { LessonLearnerNotesUnavailableError } from '../../../domain/learning/lesson-learner-note.errors'
import type { LessonDraftRepository } from '../../../domain/ports/lesson-draft-repository.port'
import {
  assertInternalCaller,
  isPrivilegedActor,
  requireAdmin,
  resolveAccountId,
  resolveCourseSession,
  resolveLearnerSubjectKind,
  resolveUserId,
} from '../auth'
import { IdParams } from '../dtos'
import type { LearnerSubjectFactory } from '../learner-subject'
import {
  LearningAttemptBody,
  LearningBlockParams,
  LearningHelpBody,
  LearningImportApplyBody,
  LearningImportPreviewBody,
  LearningLessonParams,
  LearningNavigationBody,
  LearningProgressBody,
  LessonInvestigationBody,
  LessonInvestigationParams,
  LessonLearnerDrawingBody,
  LessonLearnerNoteBody,
  ProjectChecksTestBody,
  SectionProjectBody,
  SectionProjectParams,
} from '../learning.dtos'
import {
  nativeLearningExecutionRequest,
  type SchoolLearningRequestFactory,
} from '../learning-execution-request'
import {
  DraftCommandSchema,
  DraftPublishSchema,
  DraftRestoreSchema,
  DraftUndoRestoreSchema,
  draftCommand,
} from '../lesson-draft.dtos'
import { galleryDeliveryRoutes } from './gallery-delivery.routes'
import { learningPreferencesRoutes } from './learning-preferences.routes'
import { pintaLessonDeliveryRoutes } from './pinta-lesson-delivery.routes'

export interface LearningRoutesDeps {
  learning: LearningService
  execution: Pick<
    LearningExecutionService,
    | 'navigate'
    | 'save'
    | 'attempt'
    | 'checkAction'
    | 'help'
    | 'projectCheck'
    | 'warmProject'
    | 'pintaModel'
  >
  gallery: LearningGalleryExecution
  pintaDelivery: LearningPintaDeliveryExecution
  preferences: LearningPreferencesService
  learner: Pick<ResolveLearnerExecutionService, 'resolve'>
  clock: () => Date
  /** Sujeito de cada requisição de aula, atestado pelo Auth (etapa 2 da A1+A2). */
  learnerSubject: LearnerSubjectFactory
  schoolLearningRequest?: SchoolLearningRequestFactory
  imports: LearningImportService
  drafts: LessonDraftRepository
  pintaModels: PintaLessonModelAuthoringService
  authorizeStudioRuntime: AuthorizeAuthoringRuntimeService
  internalToken?: string
  requireAdminEnabled: boolean
  /** O que a criança conta na aula (11/12/2026); sem o serviço, as rotas respondem 503. */
  notes?: Pick<LessonLearnerNotesService, 'list' | 'write' | 'drawing' | 'saveDrawing'>
  /** O diário de testes do Inventor (11/12/2026); sem o serviço, as rotas respondem 503. */
  investigations?: Pick<LessonInvestigationsService, 'list' | 'write' | 'recent'>
}
const actor = (headers: Record<string, string | undefined>) => ({
  userId: resolveUserId(headers),
  accountId: resolveAccountId(headers),
  subjectKind: resolveLearnerSubjectKind(headers),
  // Jornada única (J4c): o app e o vínculo de equipe decidem onde o curso vale.
  session: resolveCourseSession(headers),
  privileged:
    isPrivilegedActor(headers) &&
    headers['x-consumer-id'] === 'admin-bff' &&
    !headers['x-auth-kids-context'],
  contentPreview:
    headers['x-consumer-id'] === 'admin-bff' && !headers['x-auth-kids-context'] ? true : undefined,
  regularSessionId: headers['x-auth-regular-session-id'],
})

export function learningRoutes(deps: LearningRoutesDeps) {
  const executionRequest = (headers: Record<string, string | undefined>) =>
    nativeLearningExecutionRequest(headers, deps.learnerSubject, deps.schoolLearningRequest)
  return (
    new Elysia({ name: 'learning', prefix: '/members' })
      .use(galleryDeliveryRoutes(deps))
      .use(pintaLessonDeliveryRoutes(deps))
      .use(learningPreferencesRoutes(deps))
      .onTransform(({ headers }) =>
        assertInternalCaller(headers['x-internal-token'], deps.internalToken),
      )
      .post(
        '/lessons/:lessonId/sections/:sectionId/action-check',
        ({ headers, params, body }) =>
          deps.execution.checkAction(
            executionRequest(headers),
            params.lessonId,
            params.sectionId,
            body,
          ),
        {
          params: SectionProjectParams,
          body: t.Object(
            {
              revision: t.String({ format: 'uuid' }),
              operationId: t.String({ format: 'uuid' }),
            },
            { additionalProperties: false },
          ),
        },
      )
      .put(
        '/lessons/:lessonId/navigation',
        ({ headers, params, body }) =>
          deps.execution.navigate(
            executionRequest(headers),
            params.lessonId,
            body.sectionId,
            body.opening,
          ),
        { params: LearningLessonParams, body: LearningNavigationBody },
      )
      // O que a criança escreve ou fala na aula (a reflexão, a previsão e o "aprendi"), na conta.
      .get(
        '/lessons/:lessonId/learner-notes',
        ({ headers, params, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.notes) throw new LessonLearnerNotesUnavailableError()
          return deps.notes.list(executionRequest(headers), params.lessonId)
        },
        { params: LearningLessonParams },
      )
      .put(
        '/lessons/:lessonId/learner-notes',
        ({ headers, params, body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.notes) throw new LessonLearnerNotesUnavailableError()
          return deps.notes.write(executionRequest(headers), params.lessonId, body)
        },
        { params: LearningLessonParams, body: LessonLearnerNoteBody },
      )
      // O desenho como resposta (Explorador, 11/12/2026): o BFF guarda o arquivo e grava a chave.
      .get(
        '/lessons/:lessonId/learner-drawing',
        ({ headers, params, query, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.notes) throw new LessonLearnerNotesUnavailableError()
          return deps.notes.drawing(executionRequest(headers), params.lessonId, query.kind)
        },
        {
          params: LearningLessonParams,
          query: t.Object({ kind: t.Literal('reflexao') }, { additionalProperties: false }),
        },
      )
      .put(
        '/lessons/:lessonId/learner-drawing',
        ({ headers, params, body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.notes) throw new LessonLearnerNotesUnavailableError()
          return deps.notes.saveDrawing(executionRequest(headers), params.lessonId, body)
        },
        { params: LearningLessonParams, body: LessonLearnerDrawingBody },
      )
      // O diário de testes do Inventor (11/12/2026): os testes da aula, um teste pelo id da tela e
      // os recentes do perfil todo (Início e Meu espaço).
      .get(
        '/lessons/:lessonId/investigations',
        ({ headers, params, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.investigations) throw new LessonLearnerNotesUnavailableError()
          return deps.investigations.list(executionRequest(headers), params.lessonId)
        },
        { params: LearningLessonParams },
      )
      .put(
        '/lessons/:lessonId/investigations/:investigationId',
        ({ headers, params, body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.investigations) throw new LessonLearnerNotesUnavailableError()
          return deps.investigations.write(
            executionRequest(headers),
            params.lessonId,
            params.investigationId,
            body,
          )
        },
        { params: LessonInvestigationParams, body: LessonInvestigationBody },
      )
      .get(
        '/learner-investigations/recent',
        ({ headers, request, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (new URL(request.url).searchParams.size > 0)
            throw new ValidationError('A leitura do diário não aceita filtros.')
          if (!deps.investigations) throw new LessonLearnerNotesUnavailableError()
          return deps.investigations.recent(executionRequest(headers))
        },
        { query: t.Object({}, { additionalProperties: false }) },
      )
      .post(
        '/lessons/:lessonId/section-help',
        ({ headers, params, body }) =>
          deps.execution.help(
            executionRequest(headers),
            params.lessonId,
            body.sectionId,
            body.body,
            {
              requestId: body.requestId,
              spoken: body.spoken,
              videoSecond: body.videoSecond,
            },
          ),
        { params: LearningLessonParams, body: LearningHelpBody },
      )
      .put(
        '/lessons/:lessonId/blocks/:blockId/learning-progress',
        ({ headers, params, body }) =>
          deps.execution.save(executionRequest(headers), params.lessonId, params.blockId, body),
        { params: LearningBlockParams, body: LearningProgressBody },
      )
      .post(
        '/lessons/:lessonId/blocks/:blockId/learning-attempts',
        ({ headers, params, body }) =>
          deps.execution.attempt(executionRequest(headers), params.lessonId, params.blockId, body),
        { params: LearningBlockParams, body: LearningAttemptBody },
      )
      .post(
        '/lessons/:lessonId/sections/:sectionId/project-check',
        ({ headers, params, body, request }) =>
          deps.execution.projectCheck(
            executionRequest(headers),
            params.lessonId,
            params.sectionId,
            body.revision,
            body.project,
            { signal: request.signal, liveContext: body.liveContext },
          ),
        { params: SectionProjectParams, body: SectionProjectBody },
      )
      .post(
        '/lessons/:lessonId/sections/:sectionId/project-check/warm',
        async ({ headers, params, body, request, set }) => {
          const result = await deps.execution.warmProject(
            executionRequest(headers),
            params.lessonId,
            params.sectionId,
            body.revision,
            request.signal,
          )
          set.status = 202
          set.headers['cache-control'] = 'private, no-store'
          return result
        },
        {
          params: SectionProjectParams,
          body: t.Object({ revision: t.String({ format: 'uuid' }) }),
        },
      )
      .get(
        '/lessons/:lessonId/blocks/:blockId/pinta-model',
        ({ headers, params, request, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          return deps.execution.pintaModel(
            executionRequest(headers),
            params.lessonId,
            params.blockId,
            request.signal,
          )
        },
        { params: LearningBlockParams },
      )
      .group('/admin', (app) =>
        app
          .onBeforeHandle(({ headers }) => requireAdmin(headers, deps.requireAdminEnabled))
          .post(
            '/python-project-checks/test',
            async ({ headers, body, request, set }) => {
              set.headers['cache-control'] = 'private, no-store'
              const currentActor = {
                ...actor(headers),
                readOnly: Boolean(headers['x-auth-impersonator-id']?.trim()),
              }
              const context = structuredClone(body.context)
              if (context.blockId === null)
                throw new ValidationError('Salve a parte e seu espaço de Estúdio antes de testar.')
              const subject = studioRuntimeSubject(StudioProjectDocumentSchema.parse(body.project))
              const references = await captureAuthoringPythonObjectiveReferences({
                userId: currentActor.userId,
                accountId: currentActor.accountId,
                reader: deps.drafts,
                scope: {
                  lessonId: context.lessonId,
                  blockId: context.blockId,
                  sectionId: body.sectionId,
                  draftRevision: context.draftRevision,
                },
                signal: request.signal,
                async assertContext(signal) {
                  signal.throwIfAborted()
                  await deps.authorizeStudioRuntime.authorizeContext(currentActor, {
                    context,
                    subject,
                    operation: 'execute',
                  })
                  signal.throwIfAborted()
                },
              })
              return deps.learning.sections.testPythonObjectives({
                ...body,
                references,
                userId: currentActor.userId,
                accountId: currentActor.accountId,
                signal: request.signal,
                async authorize(signal, subject) {
                  signal.throwIfAborted()
                  const result = await deps.authorizeStudioRuntime.authorizeContext(currentActor, {
                    context,
                    subject,
                    operation: 'execute',
                  })
                  signal.throwIfAborted()
                  return result.curation
                },
              })
            },
            { body: SectionPythonProjectTestRequestSchema },
          )
          .post(
            '/studio/authoring-runtime',
            ({ headers, body, set }) => {
              set.headers['cache-control'] = 'private, no-store'
              return deps.authorizeStudioRuntime.execute(
                { ...actor(headers), readOnly: Boolean(headers['x-auth-impersonator-id']?.trim()) },
                body,
              )
            },
            { body: StudioAuthoringRuntimeRequestSchema },
          )
          .get('/lessons/:id/draft', ({ params }) => deps.drafts.read(params.id), {
            params: IdParams,
          })
          .patch(
            '/lessons/:id/draft',
            async ({ params, headers, body, request, set }) => {
              set.headers['cache-control'] = 'private, no-store'
              const command = draftCommand(body)
              try {
                const draft =
                  command.change.type === 'pinta-model'
                    ? await deps.pintaModels.change(
                        params.id,
                        resolveUserId(headers),
                        { ...command, change: command.change },
                        body.modelSourceURL ?? '',
                        request.signal,
                      )
                    : await deps.drafts.change(params.id, resolveUserId(headers), command)
                return { revision: draft.revision, updatedAt: draft.updatedAt }
              } catch (error) {
                if (!request.signal.aborted) throw error
                set.status = 499
                return {
                  error: {
                    code: 'REQUEST_ABORTED',
                    message: 'A edição foi cancelada e o rascunho foi mantido.',
                  },
                }
              }
            },
            { params: IdParams, body: DraftCommandSchema },
          )
          .post(
            '/lessons/:id/draft/validate',
            ({ params, body }) =>
              deps.drafts.validate(params.id, body.expectedRevision, body.readyVideoIds),
            { params: IdParams, body: DraftPublishSchema },
          )
          .post(
            '/lessons/:id/draft/publish',
            ({ params, headers, body }) =>
              deps.drafts.publish(
                params.id,
                resolveUserId(headers),
                body.expectedRevision,
                body.operationId,
                body.readyVideoIds,
              ),
            { params: IdParams, body: DraftPublishSchema },
          )
          // "Trazer a versão publicada de volta para o rascunho." O rascunho e o publicado são
          // documentos separados: apagar um bloco no percurso não toca a aula no ar, e era só a
          // volta que faltava. ⚠️ O GET tem entrada PRÓPRIA no gateway (o matcher exige o número
          // exato de segmentos); os dois POST caem no `:action` que publish/unpublish já usam.
          .get(
            '/lessons/:id/draft/published',
            ({ params }) => deps.drafts.readPublished(params.id),
            {
              params: IdParams,
            },
          )
          .post(
            '/lessons/:id/draft/restore-published',
            ({ params, headers, body }) =>
              deps.drafts.restorePublished(
                params.id,
                resolveUserId(headers),
                body.expectedRevision,
                body.operationId,
                body.ids ?? 'all',
              ),
            { params: IdParams, body: DraftRestoreSchema },
          )
          .post(
            '/lessons/:id/draft/undo-restore',
            ({ params, headers, body }) =>
              deps.drafts.undoRestore(
                params.id,
                resolveUserId(headers),
                body.expectedRevision,
                body.operationId,
              ),
            { params: IdParams, body: DraftUndoRestoreSchema },
          )
          .post(
            '/lessons/:id/draft/unpublish',
            ({ params, headers, body }) =>
              deps.drafts.unpublish(
                params.id,
                resolveUserId(headers),
                body.expectedRevision,
                body.operationId,
              ),
            { params: IdParams, body: DraftPublishSchema },
          )
          .get('/lessons/:id/structure', ({ params }) => deps.learning.adminStructure(params.id), {
            params: IdParams,
          })
          .post(
            '/project-checks/test',
            ({ headers, body }) => {
              // A regra passa pelo validador do core antes de ir ao executor.
              const completion = {
                version: 1 as const,
                blockIds: [],
                projectChecks: body.checks.map((check) => ({ ...check, label: '' })),
              }
              if (!isSectionCompletion(completion))
                throw new ValidationError('Os objetivos têm valores inválidos.')
              return deps.learning.sections.testObjectives({
                checks: completion.projectChecks ?? [],
                project: body.project,
                ...(body.initialProject === undefined
                  ? {}
                  : { initialProject: body.initialProject }),
                ...(body.referenceProjects === undefined
                  ? {}
                  : { referenceProjects: body.referenceProjects }),
                requester: `admin-${resolveUserId(headers)}`,
              })
            },
            { body: ProjectChecksTestBody },
          )
          .post(
            '/lessons/:id/import-preview',
            async ({ params, body }) => {
              const { document: _document, ...preview } = await deps.imports.preview(
                params.id,
                body.document,
                body.mode,
              )
              return preview
            },
            { params: IdParams, body: LearningImportPreviewBody },
          )
          .post(
            '/lessons/:id/import-learning',
            ({ params, headers, body }) =>
              deps.imports.apply(
                params.id,
                body.document,
                body.expectedFingerprint,
                resolveUserId(headers),
                body.operationId,
                body.mode,
              ),
            { params: IdParams, body: LearningImportApplyBody },
          ),
      )
  )
}
