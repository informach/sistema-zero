import {
  type DeclareExistingProfileAgeCommand,
  DeclareExistingProfileAgeCommandSchema,
  ParentAgeDeclarationReceiptSchema,
  type ParentAgeRegularizationView,
  ParentAgeRegularizationViewSchema,
} from '@sistemazero/core/assurance/parent-age-declaration'
import { type VerifiedActor, VerifiedActorSchema } from '@sistemazero/core/family-identity'
import { and, eq, sql } from 'drizzle-orm'
import { buildAgeAssessment } from '../../../domain/assurance/age-assessment'
import {
  AgeAssessmentConflictError,
  AgeAssessmentUnavailableError,
} from '../../../domain/assurance/age-assessment.errors'
import { requireDeclaredEducationPolicy } from '../../../domain/assurance/declared-education-policy'
import { parentAgeRegularizationState } from '../../../domain/assurance/parent-age-regularization'
import { profileAgeBandAt } from '../../../domain/assurance/profile-age-band'
import { GuardianVersionConflictError } from '../../../domain/family/family.errors'
import type { ParentAgeDeclarationRepository } from '../../../domain/ports/parent-age-declaration.port'
import {
  assessmentById,
  lockOperation,
  lockSubject,
  qualificationFromFacts,
  readCurrentAgeFacts,
} from './age-assessment.repository'
import { readAssurancePolicyDocument } from './assurance-policy.repository'
import type { Database } from './db'
import { readGuardianAuthority } from './family.repository'
import { readForCurrentParent, withCurrentParentCommand } from './parent-session-state'
import {
  assuranceDecisionRevocations,
  assuranceDecisions,
  assuranceEvidence,
  auditLogs,
  profiles,
  users,
} from './schema'

function regularization(facts: Awaited<ReturnType<typeof readCurrentAgeFacts>>, clock: () => Date) {
  const latest = facts.rows[0]
  if (!facts.profile) throw new AgeAssessmentUnavailableError()
  const qualification = qualificationFromFacts(
    facts,
    { kind: 'profile', profileId: facts.profile.id },
    'educational_access',
    clock,
  )
  return {
    status: parentAgeRegularizationState({
      birthDate: facts.profile.birthDate,
      policy: facts.policy,
      qualification,
      latest: latest
        ? {
            assessmentId: latest.decision.id,
            method: latest.evidence.methodKind,
            revoked: latest.revocation !== null,
          }
        : null,
    }),
    validUntil:
      qualification.status === 'confirmed' || qualification.status === 'restricted_education'
        ? Date.parse(qualification.validUntil)
        : Infinity,
  }
}

/** Existing-profile declarations own their protocol; neither financial admission nor staff review. */
export class DrizzleParentAgeDeclarationRepository implements ParentAgeDeclarationRepository {
  constructor(
    private readonly db: Database,
    private readonly newId: () => string,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async review(actorInput: VerifiedActor, profileId: string) {
    const actor = VerifiedActorSchema.parse(actorInput)
    return readForCurrentParent<ParentAgeRegularizationView | null>(
      this.db,
      this.clock,
      actor,
      this.clock(),
      async (tx) => {
        const [profile] = await tx
          .select()
          .from(profiles)
          .where(eq(profiles.id, profileId))
          .limit(1)
        if (
          profile?.status !== 'active' ||
          !['family_account', 'recovery_pending'].includes(profile.custodyKind ?? '')
        )
          return { value: null, validUntil: Infinity }
        const authority = await readGuardianAuthority(
          tx,
          actor.actorId,
          profileId,
          'organize_activities',
          this.clock(),
          false,
        )
        if (authority?.guardian.role !== 'principal') return { value: null, validUntil: Infinity }
        const facts = await readCurrentAgeFacts(
          tx,
          { kind: 'profile', profileId },
          'educational_access',
          this.clock,
        )
        const state = regularization(facts, this.clock)
        return {
          value: ParentAgeRegularizationViewSchema.parse({
            profileId,
            label: profile.publicNickname ?? profile.name,
            birthDate: profile.birthDate,
            profileAgeVersion: profile.ageVersion,
            guardianAuthorizationVersion: authority.guardian.authorizationVersion,
            status: state.status,
          }),
          validUntil: Math.min(authority.validUntil?.getTime() ?? Infinity, state.validUntil),
        }
      },
    )
  }

  async declare(
    actorInput: VerifiedActor,
    profileId: string,
    input: DeclareExistingProfileAgeCommand,
    requestHash: string,
  ) {
    const actor = VerifiedActorSchema.parse(actorInput),
      command = DeclareExistingProfileAgeCommandSchema.parse(input)
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('lock_timeout','5000ms',true)`)
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${actor.actorId}`},0))`,
      )
      await tx.select({ id: users.id }).from(users).where(eq(users.id, actor.actorId)).for('update')
      const [profile] = await tx
        .select()
        .from(profiles)
        .where(eq(profiles.id, profileId))
        .for('update')
      if (
        profile?.status !== 'active' ||
        !['family_account', 'recovery_pending'].includes(profile.custodyKind ?? '')
      )
        return null
      return withCurrentParentCommand(
        tx,
        actor.actorId,
        actor.sessionId,
        this.clock,
        true,
        async ({ now, limitUntil }) => {
          const authority = await readGuardianAuthority(
            tx,
            actor.actorId,
            profileId,
            'organize_activities',
            now,
            false,
          )
          if (authority?.guardian.role !== 'principal') return null
          limitUntil(authority.validUntil)
          await lockOperation(tx, actor.actorId, command.requestId)
          const [previous] = await tx
            .select()
            .from(assuranceEvidence)
            .where(
              and(
                eq(assuranceEvidence.recordedBy, actor.actorId),
                eq(assuranceEvidence.requestId, command.requestId),
              ),
            )
            .limit(1)
          if (previous) {
            if (
              previous.requestHash !== requestHash ||
              previous.profileId !== profileId ||
              previous.methodKind !== 'declared_age'
            )
              throw new AgeAssessmentConflictError()
            const [decision] = await tx
              .select({ id: assuranceDecisions.id })
              .from(assuranceDecisions)
              .where(eq(assuranceDecisions.evidenceId, previous.id))
              .limit(1)
            const row = decision ? await assessmentById(tx, decision.id) : null
            if (!row || row.evidence.id !== previous.id) throw new AgeAssessmentUnavailableError()
            return ParentAgeDeclarationReceiptSchema.parse({
              requestId: command.requestId,
              profileId,
              profileAgeVersion: previous.profileAgeVersion,
              assessmentId: row.decision.id,
              recordedAt: previous.recordedAt.toISOString(),
            })
          }
          const [revokedNonce] = await tx
            .select({ id: assuranceDecisionRevocations.id })
            .from(assuranceDecisionRevocations)
            .where(
              and(
                eq(assuranceDecisionRevocations.revokedBy, actor.actorId),
                eq(assuranceDecisionRevocations.requestId, command.requestId),
              ),
            )
            .limit(1)
          if (revokedNonce) throw new AgeAssessmentConflictError()
          if (authority.guardian.authorizationVersion !== command.expectedGuardianVersion)
            throw new GuardianVersionConflictError()
          if (profile.ageVersion !== command.expectedProfileAgeVersion)
            throw new AgeAssessmentConflictError()
          await lockSubject(tx, { kind: 'profile', profileId }, 'educational_access')
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended('assurance-policy:educational_access:profile',0))`,
          )
          const policy = requireDeclaredEducationPolicy(
            await readAssurancePolicyDocument(tx, command.declaration.policyId),
            command.declaration,
          )
          const facts = await readCurrentAgeFacts(
            tx,
            { kind: 'profile', profileId },
            'educational_access',
            this.clock,
          )
          if (facts.policy?.id !== policy.id) throw new AgeAssessmentConflictError()
          const status = regularization(facts, this.clock).status
          if (status.state === 'temporarily_unavailable') throw new AgeAssessmentUnavailableError()
          if (status.state !== 'declaration_available') throw new AgeAssessmentConflictError()
          const at = facts.at
          const reviewNote =
            'Nascimento reafirmado pelo responsável para perfil existente; declaração sem verificação suficiente.'
          const assessment = buildAgeAssessment({
            command: {
              requestId: command.requestId,
              subject: { kind: 'profile', profileId },
              expectedProfileAgeVersion: profile.ageVersion,
              policyId: policy.id,
              methodRef: command.declaration.methodRef,
              outcome: 'declared',
              ageBand: profileAgeBandAt(profile.birthDate, at),
              expiresAt: new Date(
                at.getTime() + policy.rules.maxValiditySeconds * 1000,
              ).toISOString(),
              reviewNote,
            },
            policy,
            assessmentId: this.newId(),
            evidenceId: this.newId(),
            now: at,
          })
          // Only the eligible declaration can be replaced, in the same transaction as its successor.
          for (const prior of facts.rows.filter((row) => row.revocation === null)) {
            if (prior.evidence.methodKind !== 'declared_age' || prior.decision.assessedAt > at)
              throw new AgeAssessmentUnavailableError()
            await tx.insert(assuranceDecisionRevocations).values({
              id: this.newId(),
              decisionId: prior.decision.id,
              requestId: this.newId(),
              requestHash,
              revokedBy: actor.actorId,
              revokedAt: at,
              reason: 'subject_request',
            })
          }
          await tx.insert(assuranceEvidence).values({
            id: assessment.evidenceRef,
            profileId,
            accountId: null,
            profileAgeVersion: profile.ageVersion,
            policyId: policy.id,
            methodRef: command.declaration.methodRef,
            methodKind: 'declared_age',
            outcome: 'declared',
            ageBand: assessment.ageBand,
            recordedBy: actor.actorId,
            recordedAt: at,
            reviewNote,
            requestId: command.requestId,
            requestHash,
          })
          await tx.insert(assuranceDecisions).values({
            id: assessment.id,
            evidenceId: assessment.evidenceRef,
            assessedAt: at,
            expiresAt: new Date(assessment.expiresAt),
          })
          await tx.insert(auditLogs).values({
            id: this.newId(),
            actorId: actor.actorId,
            targetId: assessment.id,
            requestId: command.requestId,
            action: 'auth.age_declaration.recorded',
            method: 'POST',
            path: '/auth/parents/profiles/:id/age-declaration',
            status: 200,
            createdAt: at,
          })
          limitUntil(new Date(assessment.expiresAt))
          return ParentAgeDeclarationReceiptSchema.parse({
            requestId: command.requestId,
            profileId,
            profileAgeVersion: profile.ageVersion,
            assessmentId: assessment.id,
            recordedAt: at.toISOString(),
          })
        },
      )
    })
  }
}
