import {
  ATTEMPT_OBJECT_ABANDON_MS,
  ATTEMPT_OBJECT_PURPOSE,
  AttemptObjectConfirmSchema,
  AttemptObjectFailureSchema,
  type AttemptObjectJob,
  AttemptObjectJobSchema,
  type AttemptObjectPermit,
  AttemptObjectPermitSchema,
  AttemptObjectReceiptSchema,
  AttemptObjectRetirementPermitSchema,
  attemptObjectKey,
  attemptObjectLegacyKey,
  attemptObjectTombstone,
} from '@sistemazero/core/activity-attempts'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, gt, isNull, lte, or, sql } from 'drizzle-orm'
import {
  AttemptObjectConflictError,
  AttemptObjectPendingError,
} from '../../../domain/activity-attempts/object-errors'
import { activityAttemptObjects as objects } from './activity-attempt-objects.schema'
import type { Database } from './db'
import { withPrivateLearningStorage } from './private-learning-storage'
import { attemptProjectRevisions } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Budget = () => Promise<void>
export type AttemptObjectOwner = Readonly<{ kind: 'attempt' | 'shared'; id: string }>
type Row = typeof objects.$inferSelect

// A fila também leva o endereço v1 (F2c); o commit confere a licença v2 em `requireIssued`.
const permitOf = (row: Row): AttemptObjectPermit =>
  AttemptObjectRetirementPermitSchema.parse({
    permitId: row.id,
    ownerKind: row.ownerKind,
    ownerId: row.ownerId,
    writerProfileId: row.writerProfileId,
    stepId: row.stepId,
    sha256: row.sha256,
    storageKey: row.storageKey,
  })
const intentOf = (row: Pick<Row, 'id' | 'storageKey'>, reason: 'abandoned' | 'removal') =>
  sha256Hex([ATTEMPT_OBJECT_PURPOSE, reason, row.id, row.storageKey].join('\n'))

/** Teto de licenças abandonadas marcadas por ciclo do trabalhador. */
const SWEEP_LIMIT = 200
const LEASE_MS = 600_000
const RETRY_MS = 60_000

/**
 * Licenças dos arquivos das tentativas (P1-11, F2). `issue`/`requireIssued` rodam DENTRO da
 * transação da operação da criança; a fila (`claim`/`confirm`/`fail`) roda na janela de
 * manutenção de 2 s, sem sessão. Nunca faz rede.
 */
export class DrizzleActivityAttemptObjectsRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  /** A janela de manutenção (a mesma régua da demonstração privada): 2 s desde antes do pool. */
  private window() {
    const startedAt = this.clock().getTime(),
      monotonic = performance.now()
    let closed = false,
      last = startedAt
    const assertCurrent = () => {
      const at = this.clock().getTime(),
        elapsed = performance.now() - monotonic
      if (
        closed ||
        !Number.isFinite(at) ||
        at < last ||
        elapsed < 0 ||
        elapsed >= 2000 ||
        at >= startedAt + 2000
      ) {
        closed = true
        throw new AttemptObjectPendingError()
      }
      last = at
      return Math.max(1, Math.floor(Math.min(2000 - elapsed, startedAt + 2000 - at)))
    }
    const beforeSql = async (tx: Tx, leaseEnd?: string) => {
      let remaining = assertCurrent()
      if (leaseEnd) {
        const rest = Date.parse(leaseEnd) - this.clock().getTime()
        if (!Number.isFinite(rest) || rest <= 0) throw new AttemptObjectConflictError()
        remaining = Math.min(remaining, rest)
      }
      await tx.execute(
        sql`select set_config('lock_timeout',${`${remaining}ms`},true),set_config('statement_timeout',${`${remaining}ms`},true)`,
      )
      assertCurrent()
    }
    return { beforeSql }
  }

  /**
   * A intenção registrada ANTES do PUT. Reaproveita a licença viva do mesmo dono, quem escreve,
   * etapa e conteúdo (a mesma revisão pedida duas vezes não cria dois endereços).
   */
  async issue(
    tx: Tx,
    input: Readonly<{
      owner: AttemptObjectOwner
      writerProfileId: string
      stepId: string
      sha256: string
    }>,
    beforeSql: Budget,
  ): Promise<AttemptObjectPermit> {
    const now = this.clock()
    await beforeSql()
    const [current] = await tx
      .select()
      .from(objects)
      .where(
        and(
          eq(objects.ownerKind, input.owner.kind),
          eq(objects.ownerId, input.owner.id),
          eq(objects.writerProfileId, input.writerProfileId),
          eq(objects.stepId, input.stepId),
          eq(objects.sha256, input.sha256),
          isNull(objects.retireReason),
          gt(objects.issuedAt, new Date(now.getTime() - ATTEMPT_OBJECT_ABANDON_MS / 2)),
        ),
      )
      .limit(1)
    if (current) return permitOf(current)
    const permitId = crypto.randomUUID()
    const storageKey = attemptObjectKey({
      ownerId: input.owner.id,
      permitId,
      stepId: input.stepId,
      sha256: input.sha256,
    })
    await beforeSql()
    const [row] = await tx
      .insert(objects)
      .values({
        id: permitId,
        ownerKind: input.owner.kind,
        ownerId: input.owner.id,
        writerProfileId: input.writerProfileId,
        stepId: input.stepId,
        sha256: input.sha256,
        storageKey,
        issuedAt: now,
        notBefore: now,
      })
      .returning()
    if (!row) throw new AttemptObjectConflictError()
    return permitOf(row)
  }

  /** O commit só aceita o endereço emitido, intacto e ainda não retirado; marca a confirmação. */
  async requireIssued(tx: Tx, permit: AttemptObjectPermit, beforeSql: Budget): Promise<string> {
    const parsed = AttemptObjectPermitSchema.parse(permit)
    await beforeSql()
    const [row] = await tx
      .select()
      .from(objects)
      .where(eq(objects.id, parsed.permitId))
      .for('update')
    if (
      !row ||
      JSON.stringify(permitOf(row)) !== JSON.stringify(parsed) ||
      row.retireReason !== null ||
      row.attempts !== 0
    )
      throw new AttemptObjectConflictError()
    if (!row.committedAt) {
      await beforeSql()
      await tx.update(objects).set({ committedAt: this.clock() }).where(eq(objects.id, row.id))
    }
    return row.storageKey
  }

  /**
   * Remoção (F2b): todos os endereços do dono entram na fila, confirmados ou não. Roda dentro da
   * transação de quem remove, depois das travas dele. Idempotente.
   */
  async retireOwner(tx: Tx, owner: AttemptObjectOwner, beforeSql: Budget): Promise<number> {
    const now = this.clock()
    await beforeSql()
    const rows = await tx
      .select({ id: objects.id, storageKey: objects.storageKey })
      .from(objects)
      .where(
        and(
          eq(objects.ownerKind, owner.kind),
          eq(objects.ownerId, owner.id),
          isNull(objects.retireReason),
        ),
      )
      .for('update')
    for (const row of rows) {
      await beforeSql()
      await tx
        .update(objects)
        .set({ retireReason: 'removal', intentHash: intentOf(row, 'removal'), notBefore: now })
        .where(and(eq(objects.id, row.id), isNull(objects.retireReason)))
    }
    return rows.length
  }

  /**
   * F2c: os arquivos v1 (de antes da licença) das revisões do dono entram na fila de retirada,
   * um por endereço. Chamar ANTES de apagar as revisões, na mesma transação. O endereço que já está
   * na tabela não entra de novo.
   */
  async retireLegacyRevisions(
    tx: Tx,
    owner: AttemptObjectOwner,
    beforeSql: Budget,
  ): Promise<number> {
    const now = this.clock()
    await beforeSql()
    const revisions = await tx
      .select({
        stepId: attemptProjectRevisions.stepId,
        sha256: attemptProjectRevisions.sha256,
        storageKey: attemptProjectRevisions.storageKey,
        writerProfileId: attemptProjectRevisions.writerProfileId,
      })
      .from(attemptProjectRevisions)
      .where(
        owner.kind === 'attempt'
          ? eq(attemptProjectRevisions.attemptId, owner.id)
          : eq(attemptProjectRevisions.sharedSessionId, owner.id),
      )
      .orderBy(asc(attemptProjectRevisions.id))
    const legacy = new Map<string, (typeof revisions)[number]>()
    for (const row of revisions)
      if (
        !legacy.has(row.storageKey) &&
        row.storageKey === attemptObjectLegacyKey({ ownerId: owner.id, ...row })
      )
        legacy.set(row.storageKey, row)
    let queued = 0
    for (const row of legacy.values()) {
      const id = crypto.randomUUID()
      await beforeSql()
      const inserted = await tx
        .insert(objects)
        .values({
          id,
          ownerKind: owner.kind,
          ownerId: owner.id,
          writerProfileId: row.writerProfileId,
          stepId: row.stepId,
          sha256: row.sha256,
          storageKey: row.storageKey,
          issuedAt: now,
          committedAt: now,
          retireReason: 'removal',
          intentHash: intentOf({ id, storageKey: row.storageKey }, 'removal'),
          notBefore: now,
        })
        .onConflictDoNothing({ target: objects.storageKey })
        .returning({ id: objects.id })
      queued += inserted.length
    }
    return queued
  }

  /** Licenças que não viraram revisão no prazo entram na fila (o trabalhador chama antes de pedir). */
  sweepAbandoned(): Promise<number> {
    return withPrivateLearningStorage(async () => {
      const window = this.window()
      return this.db.transaction(async (tx) => {
        const now = this.clock()
        await window.beforeSql(tx)
        const rows = await tx
          .select({ id: objects.id, storageKey: objects.storageKey })
          .from(objects)
          .where(
            and(
              isNull(objects.committedAt),
              isNull(objects.retireReason),
              lte(objects.issuedAt, new Date(now.getTime() - ATTEMPT_OBJECT_ABANDON_MS)),
            ),
          )
          .orderBy(asc(objects.issuedAt), asc(objects.id))
          .limit(SWEEP_LIMIT)
          .for('update', { skipLocked: true })
        for (const row of rows) {
          await window.beforeSql(tx)
          await tx
            .update(objects)
            .set({
              retireReason: 'abandoned',
              intentHash: intentOf(row, 'abandoned'),
              notBefore: now,
            })
            .where(eq(objects.id, row.id))
        }
        return rows.length
      })
    })
  }

  claim(): Promise<AttemptObjectJob | null> {
    return withPrivateLearningStorage(async () => {
      const window = this.window()
      return this.db.transaction(async (tx) => {
        const now = this.clock()
        await window.beforeSql(tx)
        const [candidate] = await tx
          .select()
          .from(objects)
          .where(
            and(
              sql`${objects.retireReason} is not null`,
              isNull(objects.completedAt),
              lte(objects.notBefore, now),
              or(isNull(objects.leaseUntil), lte(objects.leaseUntil, now)),
            ),
          )
          .orderBy(asc(objects.notBefore), asc(objects.id))
          .limit(1)
          .for('update', { skipLocked: true })
        if (!candidate?.retireReason || !candidate.intentHash) return null
        const token = crypto.randomUUID(),
          expiresAt = new Date(now.getTime() + LEASE_MS)
        await window.beforeSql(tx)
        const [row] = await tx
          .update(objects)
          .set({
            attempts: candidate.attempts + 1,
            claimToken: token,
            claimedAt: now,
            leaseUntil: expiresAt,
          })
          .where(eq(objects.id, candidate.id))
          .returning()
        if (!row?.retireReason || !row.intentHash) throw new AttemptObjectConflictError()
        return AttemptObjectJobSchema.parse({
          purpose: ATTEMPT_OBJECT_PURPOSE,
          reason: row.retireReason,
          intentHash: row.intentHash,
          permit: permitOf(row),
          lease: {
            token,
            attempt: row.attempts,
            claimedAt: now.toISOString(),
            expiresAt: expiresAt.toISOString(),
          },
        })
      })
    })
  }

  confirm(raw: unknown) {
    return withPrivateLearningStorage(async () => {
      const input = AttemptObjectConfirmSchema.parse(raw),
        job = input.job
      if (sha256Hex(attemptObjectTombstone(job)) !== input.tombstoneSha256)
        throw new AttemptObjectConflictError()
      const window = this.window()
      return this.db.transaction(async (tx) => {
        await window.beforeSql(tx)
        const row = await this.matchClaim(tx, job)
        const completedAt = row.completedAt ?? this.clock()
        if (!row.completedAt) {
          await window.beforeSql(tx, job.lease.expiresAt)
          await tx
            .update(objects)
            .set({
              completedAt,
              tombstoneSha256: input.tombstoneSha256,
              tombstoneEtag: input.etag,
            })
            .where(eq(objects.id, row.id))
        } else if (
          row.tombstoneSha256 !== input.tombstoneSha256 ||
          row.tombstoneEtag !== input.etag
        )
          throw new AttemptObjectConflictError()
        return AttemptObjectReceiptSchema.parse({
          purpose: ATTEMPT_OBJECT_PURPOSE,
          state: 'confirmed',
          permitId: row.id,
          intentHash: job.intentHash,
          tombstoneSha256: input.tombstoneSha256,
          completedAt: completedAt.toISOString(),
        })
      })
    })
  }

  fail(raw: unknown) {
    return withPrivateLearningStorage(async () => {
      const { job } = AttemptObjectFailureSchema.parse(raw)
      const window = this.window()
      return this.db.transaction(async (tx) => {
        await window.beforeSql(tx)
        const row = await this.matchClaim(tx, job)
        if (row.completedAt) return false
        await window.beforeSql(tx, job.lease.expiresAt)
        await tx
          .update(objects)
          .set({
            claimToken: null,
            claimedAt: null,
            leaseUntil: null,
            notBefore: new Date(this.clock().getTime() + RETRY_MS),
          })
          .where(eq(objects.id, row.id))
        return true
      })
    })
  }

  private async matchClaim(tx: Tx, job: AttemptObjectJob) {
    const [row] = await tx
      .select()
      .from(objects)
      .where(eq(objects.id, job.permit.permitId))
      .for('update')
    if (
      !row?.retireReason ||
      row.retireReason !== job.reason ||
      row.intentHash !== job.intentHash ||
      row.intentHash !== intentOf(row, row.retireReason) ||
      JSON.stringify(permitOf(row)) !== JSON.stringify(job.permit) ||
      row.attempts !== job.lease.attempt ||
      row.claimToken !== job.lease.token ||
      row.claimedAt?.toISOString() !== job.lease.claimedAt ||
      row.leaseUntil?.toISOString() !== job.lease.expiresAt ||
      (!row.completedAt &&
        (this.clock().getTime() < Date.parse(job.lease.claimedAt) ||
          this.clock().getTime() >= Date.parse(job.lease.expiresAt)))
    )
      throw new AttemptObjectConflictError()
    return row
  }
}
