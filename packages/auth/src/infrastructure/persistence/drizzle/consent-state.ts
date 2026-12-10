import {
  type ConsentDecision,
  ConsentDecisionSchema,
  ConsentPolicySchema,
  type ConsentSelection,
} from '@sistemazero/core/consents'
import type { consentPolicies, profileConsentDecisions } from './schema'

export function consentDecisionView(
  row: typeof profileConsentDecisions.$inferSelect,
): ConsentDecision {
  let context: ConsentSelection['context']
  if (row.contextKey === 'platform') context = { kind: 'platform' }
  else if (row.contextKey.startsWith('workshop_session:'))
    context = {
      kind: 'workshop_session',
      sessionId: row.contextKey.slice('workshop_session:'.length),
    }
  else if (row.contextKey.startsWith('institution:'))
    context = { kind: 'institution', institutionId: row.contextKey.slice('institution:'.length) }
  else throw new Error('Contexto de consentimento persistido inválido.')
  return ConsentDecisionSchema.parse({
    id: row.id,
    profileId: row.profileId,
    userId: row.userId,
    purpose: row.purpose,
    context,
    decision: row.decision,
    sequence: row.sequence,
    guardianAuthorizationVersion: row.guardianAuthorizationVersion,
    authorityDecisionRef: row.authorityDecisionRef,
    ...(row.authorKind === 'adult_learner'
      ? { ownerAuthorizationVersion: row.ownerAuthorizationVersion }
      : {}),
    policyId: row.policyId,
    policyVersion: row.policyVersion,
    textVersion: row.textVersion,
    textSha256: row.textSha256,
    replacesDecisionId: row.replacesDecisionId,
    createdAt: row.createdAt.toISOString(),
    expiresAt: row.expiresAt?.toISOString() ?? null,
  })
}

export function consentPolicyView(row: typeof consentPolicies.$inferSelect) {
  return ConsentPolicySchema.parse({
    id: row.id,
    purpose: row.purpose,
    contextKind: row.contextKind,
    ...(row.authorKind === 'adult_learner' ? { authorKind: row.authorKind } : {}),
    policyVersion: row.policyVersion,
    textVersion: row.textVersion,
    textSha256: row.textSha256,
    state: row.state,
  })
}
