import { CommunityAgreementCommandSchema } from '@sistemazero/core/community-agreements'
import { Elysia } from 'elysia'
import type { ResolveHubGeneralActorService } from '../../../application/access/resolve-general-actor.service'
import type { CommunityAgreementsService } from '../../../application/community-agreements.service'
import { assertInternalCaller, resolveActor } from '../auth'
export function communityAgreementsRoutes(deps: {
  actors: ResolveHubGeneralActorService
  service: CommunityAgreementsService
  internalToken?: string
}) {
  return new Elysia()
    .onBeforeHandle(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .get('/hub/community-agreements', async ({ headers }) =>
      deps.service.read(await deps.actors.resolve(resolveActor(headers))),
    )
    .post(
      '/hub/community-agreements',
      async ({ headers, body }) =>
        deps.service.accept(await deps.actors.resolve(resolveActor(headers)), body),
      { body: CommunityAgreementCommandSchema },
    )
}
