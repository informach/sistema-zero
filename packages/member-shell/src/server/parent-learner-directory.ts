import 'server-only'
import {
  type ParentLearnerDirectoryEntry,
  ParentLearnerDirectoryEntrySchema,
  parentDirectoryProfileId,
} from '@sistemazero/core/family-identity/parent-directory'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  collectParentLearnerDirectory,
  ParentDirectoryReadError,
} from '../lib/parent-learner-directory'
import { SessionUnavailableError } from '../lib/session-errors'
import type { CallOpts, GatewayResponse } from './gateway'
import type { SessionModule } from './session'

export type ParentDirectoryRead<T> =
  | { kind: 'ok'; value: T }
  | { kind: 'unauthorized' | 'forbidden' | 'unavailable' | 'not_found' }

class SourceFailure extends Error {
  constructor(readonly result: GatewayResponse) {
    super('Parent directory source failed.')
  }
}

function failureKind(
  result: GatewayResponse,
  profile: boolean,
): 'unauthorized' | 'forbidden' | 'unavailable' | 'not_found' {
  if (result.status === 401) return 'unauthorized'
  if (result.status === 403) return 'forbidden'
  const body = result.body
  if (
    profile &&
    result.status === 404 &&
    typeof body === 'object' &&
    body !== null &&
    'error' in body
  ) {
    const detail = body.error
    if (
      typeof detail === 'object' &&
      detail !== null &&
      'code' in detail &&
      detail.code === 'PROFILE_NOT_FOUND'
    )
      return 'not_found'
  }
  return 'unavailable'
}

/** SSR reads use the immutable request cookies through the readonly Gateway; no synthetic document/SID. */
export function createParentLearnerDirectoryReader(deps: {
  session: Pick<SessionModule, 'getSession'>
  gateway: { gatewayFetchReadonly(path: string, options: CallOpts): Promise<GatewayResponse> }
}) {
  async function parent(): Promise<'unauthorized' | 'forbidden' | 'unavailable' | null> {
    try {
      const user = await deps.session.getSession()
      if (!user) return 'unauthorized'
      if (
        user.status !== 'active' ||
        user.kids?.kind !== 'parent' ||
        user.act ||
        user.activeProfile
      )
        return 'forbidden'
      if (
        !IdentityUuidSchema.safeParse(user.id).success ||
        !IdentityUuidSchema.safeParse(user.kids.sessionId).success
      )
        return 'unauthorized'
      return null
    } catch (cause) {
      if (cause instanceof SessionUnavailableError) return 'unavailable'
      throw cause
    }
  }
  return {
    async list(
      signal?: AbortSignal,
    ): Promise<ParentDirectoryRead<readonly ParentLearnerDirectoryEntry[]>> {
      signal?.throwIfAborted()
      const denied = await parent()
      signal?.throwIfAborted()
      if (denied) return { kind: denied }
      try {
        const value = await collectParentLearnerDirectory(
          async (page, pageSignal) => {
            const result = await deps.gateway.gatewayFetchReadonly('/auth/parents/learners', {
              query: { limit: page.limit, after: page.after },
              signal: pageSignal,
              timeoutMs: 10_000,
            })
            if (result.status !== 200) throw new SourceFailure(result)
            return result.body
          },
          { signal },
        )
        return { kind: 'ok', value }
      } catch (cause) {
        signal?.throwIfAborted()
        if (cause instanceof SourceFailure) return { kind: failureKind(cause.result, false) }
        if (cause instanceof ParentDirectoryReadError) return { kind: 'unavailable' }
        throw cause
      }
    },
    async read(
      profileId: string,
      signal?: AbortSignal,
    ): Promise<ParentDirectoryRead<ParentLearnerDirectoryEntry>> {
      signal?.throwIfAborted()
      const denied = await parent()
      signal?.throwIfAborted()
      if (denied) return { kind: denied }
      const id = IdentityUuidSchema.safeParse(profileId)
      if (!id.success) return { kind: 'not_found' }
      const result = await deps.gateway.gatewayFetchReadonly(`/auth/parents/learners/${id.data}`, {
        signal,
        timeoutMs: 10_000,
      })
      signal?.throwIfAborted()
      if (result.status !== 200) return { kind: failureKind(result, true) }
      const parsed = ParentLearnerDirectoryEntrySchema.safeParse(result.body)
      if (!parsed.success || parentDirectoryProfileId(parsed.data) !== id.data)
        return { kind: 'unavailable' }
      return { kind: 'ok', value: parsed.data }
    },
  }
}
