import type { AdultAuthDetachmentCounts } from '@sistemazero/core/account-removal/auth-detachment'
import { asc, eq, type SQL, sql } from 'drizzle-orm'
import { FAMILY_PRINCIPAL_REMOVAL_TRANSITIONS } from '../../../domain/family/family-account'
import {
  AdultAuthDetachmentReviewRequiredError,
  AdultAuthDetachmentUnavailableError,
} from '../../../domain/user/adult-auth-detachment.errors'
import type {
  AdultAuthDetachmentTransaction,
  AdultAuthDetachmentWindow,
} from './adult-auth-detachment-context'
import {
  desktopDevices,
  desktopPairings,
  familyAccounts,
  familyMembers,
  guardianInvitations,
  impersonationTokens,
  institutionLinks,
  otpCodes,
  passwordResetTokens,
  profileGuardians,
  refreshTokenFamilies,
  studyCodes,
  studyGrants,
} from './schema'

export async function detachAdultAuthRelations(
  tx: AdultAuthDetachmentTransaction,
  target: { id: string; email: string },
  window: AdultAuthDetachmentWindow,
): Promise<AdultAuthDetachmentCounts> {
  const at = new Date(window.assertCurrent()),
    when = at.toISOString(),
    id = target.id,
    email = target.email.trim().toLowerCase(),
    supportedStates = sql.join(
      FAMILY_PRINCIPAL_REMOVAL_TRANSITIONS.map((value) => sql`${value.from}`),
      sql`, `,
    ),
    stateTransition = sql`case f.state ${sql.join(
      FAMILY_PRINCIPAL_REMOVAL_TRANSITIONS.map((value) => sql`when ${value.from} then ${value.to}`),
      sql` `,
    )} else f.state end`,
    memberships = sql`m.user_id=${id}::uuid and (m.ends_at is null or m.ends_at>greatest(m.starts_at,${when}::timestamptz))`,
    invitations = sql`i.state='pending' and (i.issued_by=${id}::uuid or i.recipient_user_id=${id}::uuid or(i.recipient_user_id is null and i.recipient_email=${email}))`
  await window.limitStatement()
  const [unsupported] = await tx.execute<{ invalid: boolean }>(sql`select exists(
    select 1 from ${familyAccounts} f where f.principal_user_id=${id}::uuid and(f.state not in(${supportedStates}) or f.version>=2147483647 or not isfinite(f.created_at) or not isfinite(f.updated_at) or f.created_at>${when}::timestamptz)
    union all select 1 from ${familyMembers} m where ${memberships} and m.version>=2147483647
    union all select 1 from ${profileGuardians} g where g.user_id=${id}::uuid and g.state<>'revoked' and g.authorization_version>=2147483647
    union all select 1 from ${guardianInvitations} i where ${invitations} and i.version>=2147483647
  ) as invalid`)
  if (!unsupported) throw new AdultAuthDetachmentUnavailableError()
  if (unsupported.invalid) throw new AdultAuthDetachmentReviewRequiredError()
  await window.limitStatement()
  await tx
    .select({ id: familyAccounts.id })
    .from(familyAccounts)
    .where(eq(familyAccounts.principalUserId, id))
    .orderBy(asc(familyAccounts.id))
    .for('update')
  const count = async (query: SQL) => {
    await window.limitStatement()
    const [row] = await tx.execute<{ count: number }>(
      sql`with changed as(${query}) select count(*)::int as count from changed`,
    )
    if (!row || !Number.isSafeInteger(row.count) || row.count < 0)
      throw new AdultAuthDetachmentUnavailableError()
    window.assertCurrent()
    return row.count
  }
  const result = {
    financialFamiliesReleased: await count(
      sql`update ${familyAccounts} f set principal_user_id=null,state=${stateTransition},version=f.version+1,updated_at=${when}::timestamptz where f.principal_user_id=${id}::uuid and f.state in(${supportedStates}) and f.version<2147483647 returning 1`,
    ),
    membershipsEnded: await count(
      sql`update ${familyMembers} m set ends_at=greatest(m.starts_at,${when}::timestamptz),version=m.version+1 where ${memberships} returning 1`,
    ),
    guardianshipsEnded: await count(
      sql`update ${profileGuardians} g set state='revoked',ends_at=${when}::timestamptz,authorization_version=g.authorization_version+1 where g.user_id=${id}::uuid and g.state<>'revoked' returning 1`,
    ),
    pendingInvitationsWithdrawn: await count(
      sql`update ${guardianInvitations} i set state='withdrawn',version=i.version+1 where ${invitations} returning 1`,
    ),
    adultInstitutionLinksEnded: await count(
      sql`update ${institutionLinks} set status='ended',ends_at=${when}::timestamptz,updated_at=${when}::timestamptz where subject_id=${id}::uuid and subject_kind='account' and status<>'ended' returning 1`,
    ),
    refreshFamiliesRevoked: await count(
      sql`update ${refreshTokenFamilies} set revoked_at=${when}::timestamptz,updated_at=${when}::timestamptz where user_id=${id}::uuid and revoked_at is null returning 1`,
    ),
    desktopDevicesRevoked: await count(
      sql`update ${desktopDevices} set revoked_at=${when}::timestamptz where user_id=${id}::uuid and revoked_at is null returning 1`,
    ),
    studyGrantsRevoked: await count(
      sql`update ${studyGrants} set revoked_at=${when}::timestamptz where account_user_id=${id}::uuid and revoked_at is null returning 1`,
    ),
    studyCodesRevoked: await count(
      sql`update ${studyCodes} set revoked_at=${when}::timestamptz where account_user_id=${id}::uuid and revoked_at is null returning 1`,
    ),
    passwordResetTokensDeleted: await count(
      sql`delete from ${passwordResetTokens} where user_id=${id}::uuid returning 1`,
    ),
    otpCodesDeleted: await count(
      sql`delete from ${otpCodes} where user_id=${id}::uuid returning 1`,
    ),
    impersonationTokensDeleted: await count(
      sql`delete from ${impersonationTokens} where actor_id=${id}::uuid or target_user_id=${id}::uuid returning 1`,
    ),
    desktopPairingsDeleted: await count(
      sql`delete from ${desktopPairings} where approved_by=${id}::uuid returning 1`,
    ),
  }
  await window.limitStatement()
  const [remaining] = await tx.execute<{ present: boolean }>(sql`select exists(
    select 1 from ${familyAccounts} where principal_user_id=${id}::uuid
    union all select 1 from ${familyMembers} m where ${memberships}
    union all select 1 from ${profileGuardians} where user_id=${id}::uuid and state<>'revoked'
    union all select 1 from ${guardianInvitations} i where ${invitations}
    union all select 1 from ${institutionLinks} where subject_id=${id}::uuid and subject_kind='account' and status<>'ended'
    union all select 1 from ${refreshTokenFamilies} where user_id=${id}::uuid and revoked_at is null
    union all select 1 from ${desktopDevices} where user_id=${id}::uuid and revoked_at is null
    union all select 1 from ${studyGrants} where account_user_id=${id}::uuid and revoked_at is null
    union all select 1 from ${studyCodes} where account_user_id=${id}::uuid and revoked_at is null
    union all select 1 from ${passwordResetTokens} where user_id=${id}::uuid
    union all select 1 from ${otpCodes} where user_id=${id}::uuid
    union all select 1 from ${impersonationTokens} where actor_id=${id}::uuid or target_user_id=${id}::uuid
    union all select 1 from ${desktopPairings} where approved_by=${id}::uuid
  ) as present`)
  if (!remaining) throw new AdultAuthDetachmentUnavailableError()
  if (remaining.present) throw new AdultAuthDetachmentReviewRequiredError()
  return result
}
