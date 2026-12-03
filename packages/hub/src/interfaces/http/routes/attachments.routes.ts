import { Elysia } from 'elysia'
import type { ResolveHubGeneralActorService } from '../../../application/access/resolve-general-actor.service'
import type { AttachmentService } from '../../../application/attachments/attachment.service'
import { assertInternalCaller, requireAdmin, resolveActor } from '../auth'
import { IdParams, RegisterAttachmentBody } from '../dtos'

export interface AttachmentsRoutesDeps {
  actors: ResolveHubGeneralActorService
  attachments: AttachmentService
  requireAdminEnabled: boolean
  internalToken?: string
}

/**
 * Anexos do aluno. O arquivo NÃO passa por aqui (upload/download direto
 * browser↔R2, mintado pelo BFF): `POST /hub/attachments` registra o metadado
 * (`pending_upload`) e `GET /hub/attachments/:id/resolve` autoriza e devolve o
 * `storageRef` ao BFF para o presigned GET. JWT + conta ativa vêm do gateway.
 */
export function attachmentsRoutes(deps: AttachmentsRoutesDeps) {
  return new Elysia()
    .onBeforeHandle(async ({ headers }) =>
      assertInternalCaller(headers['x-internal-token'], deps.internalToken),
    )
    .post(
      '/hub/attachments',
      async ({ headers, body, set }) => {
        set.status = 201
        return deps.attachments.register(await deps.actors.resolve(resolveActor(headers)), body)
      },
      { body: RegisterAttachmentBody },
    )
    .get(
      '/hub/attachments/:id/resolve',
      async ({ headers, params }) =>
        deps.attachments.resolve(await deps.actors.resolve(resolveActor(headers)), params.id),
      { params: IdParams },
    )
    .get(
      '/hub/admin/attachments/:id/resolve',
      async ({ headers, params }) => {
        requireAdmin(headers, deps.requireAdminEnabled)
        return deps.attachments.resolveForModeration(
          await deps.actors.resolve(resolveActor(headers)),
          params.id,
        )
      },
      { params: IdParams },
    )
}
