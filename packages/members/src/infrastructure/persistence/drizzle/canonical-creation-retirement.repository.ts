import { PINTA_PALETTE_LIBRARY_ITEM_ID } from '@sistemazero/core/creations'
import {
  CANONICAL_OBJECT_RETIREMENT_PURPOSE,
  type CanonicalObjectRetirementJob,
  CanonicalObjectRetirementJobSchema,
  type CanonicalObjectRetirementReceipt,
  CanonicalObjectRetirementReceiptSchema,
  canonicalObjectRetirementIntent,
} from '@sistemazero/core/creations/canonical-object-retirement'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, exists, isNull, lt, lte, notExists, or, sql } from 'drizzle-orm'
import {
  CanonicalRetirementConflictError,
  CanonicalRetirementUnavailableError,
} from '../../../domain/creations/canonical-retirement.errors'
import type { CanonicalCreationRetirementRepository } from '../../../domain/ports/canonical-creation-retirement.port'
import { canonicalCreationRetirementReceipts as receipts } from './canonical-creation-retirement.schema'
import { reapCanonicalPintaUnits } from './canonical-pinta-unit-retirement'
import { canonicalRowIsLive } from './canonical-provenance'
import {
  lockRetirementOwner,
  readRetirementIdentity,
  retirementIdentity,
} from './canonical-retirement-owner'
import { creatorAccountMatches } from './creator-account-matches'
import type { Database } from './db'
import {
  learningCreations as creations,
  learningCreationInventoryFloors as floors,
  learningMoldaObjects as molda,
  learningPintaCausalObjects as pinta,
  learningSonoraObjects as sonora,
  learningStudioSealedObjects as studio,
} from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Tool = CanonicalObjectRetirementJob['tool']
const LEASE_MS = 600_000
const queue = (tool: Tool) =>
  tool === 'pinta' ? pinta : tool === 'studio' ? studio : tool === 'sonora' ? sonora : molda

function eligible(tx: Tx, tool: Tool, now: Date, leaseExpiredBefore: Date) {
  const o = queue(tool)
  // O endereço vem da referência viva completa; hints da fila não provam ausência de uso.
  const partReference = sql`exists (
    select 1 from jsonb_array_elements(${creations.parts}) part
    where ${creations.tool}=${tool} and ${o.objectKey}=concat(
      'subject-creations/v1/',${creations.subjectKind},'/creations/',
      case when ${creations.subjectKind}='adult_account' then 'adult/' else '' end,
      ${creations.userId}::text,'/',${tool}::text,'/',${creations.itemId},'/',
      case when part ? 'rev' then concat('parts/',part->>'hash','.',part->>'rev','.gz')
        else concat('seals/',part->>'nonce','/sealed/parts/',part->>'hash','.gz') end
    )
  )`
  const referenced = or(eq(creations.storageRef, o.objectKey), partReference)

  return and(
    lte(o.notBefore, now),
    // Virada, lote V4: a fila importada no escuro só anda depois da ativação (o Molda não é
    // importado: a fila dele não tem a proveniência).
    tool === 'pinta'
      ? canonicalRowIsLive(pinta.provenance)
      : tool === 'studio'
        ? canonicalRowIsLive(studio.provenance)
        : undefined,
    or(isNull(o.lockedAt), lt(o.lockedAt, leaseExpiredBefore)),
    notExists(tx.select({ id: creations.id }).from(creations).where(referenced)),
    tool === 'pinta'
      ? or(
          eq(pinta.requiresFence, false),
          exists(
            tx
              .select({ id: floors.userId })
              .from(floors)
              .where(
                and(
                  eq(floors.subjectKind, pinta.subjectKind),
                  eq(floors.userId, pinta.userId),
                  sql`${floors.accountId} is not distinct from ${pinta.accountId}`,
                  eq(floors.tool, 'pinta'),
                  or(
                    and(
                      eq(pinta.itemId, PINTA_PALETTE_LIBRARY_ITEM_ID),
                      sql`${floors.paletteGeneration} is not null`,
                    ),
                    and(
                      sql`${pinta.itemId}<>${PINTA_PALETTE_LIBRARY_ITEM_ID}`,
                      eq(floors.requiresCausalRead, true),
                    ),
                  ),
                ),
              ),
          ),
        )
      : undefined,
  )
}
function receiptView(row: typeof receipts.$inferSelect): CanonicalObjectRetirementReceipt {
  const subject = retirementIdentity(
    {
      subjectKind: row.subjectKind,
      userId: row.subjectId,
      accountId: row.creatorAccountSnapshotId,
    },
    row.subjectIdentity,
  )
  const receipt = CanonicalObjectRetirementReceiptSchema.parse({
    purpose: CANONICAL_OBJECT_RETIREMENT_PURPOSE,
    state: 'confirmed',
    jobId: row.jobId,
    tool: row.tool,
    subject,
    objectKeySha256: row.objectKeySha256,
    intentSha256: row.intentSha256,
    completedAt: row.completedAt.toISOString(),
  })
  if (sha256Hex(JSON.stringify(receipt)) !== row.receiptSha256)
    throw new CanonicalRetirementUnavailableError()
  return receipt
}
function verifyJob(input: CanonicalObjectRetirementJob) {
  const job = CanonicalObjectRetirementJobSchema.parse(input)
  if (
    sha256Hex(job.objectKey) !== job.objectKeySha256 ||
    sha256Hex(canonicalObjectRetirementIntent(job)) !== job.intentSha256
  )
    throw new CanonicalRetirementConflictError()
  return job
}

export class DrizzleCanonicalCreationRetirementRepository
  implements CanonicalCreationRetirementRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}
  private async safe<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work()
    } catch (error) {
      if (
        error instanceof CanonicalRetirementConflictError ||
        error instanceof CanonicalRetirementUnavailableError
      )
        throw error
      throw new CanonicalRetirementUnavailableError()
    }
  }
  claim(now: Date, leaseExpiredBefore: Date) {
    let last = now.getTime(),
      closed = false
    const assertCurrent = () => {
      const at = this.clock().getTime()
      if (
        closed ||
        !Number.isFinite(last) ||
        !Number.isFinite(at) ||
        at < last ||
        at >= now.getTime() + LEASE_MS ||
        !Number.isFinite(leaseExpiredBefore.getTime()) ||
        leaseExpiredBefore.getTime() > now.getTime() - LEASE_MS
      ) {
        closed = true
        throw new CanonicalRetirementUnavailableError()
      }
      last = at
    }
    return this.safe(async () => {
      assertCurrent()
      await reapCanonicalPintaUnits(this.db, now)
      const pending = await this.db.transaction(async (tx) => {
        assertCurrent()
        await tx.execute(
          sql`select set_config('statement_timeout','5000ms',true),set_config('lock_timeout','5000ms',true)`,
        )
        const candidates: {
          tool: Tool
          id: string
          subjectKind: 'adult_account' | 'learner_profile'
          userId: string
          accountId: string | null
          notBefore: Date
        }[] = []
        for (const tool of ['pinta', 'studio', 'molda', 'sonora'] as const) {
          const o = queue(tool)
          const [candidate] = await tx
            .select({
              id: o.id,
              subjectKind: o.subjectKind,
              userId: o.userId,
              accountId: o.accountId,
              notBefore: o.notBefore,
            })
            .from(o)
            .where(eligible(tx, tool, now, leaseExpiredBefore))
            .orderBy(asc(o.notBefore), asc(o.id))
            .limit(1)
          if (candidate) candidates.push({ ...candidate, tool })
        }
        candidates.sort(
          (a, b) =>
            a.notBefore.getTime() - b.notBefore.getTime() ||
            a.id.localeCompare(b.id) ||
            a.tool.localeCompare(b.tool),
        )
        const candidate = candidates[0]
        if (!candidate) return null
        {
          const tool = candidate.tool,
            o = queue(tool)
          const subject = await readRetirementIdentity(tx, candidate)
          await lockRetirementOwner(tx, subject)
          assertCurrent()
          const [stored] = await tx
            .update(o)
            .set({ lockedAt: now, attempts: sql`${o.attempts}+1` })
            .where(and(eq(o.id, candidate.id), eligible(tx, tool, now, leaseExpiredBefore)))
            .returning({
              id: o.id,
              subjectKind: o.subjectKind,
              userId: o.userId,
              accountId: o.accountId,
              objectKey: o.objectKey,
              notBefore: o.notBefore,
              attempts: o.attempts,
            })
          if (!stored) return null
          // Revalida também a proveniência, sem adotar outro namespace sob o ID da fila.
          if (JSON.stringify(await readRetirementIdentity(tx, stored)) !== JSON.stringify(subject))
            throw new CanonicalRetirementUnavailableError()
          const pending = {
            purpose: CANONICAL_OBJECT_RETIREMENT_PURPOSE,
            source: 'canonical' as const,
            jobId: stored.id,
            tool,
            subject,
            objectKey: stored.objectKey,
            objectKeySha256: sha256Hex(stored.objectKey),
            intentSha256: '0'.repeat(64),
            notBefore: stored.notBefore.toISOString(),
            lease: {
              claimedAt: now.toISOString(),
              expiresAt: new Date(now.getTime() + LEASE_MS).toISOString(),
              attempt: stored.attempts,
            },
          }
          assertCurrent()
          return pending
        }
      })
      if (!pending) return null
      // A tentativa precisa sobreviver a uma referência inválida. Nenhuma capacidade de
      // exclusão sai antes desta validação; a lease retém o registro para inspeção/retry.
      const parsed = CanonicalObjectRetirementJobSchema.parse(pending)
      assertCurrent()
      return CanonicalObjectRetirementJobSchema.parse({
        ...parsed,
        intentSha256: sha256Hex(canonicalObjectRetirementIntent(parsed)),
      })
    })
  }
  confirm(input: CanonicalObjectRetirementJob, now: Date) {
    return this.safe(async () => {
      const job = verifyJob(input),
        o = queue(job.tool)
      return this.db.transaction(async (tx) => {
        await tx.execute(
          sql`select set_config('statement_timeout','5000ms',true),set_config('lock_timeout','5000ms',true)`,
        )
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`canonical-retirement:${job.tool}:${job.jobId}`},0))`,
        )
        const [previous] = await tx
          .select()
          .from(receipts)
          .where(and(eq(receipts.tool, job.tool), eq(receipts.jobId, job.jobId)))
        if (previous) {
          const accepted = receiptView(previous)
          if (
            accepted.intentSha256 !== job.intentSha256 ||
            accepted.objectKeySha256 !== job.objectKeySha256 ||
            JSON.stringify(accepted.subject) !== JSON.stringify(job.subject)
          )
            throw new CanonicalRetirementConflictError()
          return accepted
        }
        if (!Number.isFinite(now.getTime()) || now.getTime() < Date.parse(job.lease.claimedAt))
          throw new CanonicalRetirementConflictError()
        let last = Date.parse(job.lease.claimedAt),
          closed = false
        const assertLease = () => {
          const at = this.clock().getTime()
          if (
            closed ||
            !Number.isFinite(at) ||
            at < last ||
            at >= Date.parse(job.lease.expiresAt)
          ) {
            closed = true
            throw new CanonicalRetirementConflictError()
          }
          last = at
        }
        assertLease()
        await lockRetirementOwner(tx, job.subject)
        const [row] = await tx
          .select({
            id: o.id,
            subjectKind: o.subjectKind,
            userId: o.userId,
            accountId: o.accountId,
            objectKey: o.objectKey,
            lockedAt: o.lockedAt,
            attempts: o.attempts,
            notBefore: o.notBefore,
          })
          .from(o)
          .where(eq(o.id, job.jobId))
          .for('update')
        if (
          !row ||
          row.objectKey !== job.objectKey ||
          row.attempts !== job.lease.attempt ||
          row.lockedAt?.toISOString() !== job.lease.claimedAt ||
          row.notBefore.toISOString() !== job.notBefore ||
          JSON.stringify(await readRetirementIdentity(tx, row)) !== JSON.stringify(job.subject)
        )
          throw new CanonicalRetirementConflictError()
        assertLease()
        const answer = CanonicalObjectRetirementReceiptSchema.parse({
          purpose: job.purpose,
          state: 'confirmed',
          tool: job.tool,
          jobId: job.jobId,
          subject: job.subject,
          objectKeySha256: job.objectKeySha256,
          intentSha256: job.intentSha256,
          completedAt: now.toISOString(),
        })
        const subjectId =
            job.subject.kind === 'adult_account' ? job.subject.accountId : job.subject.profileId,
          creator =
            job.subject.kind === 'adult_account'
              ? job.subject.accountId
              : job.subject.creatorAccountSnapshotId
        const [storedReceipt] = await tx
          .insert(receipts)
          .values({
            tool: job.tool,
            jobId: job.jobId,
            subjectKind: job.subject.kind,
            subjectId,
            creatorAccountSnapshotId: creator,
            subjectIdentity: creator === null ? job.subject : null,
            objectKeySha256: job.objectKeySha256,
            intentSha256: job.intentSha256,
            receiptSha256: sha256Hex(JSON.stringify(answer)),
            completedAt: now,
          })
          .returning()
        if (!storedReceipt || JSON.stringify(receiptView(storedReceipt)) !== JSON.stringify(answer))
          throw new CanonicalRetirementUnavailableError()
        const removed = await tx.delete(o).where(eq(o.id, job.jobId)).returning({ id: o.id })
        if (removed.length !== 1) throw new CanonicalRetirementUnavailableError()
        assertLease()
        return answer
      })
    })
  }
  fail(input: CanonicalObjectRetirementJob, retryAt: Date) {
    return this.safe(async () => {
      const job = verifyJob(input),
        o = queue(job.tool)
      return this.db.transaction(async (tx) => {
        await tx.execute(
          sql`select set_config('statement_timeout','5000ms',true),set_config('lock_timeout','5000ms',true)`,
        )
        await lockRetirementOwner(tx, job.subject)
        const subjectId =
          job.subject.kind === 'adult_account' ? job.subject.accountId : job.subject.profileId
        const rows = await tx
          .update(o)
          .set({
            lockedAt: null,
            notBefore: sql`greatest(${o.notBefore},${retryAt.toISOString()}::timestamptz)`,
          })
          .where(
            and(
              eq(o.id, job.jobId),
              eq(o.subjectKind, job.subject.kind),
              eq(o.userId, subjectId),
              creatorAccountMatches(
                o.accountId,
                job.subject.kind === 'adult_account'
                  ? job.subject.accountId
                  : job.subject.creatorAccountSnapshotId,
              ),
              eq(o.objectKey, job.objectKey),
              eq(o.attempts, job.lease.attempt),
              eq(o.lockedAt, new Date(job.lease.claimedAt)),
            ),
          )
          .returning({ id: o.id })
        return rows.length === 1
      })
    })
  }
}
