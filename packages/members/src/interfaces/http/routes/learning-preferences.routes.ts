import { UnauthorizedError } from '@sistemazero/core/http'
import { PALETTES } from '@sistemazero/core/palette'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { ResolveLearnerExecutionService } from '../../../application/learning/resolve-learner-execution.service'
import type { LearningPreferencesService } from '../../../application/profile-preferences/learning-preferences.service'
import { assertInternalCaller } from '../auth'
import { createLearningStorageRequest } from '../learning-storage-request'

/** Prepared replacement for the two existing endpoints; do not register alongside the old routes. */
export function learningPreferencesRoutes(deps: {
  preferences: LearningPreferencesService
  learner: Pick<ResolveLearnerExecutionService, 'resolve'>
  internalToken: string | undefined
  clock?: () => Date
}) {
  return new Elysia({ name: 'learning-preferences' })
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (!deps.internalToken?.trim())
        throw new UnauthorizedError('Origem interna não configurada.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .derive(({ headers }) => ({
      storageRequest: createLearningStorageRequest({
        headers,
        internalToken: deps.internalToken,
        learner: deps.learner,
        clock: deps.clock,
      }),
    }))
    .get('/preferences', async ({ storageRequest }) =>
      deps.preferences.read(await storageRequest.resolve()),
    )
    .put(
      '/preferences',
      async ({ storageRequest, body }) =>
        deps.preferences.save(await storageRequest.resolve(), body.palette),
      { body: z.strictObject({ palette: z.enum(PALETTES).nullable() }) },
    )
}
