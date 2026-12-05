import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import { FamilyStateConflictError } from '../../../domain/family/family.errors'
import {
  FAMILY_IDENTITY_BACKFILL_POLICY,
  type FamilyIdentityBackfillCommand,
  FamilyIdentityBackfillCommandSchema,
  type FamilyIdentityBackfillItemState,
  type FamilyIdentityBackfillReason,
  type FamilyIdentityBackfillSummary,
} from '../../../domain/family/family-identity-backfill'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { attachLegacyProfileGuardian, ensureLegacyOwnerFamily } from './family-bootstrap'
import { ownedProfilePredicate, requireProfileOwner } from './owned-profile'
import {
  familyIdentityBackfillItems as items,
  profiles,
  familyIdentityBackfillRuns as runs,
  users,
} from './schema'

type ReadDb = Pick<Database, 'select'>
const MAX_COHORT = 100_000
function validDate(now: Date) {
  if (!Number.isFinite(now.getTime())) throw new Error('Relógio da migração inválido.')
}

async function summary(db: ReadDb, runId: string): Promise<FamilyIdentityBackfillSummary | null> {
  const [row] = await db
    .select({
      run: runs,
      pending: sql<number>`count(${items.profileId}) filter (where ${items.state} = 'pending')::integer`,
      preserved: sql<number>`count(${items.profileId}) filter (where ${items.state} = 'preserved')::integer`,
      alreadyCanonical: sql<number>`count(${items.profileId}) filter (where ${items.state} = 'already_canonical')::integer`,
      needsReview: sql<number>`count(${items.profileId}) filter (where ${items.state} = 'needs_review')::integer`,
    })
    .from(runs)
    .leftJoin(items, eq(items.runId, runs.id))
    .where(eq(runs.id, runId))
    .groupBy(runs.id)
    .limit(1)
  if (!row) return null
  const counts = {
    pending: row.pending,
    preserved: row.preserved,
    already_canonical: row.alreadyCanonical,
    needs_review: row.needsReview,
  }
  if (Object.values(counts).reduce((total, count) => total + count, 0) !== row.run.cohortCount)
    throw new Error('A coorte da migração não está íntegra.')
  return {
    runId: row.run.id,
    policyVersion: row.run.policyVersion,
    state: row.run.state,
    capturedAt: row.run.capturedAt.toISOString(),
    finishedAt: row.run.finishedAt?.toISOString() ?? null,
    cohortSha256: row.run.cohortSha256,
    cohortCount: row.run.cohortCount,
    counts,
  }
}

/** Worker de manutenção: preserva somente a autoridade legada, sem simular aceite/consentimento. */
export class DrizzleFamilyIdentityBackfillRepository {
  constructor(
    private readonly db: Database,
    private readonly newId: () => string,
  ) {}

  /** Leitura repetível e READ ONLY: não cria execução, família, guardião ou checkpoint. */
  async preview(now: Date) {
    validDate(now)
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`set transaction isolation level repeatable read read only`)
      const [counts] = await tx
        .select({
          total: sql<number>`count(*)::integer`,
          alreadyExplicit: sql<number>`count(*) filter (where ${profiles.custodyKind} is not null)::integer`,
          legacyForEvaluation: sql<number>`count(*) filter (where ${profiles.custodyKind} is null and ${users.id} is not null)::integer`,
          legacyOwnerUnavailable: sql<number>`count(*) filter (where ${profiles.custodyKind} is null and ${users.id} is null)::integer`,
        })
        .from(profiles)
        .leftJoin(users, and(eq(users.id, profiles.accountUserId), activeAccountPredicate()))
      if (!counts) throw new Error('Inventário da migração indisponível.')
      return {
        mode: 'dry_run' as const,
        noMutation: true as const,
        policyVersion: FAMILY_IDENTITY_BACKFILL_POLICY,
        observedAt: now.toISOString(),
        ...counts,
      }
    })
  }

  async start(input: FamilyIdentityBackfillCommand, now: Date) {
    validDate(now)
    const command = FamilyIdentityBackfillCommandSchema.parse(input)
    if (command.selection.kind === 'profiles') command.selection.profileIds.sort()
    const requestHash = sha256Hex(JSON.stringify(command))
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`family-identity-backfill:${command.runId}`}, 0))`,
      )
      const [existing] = await tx.select().from(runs).where(eq(runs.id, command.runId)).limit(1)
      if (existing) {
        if (
          existing.requestHash !== requestHash ||
          existing.policyVersion !== FAMILY_IDENTITY_BACKFILL_POLICY
        )
          throw new FamilyStateConflictError()
        const result = await summary(tx, command.runId)
        if (!result) throw new Error('Checkpoint da migração ausente.')
        return result
      }
      const cohort = await tx
        .select({ profileId: profiles.id, ownerId: profiles.accountUserId })
        .from(profiles)
        .where(
          // E5: o perfil provisório da escola (sem conta) não entra na migração das famílias.
          and(
            ownedProfilePredicate(),
            command.selection.kind === 'profiles'
              ? inArray(profiles.id, command.selection.profileIds)
              : undefined,
          ),
        )
        .orderBy(asc(profiles.id))
        .limit(MAX_COHORT + 1)
      if (
        cohort.length > MAX_COHORT ||
        (command.selection.kind === 'profiles' &&
          cohort.length !== command.selection.profileIds.length)
      )
        throw new FamilyStateConflictError()
      await tx.insert(runs).values({
        id: command.runId,
        requestHash,
        policyVersion: FAMILY_IDENTITY_BACKFILL_POLICY,
        state: cohort.length ? 'running' : 'completed',
        cohortSha256: sha256Hex(JSON.stringify(cohort)),
        cohortCount: cohort.length,
        capturedAt: now,
        finishedAt: cohort.length ? null : now,
      })
      // Limite de parâmetros do PostgreSQL: a coorte é uma transação, em blocos de inserção.
      for (let offset = 0; offset < cohort.length; offset += 500)
        await tx.insert(items).values(
          cohort.slice(offset, offset + 500).map((item) => ({
            runId: command.runId,
            profileId: item.profileId,
            expectedAccountUserId: requireProfileOwner(item.ownerId),
            state: 'pending' as const,
          })),
        )
      const result = await summary(tx, command.runId)
      if (!result) throw new Error('Coorte da migração não persistida.')
      return result
    })
  }

  report(runId: string) {
    return summary(this.db, runId)
  }

  /** Um item por transação: checkpoint e alteração local confirmam juntos. */
  async next(runId: string, now: Date) {
    validDate(now)
    return this.db.transaction(async (tx) => {
      const [run] = await tx.select().from(runs).where(eq(runs.id, runId)).limit(1).for('update')
      if (!run || run.policyVersion !== FAMILY_IDENTITY_BACKFILL_POLICY || now < run.capturedAt)
        throw new FamilyStateConflictError()
      if (run.state !== 'running') return { processed: false, summary: await summary(tx, runId) }
      const [item] = await tx
        .select()
        .from(items)
        .where(and(eq(items.runId, runId), eq(items.state, 'pending')))
        .orderBy(asc(items.profileId))
        .limit(1)
        .for('update')
      if (!item) throw new Error('Execução em curso sem item pendente.')
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${item.expectedAccountUserId}`}, 0))`,
      )
      const [owner] = await tx
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.id, item.expectedAccountUserId), activeAccountPredicate()))
        .limit(1)
        .for('update')
      const [profile] = await tx
        .select()
        .from(profiles)
        .where(eq(profiles.id, item.profileId))
        .limit(1)
        .for('update')
      let state: FamilyIdentityBackfillItemState = 'needs_review'
      let reason: FamilyIdentityBackfillReason | null = null
      let familyId: string | null = null
      if (!profile) reason = 'profile_missing'
      else if (profile.accountUserId !== item.expectedAccountUserId) reason = 'owner_changed'
      else if (profile.custodyKind !== null) {
        state = 'already_canonical'
        familyId = profile.familyId
      } else if (!owner) reason = 'owner_unavailable'
      else {
        try {
          familyId = await tx.transaction(async (savepoint) => {
            const id = await ensureLegacyOwnerFamily(savepoint, owner.id, now, this.newId)
            await attachLegacyProfileGuardian(savepoint, profile.id, owner.id, id, now, this.newId)
            return id
          })
          state = 'preserved'
        } catch (error) {
          if (!(error instanceof FamilyStateConflictError)) throw error
          // SAVEPOINT elimina eventual família criada antes de detectar conflito de autoridade.
          reason = 'family_conflict'
        }
      }
      const changed = await tx
        .update(items)
        .set({ state, reason, familyId, processedAt: now })
        .where(
          and(
            eq(items.runId, runId),
            eq(items.profileId, item.profileId),
            eq(items.state, 'pending'),
          ),
        )
        .returning({ id: items.profileId })
      if (changed.length !== 1) throw new Error('Checkpoint do perfil não confirmado.')
      const [pending] = await tx
        .select({ id: items.profileId })
        .from(items)
        .where(and(eq(items.runId, runId), eq(items.state, 'pending')))
        .limit(1)
      if (!pending) {
        const [review] = await tx
          .select({ id: items.profileId })
          .from(items)
          .where(and(eq(items.runId, runId), eq(items.state, 'needs_review')))
          .limit(1)
        const finished = await tx
          .update(runs)
          .set({ state: review ? 'needs_review' : 'completed', finishedAt: now })
          .where(eq(runs.id, runId))
          .returning({ id: runs.id })
        if (finished.length !== 1) throw new Error('Fechamento da coorte não confirmado.')
      }
      return { processed: true, summary: await summary(tx, runId) }
    })
  }
}
