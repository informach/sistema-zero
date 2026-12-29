import {
  LearnerStorageScopeRequestSchema,
  LearnerStorageScopeSchema,
} from '@sistemazero/core/learning-identity'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { LearnerStorageAuthority } from '../../domain/ports/learner-storage-authority.port'

/** Prepared consumer: do not compose before the new Auth producer has completed rollout. */
export function createLearnerStorageHttpGateway(options: {
  baseUrl: string
  internalToken: string | undefined
  timeoutMs?: number
  fetchImpl?: typeof fetch
  clock?: () => Date
}): LearnerStorageAuthority {
  const url = new URL('/auth/internal/learner-storage', options.baseUrl),
    send = options.fetchImpl ?? fetch,
    clock = options.clock ?? (() => new Date())
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('URL de identidade inválida.')
  return {
    async read(input) {
      const actor = LearnerStorageScopeRequestSchema.parse(input),
        start = clock().getTime()
      if (!options.internalToken?.trim() || !Number.isFinite(start))
        throw new LearningIdentityUnavailableError()
      try {
        const response = await send(url, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
          },
          body: JSON.stringify(actor),
          signal: AbortSignal.timeout(options.timeoutMs ?? 10_000),
        })
        if (response.status !== 200) throw new LearningIdentityUnavailableError()
        const scope = LearnerStorageScopeSchema.parse(await response.json()),
          completed = clock().getTime()
        if (
          !Number.isFinite(completed) ||
          completed < start ||
          scope.actor.userId !== actor.userId ||
          scope.actor.profileId !== actor.profileId ||
          scope.actor.sessionId !== actor.sessionId ||
          (scope.state === 'resolved' &&
            (Date.parse(scope.checkedAt) > completed || Date.parse(scope.validUntil) <= completed))
        )
          throw new LearningIdentityUnavailableError()
        return scope
      } catch {
        throw new LearningIdentityUnavailableError()
      }
    },
  }
}
