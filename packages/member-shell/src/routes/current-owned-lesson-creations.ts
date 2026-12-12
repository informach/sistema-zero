import 'server-only'
import { documentMatchesParentSession, readParentSession } from '../lib/parent-session'
import {
  CurrentOwnedLessonClientError,
  CurrentOwnedLessonUnavailableError,
  createCurrentOwnedLessonCreationsClient,
} from '../server/current-owned-lesson-creations-client'
import type { GatewayModule } from '../server/gateway'
import { learningDeliveryRequestSelection } from '../server/learning-delivery-request'
import type { SessionModule } from '../server/session'

/** This legacy protocol admits only the account; profile intent must never silently select it. */
export function createCurrentOwnedLessonAccess(deps: {
  session: Pick<SessionModule, 'getSession'>
  gateway: Pick<GatewayModule, 'gatewayFetchHmac'>
  clock?: () => number
  monotonic?: () => number
}) {
  return async (request: Request) => {
    request.signal.throwIfAborted()
    const user = await deps.session.getSession()
    request.signal.throwIfAborted()
    if (!user) throw new CurrentOwnedLessonClientError(401, 'UNAUTHORIZED')
    const selection = learningDeliveryRequestSelection(request)
    if (selection.state === 'denied')
      throw new CurrentOwnedLessonClientError(selection.status, selection.code)
    if (selection.profileId !== null)
      throw new CurrentOwnedLessonClientError(403, 'OWN_REGULAR_SESSION_REQUIRED')
    const session = readParentSession(user)
    if (!session.ok || session.parent.carrier !== 'regular')
      throw new CurrentOwnedLessonClientError(403, 'OWN_REGULAR_SESSION_REQUIRED')
    if (
      !documentMatchesParentSession(request, session.parent) ||
      request.headers.get('x-sz-viewer') !== user.id
    )
      throw new CurrentOwnedLessonClientError(409, 'SESSION_CHANGED')
    const captured = structuredClone(user)
    try {
      return {
        user: captured,
        client: createCurrentOwnedLessonCreationsClient(deps.gateway, captured, {
          signal: request.signal,
          clock: deps.clock,
          monotonic: deps.monotonic,
        }),
      }
    } catch (cause) {
      request.signal.throwIfAborted()
      if (cause instanceof CurrentOwnedLessonClientError) throw cause
      throw new CurrentOwnedLessonUnavailableError()
    }
  }
}
export type CurrentOwnedLessonAccess = ReturnType<typeof createCurrentOwnedLessonAccess>
