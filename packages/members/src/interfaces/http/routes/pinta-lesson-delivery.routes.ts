import { Elysia, t } from 'elysia'
import type { PintaLessonDeliveryService } from '../../../application/learning/pinta-lesson-delivery.service'
import {
  assertInternalCaller,
  assertMemberShellConsumer,
  isPrivilegedActor,
  resolveAccountId,
  resolveUserId,
} from '../auth'

const Id = t.String({ format: 'uuid' })
const Params = t.Object({ lessonId: Id, blockId: Id })
const Input = t.Object(
  {
    requestId: Id,
    revision: t.String({ minLength: 1, maxLength: 32 }),
    sourceRevision: t.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER }),
    message: t.Optional(t.String({ maxLength: 1000 })),
    messageSpoken: t.Optional(t.Boolean()),
  },
  { additionalProperties: false },
)

export function pintaLessonDeliveryRoutes(deps: {
  pintaDelivery: PintaLessonDeliveryService
  internalToken?: string
}) {
  return new Elysia({ name: 'pinta-lesson-delivery' })
    .onTransform(({ headers }) =>
      assertInternalCaller(headers['x-internal-token'], deps.internalToken),
    )
    .post(
      '/lessons/:lessonId/blocks/:blockId/pinta-document-prepare',
      ({ headers, params, body, request }) =>
        deps.pintaDelivery.prepare(
          {
            userId: resolveUserId(headers),
            accountId: resolveAccountId(headers),
            privileged: isPrivilegedActor(headers),
          },
          params.lessonId,
          params.blockId,
          body,
          { signal: request.signal },
        ),
      { params: Params, body: Input },
    )
    .post(
      '/internal/lessons/:lessonId/blocks/:blockId/pinta-document-commit',
      ({ headers, params, body, request }) => {
        assertMemberShellConsumer(headers['x-consumer-id'])
        return deps.pintaDelivery.commit(
          body.actor,
          params.lessonId,
          params.blockId,
          body.input,
          body.source,
          { signal: request.signal, copyGeneration: body.copyGeneration },
        )
      },
      {
        params: Params,
        body: t.Object({
          actor: t.Object({ userId: Id, accountId: Id, privileged: t.Boolean() }),
          input: Input,
          copyGeneration: Id,
          source: t.Object({
            storageKey: t.String({ minLength: 1, maxLength: 512 }),
            url: t.String({ minLength: 1, maxLength: 8192 }),
          }),
        }),
      },
    )
}
