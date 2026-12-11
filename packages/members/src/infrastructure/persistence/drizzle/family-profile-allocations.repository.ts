import { canonicalJson } from '@sistemazero/core/creations'
import {
  FamilyProfileAllocationChoiceSchema,
  FamilyProfileAllocationPageSchema,
  FamilyProfileAllocationQuerySchema,
  FamilyProfileAllocationReleaseSchema,
} from '@sistemazero/core/profile-admission'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, gt } from 'drizzle-orm'
import type { PreparedFamilyDependency } from '../../../domain/access-rights/prepared-family-dependency'
import { ContentNotFoundError } from '../../../domain/course/course.errors'
import { EntitlementConflictError } from '../../../domain/entitlement/entitlement.errors'
import { ParentAuthorityUnavailableError } from '../../../domain/parent-controls/errors'
import type {
  FamilyAllocationWindow,
  FamilyProfileAllocationsRepository,
} from '../../../domain/ports/family-profile-allocations.port'
import { lockSource, replay, sourceKey } from './access-source-ledger'
import { setAccessSqlBudget } from './access-sql-budget'
import { reconcilePreparedFamilyDependencyOn } from './family-dependency-reconciliation'
import type { Database } from './db'
import {
  activeProfileAllocation,
  allocateProfileInSource,
  endProfileAllocation,
} from './profile-allocation-state'
import { accessGrantSources, accessRightsOperations, profileAllocations } from './schema'
import { transientSqlFailure } from './transient-sql-failure'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Same transaction as the allocation: a recoverable audit, without child names or payment data. */
async function recordReceipt(
  tx: Tx,
  input: {
    operationId: string
    allocationId: string
    version: number
    state: 'active' | 'ended'
  },
  hash: string,
  window: FamilyAllocationWindow,
  command: unknown,
) {
  const now = window.assertCurrent()
  await tx.insert(accessRightsOperations).values({
    id: input.operationId,
    requestHash: hash,
    resultVersion: input.version,
    createdAt: now,
    result: {
      kind: 'family_profile_allocation',
      actorId: window.actorId,
      familyId: window.familyId,
      command,
      receipt: input,
    },
  })
  window.assertCurrent()
  return input
}
async function budget(tx: Tx, window: FamilyAllocationWindow) {
  const left = window.remainingMs()
  if (!Number.isFinite(left) || left <= 0 || left > 2000)
    throw new ParentAuthorityUnavailableError()
  await setAccessSqlBudget(tx, left)
  window.assertCurrent()
}

/** A capacidade e o ledger são os da admissão; não há contador ou fila paralela de vagas. */
export class DrizzleFamilyProfileAllocationsRepository
  implements FamilyProfileAllocationsRepository
{
  constructor(private readonly db: Database) {}
  async allocate(
    input: Parameters<FamilyProfileAllocationsRepository['allocate']>[0],
    window: FamilyAllocationWindow,
    dependency?: PreparedFamilyDependency,
  ) {
    const command = FamilyProfileAllocationChoiceSchema.parse(input)
    const hash = sha256Hex(
      canonicalJson({
        kind: 'family_profile_allocation',
        actorId: window.actorId,
        familyId: window.familyId,
        command,
      }),
    )
    const transaction = this.db.transaction(async (tx) => {
      await budget(tx, window)
      const prior = await replay(tx, command.operationId, hash)
      if (prior) return { ...prior, allocationId: command.operationId, state: 'active' as const }
      await budget(tx, window)
      await lockSource(tx, command.source)
      await budget(tx, window)
      await reconcilePreparedFamilyDependencyOn(tx, command.source, dependency)
      await allocateProfileInSource(
        tx,
        {
          operationId: command.operationId,
          allocationId: command.operationId,
          source: command.source,
          profileId: command.profileId,
        },
        window.assertCurrent(),
        { familyId: window.familyId, replayVersion: null },
        dependency,
      )
      await budget(tx, window)
      return recordReceipt(
        tx,
        {
          operationId: command.operationId,
          allocationId: command.operationId,
          version: 1,
          state: 'active',
        },
        hash,
        window,
        command,
      )
    })
    return transaction.catch((cause: unknown) => {
      if (transientSqlFailure(cause)) throw new ParentAuthorityUnavailableError()
      throw cause
    })
  }
  async release(
    input: Parameters<FamilyProfileAllocationsRepository['release']>[0],
    window: FamilyAllocationWindow,
  ) {
    const command = FamilyProfileAllocationReleaseSchema.parse(input)
    const hash = sha256Hex(
      canonicalJson({
        kind: 'family_profile_allocation_release',
        actorId: window.actorId,
        familyId: window.familyId,
        command,
      }),
    )
    const transaction = this.db.transaction(async (tx) => {
      await budget(tx, window)
      const prior = await replay(tx, command.operationId, hash)
      if (prior) return { ...prior, allocationId: command.allocationId, state: 'ended' as const }
      await budget(tx, window)
      const [row] = await tx
        .select()
        .from(profileAllocations)
        .where(eq(profileAllocations.id, command.allocationId))
        .limit(1)
      if (!row) throw new ContentNotFoundError('Vaga não encontrada nesta família.')
      const source = { kind: row.sourceKind, id: row.sourceId }
      await budget(tx, window)
      await lockSource(tx, source)
      await budget(tx, window)
      const [owned] = await tx
        .select({ id: accessGrantSources.id })
        .from(accessGrantSources)
        .where(
          and(
            sourceKey(source),
            eq(accessGrantSources.beneficiaryKind, 'family'),
            eq(accessGrantSources.beneficiaryId, window.familyId),
          ),
        )
        .limit(1)
      if (!owned) throw new ContentNotFoundError('Vaga não encontrada nesta família.')
      await budget(tx, window)
      if (
        !(await endProfileAllocation(
          tx,
          command.allocationId,
          command.expectedVersion,
          window.assertCurrent(),
        ))
      )
        throw new EntitlementConflictError(
          'A vaga mudou. Atualize a lista antes de tentar novamente.',
        )
      await budget(tx, window)
      return recordReceipt(
        tx,
        {
          operationId: command.operationId,
          allocationId: command.allocationId,
          version: command.expectedVersion + 1,
          state: 'ended',
        },
        hash,
        window,
        command,
      )
    })
    return transaction.catch((cause: unknown) => {
      if (transientSqlFailure(cause)) throw new ParentAuthorityUnavailableError()
      throw cause
    })
  }
  async list(
    input: Parameters<FamilyProfileAllocationsRepository['list']>[0],
    window: FamilyAllocationWindow,
  ) {
    const query = FamilyProfileAllocationQuerySchema.parse(input)
    return this.db.transaction(
      async (tx) => {
        await budget(tx, window)
        const rows = await tx
          .select({
            id: profileAllocations.id,
            version: profileAllocations.version,
            sourceKind: accessGrantSources.kind,
            sourceId: accessGrantSources.id,
            sourceVersion: accessGrantSources.version,
          })
          .from(profileAllocations)
          .innerJoin(
            accessGrantSources,
            and(
              eq(accessGrantSources.kind, profileAllocations.sourceKind),
              eq(accessGrantSources.id, profileAllocations.sourceId),
            ),
          )
          .where(
            and(
              eq(profileAllocations.profileId, query.profileId),
              activeProfileAllocation(),
              eq(accessGrantSources.beneficiaryKind, 'family'),
              eq(accessGrantSources.beneficiaryId, window.familyId),
              query.cursor ? gt(profileAllocations.id, query.cursor) : undefined,
            ),
          )
          .orderBy(asc(profileAllocations.id))
          .limit(query.limit + 1)
        window.assertCurrent()
        const page = rows.slice(0, query.limit)
        return FamilyProfileAllocationPageSchema.parse({
          familyId: window.familyId,
          profileId: query.profileId,
          allocations: page.map((row) => ({
            id: row.id,
            version: row.version,
            source: { kind: row.sourceKind, id: row.sourceId, version: row.sourceVersion },
          })),
          page: {
            limit: query.limit,
            nextCursor: rows.length > query.limit ? (page.at(-1)?.id ?? null) : null,
          },
        })
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
}
