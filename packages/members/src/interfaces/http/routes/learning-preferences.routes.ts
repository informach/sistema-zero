import { CreatorToolPreferencePatchSchema } from '@sistemazero/core/creator-tools'
import { UnauthorizedError } from '@sistemazero/core/http'
import { KidsPlatformPreferencePatchSchema } from '@sistemazero/core/kids-platform'
import { PALETTES } from '@sistemazero/core/palette'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { ResolveLearnerExecutionService } from '../../../application/learning/resolve-learner-execution.service'
import type { LearningPreferencesService } from '../../../application/profile-preferences/learning-preferences.service'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { assertInternalCaller } from '../auth'
import type { SchoolLearningRequestFactory } from '../learning-execution-request'
import { createLearningStorageRequest } from '../learning-storage-request'

/** Prepared replacement for the two existing endpoints; do not register alongside the old routes. */
export function learningPreferencesRoutes(deps: {
  preferences: LearningPreferencesService
  learner: Pick<ResolveLearnerExecutionService, 'resolve'>
  schoolLearningRequest?: SchoolLearningRequestFactory
  internalToken?: string
  clock?: () => Date
}) {
  return new Elysia({ name: 'learning-preferences' })
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (!deps.internalToken?.trim())
        throw new UnauthorizedError('Origem interna não configurada.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .derive(({ headers }) => {
      // O crachá resolve a fonte escolar antes de qualquer leitor de conta; nunca vira adulto.
      if (headers['x-auth-kids-context'] === 'school') {
        if (!deps.schoolLearningRequest) throw new LearningIdentityUnavailableError()
        return { storageRequest: deps.schoolLearningRequest(headers).storage }
      }
      return {
        storageRequest: createLearningStorageRequest({
          headers,
          internalToken: deps.internalToken,
          learner: deps.learner,
          clock: deps.clock,
        }),
      }
    })
    .get('/preferences', async ({ storageRequest }) =>
      deps.preferences.read(await storageRequest.resolve()),
    )
    .put(
      '/preferences',
      async ({ storageRequest, body }) => {
        const context = await storageRequest.resolve()
        return 'palette' in body
          ? deps.preferences.save(context, body.palette)
          : 'platform' in body
            ? deps.preferences.savePlatform(context, body)
            : deps.preferences.saveCreatorTool(context, body)
      },
      {
        body: z.union([
          z.strictObject({ palette: z.enum(PALETTES).nullable() }),
          CreatorToolPreferencePatchSchema,
          KidsPlatformPreferencePatchSchema,
        ]),
      },
    )
}
