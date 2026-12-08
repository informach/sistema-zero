import { CREATION_UPLOAD_URL_TTL_SECONDS } from '@sistemazero/core/creations'
import {
  type CreationCutView,
  CreationCutViewSchema,
  type CreationSourceActivate,
  CreationSourceActivateSchema,
  type CreationSourceDeactivate,
  CreationSourceDeactivateSchema,
  creationCutRequestHash,
  creationCutValueHash,
} from '@sistemazero/core/creations/creation-source-cut'
import { and, eq, sql } from 'drizzle-orm'
import {
  CreationHistoryConflictError,
  creationHistoryValueHash,
} from '../../../domain/creations/creation-history'
import {
  type CreationSourceDeactivationProof,
  type CreationSourceDeactivationRecord,
  CreationSourceDeactivationRefusedError,
  creationSourceDeactivationRecordHash,
} from '../../../domain/creations/creation-history-import'
import {
  CREATION_SOURCE_ACTIVATION_BLOCKERS,
  CREATION_SOURCE_DRAIN_GRACE_MS,
  CreationCutConflictError,
  CreationCutOperationRecordSchema,
  type CreationSourceActivationBlocker,
  type CreationSourceActivationPreview,
  type CreationSourceActivationRecord,
  CreationSourceActivationRecordSchema,
  CreationSourceActivationRefusedError,
  type CreationSourceDrainReceipt,
  creationCutOperationRecordHash,
  creationSourceActivationChainHash,
  creationSourceDrainReceiptHash,
} from '../../../domain/creations/creation-source-cut'
import type { CreationHistoryAuthorityInput } from '../../../domain/ports/creation-history-repository.port'
import type { CreationSourceActivationRepository } from '../../../domain/ports/creation-source-activation.port'
import {
  type CreationHistoryContext,
  type CreationHistoryTransaction,
  creationHistoryAuditInstant,
  withCreationHistoryAuthority,
} from './creation-history-context'
import {
  countNativeCreationIntentsSinceOn,
  readCreationImportProofOn,
  readNativeCreationRowsOn,
} from './creation-history-import.repository'
import { creationSourceDeactivations } from './creation-history-import.schema'
import { subjectClosedSql } from './creation-history-import-skips'
import { creationHistoryAllSummariesSql } from './creation-history-source-sql'
import { lockCreationSource, readCreationSourceState } from './creation-source-control'
import { creationCutHeaderValues } from './creation-source-cut.repository'
import {
  creationSourceCuts as cuts,
  creationSourceCutItems as items,
  creationSourceImportObjects as objects,
  creationSourceCutOperations as operations,
  creationSourceCutSkips as skipLedger,
} from './creation-source-cut.schema'
import { readCreationCut } from './creation-source-cut-records'
import {
  creationSourceActivationRequestHash,
  readVersionedCreationSourceOperation,
} from './creation-source-operation-records'
import type { Database } from './db'
import { creationSourceControls, creationSourceOperations } from './schema'

type Tx = CreationHistoryTransaction
const NO_MANIFEST = '0'.repeat(64)

/**
 * Virada, lote V7a: a ativação da fonte canônica das criações e a desativação. Nada vivo chama
 * este repositório: só o CLI do operador (`criacoes-corte.ts`), pelo serviço do corte.
 *
 * - A ativação é um CAS de `frozen` com o corte selado para `canonical`, sob a trava exclusiva da
 *   fonte (sem esperar na fila, sem trava de conta ou cota depois dela). Confere de novo, no SQL,
 *   tudo o que a prévia mostrou e recusa sem gravar nada se algo mudou.
 * - A desativação volta à pausa só com a prova SQL de nenhuma escrita nativa desde a ativação.
 *   Depois de escrita nativa, só para frente.
 */
export class DrizzleCreationSourceActivationRepository
  implements CreationSourceActivationRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  preview(authority: CreationHistoryAuthorityInput, cutId: string) {
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      false,
      async (tx, current, at) =>
        measureActivation(tx, current, await readCreationCut(tx, current, cutId), at),
    )
  }

  activate(authority: CreationHistoryAuthorityInput, input: CreationSourceActivate) {
    const command = CreationSourceActivateSchema.parse(input)
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      true,
      async (tx, current, at) => {
        const actorId = current.audit.actorId,
          requestHash = creationSourceActivationRequestHash(actorId, command)
        await current.beforeSql(tx)
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation-source-operation:${command.id}`},0))`,
        )
        await current.beforeSql(tx)
        const [previous] = await tx
          .select({
            actorId: creationSourceOperations.actorId,
            requestHash: creationSourceOperations.requestHash,
          })
          .from(creationSourceOperations)
          .where(eq(creationSourceOperations.id, command.id))
        if (previous) {
          if (previous.actorId !== actorId || previous.requestHash !== requestHash)
            throw new CreationCutConflictError()
          const state = await readCreationSourceState(tx, current, 'snapshot')
          if (state.operationId !== command.id)
            throw new CreationSourceActivationRefusedError(
              'Esta ativação foi desfeita. Faça uma prévia nova para ativar de novo. Nada foi feito.',
            )
          const record = await readVersionedCreationSourceOperation(tx, current, command.id)
          if (record?.version !== 'creation-source-operation-v2')
            throw new CreationHistoryConflictError()
          return { state: 'replayed' as const, record }
        }
        // Nunca na fila atrás de um gravador com a cota: tenta a trava exclusiva em laço.
        await lockCreationSource(tx, current, 'exclusive')
        const source = await readCreationSourceState(tx, current, 'update')
        if (
          source.mode !== 'frozen' ||
          source.version !== command.freeze.version ||
          source.operationId !== command.freeze.operationId
        )
          throw new CreationSourceActivationRefusedError(
            'A fonte não está pausada por este freeze. Nada foi feito.',
          )
        const cut = await readCreationCut(tx, current, command.cutId, true)
        if (
          cut.state !== 'manifest_sealed' ||
          cut.revision !== command.expectedRevision ||
          cut.manifestHash !== command.manifestHash ||
          cut.freeze.operationId !== command.freeze.operationId
        )
          throw new CreationCutConflictError()
        const measured = await measureActivation(tx, current, cut, at)
        const blockers = Object.entries(measured.blockers)
        if (blockers.length)
          throw new CreationSourceActivationRefusedError(
            `A ativação está bloqueada: ${blockers
              .map(
                ([name, count]) =>
                  `${CREATION_SOURCE_ACTIVATION_BLOCKERS[name as CreationSourceActivationBlocker]} (${count})`,
              )
              .join('; ')}. Nada foi feito.`,
          )
        if (
          measured.command.importsRoot !== command.importsRoot ||
          measured.command.objectsRoot !== command.objectsRoot ||
          measured.command.drainReceiptHash !== command.drainReceiptHash ||
          measured.command.retirementRoot !== command.retirementRoot
        )
          throw new CreationCutConflictError()
        await assertCreationSourceUnchangedSinceSeal(tx, current, cut)
        const createdAt = creationHistoryAuditInstant(at)
        const view = CreationCutViewSchema.parse({
          ...cut,
          revision: cut.revision + 1,
          state: 'activated',
          updatedAt: createdAt,
          chainHash: creationSourceActivationChainHash(command, cut.chainHash),
        })
        const record = CreationSourceActivationRecordSchema.parse({
          version: 'creation-source-operation-v2',
          command,
          audit: current.audit,
          manifest: view,
          proof: {
            drain: measured.drain,
            imports: measured.imports,
            objects: { measured: measured.objects.measured, root: measured.objects.root },
            retirementRoot: measured.retirementRoot,
            skipped: cut.skipped ?? null,
            importedRows: measured.rows.importedRows,
            erasedDuringFreeze: measured.rows.erased,
            native: measured.native,
          },
          before: { mode: 'frozen', version: 1, operationId: command.freeze.operationId },
          after: { mode: 'canonical', version: 2, operationId: command.id },
          createdAt,
        })
        // A ordem conta para os gatilhos: o corte e o recibo dele com a fonte ainda pausada, depois
        // a linha de controle (a 0308 confere tudo junto no fim da transação).
        await current.beforeSql(tx)
        await tx.insert(creationSourceOperations).values({
          id: command.id,
          actorId,
          actorSessionId: current.audit.actorSessionId,
          mode: 'canonical',
          version: 2,
          requestHash,
          record,
          recordHash: creationHistoryValueHash('source_operation_record', record),
          createdAt: at,
        })
        await writeCutTransition(tx, current, actorId, command, cut, view, createdAt)
        await current.beforeSql(tx)
        await tx
          .update(creationSourceControls)
          .set({ mode: 'canonical', version: 2, operationId: command.id })
          .where(eq(creationSourceControls.id, 'creations'))
        current.assertCurrent()
        return { state: 'recorded' as const, record }
      },
    )
  }

  deactivationPreview(authority: CreationHistoryAuthorityInput) {
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      false,
      async (tx, current) => {
        const { activation, cut } = await readActivation(tx, current, 'snapshot')
        return {
          activation,
          cut: { id: cut.id, revision: cut.revision, chainHash: cut.chainHash, state: cut.state },
          proof: await deactivationProof(tx, current, activation),
        }
      },
    )
  }

  deactivate(authority: CreationHistoryAuthorityInput, input: CreationSourceDeactivate) {
    const command = CreationSourceDeactivateSchema.parse(input)
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      true,
      async (tx, current, at) => {
        const actorId = current.audit.actorId,
          requestHash = creationCutValueHash('source_deactivation_request', { actorId, command })
        await current.beforeSql(tx)
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation-source-operation:${command.id}`},0))`,
        )
        await current.beforeSql(tx)
        const [previous] = await tx
          .select()
          .from(creationSourceDeactivations)
          .where(eq(creationSourceDeactivations.id, command.id))
        if (previous) {
          if (
            previous.actorId !== actorId ||
            previous.requestHash !== requestHash ||
            creationSourceDeactivationRecordHash(previous.record) !== previous.recordHash
          )
            throw new CreationHistoryConflictError()
          return { state: 'replayed' as const, proof: previous.record.proof }
        }
        await lockCreationSource(tx, current, 'exclusive')
        const { activation, cut } = await readActivation(tx, current, 'update')
        if (
          activation.command.id !== command.activationOperationId ||
          cut.id !== command.cutId ||
          cut.revision !== command.expectedRevision ||
          cut.chainHash !== command.expectedChainHash
        )
          throw new CreationCutConflictError()
        const proof = await deactivationProof(tx, current, activation)
        if (!proof.zeroNativeWrites)
          throw new CreationSourceDeactivationRefusedError(
            'Houve escrita nativa depois da virada: depois de escrita nativa, só para frente. Nada foi feito.',
          )
        const createdAt = creationHistoryAuditInstant(at)
        // A linha de controle volta à pausa primeiro: os gatilhos do corte exigem a fonte pausada.
        await current.beforeSql(tx)
        await tx
          .update(creationSourceControls)
          .set({ mode: 'frozen', version: 1, operationId: activation.before.operationId })
          .where(eq(creationSourceControls.id, 'creations'))
        const view = CreationCutViewSchema.parse({
          ...cut,
          revision: cut.revision + 1,
          state: 'manifest_sealed',
          updatedAt: createdAt,
          chainHash: creationSourceActivationChainHash(command, cut.chainHash),
        })
        await writeCutTransition(tx, current, actorId, command, cut, view, createdAt)
        const record: CreationSourceDeactivationRecord = {
          version: 'creation-source-deactivation-v1',
          command: {
            id: command.id,
            activationOperationId: command.activationOperationId,
            cutId: command.cutId,
          },
          actorId,
          actorSessionId: current.audit.actorSessionId,
          freezeOperationId: activation.before.operationId,
          proof,
          createdAt,
        }
        await current.beforeSql(tx)
        await tx.insert(creationSourceDeactivations).values({
          id: command.id,
          activationOperationId: command.activationOperationId,
          activationMode: 'canonical',
          activationVersion: 2,
          freezeOperationId: activation.before.operationId,
          freezeMode: 'frozen',
          freezeVersion: 1,
          cutId: cut.id,
          actorId,
          actorSessionId: current.audit.actorSessionId,
          requestHash,
          record,
          recordHash: creationSourceDeactivationRecordHash(record),
          createdAt,
        })
        current.assertCurrent()
        return { state: 'recorded' as const, proof }
      },
    )
  }
}

/** O corte vai ao estado novo pelo CAS da revisão, com o recibo dele na mesma transação. */
async function writeCutTransition(
  tx: Tx,
  current: CreationHistoryContext,
  actorId: string,
  command: CreationSourceActivate | CreationSourceDeactivate,
  before: CreationCutView,
  view: CreationCutView,
  createdAt: string,
) {
  await current.beforeSql(tx)
  const changed = await tx
    .update(cuts)
    .set(creationCutHeaderValues(view))
    .where(and(eq(cuts.id, before.id), eq(cuts.revision, before.revision)))
    .returning({ id: cuts.id })
  if (changed.length !== 1) throw new CreationCutConflictError()
  const requestHash = creationCutRequestHash(actorId, command)
  const operation = CreationCutOperationRecordSchema.parse({
    version: 'creation-source-cut-operation-v1',
    actorId,
    command,
    requestHash,
    beforeView: before,
    result: { view, items: [] },
    createdAt,
  })
  await current.beforeSql(tx)
  await tx.insert(operations).values({
    id: command.id,
    kind: command.action,
    cutId: view.id,
    actorId,
    requestHash,
    resultRevision: view.revision,
    resultViewHash: creationCutValueHash('view', view),
    record: operation,
    recordHash: creationCutOperationRecordHash(operation),
    createdAt,
  })
}

/** A ativação atual (a linha de controle em canonical, pelo leitor V2) e o corte dela. */
async function readActivation(
  tx: Tx,
  current: CreationHistoryContext,
  access: 'snapshot' | 'update',
) {
  const source = await readCreationSourceState(tx, current, access)
  if (source.mode !== 'canonical' || !source.operationId)
    throw new CreationSourceDeactivationRefusedError(
      `A fonte não está virada (${source.mode}): não há o que desativar. Nada foi feito.`,
    )
  const activation = await readVersionedCreationSourceOperation(tx, current, source.operationId)
  if (activation?.version !== 'creation-source-operation-v2')
    throw new CreationHistoryConflictError()
  const cut = await readCreationCut(tx, current, activation.command.cutId, access === 'update')
  if (cut.state !== 'activated') throw new CreationCutConflictError()
  return { activation, cut }
}

/**
 * A prova SQL de nenhuma escrita nativa desde a ativação: as linhas nativas de família e adulto
 * iguais à linha de base da ativação, nenhuma intenção nativa aceita desde ela, toda linha
 * importada igual ao livro e nenhuma sumida sem apagamento legítimo.
 */
async function deactivationProof(
  tx: Tx,
  current: CreationHistoryContext,
  activation: CreationSourceActivationRecord,
): Promise<CreationSourceDeactivationProof> {
  const beforeSql = () => current.beforeSql(tx)
  const native = await readNativeCreationRowsOn(tx, beforeSql)
  const intents = await countNativeCreationIntentsSinceOn(tx, beforeSql, activation.createdAt)
  const rows = await readCreationImportProofOn(tx, beforeSql, activation.command.cutId)
  const baseline = activation.proof.native
  return {
    nativeRows: native.rows,
    nativeHash: native.hash,
    baselineRows: baseline.rows,
    baselineHash: baseline.hash,
    intentsSinceActivation: intents,
    importedRows: rows.importedRows,
    importedRowsChanged: rows.changed,
    importedRowsMissing: rows.missing,
    erasedDuringFreeze: rows.erased,
    zeroNativeWrites:
      native.rows === baseline.rows &&
      native.hash === baseline.hash &&
      intents === 0 &&
      rows.changed === 0 &&
      rows.missing === 0,
  }
}

/**
 * O V1 de cada item do selo segue igual: a fonte inteira contra o manifesto, como no selo. Só a
 * linha de um sujeito fechado depois do selo (apagado ou cercado: o apagamento V2 tira o V1 em
 * qualquer modo) pode faltar. Chave nova nunca passa.
 */
async function assertCreationSourceUnchangedSinceSeal(
  tx: Tx,
  current: CreationHistoryContext,
  cut: CreationCutView,
) {
  const kind = sql`(case when c.physical_audience='adult' then 'adult_account' else 'learner_profile' end)`
  await current.beforeSql(tx)
  const [changed] =
    await tx.execute(sql`with actual as materialized (${creationHistoryAllSummariesSql()}),
    captured as materialized (select * from ${items} where cut_id=${cut.id}::uuid and is_current)
    select 1 from actual a full join captured c on
      (a.user_id,a.physical_audience,a.scope,a.tool,a.scope_ref)=(c.user_id,c.physical_audience,c.scope,c.tool::text,c.scope_ref)
    where (a.user_id is null or c.user_id is null or a.source_hash is distinct from c.source_hash)
      and not (c.user_id is not null and ${subjectClosedSql(
        kind,
        sql.raw('c.user_id'),
        sql`(select g.creator_account_snapshot_id from members.creation_subject_generations g
          where g.subject_kind=${kind} and g.subject_id=c.user_id)`,
      )})
    limit 1`)
  if (changed) throw new CreationCutConflictError()
}

/** Tudo o que a ativação confere, numa fotografia (a prévia só lê; a ativação refaz sob a trava). */
async function measureActivation(
  tx: Tx,
  current: CreationHistoryContext,
  cut: CreationCutView,
  at: Date,
): Promise<CreationSourceActivationPreview> {
  const beforeSql = () => current.beforeSql(tx)
  const freeze = await readVersionedCreationSourceOperation(tx, current, cut.freeze.operationId)
  if (freeze?.version !== 'creation-source-operation-v1') throw new CreationCutConflictError()
  const drain: CreationSourceDrainReceipt = {
    freezeOperationId: cut.freeze.operationId,
    frozenAt: freeze.createdAt,
    graceMs: CREATION_SOURCE_DRAIN_GRACE_MS,
    uploadUrlTtlSeconds: CREATION_UPLOAD_URL_TTL_SECONDS,
    guard: 'guard_legacy_creation_source',
  }
  const drainReadyAt = Date.parse(freeze.createdAt) + CREATION_SOURCE_DRAIN_GRACE_MS
  await beforeSql()
  const imports = await tx.execute<{
    key: string
    admission: string
    commit: string | null
    target: string | null
    receipts: string | null
    retirement: string | null
  }>(sql`select a.key_hash as key, a.id::text as admission, c.id::text as commit,
      c.record#>>'{command,targetRecordHash}' as target,
      c.record#>>'{command,objectReceiptsRoot}' as receipts,
      c.record#>>'{command,retirementPlanHash}' as retirement
    from ${operations} a left join ${operations} c
      on c.cut_id=a.cut_id and c.kind='import_commit' and c.admission_id=a.id
    where a.cut_id=${cut.id}::uuid and a.kind='import_admission'
    order by a.key_hash collate "C", a.id`)
  const committed = Array.from(imports).filter((row) => row.commit !== null)
  await beforeSql()
  const [counts] = await tx.execute<{ keys: number; missing: number }>(sql`select
    (select count(*)::int from ${items} i where i.cut_id=${cut.id}::uuid and i.is_current) as keys,
    (select count(*)::int from ${items} i where i.cut_id=${cut.id}::uuid and i.is_current
      and not exists(select 1 from ${skipLedger} s where s.cut_id=i.cut_id and s.key_hash=i.key_hash)
      and not exists(select 1 from ${operations} a join ${operations} c
        on c.cut_id=a.cut_id and c.kind='import_commit' and c.admission_id=a.id
        where a.cut_id=i.cut_id and a.kind='import_admission' and a.key_hash=i.key_hash)) as missing`)
  await beforeSql()
  const measuredObjects = await tx.execute<{ state: string; hash: string | null; equal: boolean }>(
    sql`select state, receipt_hash as hash, coalesce(
        (receipt->>'sourceGzipSha256')=(receipt->>'targetGzipSha256')
        and (receipt->>'sourceJsonSha256')=(receipt->>'targetJsonSha256')
        and (receipt->>'sourceBytes')=(receipt->>'targetBytes'),false) as equal
      from ${objects} where cut_id=${cut.id}::uuid`,
  )
  const measuredRows = Array.from(measuredObjects).filter((row) => row.state === 'measured')
  const rows = await readCreationImportProofOn(tx, beforeSql, cut.id)
  const native = await readNativeCreationRowsOn(tx, beforeSql)
  const preview: CreationSourceActivationPreview = {
    cut,
    drain,
    drainReadyAt: new Date(drainReadyAt).toISOString(),
    imports: {
      keys: Number(counts?.keys ?? 0),
      commits: committed.length,
      root: creationCutValueHash(
        'imports_root',
        committed.map((row) => ({
          keyHash: row.key,
          admissionId: row.admission,
          commitId: row.commit,
          targetRecordHash: row.target,
          objectReceiptsRoot: row.receipts,
        })),
      ),
    },
    itemsWithoutCommit: Number(counts?.missing ?? 0),
    admissionsWithoutCommit: imports.length - committed.length,
    objects: {
      measured: measuredRows.length,
      planned: measuredObjects.length - measuredRows.length,
      unequal: measuredRows.filter((row) => !row.equal).length,
      root: creationCutValueHash('objects_root', measuredRows.map((row) => row.hash ?? '').sort()),
    },
    retirementRoot: creationCutValueHash(
      'retirement_root',
      committed.map((row) => row.retirement),
    ),
    rows,
    native,
    blockers: {},
    command: {
      cutId: cut.id,
      expectedRevision: cut.revision,
      freeze: cut.freeze,
      manifestHash: cut.manifestHash ?? NO_MANIFEST,
      importsRoot: '',
      objectsRoot: '',
      drainReceiptHash: creationSourceDrainReceiptHash(drain),
      retirementRoot: '',
    },
  }
  preview.command.importsRoot = preview.imports.root
  preview.command.objectsRoot = preview.objects.root
  preview.command.retirementRoot = preview.retirementRoot
  const blockers: Partial<Record<CreationSourceActivationBlocker, number>> = {}
  const block = (name: CreationSourceActivationBlocker, count: number) => {
    if (count > 0) blockers[name] = count
  }
  block('cut_not_sealed', cut.state === 'manifest_sealed' ? 0 : 1)
  block('drain_pending', at.getTime() >= drainReadyAt ? 0 : 1)
  block('items_without_commit', preview.itemsWithoutCommit)
  block('admissions_without_commit', preview.admissionsWithoutCommit)
  block('objects_unmeasured', preview.objects.planned)
  block('objects_unequal', preview.objects.unequal)
  block('imported_rows_changed', rows.changed)
  block('imported_rows_missing', rows.missing)
  block('imported_rows_outside_cut', rows.outside)
  preview.blockers = blockers
  return preview
}
