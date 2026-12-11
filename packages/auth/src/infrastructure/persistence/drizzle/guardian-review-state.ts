import { familyDependentStage } from '@sistemazero/core/family-continuity'
import type { ProfileGuardianPermission } from '@sistemazero/core/family-identity'
import {
  GuardianReviewInspectionSchema,
  GuardianReviewReceiptSchema,
} from '@sistemazero/core/family-identity/guardian-review'
import { ForbiddenError } from '@sistemazero/core/http'
import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { and, eq, type SQLWrapper, sql } from 'drizzle-orm'
import { GuardianVersionConflictError } from '../../../domain/family/family.errors'
import type { RegularSessionActor } from '../../../domain/ports/regular-session-step-up-repository.port'
import { ProfileNotFoundError } from '../../../domain/profile/profile.errors'
import { activeAccountPredicate } from './account-deletion-state'
import { guardianParentalAgeDeadline } from './guardian-age-state'
import type { GuardianCommandContext, GuardianTransaction } from './guardian-governance-state'
import {
  familyMembers,
  guardianAuthorities,
  type guardianReviewCases,
  profileAdultOwners,
  profileGuardians,
  profiles,
  userDeletionReceipts,
  users,
} from './schema'
import { readCurrentStaffSession } from './staff-session-state'

export type GuardianReviewRow = typeof guardianReviewCases.$inferSelect
export type GuardianReviewContext = Pick<
  GuardianCommandContext,
  'profileId' | 'now' | 'narrow' | 'budget'
>
export const reviewHash = (kind: string, actor: RegularSessionActor, command: unknown) =>
  sha256Hex(JSON.stringify({ kind, userId: actor.userId, command }))

/** Fatos exclusivos da pessoa/perfil. Mudança de outro responsável não veta reconhecimento. */
export async function readReviewSubject(
  tx: GuardianTransaction,
  context: GuardianReviewContext,
  userId: string,
) {
  await context.budget()
  const [row] = await tx
    .select({
      profile: {
        id: profiles.id,
        name: profiles.name,
        birthDate: profiles.birthDate,
        ageVersion: profiles.ageVersion,
        custodyKind: profiles.custodyKind,
        familyId: profiles.familyId,
        accountUserId: profiles.accountUserId,
      },
      target: {
        userId: sql<string>`${userId}::uuid`,
        firstName: sql<string>`coalesce(${users.firstName},'Conta')`,
        lastName: sql<string>`coalesce(${users.lastName},'encerrada')`,
        active: sql<boolean>`coalesce((${activeAccountPredicate()} and not exists (
        select 1 from ${userDeletionReceipts} where ${userDeletionReceipts.userId}=${users.id}
      )),false)`,
      },
      guardian: profileGuardians,
      authority: guardianAuthorities,
    })
    .from(profiles)
    .leftJoin(users, eq(users.id, userId))
    .leftJoin(
      profileGuardians,
      and(eq(profileGuardians.profileId, profiles.id), eq(profileGuardians.userId, userId)),
    )
    .leftJoin(
      guardianAuthorities,
      eq(guardianAuthorities.id, profileGuardians.authorityDecisionRef),
    )
    .where(and(eq(profiles.id, context.profileId), eq(profiles.status, 'active')))
    .limit(1)
  if (!row || !['family_account', 'recovery_pending'].includes(row.profile.custodyKind ?? ''))
    throw new ProfileNotFoundError()
  context.now()
  return row
}
export type GuardianReviewSubject = Awaited<ReturnType<typeof readReviewSubject>>
export function reviewTargetLabel(subject: GuardianReviewSubject) {
  return (
    `${subject.target.firstName} ${subject.target.lastName}`.trim() || 'Conta sem nome informado'
  )
}

export function reviewSubjectHash(
  subject: GuardianReviewSubject,
  permissions: readonly ProfileGuardianPermission[],
) {
  return sha256Hex(
    JSON.stringify({
      profile: {
        id: subject.profile.id,
        birthDate: subject.profile.birthDate,
        ageVersion: subject.profile.ageVersion,
        custodyKind: subject.profile.custodyKind,
        familyId: subject.profile.familyId,
      },
      userId: subject.target.userId,
      active: subject.target.active,
      guardian: subject.guardian,
      authority: subject.authority,
      permissions: [...permissions].sort(),
    }),
  )
}

export function requireReviewMinor(context: GuardianReviewContext, subject: GuardianReviewSubject) {
  if (familyDependentStage(subject.profile.birthDate, saoPauloDayKey(context.now())) !== 'minor')
    throw new GuardianVersionConflictError()
  context.narrow(guardianParentalAgeDeadline(subject.profile.birthDate, context.now(), null))
  context.now()
}

/** Relacionamento pessoal histórico também impede revisar o caso como operador. */
export function reviewStaffConflict(
  userId: string,
  profileId: string | SQLWrapper,
  familyId: string | null | SQLWrapper,
  creatorId: string | null | SQLWrapper,
) {
  return sql<boolean>`coalesce(${creatorId}=${userId},false)
    or exists(select 1 from ${profileAdultOwners} where ${profileAdultOwners.profileId}=${profileId} and ${profileAdultOwners.userId}=${userId})
    or exists(select 1 from ${profileGuardians} where ${profileGuardians.profileId}=${profileId} and ${profileGuardians.userId}=${userId})
    or exists(select 1 from ${familyMembers} where ${familyMembers.familyId}=${familyId} and ${familyMembers.userId}=${userId})`
}

export async function requireReviewStaff(
  tx: GuardianTransaction,
  context: Pick<GuardianReviewContext, 'now' | 'narrow' | 'budget'>,
  actor: RegularSessionActor,
  subject?: GuardianReviewSubject,
) {
  await context.budget()
  const session = await readCurrentStaffSession(tx, { actor }, context.now())
  if (!session || !TEAM_ADMIN_ROLES.some((role) => role === session.role))
    throw new ForbiddenError('Use sua conta atual da equipe autorizada.')
  context.narrow(session.expiresAt)
  if (subject) {
    await context.budget()
    const [personal] = await tx
      .select({
        blocked: reviewStaffConflict(
          actor.userId,
          subject.profile.id,
          subject.profile.familyId,
          subject.profile.accountUserId,
        ),
      })
      .from(profiles)
      .where(eq(profiles.id, subject.profile.id))
      .limit(1)
    if (!personal || personal.blocked || actor.userId === subject.target.userId)
      throw new ForbiddenError('Outro operador deve conferir este caso por haver vínculo pessoal.')
  }
  context.now()
}

export function guardianReviewReceipt(row: GuardianReviewRow, now: Date) {
  return GuardianReviewReceiptSchema.parse({
    caseId: row.id,
    profileId: row.profileId,
    profileLabel: row.profileLabel,
    targetUserId: row.targetUserId,
    reason: row.reason,
    operation: row.operation,
    state:
      ['pending_review', 'awaiting_acceptance'].includes(row.state) && row.expiresAt <= now
        ? 'expired'
        : row.state,
    permissions: row.proposedPermissions,
    version: row.version,
    createdAt: row.createdAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
    reviewedAt: row.reviewedAt?.toISOString() ?? null,
    completedAt: row.completedAt?.toISOString() ?? null,
    resultGuardianVersion: row.resultGuardianVersion,
  })
}

export function reviewInspection(
  row: GuardianReviewRow,
  context: GuardianCommandContext,
  subject: GuardianReviewSubject,
) {
  const currentGuardians = [...context.guardians.values()]
    .map(({ row: guardian }) => ({
      userId: guardian.userId,
      guardianVersion: guardian.authorizationVersion,
      authorityRef: guardian.authorityDecisionRef,
      permissions: [...guardian.permissions].sort(),
    }))
    .sort((a, b) => a.userId.localeCompare(b.userId))
  const subjectHash = reviewSubjectHash(subject, row.proposedPermissions)
  const receipt = guardianReviewReceipt(row, context.now())
  if (receipt.state === 'pending_review') context.narrow(row.expiresAt)
  return GuardianReviewInspectionSchema.parse({
    receipt,
    inspectionHash: sha256Hex(
      JSON.stringify({
        caseId: row.id,
        version: row.version,
        profileLabel: row.profileLabel,
        profileDisplayName: subject.profile.name,
        targetDisplayName: reviewTargetLabel(subject),
        subjectHash,
        currentGuardians,
        operation: row.operation,
        reason: row.reason,
        state: row.state,
      }),
    ),
    profile: {
      name: subject.profile.name,
      birthDate: subject.profile.birthDate,
      ageVersion: subject.profile.ageVersion,
      custodyKind: subject.profile.custodyKind,
    },
    target: {
      name: reviewTargetLabel(subject),
      active: subject.target.active,
      guardianVersion: subject.guardian?.authorizationVersion ?? null,
      authorityRef: subject.guardian?.authorityDecisionRef ?? null,
      permissions: subject.guardian?.permissions ?? [],
    },
    currentGuardians,
    canDecide: row.state === 'pending_review' && row.expiresAt > context.now(),
  })
}

export function requireReviewScope(
  row: GuardianReviewRow,
  context: GuardianReviewContext,
  subject: GuardianReviewSubject,
) {
  if (
    row.expiresAt <= context.now() ||
    row.subjectHash !== reviewSubjectHash(subject, row.proposedPermissions)
  )
    throw new GuardianVersionConflictError()
  requireReviewMinor(context, subject)
  context.narrow(row.expiresAt)
  context.now()
}
