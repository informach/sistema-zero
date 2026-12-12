import {
  type AccessDecision,
  type AccessGrant,
  grantResourceCovers,
} from '@sistemazero/core/access-rights'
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
import { isContinuityAction } from './work-continuity'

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
  const coverage = licenseCoverage(selection, facts.grants, at)
  if (coverage.state === 'unavailable')
    return {
      status: 'temporarily_unavailable',
      reason: 'license_unavailable',
      retryAfterSeconds: 2,
    }
  if (coverage.state !== 'covered') return { status: 'denied', reason: coverage.state }
  return {
    status: 'allowed',
    authority: coverage.authority,
    sourceGrantIds: coverage.sourceGrantIds,
    actions: [selection.action],
    validUntil: new Date(
      coverage.validUntil === null ? validity : Math.min(validity, coverage.validUntil),
    ).toISOString(),
    authorizationVersion: scope.authorizationVersion,
  }
}

export type LicenseCoverage =
  | Readonly<{
      state: 'covered'
      authority: 'license' | 'institutional_delegation'
      sourceGrantIds: string[]
      grants: readonly GrantEvidence[]
      /** Menor fim entre concessões e alocações usadas; `null` = sem fim declarado. */
      validUntil: number | null
    }>
  | Readonly<{ state: 'unavailable' | 'revoked' | 'expired' | 'not_covered' }>

/**
 * Só a camada de licença: união positiva das fontes atuais para o recurso e a ação. Não é decisão
 * de uso (identidade, admissão e controles ficam de fora); serve à decisão, à leitura do
 * responsável, à explicação do Admin e à comparação em sombra.
 */
export function licenseCoverage(
  input: AccessSelection,
  grants: readonly GrantEvidence[] | null,
  at: Date,
): LicenseCoverage {
  const selection = AccessSelectionSchema.parse(input)
  return evaluateGrantCoverage(
    selection,
    grants,
    at,
    (evidence, now) =>
      allocatedToProfile(evidence.grant, evidence.allocation, selection.profileId, now),
    selection.profileId,
  )
}

/** Shared source/version/time union. Each licensing purpose supplies its real beneficiary rule. */
export function evaluateGrantCoverage(
  selection: Pick<AccessSelection, 'resource' | 'action'>,
  grants: readonly GrantEvidence[] | null,
  at: Date,
  appliesToBeneficiary: (evidence: GrantEvidence, now: number) => boolean,
  dependencyProfileId?: string,
): LicenseCoverage {
  const now = at.getTime()
  if (!Number.isFinite(now)) throw new Error('Relógio de autorização inválido.')
  if (grants === null) return { state: 'unavailable' }
  const parsedGrants = z.array(GrantEvidenceSchema).max(1_000).safeParse(grants)
  if (!parsedGrants.success) return { state: 'unavailable' }
  const resource = selection.resource
  const matching: GrantEvidence[] = []
  const ids = new Set<string>()
  let unavailable = false,
    expired = false,
    revoked = false
  for (const evidence of parsedGrants.data) {
    if (ids.has(evidence.grant.id)) return { state: 'unavailable' }
    const grant = evidence.grant
    ids.add(grant.id)
    if (grant.source.kind === 'work_continuity' && !isContinuityAction(selection.action)) continue
    if (!grantResourceCovers(grant.resource, resource) || !grant.actions.includes(selection.action))
      continue
    if (!appliesToBeneficiary(evidence, now)) continue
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
    const dependency = evidence.familyDependency
    if (dependency !== null) {
      // Native continuity verifies the original financial segment in its source adapter.
      // Its fact lease bounds this operation; the old child cutoff is not a new allocation.
      const continuity = grant.source.kind === 'work_continuity'
      if (
        dependency.state === 'unavailable' ||
        dependency.profileId !== dependencyProfileId ||
        (continuity
          ? grant.beneficiary.kind !== 'profile' ||
            grant.beneficiary.profileId !== dependencyProfileId ||
            evidence.allocation !== null
          : grant.beneficiary.kind !== 'family' ||
            dependency.familyId !== grant.beneficiary.familyId) ||
        now < Date.parse(dependency.window.checkedAt) ||
        now >= Date.parse(dependency.window.validUntil)
      ) {
        unavailable = true
        continue
      }
      if (!continuity && now >= Date.parse(dependency.dependentUntil)) {
        expired = true
        continue
      }
    }
    matching.push({ ...evidence, grant })
  }
  if (matching.length > 0) {
    let validUntil: number | null = null
    const earlier = (value: string | null | undefined) => {
      if (value === null || value === undefined) return
      const time = Date.parse(value)
      validUntil = validUntil === null ? time : Math.min(validUntil, time)
    }
    for (const evidence of matching) {
      earlier(evidence.grant.endsAt)
      earlier(evidence.allocation?.endsAt)
      if (evidence.familyDependency?.state === 'known') {
        if (evidence.grant.source.kind !== 'work_continuity')
          earlier(evidence.familyDependency.dependentUntil)
        earlier(evidence.familyDependency.window.validUntil)
      }
    }
    return {
      state: 'covered',
      authority: matching.every((evidence) => evidence.grant.source.kind === 'institution_link')
        ? 'institutional_delegation'
        : 'license',
      sourceGrantIds: matching.map((evidence) => evidence.grant.id).sort(),
      grants: matching,
      validUntil,
    }
  }
  if (unavailable) return { state: 'unavailable' }
  return { state: revoked ? 'revoked' : expired ? 'expired' : 'not_covered' }
}
