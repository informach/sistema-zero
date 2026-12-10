import {
  type ProfileMergePurpose,
  type ProfileMergePurposeRequest,
  ProfileMergePurposeRequestSchema,
  ProfileMergePurposeSchema,
} from '@sistemazero/core/profile-merge'
import { ProfileMergePurposeUnavailableError } from '../../domain/profile-merge/errors'

export interface ProfileMergePurposeSource {
  read(request: ProfileMergePurposeRequest): Promise<ProfileMergePurpose>
}

/**
 * Lote M: relê no Auth o propósito da junção ANTES de qualquer transação (sem HTTP sob trava), com o
 * token interno do Auth, como o propósito da exclusão da criança.
 */
export function createProfileMergePurposeHttpGateway(options: {
  baseUrl: string
  internalToken: string | undefined
  timeoutMs?: number
  fetchImpl?: (url: URL, init?: RequestInit) => Promise<Response>
}): ProfileMergePurposeSource {
  const url = new URL('/auth/internal/profile-merge-purpose', options.baseUrl),
    send = options.fetchImpl ?? fetch
  if (!['http:', 'https:'].includes(url.protocol))
    throw new Error('URL do propósito da junção inválida.')
  return {
    async read(input) {
      const request = ProfileMergePurposeRequestSchema.parse(input)
      if (!options.internalToken?.trim()) throw new ProfileMergePurposeUnavailableError()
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
        if (response.status !== 200) throw new ProfileMergePurposeUnavailableError()
        return ProfileMergePurposeSchema.parse(await response.json())
      } catch {
        throw new ProfileMergePurposeUnavailableError()
      }
    },
  }
}
