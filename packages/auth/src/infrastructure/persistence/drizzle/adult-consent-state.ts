import {
  type ConsentDecision,
  type ConsentSelection,
  CurrentConsentStateSchema,
  consentContextKey,
  resolveCurrentConsent,
} from '@sistemazero/core/consents'
import { sha256Hex } from '@sistemazero/core/security'
import { and, desc, eq, inArray, lte, or } from 'drizzle-orm'
import { adultLearnerOwnerPredicate } from './adult-learner-study-state'
import { consentDecisionView, consentPolicyView } from './consent-state'
import type { Database } from './db'
import { consentPolicies, profileAdultOwners, profileConsentDecisions, profiles } from './schema'

export function consentSelectionKey(selection: ConsentSelection) {
  return `${selection.profileId}:${selection.purpose}:${consentContextKey(selection.context)}`
}

export type AdultConsentFacts = {
  state: ReturnType<typeof CurrentConsentStateSchema.parse>
  policy: typeof consentPolicies.$inferSelect | null
  decisions: ConsentDecision[]
  custodyKind: (typeof profiles.$inferSelect)['custodyKind']
}

/**
 * Fonte própria compartilhada por revisão e projeção de privacidade. Três consultas por lote,
 * sem uma consulta por perfil/finalidade. O chamador fornece a mesma transação RR e o instante.
 */
export async function readAdultConsentFacts(
  tx: Pick<Database, 'select' | 'selectDistinctOn'>,
  selections: readonly ConsentSelection[],
  now: Date,
) {
  if (selections.length > 1_000 || !Number.isFinite(now.getTime()))
    throw new Error('Lote de consentimentos inválido.')
  const result = new Map<string, AdultConsentFacts>()
  if (selections.length === 0) return result
  const subjects = await tx
    .select({
      profileId: profiles.id,
      custodyKind: profiles.custodyKind,
      owner: {
        userId: profileAdultOwners.userId,
        authorizationVersion: profileAdultOwners.version,
      },
    })
    .from(profiles)
    .leftJoin(
      profileAdultOwners,
      and(
        eq(profileAdultOwners.profileId, profiles.id),
        adultLearnerOwnerPredicate(profileAdultOwners.userId, now),
      ),
    )
    .where(
      and(
        inArray(profiles.id, [...new Set(selections.map((s) => s.profileId))]),
        eq(profiles.status, 'active'),
      ),
    )
  const policies = await tx
    .select()
    .from(consentPolicies)
    .where(
      and(
        eq(consentPolicies.authorKind, 'adult_learner'),
        eq(consentPolicies.state, 'published'),
        lte(consentPolicies.publishedAt, now),
        inArray(consentPolicies.purpose, [...new Set(selections.map((s) => s.purpose))]),
        inArray(consentPolicies.contextKind, [...new Set(selections.map((s) => s.context.kind))]),
      ),
    )
  const records = await tx
    .selectDistinctOn(
      [
        profileConsentDecisions.profileId,
        profileConsentDecisions.purpose,
        profileConsentDecisions.contextKey,
      ],
      { decision: profileConsentDecisions },
    )
    .from(profileConsentDecisions)
    .innerJoin(
      profileAdultOwners,
      and(
        eq(profileAdultOwners.profileId, profileConsentDecisions.profileId),
        eq(profileAdultOwners.userId, profileConsentDecisions.userId),
      ),
    )
    .where(
      and(
        eq(profileConsentDecisions.authorKind, 'adult_learner'),
        or(
          ...selections.map((selection) =>
            and(
              eq(profileConsentDecisions.profileId, selection.profileId),
              eq(profileConsentDecisions.purpose, selection.purpose),
              inArray(profileConsentDecisions.contextKey, [
                ...new Set(['platform', consentContextKey(selection.context)]),
              ]),
            ),
          ),
        ),
      ),
    )
    .orderBy(
      profileConsentDecisions.profileId,
      profileConsentDecisions.purpose,
      profileConsentDecisions.contextKey,
      desc(profileConsentDecisions.sequence),
    )
    .limit(selections.length * 2 + 1)
  if (records.length > selections.length * 2)
    throw new Error('Histórico de consentimentos inconsistente.')
  const subjectById = new Map(subjects.map((subject) => [subject.profileId, subject]))
  const policyByScope = new Map(
    policies
      .filter((policy) => sha256Hex(policy.textBody) === policy.textSha256)
      .map((policy) => [`${policy.purpose}:${policy.contextKind}`, policy]),
  )
  const decisionByScope = new Map(
    records.map(({ decision: record }) => [
      `${record.profileId}:${record.purpose}:${record.contextKey}`,
      consentDecisionView(record),
    ]),
  )
  for (const selection of selections) {
    const subject = subjectById.get(selection.profileId)
    if (!subject) continue
    const key = consentSelectionKey(selection),
      generalKey = `${selection.profileId}:${selection.purpose}:platform`
    const decisions = subject.owner
      ? [...new Set([key, generalKey])].flatMap((scope) => {
          const decision = decisionByScope.get(scope)
          return decision && decision.userId === subject.owner?.userId ? [decision] : []
        })
      : []
    const policy = policyByScope.get(`${selection.purpose}:${selection.context.kind}`) ?? null
    const resolution = resolveCurrentConsent({
      selection,
      authorKind: 'adult_learner',
      owner: subject.owner ?? undefined,
      policy: policy ? consentPolicyView(policy) : null,
      decisions,
      guardians: [],
      now,
    })
    let until = now.getTime() + 2_000
    for (const decision of decisions)
      if (
        resolution.state === 'allowed' &&
        resolution.decisionRefs.includes(decision.id) &&
        decision.expiresAt
      )
        until = Math.min(until, Date.parse(decision.expiresAt))
    result.set(key, {
      state: CurrentConsentStateSchema.parse({
        ...resolution,
        selection,
        validUntil: new Date(until).toISOString(),
      }),
      policy,
      decisions,
      custodyKind: subject.custodyKind,
    })
  }
  return result
}
