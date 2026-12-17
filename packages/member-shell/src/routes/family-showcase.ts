import 'server-only'
import {
  type FamilyShowcaseQuery,
  FamilyShowcaseQuerySchema,
  FamilyShowcaseViewSchema,
} from '@sistemazero/core/family-membership'
import { NextResponse } from 'next/server'
import { documentMatchesParentSession, readParentSession } from '../lib/parent-session'
import type { SessionUser } from '../lib/types'
import type { GatewayResponse } from '../server/gateway'

const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: { 'cache-control': 'private, no-store' },
  })
const failure = (code: string, status: number) => reply({ error: { code } }, status)

/** The document proves its original regular session; the Hub requalifies the current roster. */
export function createFamilyShowcaseRoute(deps: {
  session: { getSession(): Promise<SessionUser | null> }
  hub: { familyShowcase(query: FamilyShowcaseQuery, signal: AbortSignal): Promise<GatewayResponse> }
}) {
  return {
    async GET(request: Request) {
      try {
        const user = await deps.session.getSession()
        if (!user) return failure('UNAUTHORIZED', 401)
        const session = readParentSession(user)
        if (!session.ok || session.parent.carrier !== 'regular') return failure('FORBIDDEN', 403)
        if (request.headers.get('x-sz-viewer') !== user.id) return failure('VIEWER_CHANGED', 409)
        if (!documentMatchesParentSession(request, session.parent))
          return failure('SESSION_CHANGED', 409)
        const params = new URL(request.url).searchParams
        for (const key of params.keys())
          if (params.getAll(key).length !== 1) return failure('INVALID_PAGE', 400)
        const query = FamilyShowcaseQuerySchema.safeParse(Object.fromEntries(params))
        if (!query.success) return failure('INVALID_PAGE', 400)
        request.signal.throwIfAborted()
        const response = await deps.hub.familyShowcase(query.data, request.signal)
        request.signal.throwIfAborted()
        if (response.status !== 200) {
          const conflict =
            response.status === 409 &&
            typeof response.body === 'object' &&
            response.body !== null &&
            'error' in response.body &&
            typeof response.body.error === 'object' &&
            response.body.error !== null &&
            'code' in response.body.error
              ? response.body.error.code
              : null
          return failure(
            conflict === 'FAMILY_SHOWCASE_CHANGED' ||
              conflict === 'HUB_SUBJECT_CLASSIFICATION_REQUIRED'
              ? conflict
              : 'FAMILY_SHOWCASE_UNAVAILABLE',
            [400, 401, 403, 409].includes(response.status) ? response.status : 503,
          )
        }
        const page = FamilyShowcaseViewSchema.safeParse(response.body)
        if (!page.success || (page.data.nextCursor && page.data.nextCursor.viewerId !== user.id))
          return failure('FAMILY_SHOWCASE_UNAVAILABLE', 503)
        return reply(page.data)
      } catch {
        request.signal.throwIfAborted()
        return failure('FAMILY_SHOWCASE_UNAVAILABLE', 503)
      }
    },
  }
}
