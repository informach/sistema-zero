import { ValidationError } from '@sistemazero/core/errors'
import {
  isSectionCompletion,
  SectionPythonProjectTestRequestSchema,
} from '@sistemazero/core/learning'
import { PALETTES, readPalette } from '@sistemazero/core/palette'
import { StudioProjectDocumentSchema } from '@sistemazero/core/studio/project-document'
import { StudioAuthoringRuntimeRequestSchema } from '@sistemazero/core/studio/runtime-authorization'
import { studioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'
import { Elysia, t } from 'elysia'
import type { GalleryDeliveryService } from '../../../application/learning/gallery-delivery.service'
import type { LearningService } from '../../../application/learning/learning.service'
import type { LearningImportService } from '../../../application/learning/learning-import.service'
import type { PintaLessonDeliveryService } from '../../../application/learning/pinta-lesson-delivery.service'
import type { PintaLessonModelAuthoringService } from '../../../application/learning/pinta-lesson-model-authoring.service'
import type { PintaLessonModelReadService } from '../../../application/learning/pinta-lesson-model-read.service'
import type { ProfilePreferencesService } from '../../../application/profile-preferences/profile-preferences.service'
import type { AuthorizeAuthoringRuntimeService } from '../../../application/studio/authorize-authoring-runtime.service'
import { captureAuthoringPythonObjectiveReferences } from '../../../application/studio/python-authoring-objective-references'
import type { LessonDraftRepository } from '../../../domain/ports/lesson-draft-repository.port'
import {
  assertInternalCaller,
  isPrivilegedActor,
  requireAdmin,
  resolveAccountId,
  resolveUserId,
} from '../auth'
import { IdParams } from '../dtos'
import {
  LearningAttemptBody,
  LearningBlockParams,
  LearningHelpBody,
  LearningImportApplyBody,
  LearningImportPreviewBody,
  LearningLessonParams,
  LearningNavigationBody,
  LearningProgressBody,
  LearningReportQuery,
  ProjectChecksTestBody,
  SectionProjectBody,
  SectionProjectParams,
} from '../learning.dtos'
import {
  DraftCommandSchema,
  DraftPublishSchema,
  DraftRestoreSchema,
  DraftUndoRestoreSchema,
  draftCommand,
} from '../lesson-draft.dtos'
import { galleryDeliveryRoutes } from './gallery-delivery.routes'
import { pintaLessonDeliveryRoutes } from './pinta-lesson-delivery.routes'

export interface LearningRoutesDeps {
  learning: LearningService
  gallery: GalleryDeliveryService
  pintaDelivery: PintaLessonDeliveryService
  preferences: ProfilePreferencesService
  imports: LearningImportService
  drafts: LessonDraftRepository
  pintaModels: PintaLessonModelAuthoringService
  pintaModelReader: PintaLessonModelReadService
  authorizeStudioRuntime: AuthorizeAuthoringRuntimeService
  internalToken?: string
  requireAdminEnabled: boolean
}
const actor = (headers: Record<string, string | undefined>) => ({
  userId: resolveUserId(headers),
  accountId: resolveAccountId(headers),
  privileged: isPrivilegedActor(headers),
})

export function learningRoutes(deps: LearningRoutesDeps) {
  return (
    new Elysia({ name: 'learning', prefix: '/members' })
      .use(galleryDeliveryRoutes(deps))
      .use(pintaLessonDeliveryRoutes(deps))
      .onTransform(({ headers }) =>
        assertInternalCaller(headers['x-internal-token'], deps.internalToken),
      )
      // A rota VIVA. O vocabulário é derivado de `PALETTES`, nunca reescrito aqui: cor nova entra
      // no core e esta borda a aceita sozinha. `null` = voltar para "nunca escolhi".
      .get('/preferences', ({ headers }) => deps.preferences.read(resolveUserId(headers)))
      .put(
        '/preferences',
        ({ headers, body }) => deps.preferences.save(actor(headers), readPalette(body.palette)),
        {
          body: t.Object({
            palette: t.Union([...PALETTES.map((id) => t.Literal(id)), t.Null()]),
          }),
        },
      )
      .post(
        '/lessons/:lessonId/sections/:sectionId/action-check',
        ({ headers, params, body }) =>
          deps.learning.checkAction(
            actor(headers),
            params.lessonId,
            params.sectionId,
            body.revision,
          ),
        {
          params: SectionProjectParams,
          body: t.Object({ revision: t.String({ format: 'uuid' }) }),
        },
      )
      .put(
        '/lessons/:lessonId/navigation',
        ({ headers, params, body }) =>
          deps.learning.navigation(actor(headers), params.lessonId, body.sectionId, body.opening),
        { params: LearningLessonParams, body: LearningNavigationBody },
      )
      .post(
        '/lessons/:lessonId/section-help',
        ({ headers, params, body }) =>
          deps.learning.help(actor(headers), params.lessonId, body.sectionId, body.body, {
            requestId: body.requestId,
            spoken: body.spoken,
          }),
        { params: LearningLessonParams, body: LearningHelpBody },
      )
      .put(
        '/lessons/:lessonId/blocks/:blockId/learning-progress',
        ({ headers, params, body }) =>
          deps.learning.save(actor(headers), params.lessonId, params.blockId, body),
        { params: LearningBlockParams, body: LearningProgressBody },
      )
      .post(
        '/lessons/:lessonId/blocks/:blockId/learning-attempts',
        ({ headers, params, body }) =>
          deps.learning.attempt(actor(headers), params.lessonId, params.blockId, body),
        { params: LearningBlockParams, body: LearningAttemptBody },
      )
      .post(
        '/lessons/:lessonId/sections/:sectionId/project-check',
        ({ headers, params, body, request }) =>
          deps.learning.checkProject(
            actor(headers),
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
          const result = await deps.learning.warmProjectCheck(
            actor(headers),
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
          return deps.pintaModelReader.read(
            actor(headers),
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
            { params: IdParams },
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
          )
          .get(
            '/lessons/:id/learning-evidence',
            ({ params, query }) => deps.learning.evidencePage(query, params.id, query.beforeId),
            {
              params: IdParams,
              query: t.Object({
                ...LearningReportQuery.properties,
                beforeId: t.Optional(t.String({ format: 'uuid' })),
              }),
            },
          )
          .get(
            '/lessons/:id/learning-evidence/:evidenceId',
            ({ params, query }) => deps.learning.evidence(query, params.id, params.evidenceId),
            {
              params: t.Object({
                id: t.String({ format: 'uuid' }),
                evidenceId: t.String({ format: 'uuid' }),
              }),
              query: LearningReportQuery,
            },
          )
          .get(
            '/lessons/:id/learning-report',
            ({ params, query }) => deps.learning.report(query, params.id),
            { params: IdParams, query: LearningReportQuery },
          ),
      )
  )
}
