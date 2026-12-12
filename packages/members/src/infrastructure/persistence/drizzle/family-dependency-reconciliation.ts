import { and, eq, sql } from 'drizzle-orm'
import { FamilyDependencyUnavailableError } from '../../../domain/access-rights/family-dependency.errors'
import type { PreparedFamilyDependency } from '../../../domain/access-rights/prepared-family-dependency'
import type { FamilyDependencySource } from '../../../domain/ports/family-dependency-facts.port'
import { type AccessSourceTransaction, sourceKey } from './access-source-ledger'
import { setAccessSqlBudget } from './access-sql-budget'
import { requiresFamilyDependencyOn } from './family-dependency-source.reader'
import { familyDependencyRevisionFloorSql } from './family-dependency-state'
import { lockProfileAllocation } from './profile-allocation-lock'
import { accessGrantSources, profileAllocations } from './schema'

/** Once per native transaction, after the source lock and before any capacity checks. */
export async function reconcilePreparedFamilyDependencyOn(
  tx: AccessSourceTransaction,
  source: FamilyDependencySource,
  dependency?: PreparedFamilyDependency,
) {
  dependency?.assertCurrent()
  if (!dependency?.reconciliationCandidates.length) return 0
  await setAccessSqlBudget(tx, dependency.remainingMs())
  const [row] = await tx.select().from(accessGrantSources).where(sourceKey(source))
  await setAccessSqlBudget(tx, dependency.remainingMs())
  dependency.assertCurrent()
  if (!row || !(await requiresFamilyDependencyOn(tx, source))) return 0
  return reconcileFamilyDependencyOn(tx, row, dependency)
}

/** Caller holds the actual dependent source lock. No network; physical closure is per allocation. */
export async function reconcileFamilyDependencyOn(
  tx: AccessSourceTransaction,
  source: typeof accessGrantSources.$inferSelect,
  dependency: PreparedFamilyDependency,
) {
  if (source.kind !== 'purchase' || source.beneficiaryKind !== 'family')
    throw new FamilyDependencyUnavailableError()
  const identity: FamilyDependencySource = { kind: source.kind, id: source.id }
  const budget = async () => {
    await setAccessSqlBudget(tx, dependency.remainingMs())
    dependency.assertCurrent()
  }
  let ended = 0
  for (const candidate of [...dependency.reconciliationCandidates].sort((a, b) =>
    a.allocationId.localeCompare(b.allocationId),
  )) {
    if (
      candidate.sourceVersion !== source.version ||
      source.beneficiaryKind !== 'family' ||
      candidate.familyId !== source.beneficiaryId
    )
      continue
    await budget()
    await lockProfileAllocation(tx, candidate.allocationId)
    await budget()
    const [stored] = await tx
      .select({
        row: profileAllocations,
        minimumAgeVersion: familyDependencyRevisionFloorSql(profileAllocations.profileId),
      })
      .from(profileAllocations)
      .where(eq(profileAllocations.id, candidate.allocationId))
    if (!stored) continue
    const row = stored.row
    if (
      row?.state !== 'active' ||
      row.version !== candidate.allocationVersion ||
      row.sourceKind !== source.kind ||
      row.sourceId !== source.id ||
      row.profileId !== candidate.profileId ||
      row.beneficiaryKind !== 'family' ||
      row.beneficiaryId !== candidate.familyId ||
      row.startsAt.toISOString() !== candidate.startsAt ||
      row.version >= 2_147_483_647
    )
      continue
    const observed = dependency.reconciliation(identity, candidate)
    if (!observed) continue
    // A fresh transport window cannot make an older revision consume a newer hint or history.
    if (
      observed.state === 'known' &&
      observed.profileAgeVersion < Math.max(stored.minimumAgeVersion, candidate.hintVersion)
    )
      continue
    const fact =
      observed.state === 'known' && observed.familyId === row.beneficiaryId ? observed : undefined
    const at = dependency.assertCurrent()
    const cut = fact ? new Date(fact.dependentUntil) : null
    const due = cut !== null && cut <= at
    const changed =
      fact !== undefined &&
      (due ||
        row.familyDependencyAgeVersion !== fact.profileAgeVersion ||
        row.familyDependentUntil?.getTime() !== cut?.getTime())
    if (
      !changed &&
      row.familyDependencyProcessedHintVersion >= candidate.hintVersion &&
      row.familyDependencyProbedAt.getTime() >= Date.parse(dependency.checkedAt)
    )
      continue
    await budget()
    const updated = await tx
      .update(profileAllocations)
      .set({
        familyDependencyProbedAt: new Date(dependency.checkedAt),
        familyDependencyProcessedHintVersion: sql`greatest(${profileAllocations.familyDependencyProcessedHintVersion},${candidate.hintVersion})`,
        ...(fact
          ? { familyDependentUntil: cut, familyDependencyAgeVersion: fact.profileAgeVersion }
          : {}),
        ...(changed ? { version: row.version + 1 } : {}),
        ...(due
          ? { state: 'ended', endsAt: new Date(Math.max(at.getTime(), row.startsAt.getTime())) }
          : {}),
      })
      .where(
        and(
          eq(profileAllocations.id, row.id),
          eq(profileAllocations.version, row.version),
          eq(profileAllocations.state, 'active'),
        ),
      )
      .returning({ id: profileAllocations.id })
    dependency.assertCurrent()
    if (due && updated.length === 1) ended += 1
  }
  return ended
}
