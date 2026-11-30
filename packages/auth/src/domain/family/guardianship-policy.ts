import {
  type GuardianCreationDeclarationCommand,
  GuardianCreationDeclarationCommandSchema,
  type GuardianshipPolicyBody,
  GuardianshipPolicyBodySchema,
  type GuardianshipPolicyDocument,
  GuardianshipPolicyDocumentSchema,
  INITIAL_GUARDIAN_BASIS,
  INITIAL_GUARDIAN_METHOD,
  INITIAL_GUARDIAN_PURPOSE,
} from '@sistemazero/core/guardianship'
import { sha256Hex } from '@sistemazero/core/security'
import {
  GuardianshipPolicyConflictError,
  GuardianshipPolicyIntegrityError,
} from './guardianship-policy.errors'

/** Exact, inspectable document; permission order has no meaning. */
export function canonicalGuardianshipPolicy(input: GuardianshipPolicyBody): string {
  const body = GuardianshipPolicyBodySchema.parse({
    policyVersion: input.policyVersion,
    textVersion: input.textVersion,
    textBody: input.textBody,
    rules: input.rules,
  })
  return JSON.stringify({
    ...body,
    rules: { ...body.rules, permissions: [...body.rules.permissions].sort() },
  })
}
export function guardianshipPolicyHash(body: GuardianshipPolicyBody) {
  return sha256Hex(canonicalGuardianshipPolicy(body))
}

/** DB writer must supply the actual published document and real session/subject evidence. */
export function evaluateInitialDeclaration(input: {
  policy: GuardianshipPolicyDocument
  declaration: GuardianCreationDeclarationCommand
  now: Date
}) {
  const policy = GuardianshipPolicyDocumentSchema.parse(input.policy),
    declaration = GuardianCreationDeclarationCommandSchema.parse(input.declaration),
    now = new Date(input.now.getTime())
  if (!Number.isFinite(now.getTime()) || guardianshipPolicyHash(policy) !== policy.bodySha256)
    throw new GuardianshipPolicyIntegrityError()
  if (
    policy.state !== 'published' ||
    !policy.publication ||
    policy.id !== declaration.policyId ||
    policy.policyVersion !== declaration.policyVersion ||
    policy.textVersion !== declaration.textVersion ||
    policy.bodySha256 !== declaration.reviewedBodySha256 ||
    Date.parse(policy.publication.reviewedAt) > now.getTime()
  )
    throw new GuardianshipPolicyConflictError()
  const accepted = policy.rules.declarationResult === 'accept_scoped_declaration'
  return {
    state: accepted ? ('confirmed' as const) : ('inconclusive' as const),
    method: INITIAL_GUARDIAN_METHOD,
    activationBasis: INITIAL_GUARDIAN_BASIS,
    purpose: INITIAL_GUARDIAN_PURPOSE,
    permissions: accepted ? [...policy.rules.permissions] : [],
    expiresAt:
      policy.rules.validitySeconds === null
        ? null
        : new Date(now.getTime() + policy.rules.validitySeconds * 1000).toISOString(),
  }
}
