import type { LegacyFamilyBridgeRecord } from '@sistemazero/core/family-identity'
import type { ResolvedStaffAccessRightsAuthorization } from '@sistemazero/core/staff'
import type { LegacyMigrationInput } from '../access-rights/legacy-migration'

export interface LegacyEntitlementMigration {
  migrate(
    input: Readonly<{
      command: LegacyMigrationInput
      actorUserId: string
      authorization: ResolvedStaffAccessRightsAuthorization
      records: readonly LegacyFamilyBridgeRecord[]
      assertCurrent(): void
    }>,
  ): Promise<
    | Readonly<{ state: 'migrated'; sourceId: string; sourceVersion: number }>
    | Readonly<{ state: 'needs_review'; reason: string }>
  >
}
