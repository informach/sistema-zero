import {
  ConsentPolicyDocumentSchema,
  ConsentPolicyInspectionSchema,
  ConsentPolicyPageSchema,
  ConsentPolicyPublicationReceiptSchema,
  ConsentPolicyWithdrawalReceiptSchema,
  type CreateConsentPolicyCommand,
  CreateConsentPolicyCommandSchema,
  type PublishConsentPolicyCommand,
  PublishConsentPolicyCommandSchema,
  type WithdrawConsentPolicyCommand,
  WithdrawConsentPolicyCommandSchema,
} from '@sistemazero/core/consents'
import { FamilyPageRequestSchema } from '@sistemazero/core/family-identity'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, gt, inArray, sql } from 'drizzle-orm'
import { ConsentPolicyCommandError } from '../../../domain/consents/consent-policy.errors'
import type {
  ConsentPolicyFilter,
  ConsentPolicyRepository,
} from '../../../domain/ports/consent-policy-repository.port'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import {
  auditLogs,
  consentPolicies,
  consentPolicyReviews,
  consentPolicyWithdrawals,
  users,
} from './schema'

type ReadDb = Pick<Database, 'select'>
function document(row: typeof consentPolicies.$inferSelect) {
  return ConsentPolicyDocumentSchema.parse({
    policy: {
      id: row.id,
      purpose: row.purpose,
      contextKind: row.contextKind,
      ...(row.authorKind === 'adult_learner' ? { authorKind: row.authorKind } : {}),
      policyVersion: row.policyVersion,
      textVersion: row.textVersion,
      textSha256: row.textSha256,
      state: row.state,
    },
    textBody: row.textBody,
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
    publication:
      row.publicationRef && row.publishedBy && row.publishedAt
        ? {
            id: row.publicationRef,
            publishedBy: row.publishedBy,
            publishedAt: row.publishedAt.toISOString(),
          }
        : null,
  })
}
function receipt(row: typeof consentPolicyReviews.$inferSelect) {
  return ConsentPolicyPublicationReceiptSchema.parse({
    id: row.id,
    requestId: row.requestId,
    policyId: row.policyId,
    textSha256: row.textSha256,
    reviewedBy: row.reviewedBy,
    publishedAt: row.reviewedAt.toISOString(),
    previousPolicyId: row.previousPolicyId,
  })
}
function withdrawalReceipt(row: typeof consentPolicyWithdrawals.$inferSelect) {
  return ConsentPolicyWithdrawalReceiptSchema.parse({
    id: row.id,
    requestId: row.requestId,
    policyId: row.policyId,
    textSha256: row.textSha256,
    withdrawnBy: row.withdrawnBy,
    withdrawnAt: row.withdrawnAt.toISOString(),
    reason: row.reason,
  })
}
async function requireCurrentAdmin(db: ReadDb, userId: string) {
  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(
      and(
        eq(users.id, userId),
        activeAccountPredicate(),
        inArray(users.role, ['admin', 'superadmin']),
      ),
    )
    .limit(1)
  if (!user) throw new ForbiddenError('Esta ação exige uma conta administrativa ativa.')
}

/** Texto é imutável por versão; cada publicação exige revisão explícita do hash por admin atual. */
export class DrizzleConsentPolicyRepository implements ConsentPolicyRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    private readonly newId: () => string,
  ) {}
  async createDraft(actorInput: string, input: CreateConsentPolicyCommand) {
    const actor = IdentityUuidSchema.parse(actorInput),
      command = CreateConsentPolicyCommandSchema.parse(input)
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${actor}`}, 0))`,
      )
      await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, actor))
        .limit(1)
        .for('update')
      await requireCurrentAdmin(tx, actor)
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`consent-policy-create:${command.requestId}`}, 0))`,
      )
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`consent-policy:${command.purpose}:${command.contextKind}:${command.authorKind ?? 'guardian'}`}, 0))`,
      )
      const [existing] = await tx
        .select()
        .from(consentPolicies)
        .where(eq(consentPolicies.id, command.requestId))
        .limit(1)
      if (existing) {
        if (
          existing.createdBy !== actor ||
          existing.purpose !== command.purpose ||
          existing.contextKind !== command.contextKind ||
          existing.authorKind !== (command.authorKind ?? 'guardian') ||
          existing.policyVersion !== command.policyVersion ||
          existing.textVersion !== command.textVersion ||
          existing.textBody !== command.textBody
        )
          throw new ConsentPolicyCommandError('CONSENT_POLICY_DRAFT_CONFLICT')
        return document(existing)
      }
      const [revision] = await tx
        .select({ id: consentPolicies.id })
        .from(consentPolicies)
        .where(
          and(
            eq(consentPolicies.purpose, command.purpose),
            eq(consentPolicies.contextKind, command.contextKind),
            eq(consentPolicies.authorKind, command.authorKind ?? 'guardian'),
            eq(consentPolicies.policyVersion, command.policyVersion),
          ),
        )
        .limit(1)
      if (revision) throw new ConsentPolicyCommandError('CONSENT_POLICY_DRAFT_CONFLICT')
      const now = this.clock()
      if (!Number.isFinite(now.getTime())) throw new Error('Relógio de publicação inválido.')
      const [row] = await tx
        .insert(consentPolicies)
        .values({
          id: command.requestId,
          purpose: command.purpose,
          contextKind: command.contextKind,
          authorKind: command.authorKind ?? 'guardian',
          policyVersion: command.policyVersion,
          textVersion: command.textVersion,
          textBody: command.textBody,
          textSha256: sha256Hex(command.textBody),
          state: 'draft',
          createdBy: actor,
          createdAt: now,
        })
        .returning()
      if (!row) throw new Error('O rascunho não retornou a versão criada.')
      await tx.insert(auditLogs).values({
        id: this.newId(),
        actorId: actor,
        action: 'auth.consent_policy.draft_created',
        method: 'POST',
        path: '/auth/admin/consent-policies',
        targetId: row.id,
        status: 201,
        requestId: command.requestId,
        createdAt: now,
      })
      return document(row)
    })
  }
  async publish(actorInput: string, input: PublishConsentPolicyCommand) {
    const actor = IdentityUuidSchema.parse(actorInput),
      command = PublishConsentPolicyCommandSchema.parse(input)
    const hash = sha256Hex(JSON.stringify(command))
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${actor}`}, 0))`,
      )
      await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, actor))
        .limit(1)
        .for('update')
      await requireCurrentAdmin(tx, actor)
      const [hint] = await tx
        .select({
          purpose: consentPolicies.purpose,
          contextKind: consentPolicies.contextKind,
          authorKind: consentPolicies.authorKind,
        })
        .from(consentPolicies)
        .where(eq(consentPolicies.id, command.policyId))
        .limit(1)
      if (!hint) throw new ConsentPolicyCommandError('CONSENT_POLICY_NOT_FOUND')
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`consent-policy:${hint.purpose}:${hint.contextKind}:${hint.authorKind}`}, 0))`,
      )
      const [replay] = await tx
        .select()
        .from(consentPolicyReviews)
        .where(
          and(
            eq(consentPolicyReviews.reviewedBy, actor),
            eq(consentPolicyReviews.requestId, command.requestId),
          ),
        )
        .limit(1)
      if (replay) {
        if (replay.requestHash !== hash)
          throw new ConsentPolicyCommandError('CONSENT_POLICY_PUBLICATION_CONFLICT')
        return receipt(replay)
      }
      const [target] = await tx
        .select()
        .from(consentPolicies)
        .where(eq(consentPolicies.id, command.policyId))
        .limit(1)
        .for('update')
      if (target?.state !== 'draft')
        throw new ConsentPolicyCommandError('CONSENT_POLICY_PUBLICATION_CONFLICT')
      if (
        target.textSha256 !== command.textSha256 ||
        sha256Hex(target.textBody) !== command.textSha256
      )
        throw new ConsentPolicyCommandError('CONSENT_POLICY_REVIEW_REQUIRED')
      const [head] = await tx
        .select()
        .from(consentPolicies)
        .where(
          and(
            eq(consentPolicies.purpose, hint.purpose),
            eq(consentPolicies.contextKind, hint.contextKind),
            eq(consentPolicies.authorKind, hint.authorKind),
            eq(consentPolicies.state, 'published'),
          ),
        )
        .limit(1)
        .for('update')
      if ((head?.id ?? null) !== command.expectedCurrentPolicyId)
        throw new ConsentPolicyCommandError('CONSENT_POLICY_PUBLICATION_CONFLICT')
      const now = this.clock()
      if (!Number.isFinite(now.getTime()) || now < target.createdAt)
        throw new Error('Relógio de publicação inválido.')
      const review = {
        id: this.newId(),
        policyId: target.id,
        textSha256: target.textSha256,
        requestId: command.requestId,
        requestHash: hash,
        reviewedBy: actor,
        reviewedAt: now,
        acknowledged: true,
        previousPolicyId: head?.id ?? null,
      }
      await tx.insert(consentPolicyReviews).values(review)
      if (head) {
        const retired = await tx
          .update(consentPolicies)
          .set({ state: 'withdrawn' })
          .where(and(eq(consentPolicies.id, head.id), eq(consentPolicies.state, 'published')))
          .returning({ id: consentPolicies.id })
        if (retired.length !== 1)
          throw new ConsentPolicyCommandError('CONSENT_POLICY_PUBLICATION_CONFLICT')
      }
      const published = await tx
        .update(consentPolicies)
        .set({
          state: 'published',
          publicationRef: review.id,
          publishedBy: actor,
          publishedAt: now,
        })
        .where(
          and(
            eq(consentPolicies.id, target.id),
            eq(consentPolicies.state, 'draft'),
            eq(consentPolicies.textSha256, command.textSha256),
          ),
        )
        .returning({ id: consentPolicies.id })
      if (published.length !== 1)
        throw new ConsentPolicyCommandError('CONSENT_POLICY_PUBLICATION_CONFLICT')
      await tx.insert(auditLogs).values({
        id: this.newId(),
        actorId: actor,
        action: 'auth.consent_policy.published',
        method: 'POST',
        path: `/auth/admin/consent-policies/${target.id}/publish`,
        targetId: target.id,
        status: 200,
        requestId: command.requestId,
        createdAt: now,
      })
      return receipt(review)
    })
  }
  async withdraw(actorInput: string, input: WithdrawConsentPolicyCommand) {
    const actor = IdentityUuidSchema.parse(actorInput),
      command = WithdrawConsentPolicyCommandSchema.parse(input)
    const hash = sha256Hex(JSON.stringify(command))
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${actor}`}, 0))`,
      )
      await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, actor))
        .limit(1)
        .for('update')
      await requireCurrentAdmin(tx, actor)
      const [hint] = await tx
        .select({
          purpose: consentPolicies.purpose,
          contextKind: consentPolicies.contextKind,
          authorKind: consentPolicies.authorKind,
        })
        .from(consentPolicies)
        .where(eq(consentPolicies.id, command.policyId))
        .limit(1)
      if (!hint) throw new ConsentPolicyCommandError('CONSENT_POLICY_NOT_FOUND')
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`consent-policy:${hint.purpose}:${hint.contextKind}:${hint.authorKind}`}, 0))`,
      )
      const [replay] = await tx
        .select()
        .from(consentPolicyWithdrawals)
        .where(
          and(
            eq(consentPolicyWithdrawals.withdrawnBy, actor),
            eq(consentPolicyWithdrawals.requestId, command.requestId),
          ),
        )
        .limit(1)
      if (replay) {
        if (replay.requestHash !== hash)
          throw new ConsentPolicyCommandError('CONSENT_POLICY_PUBLICATION_CONFLICT')
        return withdrawalReceipt(replay)
      }
      const [target] = await tx
        .select()
        .from(consentPolicies)
        .where(eq(consentPolicies.id, command.policyId))
        .limit(1)
        .for('update')
      if (target?.state !== 'published' || target.textSha256 !== command.textSha256)
        throw new ConsentPolicyCommandError('CONSENT_POLICY_PUBLICATION_CONFLICT')
      const now = this.clock()
      if (!Number.isFinite(now.getTime()) || !target.publishedAt || now < target.publishedAt)
        throw new Error('Relógio de retirada inválido.')
      const record = {
        id: this.newId(),
        requestId: command.requestId,
        requestHash: hash,
        policyId: target.id,
        textSha256: target.textSha256,
        withdrawnBy: actor,
        withdrawnAt: now,
        reason: command.reason,
      }
      await tx.insert(consentPolicyWithdrawals).values(record)
      const removed = await tx
        .update(consentPolicies)
        .set({ state: 'withdrawn' })
        .where(and(eq(consentPolicies.id, target.id), eq(consentPolicies.state, 'published')))
        .returning({ id: consentPolicies.id })
      if (removed.length !== 1)
        throw new ConsentPolicyCommandError('CONSENT_POLICY_PUBLICATION_CONFLICT')
      await tx.insert(auditLogs).values({
        id: this.newId(),
        actorId: actor,
        action: 'auth.consent_policy.withdrawn',
        method: 'POST',
        path: `/auth/admin/consent-policies/${target.id}/withdraw`,
        targetId: target.id,
        status: 200,
        requestId: command.requestId,
        createdAt: now,
      })
      return withdrawalReceipt(record)
    })
  }
  async inspect(actorInput: string, policyInput: string) {
    const actor = IdentityUuidSchema.parse(actorInput),
      policyId = IdentityUuidSchema.parse(policyInput)
    return this.db.transaction(
      async (tx) => {
        await requireCurrentAdmin(tx, actor)
        const [row] = await tx
          .select()
          .from(consentPolicies)
          .where(eq(consentPolicies.id, policyId))
          .limit(1)
        if (!row) throw new ConsentPolicyCommandError('CONSENT_POLICY_NOT_FOUND')
        const [head] = await tx
          .select({ id: consentPolicies.id })
          .from(consentPolicies)
          .where(
            and(
              eq(consentPolicies.purpose, row.purpose),
              eq(consentPolicies.contextKind, row.contextKind),
              eq(consentPolicies.authorKind, row.authorKind),
              eq(consentPolicies.state, 'published'),
            ),
          )
          .limit(1)
        const [withdrawal] = await tx
          .select()
          .from(consentPolicyWithdrawals)
          .where(eq(consentPolicyWithdrawals.policyId, row.id))
          .limit(1)
        return ConsentPolicyInspectionSchema.parse({
          document: document(row),
          currentPolicyId: head?.id ?? null,
          withdrawal: withdrawal ? withdrawalReceipt(withdrawal) : null,
        })
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
  async list(actorInput: string, input: ConsentPolicyFilter) {
    const actor = IdentityUuidSchema.parse(actorInput),
      page = FamilyPageRequestSchema.parse({ limit: input.limit, after: input.after })
    return this.db.transaction(
      async (tx) => {
        await requireCurrentAdmin(tx, actor)
        const rows = await tx
          .select()
          .from(consentPolicies)
          .where(
            and(
              input.purpose ? eq(consentPolicies.purpose, input.purpose) : undefined,
              input.contextKind ? eq(consentPolicies.contextKind, input.contextKind) : undefined,
              page.after ? gt(consentPolicies.id, page.after) : undefined,
            ),
          )
          .orderBy(asc(consentPolicies.id))
          .limit(page.limit + 1)
        const selected = rows.slice(0, page.limit)
        return ConsentPolicyPageSchema.parse({
          policies: selected.map(document),
          nextCursor: rows.length > page.limit ? (selected.at(-1)?.id ?? null) : null,
        })
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
}
