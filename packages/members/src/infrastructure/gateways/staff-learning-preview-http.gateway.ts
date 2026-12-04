import { canonicalJson } from '@sistemazero/core/creations'
import {
  StaffLearningPreviewAuthorizationSchema,
  StaffLearningPreviewRequestSchema,
} from '@sistemazero/core/staff'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { StaffLearningPreviewAuthority } from '../../domain/ports/staff-learning-preview-authority.port'

export function createStaffLearningPreviewHttpGateway(options: {
  baseUrl: string | undefined
  internalToken: string | undefined
  clock: () => Date
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}): StaffLearningPreviewAuthority {
  if (!options.baseUrl?.trim() || !options.internalToken?.trim())
    return {
      read: async () => {
        throw new LearningIdentityUnavailableError()
      },
    }
  const url = new URL('/auth/internal/staff-learning-preview', options.baseUrl)
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('URL de prévia inválida.')
  return {
    async read(input) {
      const request = StaffLearningPreviewRequestSchema.parse(input),
        started = options.clock().getTime()
      if (!options.internalToken?.trim() || !Number.isFinite(started))
        throw new LearningIdentityUnavailableError()
      try {
        const response = await (options.fetchImpl ?? fetch)(url, {
          method: 'POST',
          cache: 'no-store',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
          },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(10_000),
        })
        if (response.status !== 200) throw new LearningIdentityUnavailableError()
        const result = StaffLearningPreviewAuthorizationSchema.parse(await response.json()),
          completed = options.clock().getTime()
        if (
          !Number.isFinite(completed) ||
          completed < started ||
          canonicalJson(result.request) !== canonicalJson(request) ||
          (result.state === 'resolved' &&
            (Date.parse(result.checkedAt) > completed ||
              Date.parse(result.validUntil) <= completed))
        )
          throw new LearningIdentityUnavailableError()
        return result
      } catch {
        throw new LearningIdentityUnavailableError()
      }
    },
  }
}
