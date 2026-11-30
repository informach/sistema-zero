import { AccessDecisionSchema, AccessGrantSchema } from '@sistemazero/core/access-rights'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, gt, inArray, isNotNull, isNull, lte, or, sql } from 'drizzle-orm'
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
import type {
  AccessRightsRepository,
  AccessWriteReceipt,
} from '../../../domain/ports/access-rights-repository.port'
import type { Database } from './db'
import {
  accessDecisionAudit,
  accessGrantSources,
  accessGrants,
  accessRightsOperations,
  profileAllocations,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

function clock(now: Date) {
  if (!Number.isFinite(now.getTime())) throw new Error('Relógio de concessão inválido.')
}
function sourceKey(source: { kind: string; id: string }) {
  return and(eq(accessGrantSources.kind, source.kind), eq(accessGrantSources.id, source.id))
}
async function lockSource(tx: Transaction, source: { kind: string; id: string }) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`access-source:${source.kind}:${source.id}`}, 0))`,
  )
}
async function replay(tx: Transaction, operationId: string, requestHash: string) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`access-operation:${operationId}`}, 0))`,
  )
  const [previous] = await tx
    .select()
    .from(accessRightsOperations)
    .where(eq(accessRightsOperations.id, operationId))
  if (!previous) return null
  if (previous.requestHash !== requestHash)
    throw new EntitlementConflictError('Esta operação já foi usada com outro comando.')
  return { operationId, version: previous.resultVersion }
}
async function finish(
  tx: Transaction,
  operationId: string,
  requestHash: string,
  version: number,
  now: Date,
): Promise<AccessWriteReceipt> {
  await tx
    .insert(accessRightsOperations)
    .values({ id: operationId, requestHash, resultVersion: version, createdAt: now })
  return { operationId, version }
}

/** Persistência em sombra; chamadas são internas e dependem de autorização no caso de uso. */
export class DrizzleAccessRightsRepository implements AccessRightsRepository {
  constructor(private readonly db: Database) {}

  async applySource(input: AccessSourceCommand, now: Date) {
    const command = AccessSourceCommandSchema.parse(input)
    clock(now)
    const hash = sha256Hex(JSON.stringify({ kind: 'source', command }))
    return this.db.transaction(async (tx) => {
      const prior = await replay(tx, command.operationId, hash)
      if (prior) return prior
      await lockSource(tx, command.source)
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
      await tx
        .insert(accessGrantSources)
        .values(value)
        .onConflictDoUpdate({
          target: [accessGrantSources.kind, accessGrantSources.id],
          set: value,
        })
      await tx
        .update(accessGrants)
        .set({ status: 'revoked' })
        .where(
          and(
            eq(accessGrants.sourceKind, command.source.kind),
            eq(accessGrants.sourceId, command.source.id),
            eq(accessGrants.status, 'active'),
          ),
        )
      if (command.state === 'revoked')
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
      if (command.grants.length)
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
      return finish(tx, command.operationId, hash, command.source.version, now)
    })
  }

  async allocate(input: AllocateAccessProfile, now: Date) {
    const command = AllocateAccessProfileSchema.parse(input)
    clock(now)
    const hash = sha256Hex(JSON.stringify({ kind: 'allocate', command }))
    return this.db.transaction(async (tx) => {
      const prior = await replay(tx, command.operationId, hash)
      if (prior) return prior
      await lockSource(tx, command.source)
      const [source] = await tx.select().from(accessGrantSources).where(sourceKey(command.source))
      if (
        source?.state !== 'confirmed' ||
        source.version !== command.source.version ||
        source.profileCapacity === null
      )
        throw new EntitlementConflictError('A fonte não está disponível para esta alocação.')
      const available = await tx
        .select({ id: accessGrants.id })
        .from(accessGrants)
        .where(
          and(
            eq(accessGrants.sourceKind, source.kind),
            eq(accessGrants.sourceId, source.id),
            eq(accessGrants.sourceVersion, source.version),
            eq(accessGrants.status, 'active'),
            or(gt(accessGrants.endsAt, now), isNull(accessGrants.endsAt)),
          ),
        )
        .limit(1)
      if (!available.length)
        throw new EntitlementConflictError('Não há concessão vigente ou futura nesta fonte.')
      const allocations = await tx
        .select({ profileId: profileAllocations.profileId })
        .from(profileAllocations)
        .where(
          and(
            eq(profileAllocations.sourceKind, source.kind),
            eq(profileAllocations.sourceId, source.id),
            eq(profileAllocations.state, 'active'),
          ),
        )
      if (allocations.some((allocation) => allocation.profileId === command.profileId))
        throw new EntitlementConflictError('O perfil já tem alocação ativa nesta fonte.')
      if (allocations.length >= source.profileCapacity)
        throw new EntitlementConflictError('Todas as vagas desta fonte estão alocadas.')
      const [used] = await tx
        .select({ id: profileAllocations.id })
        .from(profileAllocations)
        .where(eq(profileAllocations.id, command.allocationId))
      if (used) throw new EntitlementConflictError('Identidade de alocação já utilizada.')
      await tx.insert(profileAllocations).values({
        id: command.allocationId,
        sourceKind: source.kind,
        sourceId: source.id,
        beneficiaryKind: source.beneficiaryKind,
        beneficiaryId: source.beneficiaryId,
        profileId: command.profileId,
        version: 1,
        state: 'active',
        startsAt: now,
      })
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
      const changed = await tx
        .update(profileAllocations)
        .set({ state: 'ended', endsAt: now, version: command.expectedVersion + 1 })
        .where(
          and(
            eq(profileAllocations.id, command.allocationId),
            eq(profileAllocations.version, command.expectedVersion),
            eq(profileAllocations.state, 'active'),
            lte(profileAllocations.startsAt, now),
          ),
        )
        .returning({ id: profileAllocations.id })
      if (!changed.length) throw new EntitlementConflictError('Alocação alterada ou já encerrada.')
      return finish(tx, command.operationId, hash, command.expectedVersion + 1, now)
    })
  }

  async evidence(input: AccessSelection) {
    const selection = AccessSelectionSchema.parse(input)
    const rows = await this.db
      .select({ grant: accessGrants, source: accessGrantSources, allocation: profileAllocations })
      .from(accessGrants)
      .innerJoin(
        accessGrantSources,
        and(
          eq(accessGrantSources.kind, accessGrants.sourceKind),
          eq(accessGrantSources.id, accessGrants.sourceId),
        ),
      )
      .leftJoin(
        profileAllocations,
        and(
          eq(profileAllocations.sourceKind, accessGrants.sourceKind),
          eq(profileAllocations.sourceId, accessGrants.sourceId),
          eq(profileAllocations.profileId, selection.profileId),
          eq(profileAllocations.state, 'active'),
        ),
      )
      .where(
        and(
          sql`${accessGrants.resource} = ${JSON.stringify(selection.resource)}::jsonb`,
          or(
            and(
              eq(accessGrants.beneficiaryKind, 'profile'),
              eq(accessGrants.beneficiaryId, selection.profileId),
            ),
            isNotNull(profileAllocations.id),
          ),
          or(
            eq(accessGrants.sourceVersion, accessGrantSources.version),
            eq(accessGrantSources.state, 'revoked'),
          ),
        ),
      )
      .limit(1_001)
    return rows.map(({ grant, source, allocation }) => {
      const beneficiary =
        grant.beneficiaryKind === 'profile'
          ? { kind: 'profile', profileId: grant.beneficiaryId }
          : grant.beneficiaryKind === 'family'
            ? { kind: 'family', familyId: grant.beneficiaryId }
            : { kind: 'institution', institutionId: grant.beneficiaryId }
      return GrantEvidenceSchema.parse({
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
        source: { kind: source.kind, id: source.id, version: source.version, state: source.state },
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
      })
    })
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
