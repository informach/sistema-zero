import {
  ACTIVITY_AUTHORING_CURSOR_MAX_CHARS,
  ACTIVITY_MATERIAL_CONFIRM_CONSUMER,
  ActivityLibraryCommercialQuerySchema,
  ActivityLibraryCommercialSearchSchema,
  ChangeActivityLibraryStateCommandSchema,
  CreateActivityDraftCommandSchema,
  CreateActivityLibraryCommandSchema,
  PreviewActivityDraftCommandSchema,
  PublishActivityDraftCommandSchema,
  PublishedActivityLibraryQuerySchema,
  RecordEditorialReviewCommandSchema,
  ReserveActivityMaterialCommandSchema,
  SaveActivityDraftCommandSchema,
  UpdateActivityLibraryCommandSchema,
  WithdrawActivityRevisionCommandSchema,
} from '@sistemazero/core/activity-library'
import { ValidationError } from '@sistemazero/core/errors'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema, TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import { Elysia, t } from 'elysia'
import type { ActivityAuthoringService } from '../../../application/activity-library/activity-authoring.service'
import { ConfirmActivityMaterialCommandSchema } from '../../../application/activity-library/activity-authoring.service'
import type {
  ActivityLibraryAdminService,
  ActivityLibraryDirectoryService,
} from '../../../application/activity-library/activity-library-admin.service'
import { assertInternalCaller } from '../auth'

type Headers = Record<string, string | undefined>

/** Rascunho inteiro (até 24 variantes × 64 etapas): mesmo valor na rota do Gateway. */
export const ACTIVITY_DRAFT_BODY_BYTES = 1_048_576
export const ACTIVITY_DRAFT_SAVE_PATH = /^\/members\/admin\/activity-drafts\/[^/]+$/
/** Revisão com até 960 observações de critério. */
export const ACTIVITY_REVIEW_BODY_BYTES = 1_048_576
export const ACTIVITY_REVIEW_PATH = /^\/members\/admin\/activity-previews\/[^/]+\/reviews$/

const SESSION_HEADERS_OUT_OF_SCOPE = [
  'x-auth-impersonator-id',
  'x-auth-impersonation-mode',
  'x-auth-kids-context',
  'x-auth-kids-session-id',
  'x-auth-desktop-device-id',
  'x-auth-account-id',
] as const

/**
 * Sessão própria regular da equipe: suporte, perfil infantil, aparelho e conta delegada nunca
 * escrevem nem leem a autoria. Leitura: equipe; escrita e revisão: administração.
 */
export function activityLibraryActor(headers: Headers, access: 'read' | 'write'): string {
  if (SESSION_HEADERS_OUT_OF_SCOPE.some((key) => headers[key] !== undefined))
    throw new ForbiddenError('Use uma sessão própria regular da equipe.')
  const role = headers['x-auth-user-role']
  const roles: readonly string[] = access === 'write' ? TEAM_ADMIN_ROLES : TEAM_ROLES
  if (!role || headers['x-auth-user-status'] !== 'active' || !roles.includes(role))
    throw new ForbiddenError(
      access === 'write'
        ? 'Só a administração escreve, revisa e publica atividades.'
        : 'Só a equipe lê a autoria das bibliotecas.',
    )
  const user = IdentityUuidSchema.safeParse(headers['x-auth-user-id'])
  if (!user.success) throw new UnauthorizedError('Entre novamente com a sua conta da equipe.')
  return user.data
}

function sameId(path: string, body: string) {
  if (path.toLowerCase() !== body.toLowerCase())
    throw new ValidationError('O identificador do caminho não confere com o do pedido.')
}

const Uuid = t.String({ format: 'uuid' })
const LibraryParams = t.Object({ libraryId: Uuid })
const DraftParams = t.Object({ draftId: Uuid })
const PreviewParams = t.Object({ previewId: Uuid })
const ActivityParams = t.Object({ activityId: Uuid })
const RevisionParams = t.Object({ revisionId: Uuid })
// Keep the opaque JSON cursor a string; Elysia's Standard Schema coercion would decode it early.
// The application validates the bounded numeric query and exact cursor with the Core schema.
const AuthoringPageQuery = t.Object(
  {
    limit: t.Optional(t.String({ maxLength: 3 })),
    after: t.Optional(t.String({ minLength: 1, maxLength: ACTIVITY_AUTHORING_CURSOR_MAX_CHARS })),
  },
  { additionalProperties: false },
)

/**
 * Autoria das bibliotecas de atividades (P1-10), pela borda com JWT da equipe e o token interno
 * injetado. Leituras e escritas devolvem `private, no-store`.
 */
export function activityLibraryAdminRoutes(deps: {
  libraries: ActivityLibraryAdminService
  authoring: ActivityAuthoringService
  internalToken: string | undefined
}) {
  const read = (headers: Headers) => activityLibraryActor(headers, 'read')
  const write = (headers: Headers) => activityLibraryActor(headers, 'write')
  const { libraries, authoring } = deps
  return new Elysia({ prefix: '/members/admin' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .onBeforeHandle(({ headers }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .get(
      '/activity-libraries',
      ({ headers, request }) => {
        read(headers)
        return libraries.list(Object.fromEntries(new URL(request.url).searchParams))
      },
      { query: AuthoringPageQuery },
    )
    .post('/activity-libraries', ({ headers, body }) => libraries.create(write(headers), body), {
      body: CreateActivityLibraryCommandSchema,
    })
    .get(
      '/activity-libraries/:libraryId',
      ({ headers, params }) => {
        read(headers)
        return libraries.get(params.libraryId)
      },
      { params: LibraryParams },
    )
    .patch(
      '/activity-libraries/:libraryId',
      ({ headers, params, body }) => {
        const actor = write(headers)
        sameId(params.libraryId, body.libraryId)
        return libraries.update(actor, body)
      },
      { params: LibraryParams, body: UpdateActivityLibraryCommandSchema },
    )
    .post(
      '/activity-libraries/:libraryId/state',
      ({ headers, params, body }) => {
        const actor = write(headers)
        sameId(params.libraryId, body.libraryId)
        return libraries.changeState(actor, body)
      },
      { params: LibraryParams, body: ChangeActivityLibraryStateCommandSchema },
    )
    .get(
      '/activity-libraries/:libraryId/activities',
      ({ headers, params, request }) => {
        read(headers)
        return authoring.listActivities(
          params.libraryId,
          Object.fromEntries(new URL(request.url).searchParams),
        )
      },
      { params: LibraryParams, query: AuthoringPageQuery },
    )
    .get(
      '/activity-libraries/:libraryId/activities/:activityId',
      ({ headers, params }) => {
        read(headers)
        return authoring.getActivitySummary(params.libraryId, params.activityId)
      },
      { params: t.Object({ libraryId: Uuid, activityId: Uuid }) },
    )
    .get(
      '/activity-materials',
      ({ headers, request }) => {
        read(headers)
        return authoring.listMaterials(Object.fromEntries(new URL(request.url).searchParams))
      },
      { query: AuthoringPageQuery },
    )
    .post(
      '/activity-materials/reserve',
      ({ headers, body }) => authoring.reserveMaterial(write(headers), body),
      { body: ReserveActivityMaterialCommandSchema },
    )
    .post('/activity-drafts', ({ headers, body }) => authoring.createDraft(write(headers), body), {
      body: CreateActivityDraftCommandSchema,
    })
    .get(
      '/activity-drafts/:draftId',
      ({ headers, params }) => {
        read(headers)
        return authoring.getDraft(params.draftId)
      },
      { params: DraftParams },
    )
    .put(
      '/activity-drafts/:draftId',
      ({ headers, params, body }) => {
        const actor = write(headers)
        sameId(params.draftId, body.draftId)
        return authoring.saveDraft(actor, body)
      },
      { params: DraftParams, body: SaveActivityDraftCommandSchema },
    )
    .get(
      '/activity-drafts/:draftId/previews',
      ({ headers, params }) => {
        read(headers)
        return authoring.listPreviews(params.draftId)
      },
      { params: DraftParams },
    )
    .post(
      '/activity-drafts/:draftId/previews',
      ({ headers, params, body }) => {
        const actor = write(headers)
        sameId(params.draftId, body.draftId)
        return authoring.preview(actor, body)
      },
      { params: DraftParams, body: PreviewActivityDraftCommandSchema },
    )
    .post(
      '/activity-drafts/:draftId/publish',
      ({ headers, params, body }) => {
        const actor = write(headers)
        sameId(params.draftId, body.draftId)
        return authoring.publish(actor, body)
      },
      { params: DraftParams, body: PublishActivityDraftCommandSchema },
    )
    .get(
      '/activity-previews/:previewId',
      ({ headers, params }) => {
        read(headers)
        return authoring.getPreview(params.previewId)
      },
      { params: PreviewParams },
    )
    .get(
      '/activity-previews/:previewId/reviews',
      ({ headers, params }) => {
        read(headers)
        return authoring.listReviews(params.previewId)
      },
      { params: PreviewParams },
    )
    .post(
      '/activity-previews/:previewId/reviews',
      ({ headers, params, body }) => {
        const actor = write(headers)
        sameId(params.previewId, body.previewId)
        return authoring.recordReview(actor, body)
      },
      { params: PreviewParams, body: RecordEditorialReviewCommandSchema },
    )
    .get(
      '/library-activities/:activityId/revisions',
      ({ headers, params }) => {
        read(headers)
        return authoring.listRevisions(params.activityId)
      },
      { params: ActivityParams },
    )
    .post(
      '/activity-revisions/:revisionId/withdraw',
      ({ headers, params, body }) => {
        const actor = write(headers)
        sameId(params.revisionId, body.revisionId)
        return authoring.withdraw(actor, body)
      },
      { params: RevisionParams, body: WithdrawActivityRevisionCommandSchema },
    )
}

function assertServiceContext(
  headers: Headers,
  consumer: typeof ACTIVITY_MATERIAL_CONFIRM_CONSUMER | 'funnel' | 'catalog',
  internalToken: string | undefined,
) {
  if (!internalToken) throw new UnauthorizedError('Rota interna não configurada.')
  assertInternalCaller(headers['x-internal-token'], internalToken)
  if (headers['x-consumer-id'] !== consumer)
    throw new UnauthorizedError('Consumidor interno não autorizado.')
}

/**
 * Rotas S2S por credencial de serviço:
 * - `admin-bff`: o BFF do Admin confirma o material depois de reler o objeto e conferir o SHA-256
 *   (o navegador nunca confirma arquivo). O ator vem do corpo só para auditoria do BFF; a
 *   confirmação em si não concede autoria.
 * - `funnel`: a venda pergunta o id da biblioteca publicada pelo slug.
 * - `catalog`: diretório comercial selecionado na rede privada, sem rota JWT ou exposição no Gateway.
 */
export function activityLibraryInternalRoutes(deps: {
  authoring: ActivityAuthoringService
  directory: ActivityLibraryDirectoryService
  internalToken: string | undefined
}) {
  return new Elysia({ prefix: '/members/internal/activity-libraries' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .post(
      '/materials/confirm',
      ({ headers, body }) => {
        assertServiceContext(headers, ACTIVITY_MATERIAL_CONFIRM_CONSUMER, deps.internalToken)
        return deps.authoring.confirmMaterial(body)
      },
      { body: ConfirmActivityMaterialCommandSchema },
    )
    .post(
      '/published',
      ({ headers, body }) => {
        assertServiceContext(headers, 'funnel', deps.internalToken)
        return deps.directory.published(body)
      },
      { body: PublishedActivityLibraryQuerySchema },
    )
    .post(
      '/commercial-directory',
      ({ headers, body }) => {
        assertServiceContext(headers, 'catalog', deps.internalToken)
        if (
          headers['x-auth-user-id'] ||
          headers['x-auth-account-id'] ||
          headers['x-auth-impersonator-id']
        )
          throw new UnauthorizedError('Use a consulta interna do catálogo.')
        return deps.directory.commercial(body)
      },
      { body: ActivityLibraryCommercialQuerySchema },
    )
    .post(
      '/commercial-search',
      ({ headers, body }) => {
        assertServiceContext(headers, 'catalog', deps.internalToken)
        if (
          headers['x-auth-user-id'] ||
          headers['x-auth-account-id'] ||
          headers['x-auth-impersonator-id']
        )
          throw new UnauthorizedError('Use a consulta interna do catálogo.')
        return deps.directory.search(body)
      },
      { body: ActivityLibraryCommercialSearchSchema },
    )
}
