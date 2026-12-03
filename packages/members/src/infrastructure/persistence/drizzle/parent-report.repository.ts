import { and, eq, inArray } from 'drizzle-orm'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import type {
  ParentReportOwnPreferenceScope,
  ParentReportOwnPreferencesRepository,
} from '../../../domain/ports/parent-report-own-preferences.port'
import type { ParentReportRepository } from '../../../domain/ports/parent-report-repository.port'
import type { Database } from './db'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { parentReportPrefs, parentReportsSent } from './schema'

export class DrizzleParentReportRepository
  implements ParentReportRepository, ParentReportOwnPreferencesRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  readOwn(scope: ParentReportOwnPreferenceScope) {
    if (scope.context.kind !== 'adult_account') throw new AccessDeniedError()
    scope.assertCurrent()
    return withLearningStorageRead(
      this.db,
      scope.context,
      this.clock,
      async (tx, identity, budget) => {
        if (identity.kind !== 'adult_account') throw new AccessDeniedError()
        scope.assertCurrent()
        await budget()
        const [row] = await tx
          .select({ disabled: parentReportPrefs.disabled })
          .from(parentReportPrefs)
          .where(eq(parentReportPrefs.accountId, identity.accountId))
          .limit(1)
        scope.assertCurrent()
        return row?.disabled ?? false
      },
    )
  }
  writeOwn(scope: ParentReportOwnPreferenceScope, disabled: boolean) {
    if (scope.context.kind !== 'adult_account') throw new AccessDeniedError()
    scope.assertCurrent()
    return withLearningStorageWrite(
      this.db,
      scope.context,
      this.clock,
      async (tx, identity, at, budget) => {
        if (identity.kind !== 'adult_account') throw new AccessDeniedError()
        scope.assertCurrent()
        await budget()
        await tx
          .insert(parentReportPrefs)
          .values({ accountId: identity.accountId, disabled, updatedAt: at })
          .onConflictDoUpdate({
            target: parentReportPrefs.accountId,
            set: { disabled, updatedAt: at },
          })
        scope.assertCurrent()
      },
    )
  }

  async listSentAccounts(weekKey: string, accountIds: string[]): Promise<Set<string>> {
    if (accountIds.length === 0) return new Set()
    const rows = await this.db
      .select({ accountId: parentReportsSent.accountId })
      .from(parentReportsSent)
      .where(
        and(
          eq(parentReportsSent.weekKey, weekKey),
          inArray(parentReportsSent.accountId, accountIds),
        ),
      )
    return new Set(rows.map((r) => r.accountId))
  }

  async markSent(accountId: string, weekKey: string, now: Date): Promise<void> {
    await this.db
      .insert(parentReportsSent)
      .values({ accountId, weekKey, sentAt: now })
      .onConflictDoNothing({ target: [parentReportsSent.accountId, parentReportsSent.weekKey] })
  }

  async listDisabledAccounts(accountIds: string[]): Promise<Set<string>> {
    if (accountIds.length === 0) return new Set()
    const rows = await this.db
      .select({ accountId: parentReportPrefs.accountId })
      .from(parentReportPrefs)
      .where(
        and(eq(parentReportPrefs.disabled, true), inArray(parentReportPrefs.accountId, accountIds)),
      )
    return new Set(rows.map((r) => r.accountId))
  }

  async isDisabled(accountId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ disabled: parentReportPrefs.disabled })
      .from(parentReportPrefs)
      .where(eq(parentReportPrefs.accountId, accountId))
      .limit(1)
    return row?.disabled ?? false
  }

  async setDisabled(accountId: string, disabled: boolean, now: Date): Promise<void> {
    await this.db
      .insert(parentReportPrefs)
      .values({ accountId, disabled, updatedAt: now })
      .onConflictDoUpdate({
        target: parentReportPrefs.accountId,
        set: { disabled, updatedAt: now },
      })
  }
}
