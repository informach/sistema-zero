import type { FamilyPageRequest, VerifiedActor } from '@sistemazero/core/family-identity'
import {
  type ParentLearnerDirectoryEntry,
  ParentLearnerDirectoryPageSchema,
  parentDirectoryProfileId,
} from '@sistemazero/core/family-identity/parent-directory'
import { and, asc, eq, gt } from 'drizzle-orm'
import { toProfileView } from '../../../application/mappers/profile-view'
import type { ParentLearnerDirectoryRepository } from '../../../domain/ports/parent-learner-directory.port'
import type { Database } from './db'
import { readGuardedProfileDirectoryRows } from './guarded-profile-directory'
import { guardianParentalAgeDeadline } from './guardian-age-state'
import { legacyProfileReadPredicate } from './legacy-profile-read'
import { readForCurrentParent } from './parent-session-state'
import { profileFromRow } from './profile-details-state'
import { profiles, users } from './schema'

/** A single RR snapshot, explicit namespaces and no reconciliation/materialization side effects. */
export class DrizzleParentLearnerDirectoryRepository implements ParentLearnerDirectoryRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  list(actor: VerifiedActor, page: FamilyPageRequest) {
    return this.page(actor, page)
  }

  async read(actor: VerifiedActor, profileId: string) {
    const page = await this.page(actor, { limit: 1, after: null }, profileId)
    return page.profiles[0] ?? null
  }

  private page(actor: VerifiedActor, page: FamilyPageRequest, profileId?: string) {
    const now = this.clock()
    return readForCurrentParent(this.db, this.clock, actor, now, async (tx, userId) => {
      const [guarded, legacy] = await Promise.all([
        readGuardedProfileDirectoryRows(tx, userId, now, page, profileId),
        tx
          .select({ profile: profiles })
          .from(profiles)
          .innerJoin(users, eq(users.id, profiles.accountUserId))
          .where(
            and(
              legacyProfileReadPredicate(userId, true, now),
              page.after ? gt(profiles.id, page.after) : undefined,
              profileId ? eq(profiles.id, profileId) : undefined,
            ),
          )
          .orderBy(asc(profiles.id))
          .limit(page.limit + 1),
      ])
      const merged: { entry: ParentLearnerDirectoryEntry; validUntil: number }[] = [
        ...guarded.map((row) => ({
          entry: { kind: 'guarded_profile' as const, profile: row.summary },
          validUntil: row.validUntil,
        })),
        ...legacy.map(({ profile }) => ({
          entry: {
            kind: 'legacy_profile' as const,
            profile: toProfileView(profileFromRow(profile)),
          },
          validUntil:
            guardianParentalAgeDeadline(profile.birthDate, now, null)?.getTime() ?? Infinity,
        })),
      ]
      merged.sort((a, b) => {
        const left = parentDirectoryProfileId(a.entry),
          right = parentDirectoryProfileId(b.entry)
        return left < right ? -1 : left > right ? 1 : 0
      })
      const selected = merged.slice(0, page.limit).map((row) => row.entry)
      const last = selected.at(-1)
      return {
        value: ParentLearnerDirectoryPageSchema.parse({
          profiles: selected,
          nextCursor: merged.length > page.limit && last ? parentDirectoryProfileId(last) : null,
        }),
        validUntil: Math.min(...merged.map((row) => row.validUntil)),
      }
    })
  }
}
