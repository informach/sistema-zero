import {
  type LearnerRemovalPurpose,
  type LearnerRemovalPurposeRequest,
  LearnerRemovalPurposeRequestSchema,
  LearnerRemovalPurposeSchema,
} from '@sistemazero/core/account-removal/learner'
import { LearnerRemovalPurposeUnavailableError } from '../../domain/account-removal/learner-removal-errors'

export interface LearnerRemovalPurposeSource {
  read(request: LearnerRemovalPurposeRequest): Promise<LearnerRemovalPurpose>
}

/** Lê o propósito confirmado no Auth ANTES de qualquer transação (sem HTTP sob trava). */
export function createLearnerRemovalPurposeHttpGateway(options: {
  baseUrl: string
  internalToken: string | undefined
  timeoutMs?: number
  fetchImpl?: (url: URL, init?: RequestInit) => Promise<Response>
}): LearnerRemovalPurposeSource {
  const url = new URL('/auth/internal/learner-removal-purpose', options.baseUrl),
    send = options.fetchImpl ?? fetch
  if (!['http:', 'https:'].includes(url.protocol))
    throw new Error('URL do propósito da exclusão inválida.')
  return {
    async read(input) {
      const request = LearnerRemovalPurposeRequestSchema.parse(input)
      if (!options.internalToken?.trim()) throw new LearnerRemovalPurposeUnavailableError()
      try {
        const response = await send(url, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
          },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(options.timeoutMs ?? 2000),
        })
        if (response.status !== 200) throw new LearnerRemovalPurposeUnavailableError()
        return LearnerRemovalPurposeSchema.parse(await response.json())
      } catch {
        throw new LearnerRemovalPurposeUnavailableError()
      }
    },
  }
}
