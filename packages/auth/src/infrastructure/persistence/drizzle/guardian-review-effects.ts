import type { GuardianReviewEffect } from '@sistemazero/core/family-identity/guardian-review'
import { and, eq, inArray, sql } from 'drizzle-orm'
import {
  FamilyAuthorityUnavailableError,
  FamilyStateConflictError,
  GuardianVersionConflictError,
} from '../../../domain/family/family.errors'
import { revokeGuardiansStudyAccess } from './family-study-revocation'
import { GUARDIAN_INVITATION_MAX_DEPTH } from './guardian-authority-state'
import {
  type GuardianCommandContext,
  type GuardianTransaction,
  requireGovernanceGuardian,
} from './guardian-governance-state'
import type { GuardianReviewRow, GuardianReviewSubject } from './guardian-review-state'
import { guardianAuthorities, profileGuardians } from './schema'

/** A revogação da prova alcança inclusive convites cuja origem já saiu voluntariamente. */
export async function applyGuardianReviewEnding(
  tx: GuardianTransaction,
  context: GuardianCommandContext,
  row: GuardianReviewRow,
  subject: GuardianReviewSubject,
  endedAt: Date,
): Promise<{ version: number; authorityRef: string; effects: readonly GuardianReviewEffect[] }> {
  const target = subject.guardian,
    proof = subject.authority
  if (
    !target ||
    !proof ||
    row.targetGuardianVersion !== target.authorizationVersion ||
    row.targetAuthorityRef !== proof.id ||
    target.authorizationVersion >= 2147483647
  )
    throw new GuardianVersionConflictError()
  if (row.operation === 'end_guardianship') {
    requireGovernanceGuardian(context, target.userId)
    const remaining = [...context.guardians.values()]
      .filter((guardian) => guardian.row.userId !== target.userId)
      .sort((a, b) => {
        const left = a.until?.getTime() ?? Infinity,
          right = b.until?.getTime() ?? Infinity
        return left === right ? 0 : right - left
      })[0]
    if (!remaining) throw new FamilyStateConflictError()
    context.narrow(remaining.until)
  } else if (row.operation === 'invalidate_authority') {
    if (proof.state !== 'confirmed' || proof.version >= 2147483647)
      throw new GuardianVersionConflictError()
  } else throw new GuardianVersionConflictError()

  await context.budget()
  const affected =
    row.operation === 'end_guardianship'
      ? [target]
      : await tx
          .select()
          .from(profileGuardians)
          .where(
            and(
              eq(profileGuardians.profileId, context.profileId),
              sql`(${profileGuardians.userId}=${target.userId} or (
        ${profileGuardians.state}='active' and ${profileGuardians.authorityDecisionRef} in (
          with recursive descendants as (
            select root.id,0 as depth,array[root.id] as visited
            from auth.guardian_authorities root where root.id=${proof.id}::uuid and root.profile_id=${context.profileId}::uuid
            union all
            select child.id,parent.depth+1,parent.visited || child.id
            from auth.guardian_authorities child join descendants parent on child.parent_authority_id=parent.id
            where child.profile_id=${context.profileId}::uuid and child.method='invitation_chain'
              and parent.depth<${GUARDIAN_INVITATION_MAX_DEPTH} and not child.id=any(parent.visited)
          ) select id from descendants
        )))`,
            ),
          )
          .limit(101)
  if (affected.length > 100 || !affected.some((guardian) => guardian.userId === target.userId))
    throw new FamilyAuthorityUnavailableError()
  if (affected.some((guardian) => guardian.authorizationVersion >= 2147483647))
    throw new GuardianVersionConflictError()
  if (row.operation === 'invalidate_authority') {
    await context.budget()
    const changed = await tx
      .update(guardianAuthorities)
      .set({ state: 'revoked', version: proof.version + 1 })
      .where(
        and(
          eq(guardianAuthorities.id, proof.id),
          eq(guardianAuthorities.version, proof.version),
          eq(guardianAuthorities.state, 'confirmed'),
        ),
      )
      .returning({ id: guardianAuthorities.id })
    if (changed.length !== 1) throw new GuardianVersionConflictError()
  }
  await context.budget()
  const changed = await tx
    .update(profileGuardians)
    .set({
      state: 'revoked',
      endsAt: sql`case when ${profileGuardians.state}='revoked' then ${profileGuardians.endsAt} else ${endedAt.toISOString()}::timestamptz end`,
      authorizationVersion: sql`${profileGuardians.authorizationVersion}+1`,
    })
    .where(
      and(
        eq(profileGuardians.profileId, context.profileId),
        inArray(
          profileGuardians.userId,
          affected.map((guardian) => guardian.userId),
        ),
      ),
    )
    .returning()
  if (changed.length !== affected.length) throw new GuardianVersionConflictError()
  const effects = changed
    .map((guardian): GuardianReviewEffect => {
      if (!guardian.endsAt) throw new FamilyAuthorityUnavailableError()
      return {
        userId: guardian.userId,
        authorityRef: guardian.authorityDecisionRef,
        guardianVersion: guardian.authorizationVersion,
        endedAt: guardian.endsAt.toISOString(),
      }
    })
    .sort((a, b) => a.userId.localeCompare(b.userId))
  await revokeGuardiansStudyAccess(
    tx,
    changed.map((guardian) => guardian.userId),
    context.profileId,
    endedAt,
    context.budget,
  )
  context.now()
  // Sem responsável nominal, os leitores já recusam acesso. Custódia, família financeira,
  // licenças e histórico não são reescritos como efeito colateral da invalidação.
  return { version: target.authorizationVersion + 1, authorityRef: proof.id, effects }
}

export async function requireGuardianReviewResult(
  tx: GuardianTransaction,
  context: GuardianCommandContext,
  row: GuardianReviewRow,
  subject: GuardianReviewSubject,
) {
  if (row.state !== 'approved') return
  const target = subject.guardian,
    proof = subject.authority
  if (
    !target ||
    !proof ||
    target.authorizationVersion !== row.resultGuardianVersion ||
    target.authorityDecisionRef !== row.resultAuthorityRef
  )
    throw new GuardianVersionConflictError()
  if (row.operation === 'recognize_guardianship') {
    if (
      target.state !== 'active' ||
      proof.state !== 'confirmed' ||
      proof.evidenceRef !== row.id ||
      target.acceptedAt?.getTime() !== row.acceptedAt?.getTime()
    )
      throw new GuardianVersionConflictError()
    return
  }
  if (proof.state !== (row.operation === 'invalidate_authority' ? 'revoked' : 'confirmed'))
    throw new GuardianVersionConflictError()
  await context.budget()
  const actual = await tx
    .select()
    .from(profileGuardians)
    .where(
      and(
        eq(profileGuardians.profileId, context.profileId),
        inArray(
          profileGuardians.userId,
          row.effects.map((effect) => effect.userId),
        ),
      ),
    )
  if (
    actual.length !== row.effects.length ||
    row.effects.some(
      (effect) =>
        !actual.some(
          (guardian) =>
            guardian.userId === effect.userId &&
            guardian.state === 'revoked' &&
            guardian.authorityDecisionRef === effect.authorityRef &&
            guardian.authorizationVersion === effect.guardianVersion &&
            guardian.endsAt?.toISOString() === effect.endedAt,
        ),
    )
  )
    throw new GuardianVersionConflictError()
  context.now()
}
