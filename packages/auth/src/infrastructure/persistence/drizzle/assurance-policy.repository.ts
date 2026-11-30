import {
  type AssurancePolicyDocument,
  AssurancePolicyDocumentSchema,
  AssurancePolicyPublicationReceiptSchema,
  type CreateAssurancePolicyCommand,
  CreateAssurancePolicyCommandSchema,
  type PublishAssurancePolicyCommand,
  PublishAssurancePolicyCommandSchema,
  type WithdrawAssurancePolicyCommand,
  WithdrawAssurancePolicyCommandSchema,
} from '@sistemazero/core/assurance'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import {
  AssurancePolicyCommandError,
  assurancePolicyHash,
} from '../../../domain/assurance/assurance-policy'
import type { AssurancePolicyRepository } from '../../../domain/ports/assurance-policy-repository.port'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import {
  assurancePolicies,
  assurancePolicyMethods,
  assurancePolicyReviews,
  assurancePolicyWithdrawals,
  auditLogs,
  users,
} from './schema'

type ReadDb = Pick<Database, 'select'>
type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

function conflict(): never {
  throw new AssurancePolicyCommandError('ASSURANCE_POLICY_CONFLICT')
}
function now(clock: () => Date): Date {
  const value = clock()
  if (!Number.isFinite(value.getTime())) throw new Error('Relógio de aferição inválido.')
  return value
}
function reviewReceipt(row: typeof assurancePolicyReviews.$inferSelect) {
  return AssurancePolicyPublicationReceiptSchema.parse({
    id: row.id,
    requestId: row.requestId,
    policyId: row.policyId,
    bodySha256: row.bodySha256,
    reviewedBy: row.reviewedBy,
    reviewedAt: row.reviewedAt.toISOString(),
    previousPolicyId: row.previousPolicyId,
  })
}

/** Também usado pelo leitor etário: nunca confiar somente no hash/ref armazenados. */
export async function readAssurancePolicyDocument(
  db: ReadDb,
  policyId: string,
): Promise<AssurancePolicyDocument | null> {
  const [row] = await db
    .select()
    .from(assurancePolicies)
    .where(eq(assurancePolicies.id, policyId))
    .limit(1)
  if (!row) return null
  const methods = await db
    .select({ id: assurancePolicyMethods.id, kind: assurancePolicyMethods.kind })
    .from(assurancePolicyMethods)
    .where(eq(assurancePolicyMethods.policyId, row.id))
    .orderBy(asc(assurancePolicyMethods.kind))
  const [review] = row.publicationRef
    ? await db
        .select()
        .from(assurancePolicyReviews)
        .where(eq(assurancePolicyReviews.id, row.publicationRef))
        .limit(1)
    : []
  const checked = AssurancePolicyDocumentSchema.safeParse({
    id: row.id,
    purpose: row.purpose,
    subjectKind: row.subjectKind,
    policyVersion: row.policyVersion,
    rules: row.rules,
    bodySha256: row.bodySha256,
    state: row.state,
    methods,
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
    publication: review ? reviewReceipt(review) : null,
  })
  if (
    !checked.success ||
    assurancePolicyHash({
      requestId: row.id,
      purpose: row.purpose,
      subjectKind: row.subjectKind,
      policyVersion: row.policyVersion,
      rules: row.rules,
    }) !== row.bodySha256 ||
    (review &&
      (row.publishedBy !== review.reviewedBy ||
        row.publishedAt?.getTime() !== review.reviewedAt.getTime()))
  )
    throw new AssurancePolicyCommandError('ASSURANCE_POLICY_INTEGRITY_ERROR')
  return checked.data
}

export async function requireCurrentAssuranceAdmin(db: ReadDb, actor: string) {
  const [row] = await db
    .select({ id: users.id })
    .from(users)
    .where(
      and(
        eq(users.id, actor),
        activeAccountPredicate(),
        inArray(users.role, ['admin', 'superadmin']),
      ),
    )
    .limit(1)
  if (!row) throw new ForbiddenError('Esta ação exige uma conta administrativa ativa.')
}
async function lockAdmin(tx: Transaction, actor: string) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${actor}`}, 0))`)
  await tx.select({ id: users.id }).from(users).where(eq(users.id, actor)).limit(1).for('update')
  await requireCurrentAssuranceAdmin(tx, actor)
}
async function lockRequest(tx: Transaction, requestId: string) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`assurance-request:${requestId}`}, 0))`,
  )
}
async function lockScope(tx: Transaction, purpose: string, subjectKind: string) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`assurance-policy:${purpose}:${subjectKind}`}, 0))`,
  )
}
async function assertUnusedRequest(tx: Transaction, actor: string, requestId: string) {
  const [draft] = await tx
    .select({ id: assurancePolicies.id })
    .from(assurancePolicies)
    .where(and(eq(assurancePolicies.id, requestId), eq(assurancePolicies.createdBy, actor)))
    .limit(1)
  const [review] = await tx
    .select({ id: assurancePolicyReviews.id })
    .from(assurancePolicyReviews)
    .where(
      and(
        eq(assurancePolicyReviews.reviewedBy, actor),
        eq(assurancePolicyReviews.requestId, requestId),
      ),
    )
    .limit(1)
  const [withdrawal] = await tx
    .select({ id: assurancePolicyWithdrawals.id })
    .from(assurancePolicyWithdrawals)
    .where(
      and(
        eq(assurancePolicyWithdrawals.withdrawnBy, actor),
        eq(assurancePolicyWithdrawals.requestId, requestId),
      ),
    )
    .limit(1)
  if (draft || review || withdrawal) conflict()
}

export class DrizzleAssurancePolicyRepository implements AssurancePolicyRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    private readonly newId: () => string,
  ) {}

  private async audit(
    tx: Transaction,
    actor: string,
    policyId: string,
    requestId: string,
    action: string,
  ) {
    await tx.insert(auditLogs).values({
      id: this.newId(),
      actorId: actor,
      targetId: policyId,
      requestId,
      action,
      method: 'POST',
      path: '/auth/admin/assurance-policies',
      status: 200,
      createdAt: now(this.clock),
    })
  }

  async createDraft(actorInput: string, input: CreateAssurancePolicyCommand) {
    const actor = IdentityUuidSchema.parse(actorInput),
      command = CreateAssurancePolicyCommandSchema.parse(input)
    return this.db.transaction(async (tx) => {
      await lockAdmin(tx, actor)
      await lockRequest(tx, command.requestId)
      await lockScope(tx, command.purpose, command.subjectKind)
      const existing = await readAssurancePolicyDocument(tx, command.requestId),
        hash = assurancePolicyHash(command)
      if (existing) {
        if (existing.createdBy !== actor || existing.bodySha256 !== hash) conflict()
        return existing
      }
      await assertUnusedRequest(tx, actor, command.requestId)
      const [revision] = await tx
        .select({ id: assurancePolicies.id })
        .from(assurancePolicies)
        .where(
          and(
            eq(assurancePolicies.purpose, command.purpose),
            eq(assurancePolicies.subjectKind, command.subjectKind),
            eq(assurancePolicies.policyVersion, command.policyVersion),
          ),
        )
        .limit(1)
      if (revision) conflict()
      await tx.insert(assurancePolicies).values({
        id: command.requestId,
        purpose: command.purpose,
        subjectKind: command.subjectKind,
        policyVersion: command.policyVersion,
        rules: command.rules,
        bodySha256: hash,
        state: 'draft',
        createdBy: actor,
        createdAt: now(this.clock),
      })
      await tx.insert(assurancePolicyMethods).values(
        command.rules.methods.map((kind) => ({
          id: this.newId(),
          policyId: command.requestId,
          kind,
        })),
      )
      await this.audit(
        tx,
        actor,
        command.requestId,
        command.requestId,
        'auth.assurance_policy.draft_created',
      )
      const document = await readAssurancePolicyDocument(tx, command.requestId)
      if (!document) throw new Error('Rascunho não retornou a política criada.')
      return document
    })
  }

  async publish(actorInput: string, input: PublishAssurancePolicyCommand) {
    const actor = IdentityUuidSchema.parse(actorInput),
      command = PublishAssurancePolicyCommandSchema.parse(input)
    const hash = sha256Hex(JSON.stringify({ operation: 'assurance-policy-publish', command }))
    return this.db.transaction(async (tx) => {
      await lockAdmin(tx, actor)
      await lockRequest(tx, command.requestId)
      const found = await readAssurancePolicyDocument(tx, command.policyId)
      if (!found) throw new AssurancePolicyCommandError('ASSURANCE_POLICY_NOT_FOUND')
      await lockScope(tx, found.purpose, found.subjectKind)
      const document = await readAssurancePolicyDocument(tx, found.id)
      if (!document) throw new AssurancePolicyCommandError('ASSURANCE_POLICY_NOT_FOUND')
      const [existing] = await tx
        .select()
        .from(assurancePolicyReviews)
        .where(
          and(
            eq(assurancePolicyReviews.reviewedBy, actor),
            eq(assurancePolicyReviews.requestId, command.requestId),
          ),
        )
        .limit(1)
      if (existing) {
        if (
          existing.requestHash !== hash ||
          existing.policyId !== document.id ||
          document.state !== 'published'
        )
          conflict()
        return reviewReceipt(existing)
      }
      await assertUnusedRequest(tx, actor, command.requestId)
      if (document.state !== 'draft') conflict()
      if (document.bodySha256 !== command.reviewedBodySha256)
        throw new AssurancePolicyCommandError('ASSURANCE_POLICY_REVIEW_REQUIRED')
      const [current] = await tx
        .select({ id: assurancePolicies.id })
        .from(assurancePolicies)
        .where(
          and(
            eq(assurancePolicies.purpose, document.purpose),
            eq(assurancePolicies.subjectKind, document.subjectKind),
            eq(assurancePolicies.state, 'published'),
          ),
        )
        .limit(1)
      if ((current?.id ?? null) !== command.expectedPublishedPolicyId) conflict()
      const at = now(this.clock)
      if (at.getTime() < Date.parse(document.createdAt))
        throw new Error('Relógio anterior ao rascunho.')
      const [review] = await tx
        .insert(assurancePolicyReviews)
        .values({
          id: this.newId(),
          policyId: document.id,
          bodySha256: document.bodySha256,
          requestId: command.requestId,
          requestHash: hash,
          reviewedBy: actor,
          reviewedAt: at,
          previousPolicyId: current?.id ?? null,
        })
        .returning()
      if (!review) throw new Error('Revisão não retornou recibo.')
      if (current)
        await tx
          .update(assurancePolicies)
          .set({ state: 'withdrawn' })
          .where(eq(assurancePolicies.id, current.id))
      await tx
        .update(assurancePolicies)
        .set({ state: 'published', publicationRef: review.id, publishedBy: actor, publishedAt: at })
        .where(eq(assurancePolicies.id, document.id))
      await this.audit(tx, actor, document.id, command.requestId, 'auth.assurance_policy.published')
      return reviewReceipt(review)
    })
  }

  async withdraw(actorInput: string, input: WithdrawAssurancePolicyCommand) {
    const actor = IdentityUuidSchema.parse(actorInput),
      command = WithdrawAssurancePolicyCommandSchema.parse(input)
    const hash = sha256Hex(JSON.stringify({ operation: 'assurance-policy-withdraw', command }))
    return this.db.transaction(async (tx) => {
      await lockAdmin(tx, actor)
      await lockRequest(tx, command.requestId)
      const found = await readAssurancePolicyDocument(tx, command.policyId)
      if (!found) throw new AssurancePolicyCommandError('ASSURANCE_POLICY_NOT_FOUND')
      await lockScope(tx, found.purpose, found.subjectKind)
      const document = await readAssurancePolicyDocument(tx, found.id)
      if (!document) throw new AssurancePolicyCommandError('ASSURANCE_POLICY_NOT_FOUND')
      const [existing] = await tx
        .select()
        .from(assurancePolicyWithdrawals)
        .where(
          and(
            eq(assurancePolicyWithdrawals.withdrawnBy, actor),
            eq(assurancePolicyWithdrawals.requestId, command.requestId),
          ),
        )
        .limit(1)
      if (existing) {
        if (
          existing.requestHash !== hash ||
          existing.policyId !== document.id ||
          document.state !== 'withdrawn'
        )
          conflict()
        return document
      }
      await assertUnusedRequest(tx, actor, command.requestId)
      if (document.state !== 'published' || document.bodySha256 !== command.expectedBodySha256)
        conflict()
      const at = now(this.clock)
      if (!document.publication || at.getTime() < Date.parse(document.publication.reviewedAt))
        throw new Error('Relógio anterior à publicação.')
      await tx.insert(assurancePolicyWithdrawals).values({
        id: this.newId(),
        policyId: document.id,
        requestId: command.requestId,
        requestHash: hash,
        withdrawnBy: actor,
        withdrawnAt: at,
        reason: command.reason,
      })
      await tx
        .update(assurancePolicies)
        .set({ state: 'withdrawn' })
        .where(eq(assurancePolicies.id, document.id))
      await this.audit(tx, actor, document.id, command.requestId, 'auth.assurance_policy.withdrawn')
      const updated = await readAssurancePolicyDocument(tx, document.id)
      if (!updated) throw new Error('Retirada não retornou documento.')
      return updated
    })
  }

  async inspect(actorInput: string, policyInput: string) {
    const actor = IdentityUuidSchema.parse(actorInput),
      policyId = IdentityUuidSchema.parse(policyInput)
    return this.db.transaction(
      async (tx) => {
        await requireCurrentAssuranceAdmin(tx, actor)
        const document = await readAssurancePolicyDocument(tx, policyId)
        if (!document) throw new AssurancePolicyCommandError('ASSURANCE_POLICY_NOT_FOUND')
        return document
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
}
