import {
  FAMILY_SHOWCASE_ROSTER_V2_PATH,
  FamilyShowcaseRosterV2RequestSchema,
} from '@sistemazero/core/family-membership'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { ReadFamilyShowcaseRosterV2Service } from '../../../application/family/read-family-showcase-roster-v2.service'
import { requireInternalFactSource } from '../internal-auth'
export function familyShowcaseRosterV2Routes(deps: {
  service: ReadFamilyShowcaseRosterV2Service
  internalToken: string | undefined
}) {
  return new Elysia()
    .onRequest(({ request, set }) => {
      const url = new URL(request.url)
      if (
        url.pathname !== FAMILY_SHOWCASE_ROSTER_V2_PATH &&
        url.pathname !== `${FAMILY_SHOWCASE_ROSTER_V2_PATH}/`
      )
        return
      set.headers['cache-control'] = 'private, no-store'
      const headers = Object.fromEntries(request.headers)
      requireInternalFactSource(headers, deps.internalToken)
      if (headers['x-consumer-id'] !== 'hub' || headers.cookie || url.search)
        throw new UnauthorizedError('Origem interna inválida.')
    })
    .post(FAMILY_SHOWCASE_ROSTER_V2_PATH, ({ body }) => deps.service.execute(body), {
      body: FamilyShowcaseRosterV2RequestSchema.unwrap(),
    })
}
