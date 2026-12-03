import { type VerifiedActor, VerifiedActorSchema } from '@sistemazero/core/family-identity'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import {
  FamilyProfilePreparationSchema,
  type PrepareFamilyProfileCommand,
  PrepareFamilyProfileCommandSchema,
} from '@sistemazero/core/profile-admission'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, sql } from 'drizzle-orm'
import { FamilyStateConflictError } from '../../../domain/family/family.errors'
import { evaluateInitialDeclaration } from '../../../domain/family/guardianship-policy'
import { GuardianshipPolicyConflictError } from '../../../domain/family/guardianship-policy.errors'
import type { FamilyProfileCreationRepository } from '../../../domain/ports/family-profile-creation-repository.port'
import { ProfileAggregate } from '../../../domain/profile/profile.aggregate'
import {
  ProfileCreationConflictError,
  ProfileNotFoundError,
} from '../../../domain/profile/profile.errors'
import type { Database } from './db'
import { readGuardianAuthority } from './family.repository'
import { readGuardianshipPolicyDocument } from './guardianship-policy.repository'
import { recordInitialProfileAgeDeclaration } from './initial-profile-age-declaration'
import { withCurrentParentCommand } from './parent-session-state'
import { assertProfileRequestOpen } from './profile-request-fence'
import {
  auditLogs,
  familyAccounts,
  familyMembers,
  guardianAuthorities,
  guardianCreationDeclarations,
  profileAdmissionAttempts,
  profileAdmissions,
  profileCreationIntents,
  profileGuardians,
  profiles,
  users,
} from './schema'

/** Preparation has no remote effect. The legacy worker cannot claim these explicit-custody jobs. */
export class DrizzleFamilyProfileCreationRepository implements FamilyProfileCreationRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    private readonly newId: () => string,
  ) {}

  async prepare(actorInput: VerifiedActor, input: PrepareFamilyProfileCommand) {
    const actor = VerifiedActorSchema.parse(actorInput),
      command = PrepareFamilyProfileCommandSchema.parse(input)
    if (actor.kind !== 'adult' || actor.effectiveProfileId !== null || actor.supportCaseId !== null)
      throw new UnauthorizedError('Entre novamente na área dos responsáveis.')
    const requestHash = sha256Hex(JSON.stringify(command))
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout = '2s'`)
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${actor.actorId}`}, 0))`,
      )
      await tx.select({ id: users.id }).from(users).where(eq(users.id, actor.actorId)).for('update')
      return withCurrentParentCommand(
        tx,
        actor.actorId,
        actor.sessionId,
        this.clock,
        true,
        async ({ now, limitUntil }) => {
          await assertProfileRequestOpen(tx, actor.actorId, {
            kind: 'create',
            requestId: command.requestId,
          })
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`family:${command.familyId}`}, 0))`,
          )
          const [family] = await tx
            .select()
            .from(familyAccounts)
            .where(eq(familyAccounts.id, command.familyId))
            .for('update')
          const [membership] = await tx
            .select()
            .from(familyMembers)
            .where(
              and(
                eq(familyMembers.familyId, command.familyId),
                eq(familyMembers.userId, actor.actorId),
              ),
            )
            .for('update')
          if (
            family?.state !== 'active' ||
            !membership ||
            !membership.permissions.includes('manage_family') ||
            membership.startsAt > now ||
            (membership.endsAt !== null && membership.endsAt <= now)
          )
            throw new ForbiddenError('Esta conta não pode preparar perfis nesta família.')
          limitUntil(membership.endsAt)
          const [existing] = await tx
            .select()
            .from(profileCreationIntents)
            .where(
              and(
                eq(profileCreationIntents.userId, actor.actorId),
                eq(profileCreationIntents.requestId, command.requestId),
              ),
            )
          if (existing) {
            if (existing.requestHash !== requestHash) throw new ProfileCreationConflictError()
            const [profile] = await tx
              .select()
              .from(profiles)
              .where(eq(profiles.id, existing.profileId))
              .for('update')
            if (
              profile?.status !== 'active' ||
              profile.custodyKind !== 'family_account' ||
              profile.familyId !== existing.familyId
            )
              throw new ProfileNotFoundError()
            const [proof] = await tx
              .select()
              .from(guardianAuthorities)
              .where(eq(guardianAuthorities.id, existing.authorityRef))
            const [guardian] = await tx
              .select()
              .from(profileGuardians)
              .where(
                and(
                  eq(profileGuardians.profileId, existing.profileId),
                  eq(profileGuardians.userId, actor.actorId),
                ),
              )
            const authority = guardian?.permissions[0]
              ? await readGuardianAuthority(
                  tx,
                  actor.actorId,
                  existing.profileId,
                  guardian.permissions[0],
                  now,
                  false,
                )
              : null
            limitUntil(authority?.validUntil ?? null)
            return FamilyProfilePreparationSchema.parse({
              requestId: command.requestId,
              profileId: existing.profileId,
              familyId: existing.familyId,
              admission: profile.admissionState,
              responsibility:
                proof?.state === 'confirmed' && authority ? 'confirmed' : 'regularization_required',
            })
          }
          if (family.version !== command.expectedFamilyVersion) throw new FamilyStateConflictError()
          const [otherRequest] = await tx
            .select({ id: profileAdmissions.profileId })
            .from(profileAdmissions)
            .where(
              and(
                eq(profileAdmissions.accountUserId, actor.actorId),
                eq(profileAdmissions.requestId, command.requestId),
              ),
            )
          if (otherRequest) throw new ProfileCreationConflictError()
          // Serializes with policy publication/withdrawal until this acceptance commits.
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended('guardianship-policy-published', 0))`,
          )
          const policy = await readGuardianshipPolicyDocument(tx, command.declaration.policyId)
          if (!policy?.publication) throw new GuardianshipPolicyConflictError()
          const decision = evaluateInitialDeclaration({
            policy,
            declaration: command.declaration,
            now,
          })
          const profile = ProfileAggregate.create({
            id: this.newId(),
            accountUserId: actor.actorId,
            ...command.child,
            now,
          }).toSnapshot()
          const declarationId = this.newId(),
            authorityId = this.newId()
          // accountUserId is a historical creator snapshot, never a family ID or guardianship proof.
          await tx
            .insert(profiles)
            .values({ ...profile, familyId: family.id, custodyKind: 'family_account' })
          await tx.insert(guardianCreationDeclarations).values({
            id: declarationId,
            profileId: profile.id,
            familyId: family.id,
            userId: actor.actorId,
            sessionId: actor.sessionId,
            requestId: command.requestId,
            policyId: policy.id,
            policyReviewRef: policy.publication.id,
            bodySha256: policy.bodySha256,
            acceptedAt: now,
          })
          const expiresAt = decision.expiresAt === null ? null : new Date(decision.expiresAt)
          limitUntil(expiresAt)
          await tx.insert(guardianAuthorities).values({
            id: authorityId,
            profileId: profile.id,
            userId: actor.actorId,
            method: decision.method,
            purpose: decision.purpose,
            state: decision.state,
            policyVersion: policy.policyVersion,
            evidenceRef: declarationId,
            creationDeclarationRef: declarationId,
            assessedAt: now,
            expiresAt,
          })
          if (decision.state === 'confirmed')
            await tx.insert(profileGuardians).values({
              profileId: profile.id,
              userId: actor.actorId,
              role: 'principal',
              state: 'active',
              permissions: decision.permissions,
              authorityDecisionRef: authorityId,
              activationBasis: decision.activationBasis,
              acceptedAt: now,
              startsAt: now,
            })
          const age = await recordInitialProfileAgeDeclaration(tx, {
            declaration: command.ageDeclaration,
            profileId: profile.id,
            birthDate: profile.birthDate,
            actorId: actor.actorId,
            requestId: command.requestId,
            creationRequestHash: requestHash,
            now,
            newId: this.newId,
          })
          limitUntil(new Date(age.expiresAt))
          const allocationId = this.newId(),
            reservationOperationId = this.newId(),
            attemptId = this.newId()
          await tx.insert(profileCreationIntents).values({
            profileId: profile.id,
            userId: actor.actorId,
            requestId: command.requestId,
            requestHash,
            familyId: family.id,
            familyVersion: family.version,
            authorityRef: authorityId,
            sourceKind: command.source.kind,
            sourceId: command.source.id,
            sourceVersion: command.source.version,
            allocationId,
            reservationOperationId,
            createdAt: now,
          })
          await tx.insert(profileAdmissionAttempts).values({
            id: attemptId,
            profileId: profile.id,
            userId: actor.actorId,
            authorityRef: authorityId,
            sourceKind: command.source.kind,
            sourceId: command.source.id,
            sourceVersion: command.source.version,
            allocationId,
            reservationOperationId,
            cancellationOperationId: this.newId(),
            materializationOperationId: this.newId(),
            state: 'pending',
            createdAt: now,
            updatedAt: now,
          })
          await tx.insert(profileAdmissions).values({
            profileId: profile.id,
            accountUserId: actor.actorId,
            requestId: command.requestId,
            requestHash,
            currentAttemptId: attemptId,
            nextAttemptAt: now,
            createdAt: now,
            updatedAt: now,
          })
          await tx.insert(auditLogs).values({
            id: this.newId(),
            actorId: actor.actorId,
            action: 'auth.family_profile.prepared',
            method: 'POST',
            path: '/auth/families/profiles',
            targetId: profile.id,
            requestId: command.requestId,
            status: 202,
            createdAt: now,
          })
          return FamilyProfilePreparationSchema.parse({
            requestId: command.requestId,
            profileId: profile.id,
            familyId: family.id,
            admission: 'pending',
            responsibility:
              decision.state === 'confirmed' ? 'confirmed' : 'regularization_required',
          })
        },
      )
    })
  }
}
