import type { AccessAction, ResourceRef } from '@sistemazero/core/access-rights'
import type { HubAccessCheckRequest } from '@sistemazero/core/hub-access'
import type { LicenseCoverage } from '../../domain/access-rights/access-decision'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'

/** Persisted space IDs and actions remain separate even when spaces reuse a commercial ref. */
export function projectHubCommunities(
  request: HubAccessCheckRequest,
  current: () => number,
  coverage: (
    resource: Extract<ResourceRef, { kind: 'community' }>,
    action: AccessAction,
  ) =>
    | Pick<Extract<LicenseCoverage, { state: 'covered' }>, 'state' | 'validUntil'>
    | Exclude<LicenseCoverage, { state: 'covered' }>,
) {
  let validUntil = Infinity
  const profileSpaces = (request.communityTargets ?? []).map((target) => {
    const resource = { kind: 'community' as const, spaceId: target.spaceId, institutionId: null }
    current()
    const read = coverage(resource, 'read'),
      publish = coverage(resource, 'publish')
    current()
    if (read.state === 'unavailable' || publish.state === 'unavailable')
      throw new LearningIdentityUnavailableError()
    for (const covered of [read, publish])
      if (covered.state === 'covered' && covered.validUntil !== null)
        validUntil = Math.min(validUntil, covered.validUntil)
    return {
      spaceId: target.spaceId,
      readRefs: read.state === 'covered' ? target.readRefs : [],
      publishRefs:
        read.state === 'covered' && publish.state === 'covered' ? target.publishRefs : [],
    }
  })
  if (current() >= validUntil) throw new LearningIdentityUnavailableError()
  return { profileSpaces, validUntil }
}
