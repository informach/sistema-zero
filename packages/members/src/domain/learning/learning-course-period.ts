import type { AccessDecision } from '@sistemazero/core/access-rights'
import { AccessDecisionSchema } from '@sistemazero/core/access-rights'
import { type LicenseCoverage, licenseCoverage } from '../access-rights/access-decision'
import type { AccessSelection, GrantEvidence } from '../access-rights/access-facts'
import { LearningIdentityUnavailableError } from './learning-identity.errors'

export interface LearningCoursePeriod {
  startsAt: string
  /** Fim comercial declarado; não é o prazo curto da autoridade de leitura. */
  endsAt: string | null
}

/** Qualified grants and their commercial interval, separate from the factual operation lease. */
export type LearningCourseLicenseCoverage =
  | (Extract<LicenseCoverage, { state: 'covered' }> & { period: LearningCoursePeriod })
  | Exclude<LicenseCoverage, { state: 'covered' }>

/** Projeta somente as fontes positivas ainda correlacionadas com a decisão desta requisição. */
export function learningCoursePeriod(
  selection: AccessSelection,
  input: Extract<AccessDecision, { status: 'allowed' }>,
  evidence: readonly GrantEvidence[],
  at: Date,
): LearningCoursePeriod {
  const parsed = AccessDecisionSchema.safeParse(input),
    now = at.getTime()
  if (
    !parsed.success ||
    parsed.data.status !== 'allowed' ||
    !Number.isFinite(now) ||
    now >= Date.parse(parsed.data.validUntil) ||
    !parsed.data.actions.includes(selection.action)
  )
    throw new LearningIdentityUnavailableError()
  const decision = parsed.data,
    coverage = licenseCoverage(selection, evidence, at)
  if (
    coverage.state !== 'covered' ||
    coverage.authority !== decision.authority ||
    coverage.sourceGrantIds.length !== decision.sourceGrantIds.length ||
    coverage.sourceGrantIds.some((id) => !decision.sourceGrantIds.includes(id))
  )
    throw new LearningIdentityUnavailableError()
  return learningCoursePeriodForCoverage(coverage)
}

/** Commercial projection after license qualification; never uses the short factual lease. */
export function learningCoursePeriodForCoverage(
  coverage: Extract<LicenseCoverage, { state: 'covered' }>,
): LearningCoursePeriod {
  if (!coverage.grants.length) throw new LearningIdentityUnavailableError()
  // Todas as fontes usadas cobrem agora; seus intervalos se intersectam neste instante.
  // A união não pode incorporar concessões futuras separadas por uma lacuna não paga.
  const intervals = coverage.grants.map((item) => ({
    start: Math.max(
      Date.parse(item.grant.startsAt),
      item.allocation ? Date.parse(item.allocation.startsAt) : -Infinity,
    ),
    end: Math.min(
      item.grant.endsAt === null ? Infinity : Date.parse(item.grant.endsAt),
      item.allocation?.endsAt ? Date.parse(item.allocation.endsAt) : Infinity,
      item.grant.source.kind !== 'work_continuity' && item.familyDependency?.state === 'known'
        ? Date.parse(item.familyDependency.dependentUntil)
        : Infinity,
    ),
  }))
  const start = Math.min(...intervals.map((item) => item.start)),
    end = Math.max(...intervals.map((item) => item.end))
  return {
    startsAt: new Date(start).toISOString(),
    endsAt: end === Infinity ? null : new Date(end).toISOString(),
  }
}
