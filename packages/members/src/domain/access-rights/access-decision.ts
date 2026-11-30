import type { AccessDecision, AccessGrant } from '@sistemazero/core/access-rights'
import { z } from 'zod'
import {
  AccessIdentityScopeSchema,
  AccessPolicyFactsSchema,
  type AccessSelection,
  AccessSelectionSchema,
  type CurrentAccessFacts,
  type GrantAllocation,
  type GrantEvidence,
  GrantEvidenceSchema,
} from './access-facts'

export type { AccessSelection } from './access-facts'

function within(startsAt: string, endsAt: string | null, now: number): boolean {
  return Date.parse(startsAt) <= now && (endsAt === null || Date.parse(endsAt) > now)
}

function allocatedToProfile(
  grant: AccessGrant,
  allocation: GrantAllocation | null,
  profileId: string,
  now: number,
): boolean {
  const beneficiary = grant.beneficiary
  if (
    allocation &&
    (allocation.grantId !== grant.id ||
      allocation.profileId !== profileId ||
      allocation.state !== 'active' ||
      !within(allocation.startsAt, allocation.endsAt, now))
  )
    return false
  if (beneficiary.kind === 'profile') return beneficiary.profileId === profileId
  if (!allocation) return false
  if (beneficiary.kind === 'family')
    return allocation.owner.kind === 'family' && allocation.owner.familyId === beneficiary.familyId
  return (
    allocation.owner.kind === 'institution' &&
    allocation.owner.institutionId === beneficiary.institutionId
  )
}

/**
 * União positiva por recurso/ação. Pagamento, guarda, controles e licença não se substituem.
 * Não infere acesso por SKU, ausência de restrição, papel do JWT ou mera pertença à família.
 * Continuidade será representada por concessões próprias do trabalho iniciado, sem renovar a base.
 * A resposta não é bearer token: cada operação consulta a autoridade atual novamente.
 */
export function decideCurrentAccess(
  input: AccessSelection,
  facts: CurrentAccessFacts,
  at: Date,
): AccessDecision {
  const selection = AccessSelectionSchema.parse(input)
  const identity = AccessIdentityScopeSchema.safeParse(facts.identity)
  const scope = identity.success ? identity.data : null
  const now = at.getTime()
  if (!Number.isFinite(now)) throw new Error('Relógio de autorização inválido.')
  if (
    !scope ||
    !Number.isFinite(Date.parse(scope.validUntil)) ||
    Date.parse(scope.validUntil) <= now
  )
    return {
      status: 'temporarily_unavailable',
      reason: 'identity_unavailable',
      retryAfterSeconds: 2,
    }
  if (scope.profileId !== selection.profileId || !scope.actorAllowed)
    return { status: 'denied', reason: 'policy_blocked' }
  if (scope.admission !== 'ready') return { status: 'denied', reason: 'admission_pending' }
  const parsedPolicy = AccessPolicyFactsSchema.safeParse(facts.policy)
  const policy = parsedPolicy.success ? parsedPolicy.data : null
  if (
    !policy ||
    !Number.isFinite(Date.parse(policy.validUntil)) ||
    Date.parse(policy.validUntil) <= now
  )
    return {
      status: 'temporarily_unavailable',
      reason: 'runtime_unavailable',
      retryAfterSeconds: 2,
    }
  if (!policy.actions.includes(selection.action))
    return { status: 'denied', reason: 'policy_blocked' }
  const resource = selection.resource
  const validity = Math.min(Date.parse(scope.validUntil), Date.parse(policy.validUntil))
  if (resource.kind === 'profile_native') {
    if (resource.profileId !== selection.profileId)
      return { status: 'denied', reason: 'policy_blocked' }
    return {
      status: 'allowed',
      authority: 'native_profile',
      sourceGrantIds: [],
      actions: [selection.action],
      validUntil: new Date(validity).toISOString(),
      authorizationVersion: scope.authorizationVersion,
    }
  }
  if (facts.grants === null)
    return {
      status: 'temporarily_unavailable',
      reason: 'license_unavailable',
      retryAfterSeconds: 2,
    }
  const parsedGrants = z.array(GrantEvidenceSchema).max(1_000).safeParse(facts.grants)
  if (!parsedGrants.success)
    return {
      status: 'temporarily_unavailable',
      reason: 'license_unavailable',
      retryAfterSeconds: 2,
    }
  const matching: GrantEvidence[] = []
  const ids = new Set<string>()
  let unavailable = false,
    expired = false,
    revoked = false
  for (const evidence of parsedGrants.data) {
    if (ids.has(evidence.grant.id))
      return {
        status: 'temporarily_unavailable',
        reason: 'license_unavailable',
        retryAfterSeconds: 2,
      }
    const grant = evidence.grant
    ids.add(grant.id)
    if (
      JSON.stringify(grant.resource) !== JSON.stringify(resource) ||
      !grant.actions.includes(selection.action)
    )
      continue
    if (!allocatedToProfile(grant, evidence.allocation, selection.profileId, now)) continue
    if (grant.status === 'revoked') {
      revoked = true
      continue
    }
    if (evidence.source.state === 'unknown') continue
    if (evidence.source.kind !== grant.source.kind || evidence.source.id !== grant.source.id) {
      unavailable = true
      continue
    }
    if (evidence.source.state === 'revoked') {
      revoked = true
      continue
    }
    if (
      evidence.source.state === 'unavailable' ||
      evidence.source.version !== grant.source.version
    ) {
      unavailable = true
      continue
    }
    if (!within(grant.startsAt, grant.endsAt, now)) {
      if (grant.endsAt !== null && Date.parse(grant.endsAt) <= now) expired = true
      continue
    }
    matching.push({ ...evidence, grant })
  }
  if (matching.length > 0) {
    let validUntil = validity
    for (const evidence of matching) {
      if (evidence.grant.endsAt !== null)
        validUntil = Math.min(validUntil, Date.parse(evidence.grant.endsAt))
      if (evidence.allocation?.endsAt)
        validUntil = Math.min(validUntil, Date.parse(evidence.allocation.endsAt))
    }
    return {
      status: 'allowed',
      authority: matching.every((evidence) => evidence.grant.source.kind === 'institution_link')
        ? 'institutional_delegation'
        : 'license',
      sourceGrantIds: matching.map((evidence) => evidence.grant.id).sort(),
      actions: [selection.action],
      validUntil: new Date(validUntil).toISOString(),
      authorizationVersion: scope.authorizationVersion,
    }
  }
  if (unavailable)
    return {
      status: 'temporarily_unavailable',
      reason: 'license_unavailable',
      retryAfterSeconds: 2,
    }
  return { status: 'denied', reason: revoked ? 'revoked' : expired ? 'expired' : 'not_covered' }
}
