import {
  canonicalHistoryIdentityRecords,
  HistoryIdentityInspectionRequestSchema,
  type HistoryIdentityRecord,
  HistoryIdentityRecordSchema,
  type LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, sql } from 'drizzle-orm'
import {
  type ClassifyCreationHistory,
  ClassifyCreationHistorySchema,
  CreationHistoryConflictError,
  type CreationHistoryDecisionRecord,
  CreationHistoryDecisionRecordSchema,
  type CreationHistoryKey,
  creationHistoryKeyText,
  creationHistoryValueHash,
} from '../../../domain/creations/creation-history'
import type {
  CreationHistoryAuthorityInput,
  CreationHistoryClassificationRepository,
  CreationHistoryClassifyOptions,
} from '../../../domain/ports/creation-history-repository.port'
import { canonicalJson } from '../../../domain/shared/stable-json'
import { assertAdultNamespaceOpen } from './adult-namespace-lifecycle'
import {
  creationHistoryAuditInstant,
  withCreationHistoryAuthority,
} from './creation-history-context'
import {
  creationHistoryKeyHash,
  creationHistoryRequestHash,
  readCreationHistoryDecisionRecord,
  readCreationHistoryPlanRecord,
} from './creation-history-records'
import { readCreationHistoryKeys } from './creation-history-source'
import { lockCreationSource, readCreationSourceState } from './creation-source-control'
import type { Database } from './db'
import { bindReviewedLearningCreation } from './learning-creation-context'
import {
  canonicalLearnerProfiles,
  creationHistoryDecisions as decisions,
  creationHistoryHeads as heads,
} from './schema'

function sameKey(key: CreationHistoryKey) {
  return and(
    eq(heads.userId, key.userId),
    eq(heads.physicalAudience, key.physicalAudience),
    eq(heads.scope, key.scope),
    eq(heads.tool, key.tool),
    eq(heads.scopeRef, key.scopeRef),
  )
}
/**
 * O operador escolhe o namespace; esta função apenas recusa seleção incompatível com fatos atuais.
 * Virada, lote V4: o classificador automático aceita o perfil arquivado (decisão de 06/12), por
 * opção explícita; sem ela, só o perfil ativo, como antes.
 */
function qualifySelection(
  identity: LearningStorageIdentity,
  facts: HistoryIdentityRecord,
  options: CreationHistoryClassifyOptions = {},
) {
  if (identity.kind === 'adult_account') {
    if (
      facts.account?.status !== 'active' ||
      facts.account.removalMarked ||
      facts.account.id !== identity.accountId
    )
      throw new CreationHistoryConflictError()
  } else if (
    !facts.profile ||
    (facts.profile.status !== 'active' &&
      !(options.archivedProfiles === 'allow' && facts.profile.status === 'archived')) ||
    facts.profile.id !== identity.profileId ||
    facts.profile.recordCreatorAccountId !== identity.creatorAccountSnapshotId ||
    (facts.creation && facts.creation.creatorAccountId !== identity.creatorAccountSnapshotId)
  )
    throw new CreationHistoryConflictError()
}

/** Decisão auditada e binding de metadados; nenhum arquivo é copiado ou declarado restaurado. */
export class DrizzleCreationHistoryClassificationRepository
  implements CreationHistoryClassificationRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  classify(
    authority: CreationHistoryAuthorityInput,
    input: ClassifyCreationHistory,
    options: CreationHistoryClassifyOptions = {},
  ) {
    const command = ClassifyCreationHistorySchema.parse(input),
      ids = HistoryIdentityInspectionRequestSchema.parse(authority.expectedRequest).ids
    if (ids.length !== 1 || ids[0] !== command.key.userId) throw new CreationHistoryConflictError()
    const capturedFacts = HistoryIdentityRecordSchema.safeParse(authority.inspection.records[0])
    if (!capturedFacts.success || capturedFacts.data.id !== command.key.userId)
      throw new CreationHistoryConflictError()
    const facts = capturedFacts.data
    const accounts = [
      facts.account?.id,
      facts.profile?.recordCreatorAccountId,
      facts.creation?.creatorAccountId,
    ].filter((value): value is string => value !== undefined)
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      true,
      async (tx, current, at) => {
        const requestHash = creationHistoryRequestHash('classify', current.audit.actorId, command)
        await current.beforeSql(tx)
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation-history-decision:${command.id}`},0))`,
        )
        const previous = await readCreationHistoryDecisionRecord(tx, current, command.id)
        if (previous) {
          if (
            previous.audit.actorId !== current.audit.actorId ||
            creationHistoryRequestHash('classify', previous.audit.actorId, previous.command) !==
              requestHash
          )
            throw new CreationHistoryConflictError()
          return { decision: previous.view, state: 'replayed' as const }
        }
        if (sha256Hex(canonicalHistoryIdentityRecords([facts])) !== command.expectedIdentityHash)
          throw new CreationHistoryConflictError()
        const plan = await readCreationHistoryPlanRecord(tx, current, command.planId),
          captured = plan.view.items.find(
            (item) => creationHistoryKeyText(item.key) === creationHistoryKeyText(command.key),
          )
        if (!captured || captured.sourceHash !== command.expectedSourceHash)
          throw new CreationHistoryConflictError()
        const identity = command.decision.kind === 'assign' ? command.decision.subject : null
        if (identity) {
          qualifySelection(identity, facts, options)
          const origin =
            identity.kind === 'adult_account'
              ? identity.accountId
              : identity.creatorAccountSnapshotId
          if (
            captured.origins.some((id) => id !== origin) ||
            captured.originCount > captured.origins.length
          )
            throw new CreationHistoryConflictError()
          await current.beforeSql(tx)
          if (identity.kind === 'adult_account') {
            await tx.execute(
              sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${identity.accountId}`},0))`,
            )
            await current.beforeSql(tx)
            await assertAdultNamespaceOpen(tx, identity.accountId)
          } else {
            await tx.execute(
              sql`select pg_advisory_xact_lock(hashtextextended(${`learner-profile:${identity.profileId}`},0))`,
            )
            await current.beforeSql(tx)
            await tx.execute(
              sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${identity.profileId}`},0))`,
            )
            await current.beforeSql(tx)
            const [existing] = await tx
              .select()
              .from(canonicalLearnerProfiles)
              .where(eq(canonicalLearnerProfiles.profileId, identity.profileId))
              .for('share')
            if (
              existing &&
              (existing.deletedAt ||
                existing.creatorAccountSnapshotId !== identity.creatorAccountSnapshotId)
            )
              throw new CreationHistoryConflictError()
          }
        }
        await lockCreationSource(tx, current, 'shared')
        const source = await readCreationSourceState(tx, current, 'share')
        if (source.mode !== 'frozen') throw new CreationHistoryConflictError()
        await current.beforeSql(tx)
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation-history-key:${creationHistoryKeyHash(command.key)}`},0))`,
        )
        await current.beforeSql(tx)
        const [head] = await tx.select().from(heads).where(sameKey(command.key)).for('update')
        if (head) {
          const validHead = await readCreationHistoryDecisionRecord(tx, current, head.decisionId)
          if (
            !validHead ||
            creationHistoryKeyText(validHead.view.key) !== creationHistoryKeyText(command.key)
          )
            throw new CreationHistoryConflictError()
        }
        if ((head?.decisionId ?? null) !== command.expectedHeadId)
          throw new CreationHistoryConflictError()
        await current.beforeSql(tx)
        const [before] = await readCreationHistoryKeys(tx, [command.key])
        if (!before || before.sourceHash !== captured.sourceHash)
          throw new CreationHistoryConflictError()
        const record: CreationHistoryDecisionRecord = CreationHistoryDecisionRecordSchema.parse({
          version: 'creation-history-decision-v1',
          command,
          audit: current.audit,
          identityFacts: facts,
          previousHeadId: head?.decisionId ?? null,
          view: {
            id: command.id,
            planId: command.planId,
            key: command.key,
            sourceHash: captured.sourceHash,
            identityHash: command.expectedIdentityHash,
            state: identity ? 'assigned' : 'retained_review',
            subject: identity,
            recoveryState: identity ? 'not_verified' : 'not_applicable',
            createdAt: creationHistoryAuditInstant(at),
          },
        })
        await current.beforeSql(tx)
        await tx.insert(decisions).values({
          id: command.id,
          planId: command.planId,
          ...command.key,
          sourceHash: captured.sourceHash,
          identityHash: command.expectedIdentityHash,
          actorId: current.audit.actorId,
          actorSessionId: current.audit.actorSessionId,
          state: record.view.state,
          targetKind: identity?.kind ?? null,
          targetCreatorAccountSnapshotId: identity
            ? identity.kind === 'adult_account'
              ? identity.accountId
              : identity.creatorAccountSnapshotId
            : null,
          requestHash,
          record,
          recordHash: creationHistoryValueHash('decision_record', record),
          createdAt: at,
        })
        if (identity)
          await bindReviewedLearningCreation(tx, {
            key: command.key,
            identity,
            decisionId: command.id,
            sourceHash: captured.sourceHash,
            at,
            beforeSql: () => current.beforeSql(tx),
            // Virada, lote V7a: no freeze atual, a renovação do vínculo de uma chave mudada.
            ...(source.operationId ? { freezeOperationId: source.operationId } : {}),
          })
        await current.beforeSql(tx)
        await tx
          .insert(heads)
          .values({ ...command.key, decisionId: command.id, updatedAt: at })
          .onConflictDoUpdate({
            target: [heads.userId, heads.physicalAudience, heads.scope, heads.tool, heads.scopeRef],
            set: { decisionId: command.id, updatedAt: at },
          })
        await current.beforeSql(tx)
        const [after] = await readCreationHistoryKeys(tx, [command.key])
        if (!after || canonicalJson(before) !== canonicalJson(after))
          throw new CreationHistoryConflictError()
        current.assertCurrent()
        return { decision: record.view, state: 'recorded' as const }
      },
      accounts,
    )
  }
}
