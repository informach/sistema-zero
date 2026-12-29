import {
  type CreationCutItemSnapshot,
  type CreationCutManifestCommand,
  CreationCutManifestCommandSchema,
  type CreationCutSkips,
  type CreationCutView,
  CreationCutViewSchema,
  creationCutInitialHash,
  creationCutPageHash,
  creationCutRequestHash,
  creationCutValueHash,
  type PreparedCreationCutStatus,
  PreparedCreationCutStatusSchema,
} from '@sistemazero/core/creations/creation-source-cut'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { and, eq, inArray, ne, sql } from 'drizzle-orm'
import {
  type CreationHistoryKey,
  creationHistoryKeyText,
} from '../../../domain/creations/creation-history'
import {
  CreationCutActiveUnresolvedError,
  CreationCutConflictError,
  CreationCutIncompleteError,
  type CreationCutOperationRecord,
  CreationCutOperationRecordSchema,
  type CreationCutSkipEntry,
  creationCutManifestHash,
  creationCutOperationRecordHash,
  creationCutSkipsSummary,
} from '../../../domain/creations/creation-source-cut'
import type { CreationHistoryAuthorityInput } from '../../../domain/ports/creation-history-repository.port'
import type { CreationSourceCutRepository } from '../../../domain/ports/creation-source-cut-repository.port'
import {
  type CreationHistoryContext,
  type CreationHistoryTransaction,
  creationHistoryAuditInstant,
  withCreationHistoryAuthority,
} from './creation-history-context'
import { captureCreationHistoryInTransaction } from './creation-history-plan.repository'
import { creationHistoryKeyHash } from './creation-history-records'
import { readCreationHistoryKeys } from './creation-history-source'
import { creationHistoryAllSummariesSql } from './creation-history-source-sql'
import { lockCreationSource, readCreationSourceState } from './creation-source-control'
import {
  creationSourceCuts as cuts,
  creationSourceCutItems as items,
  creationSourceCutOperations as operations,
  creationSourceCutSkips as skipLedger,
} from './creation-source-cut.schema'
import {
  checkedCreationCutItem,
  creationCutItemColumns,
  readCreationCut,
  readCreationCutOperation,
} from './creation-source-cut-records'
import { readCreationCutSkipsInTransaction } from './creation-source-cut-skips'
import { readCreationCutSnapshots } from './creation-source-cut-snapshots'
import type { Database } from './db'

/** Prepared administrative frontier only. No native bytes or source activation is produced here. */
export class DrizzleCreationSourceCutRepository implements CreationSourceCutRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  readOperation(
    authority: CreationHistoryAuthorityInput,
    input: string,
  ): Promise<CreationCutOperationRecord | null> {
    const id = IdentityUuidSchema.parse(input)
    return withCreationHistoryAuthority(this.db, authority, this.clock, false, (tx, current) =>
      readCreationCutOperation(tx, current, id),
    )
  }

  status(
    authority: CreationHistoryAuthorityInput,
    input: string,
  ): Promise<PreparedCreationCutStatus> {
    const id = IdentityUuidSchema.parse(input)
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      false,
      async (tx, current) =>
        PreparedCreationCutStatusSchema.parse({
          manifest: await readCreationCut(tx, current, id),
          closure: { bytes: 'not_verified', drain: 'not_verified', retirement: 'not_verified' },
          activationAllowed: false,
        }),
    )
  }

  /**
   * Virada, lote V7a: a prévia do selo, só lendo: o manifesto, os itens de sujeito pulado (com o
   * motivo) e quantas chaves pendentes de sujeito ativo ainda impedem o selo.
   */
  previewSeal(authority: CreationHistoryAuthorityInput, input: string) {
    const id = IdentityUuidSchema.parse(input)
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      false,
      async (tx, current) => {
        const manifest = await readCreationCut(tx, current, id)
        const found = await readCreationCutSkipsInTransaction(tx, current, id)
        return {
          manifest,
          skips: found.entries,
          summary: creationCutSkipsSummary(found.entries),
          activeUnresolved: found.activeUnresolved,
          items: found.items,
        }
      },
    )
  }

  execute(
    authority: CreationHistoryAuthorityInput,
    input: CreationCutManifestCommand,
  ): Promise<{ state: 'recorded' | 'replayed'; operation: CreationCutOperationRecord }> {
    const command = CreationCutManifestCommandSchema.parse(input)
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      true,
      async (tx, current, at) => {
        const requestHash = creationCutRequestHash(current.audit.actorId, command)
        await current.beforeSql(tx)
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation-source-cut-operation:${command.id}`},0))`,
        )
        const previous = await readCreationCutOperation(tx, current, command.id)
        if (previous) {
          if (previous.actorId !== current.audit.actorId || previous.requestHash !== requestHash)
            throw new CreationCutConflictError()
          return { state: 'replayed' as const, operation: previous }
        }
        // Exclusive acquisition never queues behind a writer holding quota. No quota is taken here.
        await lockCreationSource(
          tx,
          current,
          command.action === 'begin' || command.action === 'seal_manifest' ? 'exclusive' : 'shared',
        )
        const source = await readCreationSourceState(tx, current, 'share')
        const createdAt = creationHistoryAuditInstant(at)
        let view: CreationCutView
        let beforeView: CreationCutView | null = null
        let resultItems: CreationCutItemSnapshot[] = []
        let sealSkips: CreationCutSkipEntry[] = []
        if (command.action === 'begin') {
          if (
            source.mode !== 'frozen' ||
            source.version !== command.freeze.version ||
            source.operationId !== command.freeze.operationId
          )
            throw new CreationCutConflictError()
          await current.beforeSql(tx)
          const [open] = await tx
            .select({ id: cuts.id })
            .from(cuts)
            .where(
              and(
                eq(cuts.freezeOperationId, command.freeze.operationId),
                ne(cuts.state, 'aborted'),
              ),
            )
            .limit(1)
          if (open) throw new CreationCutConflictError()
          view = CreationCutViewSchema.parse({
            id: command.id,
            freeze: command.freeze,
            revision: 0,
            state: 'capturing',
            chainHash: creationCutInitialHash(command.id, command.freeze),
            manifestHash: null,
            lastCursor: null,
            endReached: false,
            pageCount: 0,
            itemCount: 0,
            unresolvedCount: 0,
            createdAt,
            updatedAt: createdAt,
          })
          await current.beforeSql(tx)
          await tx.insert(cuts).values({
            id: view.id,
            freezeOperationId: command.freeze.operationId,
            freezeMode: 'frozen',
            freezeVersion: 1,
            createdBy: current.audit.actorId,
            ...creationCutHeaderValues(view),
            createdAt,
          })
        } else {
          const before = await readCreationCut(tx, current, command.cutId, true)
          beforeView = before
          if (
            before.revision !== command.expectedRevision ||
            source.mode !== 'frozen' ||
            source.version !== before.freeze.version ||
            source.operationId !== before.freeze.operationId ||
            before.state === 'aborted' ||
            before.state === 'activated'
          )
            throw new CreationCutConflictError()
          if (command.action === 'capture') {
            if (
              before.state !== 'capturing' ||
              keyText(command.after) !== keyText(before.lastCursor)
            )
              throw new CreationCutConflictError()
            const capture = await captureCreationHistoryInTransaction(
              tx,
              current,
              { id: command.id, after: command.after, limit: command.limit },
              at,
            )
            if (
              capture.plan.source.mode !== 'frozen' ||
              capture.plan.source.version !== before.freeze.version ||
              capture.plan.source.operationId !== before.freeze.operationId
            )
              throw new CreationCutConflictError()
            resultItems = await readCreationCutSnapshots(tx, current, capture.plan.items)
            await insertItems(tx, current, before.id, capture.plan.id, resultItems)
            const lastCursor = capture.plan.items.at(-1)?.key ?? before.lastCursor,
              endReached = capture.plan.nextCursor === null
            view = CreationCutViewSchema.parse({
              ...before,
              revision: before.revision + 1,
              state: endReached ? 'captured' : 'capturing',
              lastCursor,
              endReached,
              pageCount: before.pageCount + 1,
              itemCount: before.itemCount + resultItems.length,
              unresolvedCount: before.unresolvedCount + unresolved(resultItems),
              updatedAt: createdAt,
              chainHash: creationCutPageHash({
                previousHash: before.chainHash,
                cutId: before.id,
                page: before.pageCount,
                after: command.after,
                lastCursor,
                endReached,
                items: resultItems,
              }),
            })
          } else if (command.action === 'reconcile') {
            if (before.state !== 'capturing' && before.state !== 'captured')
              throw new CreationCutConflictError()
            await current.beforeSql(tx)
            const rows = await tx
              .select(creationCutItemColumns())
              .from(items)
              .where(
                and(
                  eq(items.cutId, before.id),
                  eq(items.isCurrent, true),
                  inArray(
                    items.keyHash,
                    command.items.map((item) => creationHistoryKeyHash(item.key)),
                  ),
                ),
              )
            if (rows.length !== command.items.length) throw new CreationCutConflictError()
            const checked = rows.map(checkedCreationCutItem),
              previousItems = new Map(
                checked.map((item) => [creationHistoryKeyText(item.snapshot.key), item]),
              )
            for (const item of command.items)
              if (
                previousItems.get(creationHistoryKeyText(item.key))?.hash !== item.expectedItemHash
              )
                throw new CreationCutConflictError()
            await current.beforeSql(tx)
            const summaries = await readCreationHistoryKeys(
              tx,
              command.items.map((item) => item.key),
            )
            if (
              summaries.length !== rows.length ||
              summaries.some(
                (summary) =>
                  previousItems.get(creationHistoryKeyText(summary.key))?.snapshot.sourceHash !==
                  summary.sourceHash,
              )
            )
              throw new CreationCutConflictError()
            resultItems = await readCreationCutSnapshots(tx, current, summaries, previousItems)
            await current.beforeSql(tx)
            await tx
              .update(items)
              .set({ isCurrent: false })
              .where(
                and(
                  eq(items.cutId, before.id),
                  eq(items.isCurrent, true),
                  inArray(
                    items.keyHash,
                    rows.map((row) => row.keyHash),
                  ),
                ),
              )
            const insert = resultItems.map((item) => {
              const old = previousItems.get(creationHistoryKeyText(item.key))
              if (!old) throw new CreationCutConflictError()
              return itemValues(before.id, old.planId, item)
            })
            await current.beforeSql(tx)
            await tx.insert(items).values(insert)
            view = CreationCutViewSchema.parse({
              ...before,
              revision: before.revision + 1,
              updatedAt: createdAt,
              unresolvedCount:
                before.unresolvedCount -
                unresolved(checked.map((item) => item.snapshot)) +
                unresolved(resultItems),
              chainHash: creationCutValueHash('reconcile', {
                previousHash: before.chainHash,
                operationId: command.id,
                items: resultItems.map((item) => creationCutValueHash('item', item)),
              }),
            })
          } else if (command.action === 'seal_manifest') {
            if (
              before.state !== 'captured' ||
              !before.endReached ||
              before.chainHash !== command.expectedChainHash
            )
              throw new CreationCutConflictError()
            // Virada, lote V7a: com os pulados da prévia, só a chave de sujeito pulado pode ficar
            // pendente (registrada no livro do selo, com o motivo). Sem eles, a régua antiga.
            let skipped: CreationCutSkips | undefined
            if (command.expectedSkips) {
              const found = await readCreationCutSkipsInTransaction(tx, current, before.id)
              if (found.activeUnresolved > 0)
                throw new CreationCutActiveUnresolvedError(found.activeUnresolved)
              skipped = creationCutSkipsSummary(found.entries)
              if (
                creationCutValueHash('skips', skipped) !==
                creationCutValueHash('skips', command.expectedSkips)
              )
                throw new CreationCutConflictError()
              sealSkips = found.entries
            } else if (before.unresolvedCount !== 0) throw new CreationCutIncompleteError()
            const root = await verifyCreationCutManifestInTransaction(
              tx,
              current,
              before,
              new Set(sealSkips.map((entry) => entry.keyHash)),
              new Set(
                sealSkips
                  .filter((entry) => entry.reason === 'fenced' || entry.reason === 'erased')
                  .map((entry) => entry.keyHash),
              ),
            )
            const manifestHash = creationCutManifestHash({
              freeze: before.freeze,
              chainHash: before.chainHash,
              itemCount: before.itemCount,
              itemsRoot: root,
              ...(skipped ? { skipped } : {}),
            })
            view = CreationCutViewSchema.parse({
              ...before,
              revision: before.revision + 1,
              state: 'manifest_sealed',
              manifestHash,
              ...(skipped ? { skipped } : {}),
              updatedAt: createdAt,
              chainHash: creationCutValueHash('seal', {
                previousHash: before.chainHash,
                operationId: command.id,
                manifestHash,
              }),
            })
          } else {
            if (before.chainHash !== command.expectedChainHash) throw new CreationCutConflictError()
            view = CreationCutViewSchema.parse({
              ...before,
              revision: before.revision + 1,
              state: 'aborted',
              updatedAt: createdAt,
              chainHash: creationCutValueHash('abort', {
                previousHash: before.chainHash,
                operationId: command.id,
              }),
            })
          }
          await current.beforeSql(tx)
          const changed = await tx
            .update(cuts)
            .set(creationCutHeaderValues(view))
            .where(and(eq(cuts.id, before.id), eq(cuts.revision, before.revision)))
            .returning({ id: cuts.id })
          if (changed.length !== 1) throw new CreationCutConflictError()
        }
        const operation = CreationCutOperationRecordSchema.parse({
          version: 'creation-source-cut-operation-v1',
          actorId: current.audit.actorId,
          command,
          requestHash,
          beforeView,
          result: { view, items: resultItems },
          createdAt,
        })
        await current.beforeSql(tx)
        await tx.insert(operations).values({
          id: command.id,
          kind: command.action,
          cutId: view.id,
          actorId: current.audit.actorId,
          requestHash,
          resultRevision: view.revision,
          resultViewHash: creationCutValueHash('view', view),
          record: operation,
          recordHash: creationCutOperationRecordHash(operation),
          createdAt,
        })
        // Lote V7a: o livro dos pulados nasce depois do recibo do selo, na mesma transação.
        for (let start = 0; start < sealSkips.length; start += 500) {
          await current.beforeSql(tx)
          await tx.insert(skipLedger).values(
            sealSkips.slice(start, start + 500).map((entry) => ({
              cutId: view.id,
              keyHash: entry.keyHash,
              itemHash: entry.itemHash,
              sealOperationId: command.id,
              sealKind: 'seal_manifest' as const,
              subjectKind: entry.subjectKind,
              subjectId: entry.subjectId,
              reason: entry.reason,
              classification: entry.classification,
            })),
          )
        }
        current.assertCurrent()
        return { state: 'recorded' as const, operation }
      },
    )
  }
}

const keyText = (key: CreationHistoryKey | null) => (key ? creationHistoryKeyText(key) : null)
const unresolved = (snapshots: readonly CreationCutItemSnapshot[]) =>
  snapshots.filter((item) => item.classification.state === 'needs_resolution').length
/** As colunas do cabeçalho do corte para uma visão (usado também pela importação do lote V4). */
export function creationCutHeaderValues(view: CreationCutView) {
  return {
    revision: view.revision,
    state: view.state,
    view,
    viewHash: creationCutValueHash('view', view),
    chainHash: view.chainHash,
    manifestHash: view.manifestHash,
    updatedAt: view.updatedAt,
  }
}

async function insertItems(
  tx: CreationHistoryTransaction,
  current: CreationHistoryContext,
  cutId: string,
  planId: string,
  snapshots: readonly CreationCutItemSnapshot[],
) {
  if (!snapshots.length) return
  await current.beforeSql(tx)
  await tx.insert(items).values(snapshots.map((snapshot) => itemValues(cutId, planId, snapshot)))
}

function itemValues(
  cutId: string,
  planId: string,
  snapshot: CreationCutItemSnapshot,
): typeof items.$inferInsert {
  const c = snapshot.classification,
    target = c.state === 'anchored' ? c.target : null
  return {
    cutId,
    keyHash: snapshot.keyHash,
    itemRevision: snapshot.revision,
    previousItemHash: snapshot.previousItemHash,
    itemHash: creationCutValueHash('item', snapshot),
    isCurrent: true,
    planId,
    ...snapshot.key,
    sourceHash: snapshot.sourceHash,
    summaryHash: snapshot.summaryHash,
    classification: c.state,
    resolutionReason: c.state === 'needs_resolution' ? c.reason : null,
    decisionId: c.decisionId,
    decisionHash: c.state === 'anchored' ? c.decisionHash : null,
    identityHash: c.state === 'anchored' ? c.identityHash : null,
    bindingHash: c.state === 'anchored' ? c.bindingHash : null,
    targetKind: target?.identity.kind ?? null,
    targetId: target
      ? target.identity.kind === 'adult_account'
        ? target.identity.accountId
        : target.identity.profileId
      : null,
    targetCreatorAccountSnapshotId: target
      ? target.identity.kind === 'adult_account'
        ? target.identity.accountId
        : target.identity.creatorAccountSnapshotId
      : null,
    targetAuthCreatedAt: target?.generationCreatedAt ?? null,
    targetGenerationHash: target?.generationHash ?? null,
    snapshot,
  }
}

/** Whole-source anti-join plus all current classification receipts, never a first-page/count proof. */
export async function verifyCreationCutManifestInTransaction(
  tx: CreationHistoryTransaction,
  current: CreationHistoryContext,
  view: CreationCutView,
  /** Lote V7a: os itens de sujeito pulado (o livro do selo): o V1 igual, sem exigir a âncora. */
  skipped: ReadonlySet<string> = new Set<string>(),
  /**
   * Lote V7a (revisão): os itens de sujeito fechado (apagado ou cercado). Um apagamento legítimo
   * durante a pausa tira o V1 deles: a chave que sumiu ou mudou fica como pulada, não conflito.
   */
  closed: ReadonlySet<string> = new Set<string>(),
) {
  await current.beforeSql(tx)
  const [invalid] =
    await tx.execute(sql`with actual as materialized (${creationHistoryAllSummariesSql()}), captured as materialized (
    select * from ${items} where cut_id=${view.id}::uuid and is_current
    ) select 1 from actual a full join captured c on
      (a.user_id,a.physical_audience,a.scope,a.tool,a.scope_ref)=(c.user_id,c.physical_audience,c.scope,c.tool::text,c.scope_ref)
    where (a.user_id is null or c.user_id is null or a.source_hash is distinct from c.source_hash)
      and not (c.key_hash is not null and ${JSON.stringify([...closed])}::jsonb ? c.key_hash) limit 1`)
  if (invalid) throw new CreationCutConflictError()
  // Validate every page under the same exclusive source lock and the original budget.
  let offset = 0,
    after: CreationHistoryKey | null = null,
    root = creationCutValueHash('items_begin', { cutId: view.id })
  while (true) {
    await current.beforeSql(tx)
    const rows = await tx
      .select(creationCutItemColumns())
      .from(items)
      .where(
        and(
          eq(items.cutId, view.id),
          eq(items.isCurrent, true),
          after
            ? sql`(${items.userId},${items.physicalAudience} collate "C",${items.tool}::text collate "C",${items.scope} collate "C",${items.scopeRef} collate "C") > (${after.userId}::uuid,${after.physicalAudience}::text collate "C",${after.tool}::text collate "C",${after.scope}::text collate "C",${after.scopeRef}::text collate "C")`
            : sql`true`,
        ),
      )
      .orderBy(
        items.userId,
        sql`${items.physicalAudience} collate "C"`,
        sql`${items.tool}::text collate "C"`,
        sql`${items.scope} collate "C"`,
        sql`${items.scopeRef} collate "C"`,
      )
      .limit(200)

    if (!rows.length) break
    const checked = rows.map(checkedCreationCutItem)
    await current.beforeSql(tx)
    const summaries = await readCreationHistoryKeys(
      tx,
      checked.map((item) => item.snapshot.key),
    )
    const open = checked.filter((item) => !closed.has(item.snapshot.keyHash)),
      present = new Set(summaries.map((summary) => creationHistoryKeyText(summary.key)))
    if (open.some((item) => !present.has(creationHistoryKeyText(item.snapshot.key))))
      throw new CreationCutConflictError()
    const refreshed = await readCreationCutSnapshots(tx, current, summaries),
      byKey = new Map(refreshed.map((item) => [creationHistoryKeyText(item.key), item]))
    for (const item of checked) {
      const snapshot = item.snapshot,
        now = byKey.get(creationHistoryKeyText(snapshot.key))
      if (
        !closed.has(snapshot.keyHash) &&
        (!now ||
          now.summaryHash !== snapshot.summaryHash ||
          now.sourceHash !== snapshot.sourceHash ||
          (!skipped.has(snapshot.keyHash) &&
            (snapshot.classification.state !== 'anchored' ||
              now.classification.state !== 'anchored' ||
              creationCutValueHash('classification', now.classification) !==
                creationCutValueHash('classification', snapshot.classification))))
      )
        throw new CreationCutIncompleteError()
      root = creationCutValueHash('items_step', {
        previousHash: root,
        keyHash: snapshot.keyHash,
        itemHash: item.hash,
      })
    }
    after = checked.at(-1)?.snapshot.key ?? after
    offset += rows.length
    if (rows.length < 200) break
  }
  if (offset !== view.itemCount) throw new CreationCutConflictError()
  current.assertCurrent()
  return root
}
