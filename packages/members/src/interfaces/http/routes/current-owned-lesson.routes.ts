import {
  CURRENT_OWNED_LESSON_BASE_PATH,
  CurrentOwnedLessonRequestSchemas,
} from '@sistemazero/core/creations/current-owned-lesson'
import { ValidationError } from '@sistemazero/core/errors'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { CurrentOwnedLessonService } from '../../../application/creations/current-owned-lesson.service'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { withPrivateLearningStorage } from '../../../infrastructure/persistence/drizzle/private-learning-storage'
import { assertInternalCaller, assertMemberShellConsumer } from '../auth'

export function currentOwnedLessonRoutes(deps: {
  internalToken?: string
  service: CurrentOwnedLessonService
}) {
  const paths = new Set(
    Object.keys(CurrentOwnedLessonRequestSchemas).map(
      (op) => `${CURRENT_OWNED_LESSON_BASE_PATH}/${op}`,
    ),
  )
  const controller = new Elysia({
    name: 'current-owned-adult-lesson',
    prefix: CURRENT_OWNED_LESSON_BASE_PATH,
  })
    .onRequest(({ request, set }) => {
      if (paths.has(new URL(request.url).pathname))
        set.headers['cache-control'] = 'private, no-store'
    })
    .onTransform(({ headers, request }) => {
      if (!deps.internalToken?.trim()) throw new LearningIdentityUnavailableError()
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      assertMemberShellConsumer(headers['x-consumer-id'])
      if (
        'authorization' in headers ||
        Object.keys(headers).some((name) => name.startsWith('x-auth-'))
      )
        throw new UnauthorizedError('Use somente o transporte privado de rascunhos.')
      if (new URL(request.url).search) throw new ValidationError('Use somente o corpo privado.')
    })
    .onError(({ request, set }) => {
      if (paths.has(new URL(request.url).pathname))
        set.headers['cache-control'] = 'private, no-store'
    })
  const service = deps.service
  controller
    .post('/list', ({ body }) =>
      withPrivateLearningStorage(() => service.list(decode('list', body))),
    )
    .post('/download', ({ body }) =>
      withPrivateLearningStorage(() => service.download(decode('download', body))),
    )
    .post('/reserve', ({ body }) =>
      withPrivateLearningStorage(() => service.reserve(decode('reserve', body))),
    )
    .post('/confirm-prepare', ({ body }) =>
      withPrivateLearningStorage(() => service.confirmPrepare(decode('confirm-prepare', body))),
    )
    .post('/confirm', ({ body }) =>
      withPrivateLearningStorage(() => service.confirm(decode('confirm', body))),
    )
    .post('/remove', ({ body }) =>
      withPrivateLearningStorage(() => service.remove(decode('remove', body))),
    )
    .post('/pinta-seal-prepare', ({ body }) =>
      withPrivateLearningStorage(() =>
        service.pintaSealPrepare(decode('pinta-seal-prepare', body)),
      ),
    )
    .post('/pinta-seal-confirm', ({ body }) =>
      withPrivateLearningStorage(() =>
        service.pintaSealConfirm(decode('pinta-seal-confirm', body)),
      ),
    )
  return controller
}
function decode(operation: keyof typeof CurrentOwnedLessonRequestSchemas, body: unknown) {
  const command = CurrentOwnedLessonRequestSchemas[operation].safeParse(body)
  if (!command.success) throw new ValidationError('Comando privado de rascunho inválido.')
  return command.data
}
