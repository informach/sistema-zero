import {
  AccessDecisionSchema,
  AccessGrantSchema,
  resourcesCovering,
} from '@sistemazero/core/access-rights'
import { createAuthorityWindow } from '@sistemazero/core/contracts'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, inArray, isNotNull, or, sql } from 'drizzle-orm'
import { licenseCoverage } from '../../../domain/access-rights/access-decision'
import { AccessEvidenceUnavailableError } from '../../../domain/access-rights/access-evidence.errors'
import {
  type AccessSelection,
  AccessSelectionSchema,
  type GrantEvidence,
  GrantEvidenceSchema,
} from '../../../domain/access-rights/access-facts'
import { FamilyDependencyUnavailableError } from '../../../domain/access-rights/family-dependency.errors'
import type { FamilyDependencySnapshot } from '../../../domain/access-rights/family-dependency-snapshot'
import type { PreparedFamilyDependency } from '../../../domain/access-rights/prepared-family-dependency'
import {
  type AccessSourceCommand,
  AccessSourceCommandSchema,
  type AllocateAccessProfile,
  AllocateAccessProfileSchema,
  type ReleaseAccessProfile,
  ReleaseAccessProfileSchema,
} from '../../../domain/access-rights/source-command'
import { EntitlementConflictError } from '../../../domain/entitlement/entitlement.errors'
import type {
  AccessEvidenceContext,
  AccessRightsRepository,
} from '../../../domain/ports/access-rights-repository.port'
import type { CurrentFamilyDependencyReader } from '../../../domain/ports/current-family-dependency.port'
import { revokeDerivedContinuity } from './access-continuity-security'
import {
  type AccessSourceTransaction,
  finish,
  lockSource,
  replay,
  sourceKey,
} from './access-source-ledger'
import { accessSqlBudget, setAccessSqlBudget } from './access-sql-budget'
import type { Database } from './db'
import { reconcilePreparedFamilyDependencyOn } from './family-dependency-reconciliation'
import {
  familyDependencyRevisionFloorSql,
  familyDependentSourcePredicate,
} from './family-dependency-state'
import { legacySourceCurrentPredicate } from './legacy-access-source-state'
import {
  activeProfileAllocation,
  allocateProfileInSource,
  endProfileAllocation,
} from './profile-allocation-state'
import {
  accessDecisionAudit,
  accessGrantSources,
  accessGrants,
  accessSourceEndings,
  accessWorkContinuity,
  accessWorkStarts,
  entitlements,
  profileAllocations,
} from './schema'
import { transientSqlFailure } from './transient-sql-failure'
import { resolveWorkContinuityContext, workContinuityContextSql } from './work-continuity-context'

function clock(now: Date) {
  if (!Number.isFinite(now.getTime())) throw new Error('Relógio de concessão inválido.')
}
/** Persistência em sombra; chamadas são internas e dependem de autorização no caso de uso. */
export class DrizzleAccessRightsRepository implements AccessRightsRepository {
  constructor(
    private readonly db: Database,
    private readonly currentDependency?: {
      reader: CurrentFamilyDependencyReader
      clock: () => Date
    },
  ) {}

  async applySource(input: AccessSourceCommand, now: Date) {
    return this.db.transaction((tx) => applyAccessSourceInTransaction(tx, input, now))
  }

  async allocate(input: AllocateAccessProfile, now: Date, dependency?: PreparedFamilyDependency) {
    const command = AllocateAccessProfileSchema.parse(input)
    clock(now)
    const hash = sha256Hex(JSON.stringify({ kind: 'allocate', command }))
    const transaction = this.db.transaction(async (tx) => {
      const budget = accessSqlBudget(tx, dependency)
      await budget()
      const prior = await replay(tx, command.operationId, hash)
      if (prior) {
        dependency?.assertCurrent()
        return prior
      }
      await budget()
      await lockSource(tx, command.source)
      await budget()
      await reconcilePreparedFamilyDependencyOn(tx, command.source, dependency)
      await allocateProfileInSource(
        tx,
        command,
        dependency?.assertCurrent() ?? now,
        undefined,
        dependency,
      )
      await budget()
      const result = await finish(
        tx,
        command.operationId,
        hash,
        1,
        dependency?.assertCurrent() ?? now,
      )
      dependency?.assertCurrent()
      return result
    })
    return transaction.catch((cause: unknown) => {
      if (dependency && transientSqlFailure(cause)) throw new FamilyDependencyUnavailableError()
      throw cause
    })
  }

  async release(input: ReleaseAccessProfile, now: Date) {
    const command = ReleaseAccessProfileSchema.parse(input)
    clock(now)
    const hash = sha256Hex(JSON.stringify({ kind: 'release', command }))
    return this.db.transaction(async (tx) => {
      const prior = await replay(tx, command.operationId, hash)
      if (prior) return prior
      const [allocation] = await tx
        .select()
        .from(profileAllocations)
        .where(eq(profileAllocations.id, command.allocationId))
      if (!allocation) throw new EntitlementConflictError('Alocação não encontrada.')
      await lockSource(tx, { kind: allocation.sourceKind, id: allocation.sourceId })
      if (!(await endProfileAllocation(tx, command.allocationId, command.expectedVersion, now)))
        throw new EntitlementConflictError('Alocação alterada ou já encerrada.')
      return finish(tx, command.operationId, hash, command.expectedVersion + 1, now)
    })
  }

  async evidence(input: AccessSelection, context?: AccessEvidenceContext) {
    const selection = AccessSelectionSchema.parse(input)
    return this.currentEvidence(selection.profileId, selection, context)
  }

  /** Inventário privado para a coleção do próprio aprendiz já autorizado; não concede acesso. */
  async profileEvidence(profileId: string, context?: AccessEvidenceContext) {
    return this.currentEvidence(IdentityUuidSchema.parse(profileId), null, context)
  }

  /** O RPC fica entre snapshots SQL fechados. Chamadas sob travas usam a projeção On com prova preparada. */
  private async currentEvidence(
    profileId: string,
    selection: AccessSelection | null,
    context?: AccessEvidenceContext,
  ) {
    const current = this.currentDependency
    const window =
      context?.window ??
      (current
        ? createAuthorityWindow({
            clock: current.clock,
            unavailable: () => new FamilyDependencyUnavailableError(),
          })
        : undefined)
    if (!window) return readGrantEvidenceRows(this.db, profileId, selection?.resource ?? null)
    const read = async (dependency?: FamilyDependencySnapshot) => {
      window.current()
      dependency?.assertCurrent()
      const rows = await this.db.transaction(
        async (tx) => {
          const budget = async () => {
            await setAccessSqlBudget(tx, window.remainingMs())
            window.current()
            dependency?.assertCurrent()
          }
          const rows = await readGrantEvidenceRows(
            tx,
            profileId,
            selection?.resource ?? null,
            budget,
            dependency,
          )
          window.current()
          dependency?.assertCurrent()
          return rows
        },
        { accessMode: 'read only', isolationLevel: 'repeatable read' },
      )
      window.current()
      dependency?.assertCurrent()
      return rows
    }
    const initial = await read(context?.dependency)
    if (context?.dependency || !current) return initial
    const at = window.current()
    // União positiva: uma licença independente já suficiente dispensa a dependência.
    if (selection && licenseCoverage(selection, initial, at).state === 'covered') return initial
    const required = initial.some(
      (entry) =>
        entry.familyDependency !== null &&
        entry.source.state === 'confirmed' &&
        entry.source.version === entry.grant.source.version &&
        entry.grant.status === 'active' &&
        (entry.allocation?.state === 'active' || entry.source.kind === 'work_continuity') &&
        Date.parse(entry.grant.startsAt) <= at.getTime() &&
        (entry.grant.endsAt === null || Date.parse(entry.grant.endsAt) > at.getTime()),
    )
    if (!required) return initial
    let dependency: FamilyDependencySnapshot
    try {
      dependency = await current.reader.prepare([profileId], window)
    } catch (cause) {
      if (!(cause instanceof FamilyDependencyUnavailableError)) throw cause
      window.current()
      return initial
    }
    return read(dependency)
  }

  async recordDecision(input: Parameters<AccessRightsRepository['recordDecision']>[0]) {
    const selection = AccessSelectionSchema.parse(input.selection)
    const decision = AccessDecisionSchema.parse(input.decision)
    clock(input.at)
    await this.db.insert(accessDecisionAudit).values({
      id: IdentityUuidSchema.parse(input.id),
      actorUserId: IdentityUuidSchema.parse(input.actorUserId),
      profileId: selection.profileId,
      resource: selection.resource,
      action: selection.action,
      decision,
      decidedAt: input.at,
    })
  }
}

/**
 * Aplica a revisão da fonte dentro da transação do chamador (concessão manual, continuidade):
 * mesma ordem de travas e o mesmo ledger. O primeiro encerramento fica gravado com a revogação.
 */
export async function applyAccessSourceInTransaction(
  tx: AccessSourceTransaction,
  input: AccessSourceCommand,
  now: Date,
  beforeSql: () => Promise<void> = async () => {},
) {
  const command = AccessSourceCommandSchema.parse(input)
  clock(now)
  const hash = sha256Hex(JSON.stringify({ kind: 'source', command }))
  const prior = await replay(tx, command.operationId, hash, undefined, beforeSql)
  if (prior) return prior
  await lockSource(tx, command.source, beforeSql)
  await beforeSql()
  const [current] = await tx.select().from(accessGrantSources).where(sourceKey(command.source))
  if ((current?.version ?? 0) !== command.expectedVersion)
    throw new EntitlementConflictError(
      'A fonte foi alterada; atualize a revisão antes de tentar novamente.',
    )
  const owner = command.beneficiary
  const ownerId =
    owner.kind === 'profile'
      ? owner.profileId
      : owner.kind === 'family'
        ? owner.familyId
        : owner.institutionId
  if (
    current &&
    (current.beneficiaryKind !== owner.kind ||
      current.beneficiaryId !== ownerId ||
      (current.state === 'revoked' && command.state !== 'revoked'))
  )
    throw new EntitlementConflictError(
      'A revisão não pode transferir a fonte ou reabrir uma fonte revogada.',
    )
  if (command.grants.length) {
    await beforeSql()
    const used = await tx
      .select({ id: accessGrants.id })
      .from(accessGrants)
      .where(
        inArray(
          accessGrants.id,
          command.grants.map((grant) => grant.id),
        ),
      )
      .limit(1)
    if (used.length)
      throw new EntitlementConflictError(
        'Identidade de concessão já utilizada; concessões anteriores são terminais.',
      )
  }
  await beforeSql()
  const active = await tx
    .select({ id: profileAllocations.id })
    .from(profileAllocations)
    .where(
      and(
        eq(profileAllocations.sourceKind, command.source.kind),
        eq(profileAllocations.sourceId, command.source.id),
        activeProfileAllocation(),
      ),
    )
  if (
    command.state === 'confirmed' &&
    command.profileCapacity !== null &&
    active.length > command.profileCapacity
  )
    throw new EntitlementConflictError('A nova capacidade não comporta as alocações ativas.')
  const value = {
    kind: command.source.kind,
    id: command.source.id,
    version: command.source.version,
    state: command.state,
    beneficiaryKind: owner.kind,
    beneficiaryId: ownerId,
    profileCapacity: command.profileCapacity,
    updatedAt: now,
  }
  await beforeSql()
  await tx
    .insert(accessGrantSources)
    .values(value)
    .onConflictDoUpdate({
      target: [accessGrantSources.kind, accessGrantSources.id],
      set: value,
    })
  await beforeSql()
  await tx
    .update(accessGrants)
    .set({ status: 'revoked', revokedAt: now })
    .where(
      and(
        eq(accessGrants.sourceKind, command.source.kind),
        eq(accessGrants.sourceId, command.source.id),
        eq(accessGrants.status, 'active'),
      ),
    )
  if (command.state === 'revoked') {
    await beforeSql()
    await tx
      .update(profileAllocations)
      .set({
        state: 'ended',
        endsAt: sql`greatest(${profileAllocations.startsAt}, ${now.toISOString()}::timestamptz)`,
        version: sql`${profileAllocations.version} + 1`,
      })
      .where(
        and(
          eq(profileAllocations.sourceKind, command.source.kind),
          eq(profileAllocations.sourceId, command.source.id),
          eq(profileAllocations.state, 'active'),
        ),
      )
  }
  if (command.grants.length) {
    await beforeSql()
    await tx.insert(accessGrants).values(
      command.grants.map((grant) => ({
        id: grant.id,
        sourceKind: grant.source.kind,
        sourceId: grant.source.id,
        sourceVersion: grant.source.version,
        beneficiaryKind: owner.kind,
        beneficiaryId: ownerId,
        resource: grant.resource,
        actions: grant.actions,
        startsAt: new Date(grant.startsAt),
        endsAt: grant.endsAt === null ? null : new Date(grant.endsAt),
        policyVersion: grant.policyVersion,
        status: grant.status,
      })),
    )
  }
  if (command.state === 'revoked') {
    await beforeSql()
    await tx
      .insert(accessSourceEndings)
      .values({
        sourceKind: command.source.kind,
        sourceId: command.source.id,
        sourceVersion: command.source.version,
        cause: command.endCause ?? 'commercial_end',
        endedAt: now,
      })
      .onConflictDoUpdate({
        target: [accessSourceEndings.sourceKind, accessSourceEndings.sourceId],
        set: {
          cause: command.endCause ?? 'commercial_end',
          sourceVersion: command.source.version,
          endedAt: now,
        },
        setWhere: and(
          eq(accessSourceEndings.cause, 'commercial_end'),
          sql`${command.endCause === 'security_revoked'}`,
        ),
      })
  }
  if (command.state === 'revoked' && command.endCause === 'security_revoked')
    await revokeDerivedContinuity(tx, command.source, now, beforeSql)
  return finish(tx, command.operationId, hash, command.source.version, now, beforeSql)
}

/** Literal evidence projection for callers already owning their transaction and original budget. */
export async function readAccessGrantEvidence(
  executor: Database | AccessSourceTransaction,
  input: AccessSelection,
  beforeSql: () => Promise<void> = async () => {},
  dependency?: FamilyDependencySnapshot,
) {
  const selection = AccessSelectionSchema.parse(input)
  return readGrantEvidenceRows(
    executor,
    selection.profileId,
    selection.resource,
    beforeSql,
    dependency,
  )
}

/** Consulta em lote, com a mesma régua/decodificação de fontes, sem um SELECT por perfil. */
export const ACCESS_EVIDENCE_PROFILE_BATCH_MAX = 200
export async function readProfileGrantEvidenceBatchOn(
  executor: Database | AccessSourceTransaction,
  profileIds: readonly string[],
  beforeSql: () => Promise<void>,
  dependency?: FamilyDependencySnapshot,
  resource: AccessSelection['resource'] | null = null,
) {
  const ids = [...new Set(profileIds.map((id) => IdentityUuidSchema.parse(id)))]
  if (ids.length > ACCESS_EVIDENCE_PROFILE_BATCH_MAX) throw new AccessEvidenceUnavailableError()
  const result = new Map<string, GrantEvidence[]>()
  if (!ids.length) return result
  for (const id of ids) result.set(id, [])
  const rows = await readGrantEvidenceBatchRows(executor, ids, resource, beforeSql, dependency)
  for (const row of rows) {
    const profile = result.get(row.profileId)
    if (!profile) throw new AccessEvidenceUnavailableError()
    profile.push(row.evidence)
  }
  if (rows.length >= ids.length * 1001 || [...result.values()].some((items) => items.length > 1000))
    throw new AccessEvidenceUnavailableError()
  return result
}
async function readGrantEvidenceRows(
  executor: Database | AccessSourceTransaction,
  profileId: string,
  resource: AccessSelection['resource'] | null,
  beforeSql: () => Promise<void> = async () => {},
  dependency?: FamilyDependencySnapshot,
) {
  return (
    await readGrantEvidenceBatchRows(executor, [profileId], resource, beforeSql, dependency)
  ).map((row) => row.evidence)
}

/** Sem recurso (`null`), lê o inventário inteiro do perfil; com recurso, só o que o cobre. */
async function readGrantEvidenceBatchRows(
  executor: Database | AccessSourceTransaction,
  profileIds: readonly string[],
  resource: AccessSelection['resource'] | null,
  beforeSql: () => Promise<void> = async () => {},
  dependency?: FamilyDependencySnapshot,
) {
  if (!profileIds.length) return []
  const targetProfile = sql<string>`grant_targets.profile_id`
  await beforeSql()
  const rows = await executor
    .select({
      targetProfileId: targetProfile,
      grant: accessGrants,
      source: accessGrantSources,
      allocation: profileAllocations,
      dependencyRequired: familyDependentSourcePredicate(),
      dependencyRevisionFloor: sql<number>`case when ${familyDependentSourcePredicate()}
        then ${familyDependencyRevisionFloorSql(targetProfile)} else 0 end`,
      workContinuityContext: workContinuityContextSql(targetProfile),
      legacy: entitlements,
      continuityLegacyCurrent: sql<boolean>`not exists (
          select 1 from ${accessWorkContinuity} continuity_receipt
          join ${accessWorkStarts} continuity_work on continuity_work.id = continuity_receipt.work_start_id
          join ${accessGrantSources} original_source on original_source.kind = continuity_work.source_kind and original_source.id = continuity_work.source_id
          where ${accessGrantSources.kind} = 'work_continuity'
            and continuity_receipt.receipt_id = ${accessGrantSources.id}
            and not ${legacySourceCurrentPredicate({ kind: sql`original_source.kind`, id: sql`original_source.id`, legacyVersion: sql`original_source.legacy_entitlement_version` })}
        )`,
    })
    .from(accessGrants)
    .innerJoin(
      sql`(select unnest(array[${sql.join(
        profileIds.map((id) => sql`${id}::uuid`),
        sql`, `,
      )}]::uuid[]) as profile_id) grant_targets`,
      sql`true`,
    )
    .innerJoin(
      accessGrantSources,
      and(
        eq(accessGrantSources.kind, accessGrants.sourceKind),
        eq(accessGrantSources.id, accessGrants.sourceId),
      ),
    )
    .leftJoin(
      entitlements,
      and(eq(accessGrantSources.kind, 'legacy'), eq(entitlements.id, accessGrantSources.id)),
    )
    .leftJoin(
      profileAllocations,
      and(
        eq(profileAllocations.sourceKind, accessGrants.sourceKind),
        eq(profileAllocations.sourceId, accessGrants.sourceId),
        eq(profileAllocations.profileId, targetProfile),
        eq(profileAllocations.state, 'active'),
      ),
    )
    .where(
      and(
        resource === null
          ? undefined
          : or(
              ...resourcesCovering(resource).map(
                (resource) => sql`${accessGrants.resource} = ${JSON.stringify(resource)}::jsonb`,
              ),
            ),
        or(
          and(
            eq(accessGrants.beneficiaryKind, 'profile'),
            eq(accessGrants.beneficiaryId, targetProfile),
          ),
          isNotNull(profileAllocations.id),
        ),
        or(
          eq(accessGrants.sourceVersion, accessGrantSources.version),
          eq(accessGrantSources.state, 'revoked'),
        ),
      ),
    )
    .limit(1_001 * profileIds.length)
  return rows.map(
    ({
      targetProfileId,
      grant,
      source,
      allocation,
      legacy,
      continuityLegacyCurrent,
      dependencyRequired,
      dependencyRevisionFloor,
      workContinuityContext,
    }) => {
      const legacyCurrent =
        source.kind !== 'legacy' ||
        (legacy !== null &&
          source.legacyEntitlementVersion !== null &&
          legacy.version === source.legacyEntitlementVersion &&
          (legacy.status !== 'revoked' || source.state === 'revoked'))
      const beneficiary =
        grant.beneficiaryKind === 'profile'
          ? { kind: 'profile', profileId: grant.beneficiaryId }
          : grant.beneficiaryKind === 'family'
            ? { kind: 'family', familyId: grant.beneficiaryId }
            : { kind: 'institution', institutionId: grant.beneficiaryId }
      const continuity =
        source.kind === 'work_continuity'
          ? resolveWorkContinuityContext(workContinuityContext, dependency)
          : { qualified: true, dependency: null }
      return {
        profileId: targetProfileId,
        evidence: GrantEvidenceSchema.parse({
          familyDependency:
            source.kind === 'work_continuity'
              ? continuity.dependency
              : dependencyRequired
                ? (dependency?.license(targetProfileId, dependencyRevisionFloor) ?? {
                    state: 'unavailable',
                  })
                : null,
          grant: AccessGrantSchema.parse({
            id: grant.id,
            beneficiary,
            source: { kind: grant.sourceKind, id: grant.sourceId, version: grant.sourceVersion },
            resource: grant.resource,
            actions: grant.actions,
            startsAt: grant.startsAt.toISOString(),
            endsAt: grant.endsAt?.toISOString() ?? null,
            policyVersion: grant.policyVersion,
            status: grant.status,
          }),
          source: {
            kind: source.kind,
            id: source.id,
            version: source.version,
            state:
              legacyCurrent && continuityLegacyCurrent && continuity.qualified
                ? source.state
                : 'unavailable',
          },
          allocation: allocation
            ? {
                grantId: grant.id,
                profileId: allocation.profileId,
                owner:
                  allocation.beneficiaryKind === 'family'
                    ? { kind: 'family', familyId: allocation.beneficiaryId }
                    : { kind: 'institution', institutionId: allocation.beneficiaryId },
                version: allocation.version,
                state: allocation.state,
                startsAt: allocation.startsAt.toISOString(),
                endsAt: allocation.endsAt?.toISOString() ?? null,
              }
            : null,
        }),
      }
    },
  )
}
