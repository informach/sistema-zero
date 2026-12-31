import {
  AccessDecisionSchema,
  AccessGrantSchema,
  resourcesCovering,
} from '@sistemazero/core/access-rights'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { Logger } from '@sistemazero/core/logging'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, inArray, or, sql } from 'drizzle-orm'
import {
  type AccessSelection,
  AccessSelectionSchema,
  GrantEvidenceSchema,
} from '../../../domain/access-rights/access-facts'
import {
  type AccessSourceCommand,
  AccessSourceCommandSchema,
  type AllocateAccessProfile,
  AllocateAccessProfileSchema,
  type ReleaseAccessProfile,
  ReleaseAccessProfileSchema,
} from '../../../domain/access-rights/source-command'
import { EntitlementConflictError } from '../../../domain/entitlement/entitlement.errors'
import type { AccessRightsRepository } from '../../../domain/ports/access-rights-repository.port'
import { revokeDerivedContinuity } from './access-continuity-security'
import {
  type AccessSourceTransaction,
  finish,
  lockSource,
  replay,
  sourceKey,
} from './access-source-ledger'
import type { Database, PgClient } from './db'
import { DecisionAuditWriter } from './decision-audit-writer'
import { legacySourceCurrentPredicate } from './legacy-access-source-state'
import { allocateProfileInSource, endProfileAllocation } from './profile-allocation-state'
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

function clock(now: Date) {
  if (!Number.isFinite(now.getTime())) throw new Error('Relógio de concessão inválido.')
}
/** Persistência em sombra; chamadas são internas e dependem de autorização no caso de uso. */
export class DrizzleAccessRightsRepository implements AccessRightsRepository {
  private readonly audit: DecisionAuditWriter

  constructor(
    private readonly db: Database,
    logger?: Logger,
    pool?: PgClient,
    observeWait?: () => (() => void) | undefined,
  ) {
    this.audit = new DecisionAuditWriter(async (rows) => {
      // Só a composição dona do pool prepara o INSERT recorrente. Quem recebeu
      // uma transação mantém a gravação nela, inclusive no rollback.
      if (!pool) {
        await this.db.insert(accessDecisionAudit).values(rows)
        return
      }
      // Os valores são parâmetros. O adaptador do Drizzle entrega JSON e datas
      // como texto ao postgres.js. O mesmo formato vale para cada linha do lote.
      const stop = observeWait?.()
      try {
        await pool`insert into members.access_decision_audit
        (id, actor_user_id, profile_id, resource, action, decision, decided_at)
        values ${pool(
          rows.map((r) => [
            r.id,
            r.actorUserId,
            r.profileId,
            JSON.stringify(r.resource),
            r.action,
            JSON.stringify(r.decision),
            r.decidedAt.toISOString(),
          ]),
        )}`
      } finally {
        stop?.()
      }
    }, logger)
  }

  async applySource(input: AccessSourceCommand, now: Date) {
    return this.db.transaction((tx) => applyAccessSourceInTransaction(tx, input, now))
  }

  async allocate(input: AllocateAccessProfile, now: Date) {
    const command = AllocateAccessProfileSchema.parse(input)
    clock(now)
    const hash = sha256Hex(JSON.stringify({ kind: 'allocate', command }))
    return this.db.transaction(async (tx) => {
      const prior = await replay(tx, command.operationId, hash)
      if (prior) return prior
      await lockSource(tx, command.source)
      await allocateProfileInSource(tx, command, now)
      return finish(tx, command.operationId, hash, 1, now)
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

  async evidence(input: AccessSelection) {
    return readAccessGrantEvidence(this.db, input)
  }

  /** Observação das ferramentas abertas juntas. Sem decisão ou cache de acesso. */
  async toolEvidence(
    profileId: string,
    resources: readonly Extract<AccessSelection['resource'], { kind: 'free_tool' }>[],
  ) {
    if (!resources.length) return []
    const rows = await readGrantEvidenceBatchRows(
      this.db,
      [IdentityUuidSchema.parse(profileId)],
      resources,
      async () => {},
    )
    // Não comparar com uma amostra truncada. Nesse caso o observador lê por recurso.
    return rows.length > 1000 ? null : rows.map(({ evidence }) => evidence)
  }

  /** Inventário privado para a coleção do próprio aprendiz já autorizado; não concede acesso. */
  async profileEvidence(profileId: string) {
    return readGrantEvidenceRows(this.db, IdentityUuidSchema.parse(profileId), null)
  }

  async recordDecision(input: Parameters<AccessRightsRepository['recordDecision']>[0]) {
    const selection = AccessSelectionSchema.parse(input.selection)
    const decision = AccessDecisionSchema.parse(input.decision)
    clock(input.at)
    await this.audit.append(
      {
        id: IdentityUuidSchema.parse(input.id),
        actorUserId: IdentityUuidSchema.parse(input.actorUserId),
        profileId: selection.profileId,
        resource: selection.resource,
        action: selection.action,
        decision,
        decidedAt: new Date(input.at),
      },
      input.dispatch,
    )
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
        eq(profileAllocations.state, 'active'),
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
) {
  const selection = AccessSelectionSchema.parse(input)
  return readGrantEvidenceRows(executor, selection.profileId, selection.resource, beforeSql)
}

/** Consulta em lote, com a mesma régua/decodificação de fontes, sem um SELECT por perfil. */
export async function readProfileGrantEvidenceBatchOn(
  executor: Database | AccessSourceTransaction,
  profileIds: readonly string[],
  beforeSql: () => Promise<void>,
) {
  const ids = [...new Set(profileIds.map((id) => IdentityUuidSchema.parse(id)))]
  if (ids.length > 200) throw new Error('Lote de concessões excedido.')
  const rows = await readGrantEvidenceBatchRows(executor, ids, null, beforeSql)
  const result = new Map(
    ids.map((id) => [
      id,
      [] as import('../../../domain/access-rights/access-facts').GrantEvidence[],
    ]),
  )
  for (const row of rows) result.get(row.profileId)!.push(row.evidence)
  if (rows.length >= ids.length * 1001 || [...result.values()].some((items) => items.length > 1000))
    throw new Error('Inventário de concessões incompleto.')
  return result
}
async function readGrantEvidenceRows(
  executor: Database | AccessSourceTransaction,
  profileId: string,
  resource: AccessSelection['resource'] | null,
  beforeSql: () => Promise<void> = async () => {},
) {
  return (
    await readGrantEvidenceBatchRows(executor, [profileId], resource ? [resource] : null, beforeSql)
  ).map((row) => row.evidence)
}

/** Sem recurso (`null`), lê o inventário inteiro do perfil; com recurso, só o que o cobre. */
async function readGrantEvidenceBatchRows(
  executor: Database | AccessSourceTransaction,
  profileIds: readonly string[],
  resources: readonly AccessSelection['resource'][] | null,
  beforeSql: () => Promise<void> = async () => {},
) {
  if (!profileIds.length) return []
  // Encontrar os pares pelos índices de beneficiário e de alocação, sem cruzar
  // todos os perfis com todas as concessões. A fonte só pode ter um titular:
  // perfil direto OU família/instituição, com uma alocação ativa por perfil.
  const targets = sql.join(
    profileIds.map((id) => sql`${id}::uuid`),
    sql`, `,
  )
  const targetProfile = sql<string>`grant_targets.profile_id`
  await beforeSql()
  const rows = await executor
    .select({
      targetProfileId: targetProfile,
      grant: accessGrants,
      source: accessGrantSources,
      allocation: profileAllocations,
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
      sql`(
        select g.id as grant_id, g.beneficiary_id as profile_id
        from ${accessGrants} g
        where g.beneficiary_kind = 'profile' and g.beneficiary_id in (${targets})
        union all
        select g.id, a.profile_id
        from ${profileAllocations} a
        join ${accessGrants} g on g.source_kind = a.source_kind and g.source_id = a.source_id
        where a.state = 'active' and a.profile_id in (${targets})
      ) grant_targets`,
      sql`grant_targets.grant_id = ${accessGrants.id}`,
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
        resources === null
          ? undefined
          : or(
              ...Array.from(
                new Set(
                  resources.flatMap(resourcesCovering).map((resource) => JSON.stringify(resource)),
                ),
                (resource) => sql`${accessGrants.resource} = ${resource}::jsonb`,
              ),
            ),
        or(
          eq(accessGrants.sourceVersion, accessGrantSources.version),
          eq(accessGrantSources.state, 'revoked'),
        ),
      ),
    )
    .limit(1_001 * profileIds.length)
  return rows.map(
    ({ targetProfileId, grant, source, allocation, legacy, continuityLegacyCurrent }) => {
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
      return {
        profileId: targetProfileId,
        evidence: GrantEvidenceSchema.parse({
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
            state: legacyCurrent && continuityLegacyCurrent ? source.state : 'unavailable',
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
