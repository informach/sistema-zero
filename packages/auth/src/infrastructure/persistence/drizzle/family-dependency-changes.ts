import { sql } from 'drizzle-orm'
import type { Database } from './db'
import { familyDependencyChanges, type profiles } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type Subject = Pick<typeof profiles.$inferSelect, 'id' | 'ageVersion' | 'custodyKind'>

/** Same transaction as the real age revision. A newer revision invalidates any outstanding ACK. */
export async function queueFamilyDependencyChange(tx: Transaction, profile: Subject, at: Date) {
  if (profile.custodyKind !== 'family_account') return
  await tx
    .insert(familyDependencyChanges)
    .values({ profileId: profile.id, profileAgeVersion: profile.ageVersion, changedAt: at })
    .onConflictDoUpdate({
      target: familyDependencyChanges.profileId,
      set: {
        profileAgeVersion: profile.ageVersion,
        changedAt: at,
        claimId: null,
        leaseUntil: null,
      },
      setWhere: sql`${familyDependencyChanges.profileAgeVersion} < ${profile.ageVersion}`,
    })
}
