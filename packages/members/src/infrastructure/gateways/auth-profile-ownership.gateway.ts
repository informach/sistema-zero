import { readJsonBodyWithLimit } from '@sistemazero/core/http'
import type { StudioProfileOwnershipPort } from '../../domain/ports/studio-publication-binding.port'
import { PublicationOwnershipUnresolvedError } from '../../domain/studio/publication-binding.errors'

interface Options {
  baseUrl: string
  internalToken?: string
  timeoutMs?: number
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}

export async function requestProfileOwnership(
  options: Options,
  accountId: string,
  profileId: string,
): Promise<boolean> {
  const response = await (options.fetchImpl ?? fetch)(
    `${options.baseUrl.replace(/\/$/, '')}/auth/internal/profiles/ownership`,
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'cache-control': 'no-store',
        ...(options.internalToken ? { 'x-internal-token': options.internalToken } : {}),
      },
      body: JSON.stringify({ accountId, profileId }),
      redirect: 'error',
      signal: AbortSignal.timeout(options.timeoutMs ?? 8000),
    },
  )
  if (!response.ok) throw new Error(`auth profile ownership respondeu ${response.status}`)
  const value: unknown = await readJsonBodyWithLimit(response, 4096)
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    !('valid' in value) ||
    typeof value.valid !== 'boolean'
  )
    throw new Error('Prova de perfil inválida.')
  return value.valid
}

/** Hosting never uses the dev-mode optional credential of the general reporting gateway. */
export class StudioProfileOwnershipGateway implements StudioProfileOwnershipPort {
  private readonly options: Options
  constructor(options: Options & { internalToken: string }) {
    const base = new URL(options.baseUrl)
    if (
      !['http:', 'https:'].includes(base.protocol) ||
      base.username ||
      base.password ||
      base.search ||
      base.hash ||
      base.pathname !== '/' ||
      options.internalToken.length < 16
    )
      throw new PublicationOwnershipUnresolvedError('source-unavailable')
    this.options = { ...options, baseUrl: base.origin }
  }
  verifyProfileOwnership(accountId: string, profileId: string) {
    return requestProfileOwnership(this.options, accountId, profileId)
  }
}
