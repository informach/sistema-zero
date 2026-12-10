import { randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import { sha256Hex } from '@sistemazero/core/security'
import {
  canonicalSubjectDomainOrigin,
  canonicalSubjectDomainReviewReceipt,
  canonicalSubjectDomainReviewRecord,
  type SubjectDomainReviewReceipt,
  SubjectDomainReviewRecordSchema,
} from '@sistemazero/core/subject-domain-origin'
import { and, eq, inArray, sql } from 'drizzle-orm'
import type { z } from 'zod'
import {
  JourneyHistoryIntegrityError,
  JourneyHistoryInventoryLimitError,
  JourneyHistoryReviewBusyError,
  JourneyHistoryReviewChangedError,
  JourneyHistoryReviewContext,
  JourneyHistoryReviewError,
  type JourneyReviewApplySchema,
  type JourneyReviewDomain,
  JourneyReviewDomainSchema,
  type JourneyReviewSelectionSchema,
} from '../../../domain/gamification/journey-history-review'
import type {
  JourneyHistoryReviewRepository,
  JourneyReviewApplyOptions,
  JourneyReviewPreviewOptions,
} from '../../../domain/ports/journey-history-review.port'
import { assertAdultNamespaceOpen } from './adult-namespace-lifecycle'
import {
  lockCanonicalLearnerProfile,
  lockCanonicalLearnerProfileIfPresent,
} from './canonical-learner-profile'
import {
  type ConversationHistoryTransaction,
  withConversationHistoryAuthority,
} from './conversation-history-context'
import {
  insertCreationSubjectGenerationOn,
  readCreationSubjectGenerationOn,
} from './creation-subject-generation-sql'
import type { Database } from './db'
import { learningAudience } from './learning-subject-coordinates'
import { subjectDomainOrigins, subjectDomainReviewReceipts } from './schema'
import { readSubjectDomainInventoryOn, SUBJECT_DOMAIN_INVENTORY } from './subject-domain-inventory'
import {
  parseSubjectDomainReviewRecord,
  SubjectDomainInventoryLimitError,
  SubjectDomainOriginIntegrityError,
} from './subject-domain-origin-records'
import { sqlFailureMatches } from './transient-sql-failure'

/**
 * Só no domínio `gamification` (os outros devolvem `undefined`): o sujeito tem XP com valor, moeda
 * ou missão resgatada no próprio público, com a mesma chave do inventário (`user_id` e `audience`).
 * Na aplicação roda depois do LOCK das tabelas do domínio, então vale o mesmo instante do snapshot.
 */
async function readGamificationValueOn(
  tx: Pick<Database, 'execute'>,
  context: JourneyHistoryReviewContext,
  domain: JourneyReviewDomain,
  before: () => Promise<void>,
) {
  if (domain !== 'gamification') return undefined
  const user = context.subjectId,
    audience = learningAudience(context.identity.kind)
  await before()
  const [row] = await tx.execute<{ value: boolean }>(sql`select
    exists(select 1 from members.xp_events where user_id=${user}::uuid and audience=${audience} and amount<>0)
    or exists(select 1 from members.coin_events where user_id=${user}::uuid and audience=${audience})
    or exists(select 1 from members.mission_claims where user_id=${user}::uuid and audience=${audience}) as value`)
  return row?.value === true
}

/**
 * Lote V3 (opt-in): dentro da transação, antes de o embrulho trocar todo erro que não é de
 * domínio por indisponível, o inventário acima do limite e a corrupção viram erros de domínio
 * distintos. Sem a opção, nada muda.
 */
function labelInventoryFailures<T>(
  options: JourneyReviewPreviewOptions,
  work: (tx: ConversationHistoryTransaction) => Promise<T>,
) {
  if (!options.labelInventoryFailures) return work
  return async (tx: ConversationHistoryTransaction) => {
    try {
      return await work(tx)
    } catch (cause) {
      if (cause instanceof SubjectDomainInventoryLimitError)
        throw new JourneyHistoryInventoryLimitError()
      if (cause instanceof SubjectDomainOriginIntegrityError)
        throw new JourneyHistoryIntegrityError()
      throw cause
    }
  }
}

/** Operação administrativa explícita; não modifica nenhuma linha de atividade/arquivo. */
export class DrizzleJourneyHistoryReviewRepository implements JourneyHistoryReviewRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  private assertContext(context: JourneyHistoryReviewContext) {
    if (!(context instanceof JourneyHistoryReviewContext)) throw new JourneyHistoryReviewError()
    context.assertCurrent()
  }
  async preview(
    context: JourneyHistoryReviewContext,
    selection: z.infer<typeof JourneyReviewSelectionSchema>,
    options: JourneyReviewPreviewOptions = {},
  ) {
    this.assertContext(context)
    return withConversationHistoryAuthority(
      this.db,
      context.operatorWindow(),
      this.clock,
      false,
      labelInventoryFailures(options, async (tx) => {
        const snapshots = []
        const before = async () => {
          context.assertCurrent()
        }
        for (const domain of selection.domains)
          snapshots.push(
            context.checkSnapshot(
              await readSubjectDomainInventoryOn(tx, context.key(domain), before),
              await readGamificationValueOn(tx, context, domain, before),
            ),
          )
        context.assertCurrent()
        return {
          snapshots,
          expectedSnapshots: snapshots.map((snapshot) => ({
            domain: snapshot.key.domain,
            snapshotHash: sha256Hex(canonicalJson(snapshot)),
          })),
        }
      }),
    )
  }
  async apply(
    context: JourneyHistoryReviewContext,
    command: z.infer<typeof JourneyReviewApplySchema>,
    options: JourneyReviewApplyOptions = {},
  ) {
    this.assertContext(context)
    if (
      command.confirmPreservedHistory !== true ||
      command.domains.length !== command.expectedSnapshots.length ||
      new Set(command.expectedSnapshots.map((v) => v.domain)).size !== command.domains.length ||
      command.domains.some((d) => !command.expectedSnapshots.some((v) => v.domain === d))
    )
      throw new JourneyHistoryReviewError()
    return withConversationHistoryAuthority(
      this.db,
      context.operatorWindow(),
      this.clock,
      true,
      labelInventoryFailures(options, async (tx) => {
        const lockTimeoutMs = options.lockTimeoutMs
        const before = async () => {
          const remaining = context.deadline - context.assertCurrent()
          if (lockTimeoutMs === undefined)
            await tx.execute(
              sql`select set_config('statement_timeout', ${`${Math.max(1, remaining)}ms`}, true)`,
            )
          // Lote V3: espera curta por trava, como a materialização V2 (os gravadores seguem vivos).
          else
            await tx.execute(
              sql`select set_config('statement_timeout', ${`${Math.max(1, remaining)}ms`}, true),
                set_config('lock_timeout', ${`${Math.max(1, Math.min(lockTimeoutMs, remaining))}ms`}, true)`,
            )
          context.assertCurrent()
        }
        await before()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`journey-review:${command.operationId}`},0))`,
        )
        await before()
        const existing = await tx
          .select({
            row: subjectDomainReviewReceipts,
            accepted: sql<string>`to_char(${subjectDomainReviewReceipts.acceptedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
          })
          .from(subjectDomainReviewReceipts)
          .where(eq(subjectDomainReviewReceipts.operationId, command.operationId))
        if (existing.length) {
          if (existing.length !== command.domains.length) throw new JourneyHistoryReviewError()
          const receipts = command.domains.map((selectedDomain) => {
            const found = existing.find(({ row }) => row.domain === selectedDomain)
            if (!found) throw new JourneyHistoryReviewError()
            const { row, accepted } = found
            const domain = JourneyReviewDomainSchema.parse(row.domain)
            const record = SubjectDomainReviewRecordSchema.parse(row.record)
            const receipt = parseSubjectDomainReviewRecord({
              source: 'members-subject-domain-review-v1',
              key: record.command.key,
              receiptRef: row.receiptRef,
              operationId: row.operationId,
              requestHash: row.requestHash,
              reviewScopeHash: row.reviewScopeHash,
              beforeSnapshotHash: row.beforeSnapshotHash,
              afterSnapshotHash: row.afterSnapshotHash,
              dispositionHash: row.dispositionHash,
              disposition: row.disposition,
              operatorAccountId: row.operatorAccountId,
              authorityFrameSha256: row.authorityFrameSha256,
              record,
              recordHash: row.recordHash,
              acceptedAtUTC6: accepted,
              receiptHash: row.receiptHash,
            })
            if (
              !command.domains.includes(domain) ||
              canonicalJson(record.command.key) !== canonicalJson(context.key(domain)) ||
              row.operatorAccountId !== context.inspection.request.actor.userId ||
              row.beforeSnapshotHash !==
                command.expectedSnapshots.find((v) => v.domain === row.domain)?.snapshotHash
            )
              throw new JourneyHistoryReviewError()
            return receipt
          })
          context.assertCurrent()
          return { state: 'replayed' as const, receipts }
        }
        if (context.identity.kind === 'adult_account') {
          await before()
          await assertAdultNamespaceOpen(tx, context.subjectId)
        }
        if (context.identity.kind === 'learner_profile') {
          await before()
          const profile = {
            profileId: context.identity.profileId,
            creatorAccountSnapshotId: context.creatorAccountId,
          }
          // Lote V3: tranca e confere a linha canônica quando existe; nunca cria (a purga legada
          // recusa conta com perfil canônico, e a linha é assunto da materialização e da V7).
          if (options.learnerProfile === 'lock_if_present')
            await lockCanonicalLearnerProfileIfPresent(tx, profile, before)
          else await lockCanonicalLearnerProfile(tx, profile, new Date(context.assertCurrent()))
        }
        await before()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${context.subjectId}`},0))`,
        )
        await before()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`gamification:${context.subjectId}`},0))`,
        )
        if (options.beforeTableLock) await options.beforeTableLock(tx, before)
        // Bloqueia também os writers antigos que ainda não tomam o advisory do sujeito.
        const tables = [
          ...new Set(
            command.domains.flatMap((d) => SUBJECT_DOMAIN_INVENTORY[d].map((s) => s.table)),
          ),
        ].sort()
        const lockTables = sql`lock table ${sql.join(
          tables.map((table) => sql`${sql.identifier('members')}.${sql.identifier(table)}`),
          sql`, `,
        )} in share mode`
        await before()
        if (lockTimeoutMs === undefined) await tx.execute(lockTables)
        else {
          // Lote V3: o LOCK TABLE de várias tabelas aplica a espera a cada uma e segura as já
          // concedidas; o prazo do comando inteiro também é a espera curta.
          const remaining = context.deadline - context.assertCurrent()
          await tx.execute(
            sql`select set_config('statement_timeout', ${`${Math.max(1, Math.min(lockTimeoutMs, remaining))}ms`}, true)`,
          )
          try {
            await tx.execute(lockTables)
          } catch (cause) {
            if (sqlFailureMatches(cause, ['57014', '55P03', '40P01']))
              throw new JourneyHistoryReviewBusyError()
            throw cause
          }
        }
        options.onTablesLocked?.()
        await before()
        const origins = await tx
          .select({ id: subjectDomainOrigins.receiptRef })
          .from(subjectDomainOrigins)
          .where(
            and(
              eq(subjectDomainOrigins.subjectKind, context.identity.kind),
              eq(subjectDomainOrigins.subjectId, context.subjectId),
              inArray(subjectDomainOrigins.domain, command.domains),
            ),
          )
        if (origins.length) throw new JourneyHistoryReviewChangedError()
        const snapshots = []
        for (const domain of command.domains) {
          const snapshot = context.checkSnapshot(
            await readSubjectDomainInventoryOn(tx, context.key(domain), before),
            await readGamificationValueOn(tx, context, domain, before),
          )
          if (
            sha256Hex(canonicalJson(snapshot)) !==
            command.expectedSnapshots.find((v) => v.domain === domain)?.snapshotHash
          )
            throw new JourneyHistoryReviewChangedError()
          snapshots.push(snapshot)
        }
        const anchor = await readCreationSubjectGenerationOn(tx, context.identity, before)
        if (
          anchor &&
          (anchor.hashValid !== true ||
            anchor.birth !== context.authCreatedAtUTC6 ||
            anchor.origin !== context.creatorAccountId)
        )
          throw new JourneyHistoryReviewError()
        if (!anchor)
          await insertCreationSubjectGenerationOn(
            tx,
            {
              identity: context.identity,
              authCreatedAtUTC6: context.authCreatedAtUTC6,
              sourceFrameSha256: context.sourceFrameSha256,
              acceptedAt: new Date(context.assertCurrent()),
            },
            before,
          )
        const receipts: SubjectDomainReviewReceipt[] = []
        for (const snapshot of snapshots) {
          const authEvidenceRef = randomUUID(),
            metadataRef = randomUUID()
          const acceptedAtUTC6 = new Date(context.assertCurrent())
            .toISOString()
            .replace('Z', '000Z')
          const record = SubjectDomainReviewRecordSchema.parse({
            version: 'subject-domain-review-record-v1',
            command: {
              purpose: 'subject_generation_review_v1',
              operationId: command.operationId,
              key: snapshot.key,
              expectedBeforeSnapshotHash: sha256Hex(canonicalJson(snapshot)),
              disposition: {
                state: 'confirmed_for_generation',
                rows: snapshot.tables.map((table) => ({
                  table: table.table,
                  selectedRowsDigest: table.rowsDigest,
                  selectedRowCount: table.rowCount,
                  action: 'bind_to_generation',
                  evidenceRefs: [authEvidenceRef, metadataRef],
                })),
              },
            },
            before: snapshot,
            after: snapshot,
            evidence: [
              {
                evidenceRef: authEvidenceRef,
                kind: 'auth_target_facts',
                original: context.targetAuth,
              },
              { evidenceRef: metadataRef, kind: 'persisted_source_metadata', original: snapshot },
            ],
            targetAuth: context.targetAuth,
            operatorAudit: {
              accountId: context.inspection.request.actor.userId,
              role: context.operatorRole,
              userVersion: context.inspection.operator.userVersion,
              authorityPurpose: 'history_identity_inspection',
              authorityFrameSha256: context.sourceFrameSha256,
              sessionCorrelationHash: sha256Hex(context.inspection.request.actor.sessionId),
              checkedAt: context.inspection.operator.checkedAt,
              validUntil: new Date(context.deadline).toISOString(),
            },
          })
          const proposed = {
            source: 'members-subject-domain-review-v1' as const,
            key: snapshot.key,
            receiptRef: randomUUID(),
            operationId: command.operationId,
            requestHash: sha256Hex(canonicalJson(record.command)),
            reviewScopeHash: sha256Hex(
              canonicalJson({
                key: snapshot.key,
                inventoryVersion: snapshot.inventoryVersion,
                tables: snapshot.tables.map((t) => t.table),
              }),
            ),
            beforeSnapshotHash: sha256Hex(canonicalJson(snapshot)),
            afterSnapshotHash: sha256Hex(canonicalJson(snapshot)),
            dispositionHash: sha256Hex(canonicalJson(record.command.disposition)),
            disposition: record.command.disposition.state,
            operatorAccountId: record.operatorAudit.accountId,
            authorityFrameSha256: context.sourceFrameSha256,
            record,
            recordHash: sha256Hex(canonicalSubjectDomainReviewRecord(record)),
            acceptedAtUTC6,
          }
          const receipt = parseSubjectDomainReviewRecord({
            ...proposed,
            receiptHash: sha256Hex(canonicalSubjectDomainReviewReceipt(proposed)),
          })
          await before()
          await tx.insert(subjectDomainReviewReceipts).values({
            subjectKind: context.identity.kind,
            subjectId: context.subjectId,
            creatorAccountSnapshotId: context.creatorAccountId,
            authCreatedAt: context.authCreatedAtUTC6,
            domain: snapshot.key.domain,
            receiptRef: receipt.receiptRef,
            operationId: receipt.operationId,
            requestHash: receipt.requestHash,
            reviewScopeHash: receipt.reviewScopeHash,
            beforeSnapshotHash: receipt.beforeSnapshotHash,
            afterSnapshotHash: receipt.afterSnapshotHash,
            dispositionHash: receipt.dispositionHash,
            disposition: receipt.disposition,
            operatorAccountId: receipt.operatorAccountId,
            authorityFrameSha256: receipt.authorityFrameSha256,
            record: receipt.record,
            recordHash: receipt.recordHash,
            acceptedAt: receipt.acceptedAtUTC6,
            receiptHash: receipt.receiptHash,
          })
          const origin = {
            source: 'members-subject-domain-origin-v1' as const,
            key: snapshot.key,
            receiptRef: randomUUID(),
            proof: {
              kind: 'historical_review' as const,
              source: 'subject_generation_review_v1' as const,
              sourceFrameSha256: context.sourceFrameSha256,
              domainSnapshotHash: receipt.afterSnapshotHash,
              reviewReceiptRef: receipt.receiptRef,
              reviewReceiptHash: receipt.receiptHash,
              disposition: 'confirmed_for_generation' as const,
            },
            acceptedAtUTC6,
          }
          await before()
          await tx.insert(subjectDomainOrigins).values({
            subjectKind: context.identity.kind,
            subjectId: context.subjectId,
            creatorAccountSnapshotId: context.creatorAccountId,
            authCreatedAt: context.authCreatedAtUTC6,
            domain: snapshot.key.domain,
            receiptRef: origin.receiptRef,
            originKind: 'historical_review',
            sourceKind: origin.proof.source,
            sourceFrameSha256: context.sourceFrameSha256,
            domainSnapshotHash: receipt.afterSnapshotHash,
            reviewReceiptRef: receipt.receiptRef,
            reviewReceiptHash: receipt.receiptHash,
            reviewDisposition: 'confirmed_for_generation',
            acceptedAt: acceptedAtUTC6,
            originHash: sha256Hex(canonicalSubjectDomainOrigin(origin)),
          })
          receipts.push(receipt)
        }
        // Leitura final prova conservação de todos os bytes/metadados; nenhuma atividade foi reescrita.
        for (const snapshot of snapshots) {
          const current = await readSubjectDomainInventoryOn(
            tx,
            context.key(snapshot.key.domain),
            before,
          )
          if (canonicalJson(current) !== canonicalJson(snapshot))
            throw new JourneyHistoryReviewChangedError()
        }
        context.assertCurrent()
        return { state: 'applied' as const, receipts }
      }),
      [context.creatorAccountId],
      options.lockTimeoutMs === undefined
        ? undefined
        : { timeoutMs: options.lockTimeoutMs, busy: () => new JourneyHistoryReviewBusyError() },
    )
  }
}
