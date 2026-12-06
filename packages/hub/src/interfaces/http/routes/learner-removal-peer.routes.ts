import {
  AttachmentObjectCleanupJobSchema,
  LearnerAttachmentCleanupJobSchema,
  LearnerRemovalPeerRequestSchema,
} from '@sistemazero/core/account-removal/learner'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia, t } from 'elysia'
import type { LearnerRemovalPeerService } from '../../../application/account-removal/learner-removal-peer.service'
import { ValidationError } from '../../../domain/shared/errors'
import type { DrizzleAttachmentObjectCleanupRepository } from '../../../infrastructure/persistence/drizzle/attachment-object-cleanup.repository'
import type { DrizzleLearnerAttachmentCleanupRepository } from '../../../infrastructure/persistence/drizzle/learner-attachment-cleanup.repository'
import { assertInternalCaller } from '../auth'

const JobBody = t.Object(
  {
    profileId: t.String({ format: 'uuid' }),
    prefix: t.String({ maxLength: 64 }),
    attempts: t.Integer({ minimum: 1, maximum: 10_000 }),
  },
  { additionalProperties: false },
)

/**
 * Exclusão definitiva do perfil da criança, lado Hub. `peer`: só o trabalhador do Auth, S2S
 * direto. A fila dos anexos: só o trabalhador do member-shell, pelo gateway (HMAC). Nas duas, o
 * token interno e nenhuma identidade de pessoa.
 */
export function learnerRemovalPeerRoutes(deps: {
  service?: LearnerRemovalPeerService
  attachments: Pick<DrizzleLearnerAttachmentCleanupRepository, 'claim' | 'complete' | 'fail'>
  objects: Pick<DrizzleAttachmentObjectCleanupRepository, 'claim' | 'complete' | 'fail'>
  internalToken: string
}) {
  const job = (body: unknown) => {
    const parsed = LearnerAttachmentCleanupJobSchema.safeParse(body)
    if (!parsed.success) throw new ValidationError('Pedido da fila inválido.')
    return parsed.data
  }
  const app = new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (headers.authorization || Object.keys(headers).some((name) => name.startsWith('x-auth-')))
        throw new UnauthorizedError('Origem interna inválida.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .post('/hub/internal/learner-attachment-cleanups/claim', async ({ set }) => {
      const claimed = await deps.attachments.claim()
      if (!claimed) {
        set.status = 204
        return null
      }
      return { job: claimed }
    })
    .post(
      '/hub/internal/learner-attachment-cleanups/complete',
      async ({ body }) => ({ ok: await deps.attachments.complete(job(body)) }),
      { body: JobBody },
    )
    .post(
      '/hub/internal/learner-attachment-cleanups/fail',
      async ({ body }) => ({ ok: await deps.attachments.fail(job(body)) }),
      { body: JobBody },
    )
  const objectJob = (body: unknown) => {
    const parsed = AttachmentObjectCleanupJobSchema.safeParse(body)
    if (!parsed.success) throw new ValidationError('Pedido da fila inválido.')
    return parsed.data
  }
  const ObjectBodyDef = t.Object(
    {
      storageKey: t.String({ maxLength: 200 }),
      attempts: t.Integer({ minimum: 1, maximum: 10_000 }),
    },
    { additionalProperties: false },
  )
  const routes = app
    .post('/hub/internal/attachment-object-cleanups/claim', async ({ set }) => {
      const claimed = await deps.objects.claim()
      if (!claimed) {
        set.status = 204
        return null
      }
      return { job: claimed }
    })
    .post(
      '/hub/internal/attachment-object-cleanups/complete',
      async ({ body }) => ({ ok: await deps.objects.complete(objectJob(body)) }),
      { body: ObjectBodyDef },
    )
    .post(
      '/hub/internal/attachment-object-cleanups/fail',
      async ({ body }) => ({ ok: await deps.objects.fail(objectJob(body)) }),
      { body: ObjectBodyDef },
    )
  const service = deps.service
  return service
    ? routes.post('/hub/internal/learner-removal/peer', ({ body }) => service.purge(body), {
        body: LearnerRemovalPeerRequestSchema.unwrap(),
      })
    : routes
}
