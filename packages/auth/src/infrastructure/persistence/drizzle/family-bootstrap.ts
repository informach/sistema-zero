import {
  FAMILY_MEMBER_PERMISSIONS,
  PROFILE_GUARDIAN_PERMISSIONS,
} from '@sistemazero/core/family-identity'
import { and, asc, eq, inArray, isNull, ne, sql } from 'drizzle-orm'
import { FamilyStateConflictError } from '../../../domain/family/family.errors'
import type { Database } from './db'
import {
  familyAccounts,
  familyMembers,
  guardianAuthorities,
  profileGuardians,
  profiles,
  studyDevices,
  studyGrants,
} from './schema'

type FamilyWriteDb = Pick<Database, 'select' | 'insert' | 'update' | 'execute'>

/** Somente a ponte de escrita dos perfis legados. O chamador já mantém o lock da conta. */
export async function ensureLegacyOwnerFamily(
  tx: FamilyWriteDb,
  userId: string,
  now: Date,
  newId: () => string,
): Promise<string> {
  const [existing] = await tx
    .select()
    .from(familyAccounts)
    .where(eq(familyAccounts.legacyOwnerUserId, userId))
    .limit(1)
    .for('update')
  if (existing) {
    const [membership] = await tx
      .select()
      .from(familyMembers)
      .where(and(eq(familyMembers.familyId, existing.id), eq(familyMembers.userId, userId)))
      .limit(1)
    if (
      existing.state !== 'active' ||
      existing.principalUserId !== userId ||
      !membership ||
      membership.startsAt > now ||
      (membership.endsAt !== null && membership.endsAt <= now) ||
      !membership.permissions.includes('manage_family')
    )
      throw new FamilyStateConflictError()
    return existing.id
  }
  const familyId = newId()
  await tx.insert(familyAccounts).values({
    id: familyId,
    state: 'active',
    principalUserId: userId,
    legacyOwnerUserId: userId,
    createdAt: now,
    updatedAt: now,
  })
  await tx.insert(familyMembers).values({
    familyId,
    userId,
    permissions: [...FAMILY_MEMBER_PERMISSIONS],
    startsAt: now,
  })
  return familyId
}

/** Preserva relação existente; não inventa aceite de convite nem consentimento opcional. */
export async function attachLegacyProfileGuardian(
  tx: FamilyWriteDb,
  profileId: string,
  userId: string,
  familyId: string,
  now: Date,
  newId: () => string,
): Promise<void> {
  const [profile] = await tx
    .select()
    .from(profiles)
    .where(eq(profiles.id, profileId))
    .limit(1)
    .for('update')
  if (
    !profile ||
    profile.accountUserId !== userId ||
    (profile.custodyKind !== null &&
      (profile.custodyKind !== 'family_account' || profile.familyId !== familyId))
  )
    throw new FamilyStateConflictError()
  const [otherPrincipal] = await tx
    .select({ userId: profileGuardians.userId })
    .from(profileGuardians)
    .where(
      and(
        eq(profileGuardians.profileId, profileId),
        eq(profileGuardians.role, 'principal'),
        eq(profileGuardians.state, 'active'),
        ne(profileGuardians.userId, userId),
      ),
    )
    .limit(1)
  if (otherPrincipal) throw new FamilyStateConflictError()
  const [existing] = await tx
    .select()
    .from(profileGuardians)
    .where(and(eq(profileGuardians.profileId, profileId), eq(profileGuardians.userId, userId)))
    .limit(1)
  if (existing) {
    if (
      existing.state !== 'active' ||
      existing.role !== 'principal' ||
      existing.startsAt > now ||
      (existing.endsAt !== null && existing.endsAt <= now)
    )
      throw new FamilyStateConflictError()
    const [authority] = await tx
      .select()
      .from(guardianAuthorities)
      .where(eq(guardianAuthorities.id, existing.authorityDecisionRef))
      .limit(1)
    if (
      authority?.state !== 'confirmed' ||
      authority.assessedAt > now ||
      (authority.expiresAt !== null && authority.expiresAt <= now)
    )
      throw new FamilyStateConflictError()
  } else {
    const authorityId = newId()
    await tx.insert(guardianAuthorities).values({
      id: authorityId,
      profileId,
      userId,
      method: 'legacy_owner_record',
      purpose: 'preserve_existing_profile_administration',
      state: 'confirmed',
      policyVersion: 'legacy-profile-owner-v1',
      evidenceRef: profileId,
      assessedAt: now,
    })
    await tx.insert(profileGuardians).values({
      profileId,
      userId,
      role: 'principal',
      state: 'active',
      permissions: [...PROFILE_GUARDIAN_PERMISSIONS],
      authorityDecisionRef: authorityId,
      activationBasis: 'preserved_legacy_owner',
      acceptedAt: null,
      startsAt: now,
    })
  }
  if (profile.custodyKind === null) {
    const changed = await tx
      .update(profiles)
      .set({ familyId, custodyKind: 'family_account' })
      .where(and(eq(profiles.id, profileId), sql`${profiles.custodyKind} is null`))
      .returning({ id: profiles.id })
    if (changed.length !== 1) throw new FamilyStateConflictError()
  }
  // Explicit backfill protocol: preserve an existing browser while its siblings migrate.
  // Bind it only when every unrevoked delegation has canonical custody in this same family.
  const devices = await tx
    .select({ id: studyDevices.id })
    .from(studyDevices)
    .where(
      and(
        eq(studyDevices.accountUserId, userId),
        isNull(studyDevices.familyId),
        inArray(
          studyDevices.id,
          tx
            .select({ id: studyGrants.deviceId })
            .from(studyGrants)
            .where(eq(studyGrants.profileId, profileId)),
        ),
      ),
    )
    .orderBy(asc(studyDevices.id))
    .for('update')
  for (const device of devices) {
    const children = await tx
      .select({ custodyKind: profiles.custodyKind, familyId: profiles.familyId })
      .from(studyGrants)
      .innerJoin(profiles, eq(profiles.id, studyGrants.profileId))
      .where(and(eq(studyGrants.deviceId, device.id), isNull(studyGrants.revokedAt)))
    if (
      children.length &&
      children.every(
        (child) => child.custodyKind === 'family_account' && child.familyId === familyId,
      )
    )
      await tx.update(studyDevices).set({ familyId }).where(eq(studyDevices.id, device.id))
  }
}
