import {
  ProfileAffiliationsRequestSchema,
  ProfileAffiliationsSnapshotSchema,
} from '@sistemazero/core/support-routing'
import type { ProfileAffiliationDirectory } from '../../domain/ports/support-routing.port'
import { captureProfileAffiliations } from '../../domain/support-routing/profile-affiliations'
import { helpErrors } from '../../domain/support-routing/support-route'

/** Snapshot completo atual do Auth, inclusive vínculos criados depois do login. */
export function createProfileAffiliationHttpDirectory(options: {
  baseUrl: string | undefined
  internalToken: string | undefined
  timeoutMs?: number
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
  clock?: () => Date
}): ProfileAffiliationDirectory {
  const base = options.baseUrl?.replace(/\/$/, ''),
    token = options.internalToken?.trim(),
    doFetch = options.fetchImpl ?? fetch,
    clock = options.clock ?? (() => new Date())
  return {
    async read(input) {
      if (!base || !token) throw helpErrors.unavailable()
      const request = ProfileAffiliationsRequestSchema.parse(input),
        started = clock().getTime()
      if (!Number.isFinite(started)) throw helpErrors.unavailable()
      try {
        const response = await doFetch(`${base}/auth/internal/profile-help-affiliations`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-internal-token': token },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(Math.min(2_000, options.timeoutMs ?? 2_000)),
        })
        if (!response.ok) throw helpErrors.unavailable()
        const source = ProfileAffiliationsSnapshotSchema.parse(await response.json()),
          received = clock().getTime()
        if (!Number.isFinite(received) || received < started) throw helpErrors.unavailable()
        const snapshot = ProfileAffiliationsSnapshotSchema.parse({
          ...source,
          validUntil: new Date(
            Math.min(Date.parse(source.validUntil), started + 2_000),
          ).toISOString(),
        })
        captureProfileAffiliations(snapshot, request, clock).assertCurrent()
        return snapshot
      } catch {
        throw helpErrors.unavailable()
      }
    },
  }
}
