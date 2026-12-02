import {
  LegacyFamilyBridgeRequestSchema,
  LegacyFamilyBridgeSchema,
} from '@sistemazero/core/family-identity'
import type { ScholarshipFamilyDirectory } from '../../domain/ports/scholarship-family-directory.port'

/**
 * Cliente privado de `/auth/internal/legacy-family-bridge` (Members → Auth direto, sem Gateway).
 * Exige exatamente um registro por perfil pedido; qualquer desvio é dependência indisponível.
 */
export function createScholarshipFamilyDirectoryHttpGateway(options: {
  baseUrl: string
  internalToken: string
  timeoutMs?: number
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}): ScholarshipFamilyDirectory {
  if (!options.internalToken.trim()) throw new Error('Token interno da família obrigatório.')
  const base = options.baseUrl.replace(/\/$/, '')
  const doFetch = options.fetchImpl ?? fetch
  return {
    async resolve(profileIds) {
      const request = LegacyFamilyBridgeRequestSchema.parse({ profileIds: [...profileIds] })
      const response = await doFetch(`${base}/auth/internal/legacy-family-bridge`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-internal-token': options.internalToken },
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(options.timeoutMs ?? 2_000),
        cache: 'no-store',
      })
      if (!response.ok) throw new Error(`Ponte familiar respondeu ${response.status}.`)
      const { records } = LegacyFamilyBridgeSchema.parse(await response.json())
      const asked = new Set(request.profileIds)
      if (
        records.length !== asked.size ||
        new Set(records.map((record) => record.profileId)).size !== records.length ||
        records.some((record) => !asked.has(record.profileId))
      )
        throw new Error('Ponte familiar respondeu outros perfis.')
      return records
    },
  }
}
