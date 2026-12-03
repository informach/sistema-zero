import { AccessGrantSchema } from '@sistemazero/core/access-rights'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, sql } from 'drizzle-orm'
import { qualifyLegacyEntitlement } from '../../../domain/access-rights/legacy-migration'
import { stableAccessId } from '../../../domain/access-rights/stable-id'
import { EntitlementConflictError } from '../../../domain/entitlement/entitlement.errors'
import type { LegacyEntitlementMigration } from '../../../domain/ports/legacy-entitlement-migration.port'
import { applyAccessSourceInTransaction } from './access-rights.repository'
import { withAccessRightsAdminContext } from './access-rights-admin-context'
import { finish, lockAccessOperations, lockSource, replay, sourceKey } from './access-source-ledger'
import type { Database } from './db'
import { accessGrantSources, courses, entitlements, profileAllocations } from './schema'

/** Writer exclusivo de qualificação V1: matrícula, fonte, alocações e recibo são uma transação. */
export class DrizzleLegacyEntitlementMigrationRepository implements LegacyEntitlementMigration {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async migrate(input: Parameters<LegacyEntitlementMigration['migrate']>[0]) {
    const command = { ...input.command, profileIds: [...input.command.profileIds].sort() }
    const hash = sha256Hex(
      JSON.stringify({ kind: 'legacy-migration-v1', actorUserId: input.actorUserId, command }),
    )
    const sourceOperation = stableAccessId('legacy-migration-source', command.operationId)
    return withAccessRightsAdminContext(
      this.db,
      input.authorization,
      input.actorUserId,
      'migrate_legacy',
      this.clock,
      async (tx, window) => {
        input.assertCurrent()
        await lockAccessOperations(tx, [command.operationId, sourceOperation])
        input.assertCurrent()
        const prior = await replay(tx, command.operationId, hash)
        if (prior)
          return {
            state: 'migrated' as const,
            sourceId: command.entitlementId,
            sourceVersion: prior.version,
          }
        // A mesma ordem da admissão: operação → fonte → matrícula V1.
        await lockSource(tx, { kind: 'legacy', id: command.entitlementId })
        const [row] = await tx
          .select()
          .from(entitlements)
          .where(eq(entitlements.id, command.entitlementId))
          .for('update')
        input.assertCurrent()
        window.assertCurrent()
        if (!row || row.version !== command.expectedEntitlementVersion)
          throw new EntitlementConflictError('A matrícula mudou; confira a versão antes de migrar.')
        if (
          input.records.length !== command.profileIds.length ||
          input.records.some((record) => !command.profileIds.includes(record.profileId)) ||
          new Set(input.records.map((record) => record.profileId)).size !==
            command.profileIds.length
        )
          throw new EntitlementConflictError(
            'A ponte familiar não corresponde aos perfis desta migração.',
          )
        const [course] =
          row.accessType === 'course' && row.courseRef
            ? await tx
                .select({ id: courses.id })
                .from(courses)
                .where(eq(courses.slug, row.courseRef))
                .for('share')
            : []
        const qualified = qualifyLegacyEntitlement(row, input.records, course?.id ?? null)
        if (qualified.state === 'needs_review') return qualified
        const projection = qualified.projection
        input.assertCurrent()
        window.assertCurrent()
        const now = this.clock()
        const [current] = await tx
          .select()
          .from(accessGrantSources)
          .where(sourceKey({ kind: 'legacy', id: row.id }))
        if (current && current.legacyEntitlementVersion === null)
          throw new EntitlementConflictError('A identidade da fonte já existe sem qualificação V1.')
        const source = { kind: 'legacy' as const, id: row.id, version: (current?.version ?? 0) + 1 }
        await applyAccessSourceInTransaction(
          tx,
          {
            operationId: sourceOperation,
            expectedVersion: current?.version ?? 0,
            source,
            beneficiary: projection.beneficiary,
            profileCapacity: projection.profileCapacity,
            state: 'confirmed',
            grants: [
              AccessGrantSchema.parse({
                id: stableAccessId('legacy-migration-grant', command.operationId),
                source,
                beneficiary: projection.beneficiary,
                resource: projection.resource,
                actions: projection.actions,
                startsAt: projection.startsAt,
                endsAt: projection.endsAt,
                policyVersion: 'legacy-entitlement-v1',
                status: 'active',
              }),
            ],
          },
          now,
        )
        await tx
          .update(accessGrantSources)
          .set({ legacyEntitlementVersion: row.version })
          .where(sourceKey(source))
        if (projection.beneficiary.kind === 'family') {
          const familyId = projection.beneficiary.familyId
          const existing = await tx
            .select()
            .from(profileAllocations)
            .where(
              and(
                eq(profileAllocations.sourceKind, 'legacy'),
                eq(profileAllocations.sourceId, row.id),
                eq(profileAllocations.state, 'active'),
              ),
            )
          const all = new Set([
            ...existing.map((allocation) => allocation.profileId),
            ...projection.profileIds,
          ])
          if (all.size > (projection.profileCapacity ?? 0))
            throw new EntitlementConflictError(
              'A revisão não comporta as alocações históricas da fonte.',
            )
          for (const profileId of projection.profileIds) {
            const allocation = existing.find((item) => item.profileId === profileId)
            if (allocation) {
              const endsAt = projection.endsAt ? new Date(projection.endsAt) : null
              if (endsAt && endsAt <= now)
                await tx
                  .update(profileAllocations)
                  .set({
                    endsAt: new Date(Math.max(endsAt.getTime(), allocation.startsAt.getTime())),
                    state: 'ended',
                    version: sql`${profileAllocations.version} + 1`,
                  })
                  .where(eq(profileAllocations.id, allocation.id))
            } else {
              // A cobertura histórica pertence à concessão; esta admissão só é atestada agora.
              const startsAt = new Date(Math.max(now.getTime(), Date.parse(projection.startsAt)))
              if (projection.endsAt !== null && Date.parse(projection.endsAt) <= startsAt.getTime())
                continue
              await tx.insert(profileAllocations).values({
                id: stableAccessId('legacy-migration-allocation', command.operationId, profileId),
                sourceKind: 'legacy',
                sourceId: row.id,
                beneficiaryKind: 'family',
                beneficiaryId: familyId,
                profileId,
                version: 1,
                state: 'active',
                startsAt,
                endsAt: null,
              })
            }
          }
        }
        await finish(tx, command.operationId, hash, source.version, now)
        input.assertCurrent()
        window.assertCurrent()
        return { state: 'migrated' as const, sourceId: row.id, sourceVersion: source.version }
      },
    )
  }
}
