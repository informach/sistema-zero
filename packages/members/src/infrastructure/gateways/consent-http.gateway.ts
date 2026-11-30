import {
  ConsentSelectionSchema,
  CurrentConsentStateSchema,
  consentContextKey,
} from '@sistemazero/core/consents'
import type { ConsentAuthority } from '../../domain/ports/consent-authority.port'

/** Per-operation reading: no consent cached by profile, institution, course, ticket or SKU. */
export function createConsentHttpGateway(options: {
  baseUrl: string
  internalToken: string
  clock?: () => Date
  timeoutMs?: number
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}): ConsentAuthority {
  if (!options.internalToken.trim()) throw new Error('Token interno de consentimento obrigatório.')
  const base = new URL(options.baseUrl)
  if (
    !['http:', 'https:'].includes(base.protocol) ||
    base.username ||
    base.password ||
    base.search ||
    base.hash ||
    !['', '/'].includes(base.pathname)
  )
    throw new Error('Origem de consentimento inválida.')
  const endpoint = new URL('/auth/internal/consent-state', base)
  const timeoutMs = options.timeoutMs ?? 1_000
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 2_000)
    throw new Error('Prazo de consentimento inválido.')
  const doFetch = options.fetchImpl ?? fetch,
    clock = options.clock ?? (() => new Date())
  return {
    async current(input) {
      const selection = ConsentSelectionSchema.parse(input),
        startedAt = clock().getTime()
      if (!Number.isFinite(startedAt)) throw new Error('Relógio de consentimento inválido.')
      const response = await doFetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-internal-token': options.internalToken },
        body: JSON.stringify(selection),
        signal: AbortSignal.timeout(timeoutMs),
        cache: 'no-store',
      })
      if (!response.ok)
        throw new Error(`Dependência de consentimento respondeu ${response.status}.`)
      const result = CurrentConsentStateSchema.parse(await response.json()),
        completedAt = clock().getTime(),
        validUntil = Date.parse(result.validUntil)
      if (
        result.selection.profileId !== selection.profileId ||
        result.selection.purpose !== selection.purpose ||
        consentContextKey(result.selection.context) !== consentContextKey(selection.context)
      )
        throw new Error('Resposta de consentimento fora da seleção solicitada.')
      if (
        !Number.isFinite(completedAt) ||
        completedAt < startedAt ||
        validUntil <= completedAt ||
        validUntil > completedAt + 2_000
      )
        throw new Error('Resposta de consentimento fora da validade permitida.')
      return result
    },
  }
}
