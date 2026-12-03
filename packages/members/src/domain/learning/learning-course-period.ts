import type { AccessDecision } from '@sistemazero/core/access-rights'
import { AccessDecisionSchema } from '@sistemazero/core/access-rights'
import { licenseCoverage } from '../access-rights/access-decision'
import type { AccessSelection, GrantEvidence } from '../access-rights/access-facts'
import { LearningIdentityUnavailableError } from './learning-identity.errors'

export interface LearningCoursePeriod {
  startsAt: string
  /** Fim comercial declarado; não é o prazo curto da autoridade de leitura. */
  endsAt: string | null
}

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
    ),
  }))
  const start = Math.min(...intervals.map((item) => item.start)),
    end = Math.max(...intervals.map((item) => item.end))
  return {
    startsAt: new Date(start).toISOString(),
    endsAt: end === Infinity ? null : new Date(end).toISOString(),
  }
}
