import {
  type CreateGuardianshipPolicyCommand,
  CreateGuardianshipPolicyCommandSchema,
  GuardianshipPolicyBodySchema,
  type GuardianshipPolicyDocument,
  GuardianshipPolicyDocumentSchema,
  type GuardianshipPolicyFilter,
  GuardianshipPolicyFilterSchema,
  GuardianshipPolicyInspectionSchema,
  GuardianshipPolicyPageSchema,
  GuardianshipPolicyPublicationSchema,
  GuardianshipPolicyViewSchema,
  type PublishGuardianshipPolicyCommand,
  PublishGuardianshipPolicyCommandSchema,
  type WithdrawGuardianshipPolicyCommand,
  WithdrawGuardianshipPolicyCommandSchema,
} from '@sistemazero/core/guardianship'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { and, asc, eq, gt, inArray, sql } from 'drizzle-orm'
import {
  canonicalGuardianshipPolicy,
  guardianshipPolicyHash,
} from '../../../domain/family/guardianship-policy'
import {
  GuardianshipPolicyConflictError,
  GuardianshipPolicyIntegrityError,
  GuardianshipPolicyNotFoundError,
  GuardianshipPolicyReviewRequiredError,
} from '../../../domain/family/guardianship-policy.errors'
import type { GuardianshipPolicyRepository } from '../../../domain/ports/guardianship-policy-repository.port'
import { lockCurrentAdmin, requireCurrentAdmin } from './administrative-authority-state'
import type { Database } from './db'
import {
  auditLogs,
  guardianshipPolicies,
  guardianshipPolicyReviews,
  guardianshipPolicyWithdrawals,
} from './schema'

type ReadDb = Pick<Database, 'select'>
type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type Row = typeof guardianshipPolicies.$inferSelect
type ReviewRow = typeof guardianshipPolicyReviews.$inferSelect
function at(clock: () => Date) {
  const value = new Date(clock().getTime())
  if (!Number.isFinite(value.getTime())) throw new GuardianshipPolicyIntegrityError()
  return value
}
function checkWindow(clock: () => Date, started: Date) {
  const end = at(clock)
  if (end < started || end.getTime() >= started.getTime() + 2000)
    throw new GuardianshipPolicyIntegrityError()
}
function publication(row: ReviewRow) {
  return GuardianshipPolicyPublicationSchema.parse({
    id: row.id,
    requestId: row.requestId,
    policyId: row.policyId,
    bodySha256: row.bodySha256,
    reviewedBy: row.reviewedBy,
    reviewedAt: row.reviewedAt.toISOString(),
    previousPolicyId: row.previousPolicyId,
  })
}
function assemble(row: Row, review?: ReviewRow): GuardianshipPolicyDocument {
  try {
    const body = GuardianshipPolicyBodySchema.parse(JSON.parse(row.canonicalBody))
    if (
      body.policyVersion !== row.policyVersion ||
      canonicalGuardianshipPolicy(body) !== row.canonicalBody ||
      guardianshipPolicyHash(body) !== row.bodySha256 ||
      (row.publicationRef && review?.id !== row.publicationRef)
    )
      throw new GuardianshipPolicyIntegrityError()
    return GuardianshipPolicyDocumentSchema.parse({
      ...body,
      id: row.id,
      bodySha256: row.bodySha256,
      state: row.state,
      createdBy: row.createdBy,
      createdAt: row.createdAt.toISOString(),
      publication: review ? publication(review) : null,
    })
  } catch {
    throw new GuardianshipPolicyIntegrityError()
  }
}
async function documents(db: ReadDb, rows: Row[]) {
  const ids = rows.flatMap((row) => (row.publicationRef ? [row.publicationRef] : []))
  const reviews = ids.length
    ? await db
        .select()
        .from(guardianshipPolicyReviews)
        .where(inArray(guardianshipPolicyReviews.id, ids))
    : []
  const byId = new Map(reviews.map((row) => [row.id, row]))
  return rows.map((row) =>
    assemble(row, row.publicationRef ? byId.get(row.publicationRef) : undefined),
  )
}
export async function readGuardianshipPolicyDocument(db: ReadDb, id: string) {
  const [row] = await db
    .select()
    .from(guardianshipPolicies)
    .where(eq(guardianshipPolicies.id, id))
    .limit(1)
  return row ? ((await documents(db, [row]))[0] ?? null) : null
}
async function head(db: ReadDb) {
  const [row] = await db
    .select({ id: guardianshipPolicies.id })
    .from(guardianshipPolicies)
    .where(eq(guardianshipPolicies.state, 'published'))
    .limit(1)
  return row?.id ?? null
}
async function lock(tx: Transaction, actor: string, requestId: string) {
  await lockCurrentAdmin(tx, actor)
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`guardianship-policy-request:${requestId}`}, 0))`,
  )
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended('guardianship-policy-published', 0))`,
  )
}
async function unusedRequest(tx: Transaction, requestId: string) {
  const [draft] = await tx
    .select({ id: guardianshipPolicies.id })
    .from(guardianshipPolicies)
    .where(eq(guardianshipPolicies.id, requestId))
    .limit(1)
  const [review] = await tx
    .select({ id: guardianshipPolicyReviews.id })
    .from(guardianshipPolicyReviews)
    .where(eq(guardianshipPolicyReviews.requestId, requestId))
    .limit(1)
  const [withdrawal] = await tx
    .select({ id: guardianshipPolicyWithdrawals.id })
    .from(guardianshipPolicyWithdrawals)
    .where(eq(guardianshipPolicyWithdrawals.requestId, requestId))
    .limit(1)
  if (draft || review || withdrawal) throw new GuardianshipPolicyConflictError()
}
async function audit(
  tx: Transaction,
  actor: string,
  targetId: string,
  requestId: string,
  action: string,
  status: number,
  now: Date,
  id: string,
) {
  await tx.insert(auditLogs).values({
    id,
    actorId: actor,
    targetId,
    requestId,
    action,
    method: 'POST',
    path: '/auth/admin/guardianship-policies',
    status,
    createdAt: now,
  })
}

/** Immutable responsibility text/rules with real reviews, separate from age or purchases. */
export class DrizzleGuardianshipPolicyRepository implements GuardianshipPolicyRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    private readonly newId: () => string,
  ) {}
  async createDraft(actorInput: string, input: CreateGuardianshipPolicyCommand) {
    const actor = IdentityUuidSchema.parse(actorInput),
      command = CreateGuardianshipPolicyCommandSchema.parse(input)
    return this.db.transaction(async (tx) => {
      await lock(tx, actor, command.requestId)
      const existing = await readGuardianshipPolicyDocument(tx, command.requestId),
        hash = guardianshipPolicyHash(command)
      if (existing) {
        if (existing.createdBy !== actor || existing.bodySha256 !== hash)
          throw new GuardianshipPolicyConflictError()
        return existing
      }
      await unusedRequest(tx, command.requestId)
      const [version] = await tx
        .select({ id: guardianshipPolicies.id })
        .from(guardianshipPolicies)
        .where(eq(guardianshipPolicies.policyVersion, command.policyVersion))
        .limit(1)
      if (version) throw new GuardianshipPolicyConflictError()
      const now = at(this.clock)
      await tx.insert(guardianshipPolicies).values({
        id: command.requestId,
        policyVersion: command.policyVersion,
        canonicalBody: canonicalGuardianshipPolicy(command),
        bodySha256: hash,
        state: 'draft',
        createdBy: actor,
        createdAt: now,
      })
      await audit(
        tx,
        actor,
        command.requestId,
        command.requestId,
        'auth.guardianship_policy.draft_created',
        201,
        now,
        this.newId(),
      )
      const result = await readGuardianshipPolicyDocument(tx, command.requestId)
      if (!result) throw new GuardianshipPolicyIntegrityError()
      return result
    })
  }
  async publish(actorInput: string, input: PublishGuardianshipPolicyCommand) {
    const actor = IdentityUuidSchema.parse(actorInput),
      command = PublishGuardianshipPolicyCommandSchema.parse(input)
    return this.db.transaction(async (tx) => {
      await lock(tx, actor, command.requestId)
      const [replay] = await tx
        .select()
        .from(guardianshipPolicyReviews)
        .where(eq(guardianshipPolicyReviews.requestId, command.requestId))
        .limit(1)
      if (replay) {
        if (
          replay.reviewedBy !== actor ||
          replay.policyId !== command.policyId ||
          replay.bodySha256 !== command.reviewedBodySha256 ||
          replay.previousPolicyId !== command.expectedPublishedPolicyId
        )
          throw new GuardianshipPolicyConflictError()
        return publication(replay)
      }
      await unusedRequest(tx, command.requestId)
      const document = await readGuardianshipPolicyDocument(tx, command.policyId)
      if (!document) throw new GuardianshipPolicyNotFoundError()
      if (document.state !== 'draft') throw new GuardianshipPolicyConflictError()
      if (document.bodySha256 !== command.reviewedBodySha256)
        throw new GuardianshipPolicyReviewRequiredError()
      const current = await head(tx)
      if (current !== command.expectedPublishedPolicyId) throw new GuardianshipPolicyConflictError()
      const now = at(this.clock)
      if (now.getTime() < Date.parse(document.createdAt))
        throw new GuardianshipPolicyIntegrityError()
      const [review] = await tx
        .insert(guardianshipPolicyReviews)
        .values({
          id: this.newId(),
          requestId: command.requestId,
          policyId: command.policyId,
          bodySha256: command.reviewedBodySha256,
          reviewedBy: actor,
          reviewedAt: now,
          previousPolicyId: current,
        })
        .returning()
      if (!review) throw new GuardianshipPolicyIntegrityError()
      if (current)
        await tx
          .update(guardianshipPolicies)
          .set({ state: 'superseded' })
          .where(eq(guardianshipPolicies.id, current))
      await tx
        .update(guardianshipPolicies)
        .set({ state: 'published', publicationRef: review.id })
        .where(eq(guardianshipPolicies.id, command.policyId))
      await audit(
        tx,
        actor,
        command.policyId,
        command.requestId,
        'auth.guardianship_policy.published',
        200,
        now,
        this.newId(),
      )
      return publication(review)
    })
  }
  async withdraw(actorInput: string, input: WithdrawGuardianshipPolicyCommand) {
    const actor = IdentityUuidSchema.parse(actorInput),
      command = WithdrawGuardianshipPolicyCommandSchema.parse(input)
    return this.db.transaction(async (tx) => {
      await lock(tx, actor, command.requestId)
      const [replay] = await tx
        .select()
        .from(guardianshipPolicyWithdrawals)
        .where(eq(guardianshipPolicyWithdrawals.requestId, command.requestId))
        .limit(1)
      if (
        replay &&
        (replay.withdrawnBy !== actor ||
          replay.policyId !== command.policyId ||
          replay.bodySha256 !== command.expectedBodySha256 ||
          replay.reason !== command.reason)
      )
        throw new GuardianshipPolicyConflictError()
      const document = await readGuardianshipPolicyDocument(tx, command.policyId)
      if (!document) throw new GuardianshipPolicyNotFoundError()
      if (replay) return document
      await unusedRequest(tx, command.requestId)
      if (
        !['published', 'superseded'].includes(document.state) ||
        document.bodySha256 !== command.expectedBodySha256
      )
        throw new GuardianshipPolicyConflictError()
      const now = at(this.clock)
      if (!document.publication || now.getTime() < Date.parse(document.publication.reviewedAt))
        throw new GuardianshipPolicyIntegrityError()
      const [withdrawal] = await tx
        .insert(guardianshipPolicyWithdrawals)
        .values({
          id: this.newId(),
          requestId: command.requestId,
          policyId: command.policyId,
          bodySha256: document.bodySha256,
          withdrawnBy: actor,
          withdrawnAt: now,
          reason: command.reason,
        })
        .returning()
      if (!withdrawal) throw new GuardianshipPolicyIntegrityError()
      await tx
        .update(guardianshipPolicies)
        .set({ state: 'withdrawn', withdrawalRef: withdrawal.id })
        .where(eq(guardianshipPolicies.id, command.policyId))
      await audit(
        tx,
        actor,
        command.policyId,
        command.requestId,
        'auth.guardianship_policy.withdrawn',
        200,
        now,
        this.newId(),
      )
      const result = await readGuardianshipPolicyDocument(tx, command.policyId)
      if (!result) throw new GuardianshipPolicyIntegrityError()
      return result
    })
  }
  async review(actorInput: string, policyInput: string) {
    const actor = IdentityUuidSchema.parse(actorInput),
      policyId = IdentityUuidSchema.parse(policyInput)
    return this.db.transaction(
      async (tx) => {
        const started = at(this.clock)
        await requireCurrentAdmin(tx, actor)
        const document = await readGuardianshipPolicyDocument(tx, policyId)
        if (!document) throw new GuardianshipPolicyNotFoundError()
        const result = GuardianshipPolicyInspectionSchema.parse({
          document,
          currentPolicyId: await head(tx),
        })
        checkWindow(this.clock, started)
        return result
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
  async list(actorInput: string, input: GuardianshipPolicyFilter) {
    const actor = IdentityUuidSchema.parse(actorInput),
      filter = GuardianshipPolicyFilterSchema.parse(input)
    return this.db.transaction(
      async (tx) => {
        const started = at(this.clock)
        await requireCurrentAdmin(tx, actor)
        const rows = await tx
          .select()
          .from(guardianshipPolicies)
          .where(
            and(
              filter.after ? gt(guardianshipPolicies.id, filter.after) : undefined,
              filter.state ? eq(guardianshipPolicies.state, filter.state) : undefined,
            ),
          )
          .orderBy(asc(guardianshipPolicies.id))
          .limit(filter.limit + 1)
        const page = rows.slice(0, filter.limit)
        const result = GuardianshipPolicyPageSchema.parse({
          policies: await documents(tx, page),
          nextCursor: rows.length > filter.limit ? (page.at(-1)?.id ?? null) : null,
        })
        checkWindow(this.clock, started)
        return result
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
  async current() {
    return this.db.transaction(
      async (tx) => {
        const started = at(this.clock),
          current = await head(tx)
        if (!current) {
          checkWindow(this.clock, started)
          return null
        }
        const document = await readGuardianshipPolicyDocument(tx, current)
        if (document?.state !== 'published') throw new GuardianshipPolicyIntegrityError()
        const result = GuardianshipPolicyViewSchema.parse({
          id: document.id,
          bodySha256: document.bodySha256,
          policyVersion: document.policyVersion,
          textVersion: document.textVersion,
          textBody: document.textBody,
          rules: document.rules,
        })
        checkWindow(this.clock, started)
        return result
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
}
