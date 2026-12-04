import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  NativePublicationBindingEvidenceV2Schema,
  PublicationBoundEventSchema,
  publicationBindingEvidenceV2Material,
  StoredPublicationBindingV2Schema,
} from '@sistemazero/core/multiplayer'
import { and, asc, eq, max, sql } from 'drizzle-orm'
import type { NativePublicationBindingRepository } from '../../../domain/ports/native-publication-binding.port'
import { PublicationOwnershipUnresolvedError } from '../../../domain/studio/publication-binding.errors'
import { assertAdultNamespaceOpen } from './adult-namespace-lifecycle'
import { lockCanonicalLearnerProfile } from './canonical-learner-profile'
import { lockCanonicalSubject } from './canonical-subject-lock'
import type { Database } from './db'
import { hostingOutbox, studioPublicationBindings } from './hosting-schema'
import { nativeStudioPublicationBindings as ledger } from './native-publication-binding.schema'

const digest = (evidence: Parameters<typeof publicationBindingEvidenceV2Material>[0]) =>
  createHash('sha256').update(publicationBindingEvidenceV2Material(evidence)).digest('hex')
const unresolved = () => new PublicationOwnershipUnresolvedError('binding-conflict')

function decode(row: typeof ledger.$inferSelect) {
  const parsed = StoredPublicationBindingV2Schema.safeParse(row.receipt)
  if (!parsed.success) throw unresolved()
  const receipt = parsed.data
  const evidence = NativePublicationBindingEvidenceV2Schema.safeParse(receipt.evidence)
  const author = receipt.binding.author
  if (
    !evidence.success ||
    row.publicationId !== receipt.binding.publicationId ||
    row.revision !== receipt.binding.revision ||
    row.subjectKind !== author.kind ||
    row.subjectId !== (author.kind === 'learner_profile' ? author.profileId : author.accountId) ||
    row.subjectGenerationCreatedAt !== evidence.data.subjectGenerationCreatedAt ||
    row.ownershipVersion !== receipt.binding.ownershipVersion ||
    row.receiptId !== receipt.receiptId ||
    row.receiptHash !== receipt.receiptHash ||
    digest(evidence.data) !== receipt.receiptHash
  )
    throw unresolved()
  return receipt
}

/** Immutable per-revision native receipts. Authorization remains a separate current decision. */
export class DrizzleNativePublicationBindingRepository
  implements NativePublicationBindingRepository
{
  constructor(private readonly db: Database) {}

  async read(rawId: string, revision: string) {
    const publicationId = IdentityUuidSchema.parse(rawId)
    if (!/^[a-f0-9]{64}$/.test(revision)) throw unresolved()
    const [row] = await this.db
      .select()
      .from(ledger)
      .where(and(eq(ledger.publicationId, publicationId), eq(ledger.revision, revision)))
    return row ? decode(row) : null
  }

  async bindVerified(input: Parameters<NativePublicationBindingRepository['bindVerified']>[0]) {
    // Capture and correlate all mutable arguments before beginning any asynchronous work.
    const captured = StoredPublicationBindingV2Schema.parse({
      version: 2,
      receiptId: input.receiptId,
      receiptHash: input.receiptHash,
      binding: { ...input.binding, ownershipVersion: 1 },
      evidence: NativePublicationBindingEvidenceV2Schema.parse(input.evidence),
    })
    const evidence = NativePublicationBindingEvidenceV2Schema.parse(captured.evidence)
    if (digest(evidence) !== captured.receiptHash) throw unresolved()
    const identity = evidence.origin.identity
    const subjectId = identity.kind === 'learner_profile' ? identity.profileId : identity.accountId
    const assertCurrent = input.assertCurrent
    const beforeSql = async () => {
      assertCurrent()
    }
    assertCurrent()
    return this.db.transaction(async (tx) => {
      await beforeSql()
      await tx.execute(sql`set local lock_timeout='1500ms'`)
      await beforeSql()
      await tx.execute(sql`set local statement_timeout='5000ms'`)
      if (identity.kind === 'learner_profile')
        await lockCanonicalLearnerProfile(tx, identity, new Date(assertCurrent()), beforeSql)
      else {
        await lockCanonicalSubject(tx, identity, beforeSql)
        await beforeSql()
        await assertAdultNamespaceOpen(tx, identity.accountId)
      }
      await beforeSql()
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`members-publication-binding:${captured.binding.publicationId}`},0))`,
      )
      await beforeSql()
      const [historical] = await tx
        .select({ id: studioPublicationBindings.publicationId })
        .from(studioPublicationBindings)
        .where(eq(studioPublicationBindings.publicationId, captured.binding.publicationId))
        .limit(1)
      if (historical) throw unresolved()
      await beforeSql()
      const [anchor] = await tx
        .select()
        .from(ledger)
        .where(eq(ledger.publicationId, captured.binding.publicationId))
        .orderBy(asc(ledger.ownershipVersion))
        .limit(1)
      if (anchor) {
        const existing = decode(anchor)
        if (
          canonicalJson(existing.binding.author) !== canonicalJson(captured.binding.author) ||
          existing.binding.audience !== captured.binding.audience ||
          existing.binding.artifactOwnerHash !== captured.binding.artifactOwnerHash ||
          anchor.subjectGenerationCreatedAt !== evidence.subjectGenerationCreatedAt
        )
          throw unresolved()
      }
      await beforeSql()
      const [prior] = await tx
        .select()
        .from(ledger)
        .where(
          and(
            eq(ledger.publicationId, captured.binding.publicationId),
            eq(ledger.revision, captured.binding.revision),
          ),
        )
      if (prior) {
        const existing = decode(prior)
        const { ownershipVersion: _old, ...oldBinding } = existing.binding
        const { ownershipVersion: _new, ...newBinding } = captured.binding
        if (
          canonicalJson(oldBinding) !== canonicalJson(newBinding) ||
          existing.receiptHash !== captured.receiptHash
        )
          throw unresolved()
        await beforeSql()
        return existing
      }
      await beforeSql()
      const [latest] = await tx
        .select({ version: max(ledger.ownershipVersion) })
        .from(ledger)
        .where(eq(ledger.publicationId, captured.binding.publicationId))
      const stored = StoredPublicationBindingV2Schema.parse({
        ...captured,
        binding: { ...captured.binding, ownershipVersion: (latest?.version ?? 0) + 1 },
      })
      const createdAt = new Date(assertCurrent())
      await tx.insert(ledger).values({
        publicationId: stored.binding.publicationId,
        revision: stored.binding.revision,
        subjectKind: identity.kind,
        subjectId,
        subjectGenerationCreatedAt: evidence.subjectGenerationCreatedAt,
        ownershipVersion: stored.binding.ownershipVersion,
        receiptId: stored.receiptId,
        receiptHash: stored.receiptHash,
        receipt: stored,
        createdAt,
      })
      await beforeSql()
      const payload = PublicationBoundEventSchema.parse({
        version: 2,
        binding: stored.binding,
        receiptId: stored.receiptId,
        receiptHash: stored.receiptHash,
      })
      await tx.insert(hostingOutbox).values({
        eventId: stored.receiptId,
        aggregateId: stored.binding.publicationId,
        aggregateVersion: stored.binding.ownershipVersion,
        kind: 'studio.publication-bound',
        payload,
        payloadHash: createHash('sha256').update(canonicalJson(payload)).digest('hex'),
        createdAt,
        availableAt: createdAt,
      })
      await beforeSql()
      return stored
    })
  }
}
