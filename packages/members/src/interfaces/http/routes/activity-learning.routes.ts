import { ValidationError } from '@sistemazero/core/errors'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia, t } from 'elysia'
import type { ActivityLearningService } from '../../../application/activity-attempts/activity-learning.service'
import { assertInternalCaller } from '../auth'
import type { LearnerSubjectFactory } from '../learner-subject'
import { resolveParentActor } from '../parent-actor'
import { learnerInput } from './activity-player.routes'

function queryOf(request: Request) {
  const params = new URL(request.url).searchParams
  for (const key of params.keys())
    if (params.getAll(key).length !== 1) throw new ValidationError('Página inválida.')
  return Object.fromEntries(params)
}

/** Own learner observations; guardians use the current read_progress authority. */
export function activityLearningRoutes(deps: {
  learning: Pick<ActivityLearningService, 'mine' | 'guardian' | 'candidates'>
  learnerSubject: LearnerSubjectFactory
  internalToken: string | undefined
}) {
  return new Elysia({ name: 'activity-learning' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .onBeforeHandle(({ headers }) => {
      if (!deps.internalToken?.trim())
        throw new UnauthorizedError('Origem interna não configurada.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .get('/members/activity-learning', ({ headers, request }) =>
      deps.learning.mine(learnerInput(headers, deps.learnerSubject), queryOf(request)),
    )
    .get('/members/activity-assessments', ({ headers, request }) =>
      deps.learning.candidates(learnerInput(headers, deps.learnerSubject), queryOf(request)),
    )
    .get(
      '/members/parents/children/:profileId/activity-learning',
      ({ headers, params, request }) =>
        deps.learning.guardian(
          resolveParentActor(headers),
          params.profileId,
          headers['x-auth-session-expires-at'],
          queryOf(request),
        ),
      { params: t.Object({ profileId: t.String({ format: 'uuid' }) }) },
    )
}
