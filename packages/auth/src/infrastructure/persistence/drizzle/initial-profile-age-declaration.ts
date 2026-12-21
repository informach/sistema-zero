import {
  type InitialProfileAgeDeclaration,
  InitialProfileAgeDeclarationSchema,
} from '@sistemazero/core/assurance'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, sql } from 'drizzle-orm'
import { buildAgeAssessment } from '../../../domain/assurance/age-assessment'
import {
  AgeAssessmentConflictError,
  ProfileAgeNotCoveredError,
} from '../../../domain/assurance/age-assessment.errors'
import { requireDeclaredEducationPolicy } from '../../../domain/assurance/declared-education-policy'
import { profileAgeBandAt } from '../../../domain/assurance/profile-age-band'
import { readAssurancePolicyDocument } from './assurance-policy.repository'
import type { Database } from './db'
import { assuranceDecisionRevocations, assuranceDecisions, assuranceEvidence } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Only called while atomically inserting a NEW profile; never overwrites an existing assessment. */
export async function recordInitialProfileAgeDeclaration(
  tx: Transaction,
  input: {
    declaration: InitialProfileAgeDeclaration
    profileId: string
    birthDate: string | null
    actorId: string
    requestId: string
    creationRequestHash: string
    now: Date
    newId: () => string
  },
) {
  const declaration = InitialProfileAgeDeclarationSchema.parse(input.declaration)
  // Same policy fence as publication/withdrawal and manual assessment.
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended('assurance-policy:educational_access:profile', 0))`,
  )
  const policy = requireDeclaredEducationPolicy(
    await readAssurancePolicyDocument(tx, declaration.policyId),
    declaration,
  )
  // A mesma faixa e política da ativação. A recusa reverte também o perfil e a guarda
  // nesta transação, antes de iniciar a reserva de uma vaga.
  const ageBand = profileAgeBandAt(input.birthDate, input.now)
  if (ageBand && !policy.rules.allowedAgeBands.includes(ageBand))
    throw new ProfileAgeNotCoveredError()
  const [existing] = await tx
    .select({ id: assuranceEvidence.id })
    .from(assuranceEvidence)
    .where(
      and(
        eq(assuranceEvidence.recordedBy, input.actorId),
        eq(assuranceEvidence.requestId, input.requestId),
      ),
    )
  const [revocation] = await tx
    .select({ id: assuranceDecisionRevocations.id })
    .from(assuranceDecisionRevocations)
    .where(
      and(
        eq(assuranceDecisionRevocations.revokedBy, input.actorId),
        eq(assuranceDecisionRevocations.requestId, input.requestId),
      ),
    )
  if (existing || revocation) throw new AgeAssessmentConflictError()
  const reviewNote =
    'Nascimento informado pelo responsável na criação do perfil; declaração sem verificação suficiente.'
  const command = {
    requestId: input.requestId,
    subject: { kind: 'profile' as const, profileId: input.profileId },
    expectedProfileAgeVersion: 1,
    policyId: policy.id,
    methodRef: declaration.methodRef,
    outcome: 'declared' as const,
    ageBand,
    expiresAt: new Date(input.now.getTime() + policy.rules.maxValiditySeconds * 1000).toISOString(),
    reviewNote,
  }
  const assessment = buildAgeAssessment({
    command,
    policy,
    assessmentId: input.newId(),
    evidenceId: input.newId(),
    now: input.now,
  })
  const requestHash = sha256Hex(
    JSON.stringify({
      operation: 'initial_profile_age_declaration',
      actorId: input.actorId,
      creationRequestHash: input.creationRequestHash,
      command,
    }),
  )
  await tx.insert(assuranceEvidence).values({
    id: assessment.evidenceRef,
    profileId: input.profileId,
    accountId: null,
    profileAgeVersion: 1,
    policyId: policy.id,
    methodRef: declaration.methodRef,
    methodKind: 'declared_age',
    outcome: 'declared',
    ageBand: assessment.ageBand,
    recordedBy: input.actorId,
    recordedAt: input.now,
    reviewNote,
    requestId: input.requestId,
    requestHash,
  })
  await tx.insert(assuranceDecisions).values({
    id: assessment.id,
    evidenceId: assessment.evidenceRef,
    assessedAt: input.now,
    expiresAt: new Date(assessment.expiresAt),
  })
  return assessment
}
