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
import { z } from 'zod'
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
  CREATION_SOURCE_NATIVE_PROJECTION,
  type CreationActiveSkipReason,
  CreationCutConflictError,
  CreationCutOperationRecordSchema,
  type CreationCutSkipReason,
  type CreationSourceActivationBlocker,
  type CreationSourceActivationPreview,
  type CreationSourceActivationRecord,
  CreationSourceActivationRecordSchema,
  CreationSourceActivationRefusedError,
  type CreationSourceDrainReceipt,
  type CreationSourceNativeBaselineEntry,
  CreationSourceNativeBaselineEntrySchema,
  creationCutOperationRecordHash,
  creationSourceActivationChainHash,
  creationSourceDrainReceiptHash,
  creationSourceNativeBaselineHash,
} from '../../../domain/creations/creation-source-cut'
import type { CreationHistoryAuthorityInput } from '../../../domain/ports/creation-history-repository.port'
import type { CreationSourceActivationRepository } from '../../../domain/ports/creation-source-activation.port'
import { activeUnanchoredHistoryWithoutV1Sql } from './creation-cut-inventory'
import {
  type CreationHistoryContext,
  type CreationHistoryTransaction,
  creationHistoryAuditInstant,
  withCreationHistoryAuthority,
} from './creation-history-context'
import {
  readClosedSubjectsOn,
  readCreationImportProofOn,
  readNativeCreationRowsOn,
} from './creation-history-import.repository'
import { creationSourceDeactivations } from './creation-history-import.schema'
import { CREATION_HISTORY_V1_TABLES } from './creation-history-import-conversion'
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
      async (tx, current, at): Promise<CreationSourceActivationPreview> => {
        // A lista por sujeito da linha de base fica no banco: a prévia leva só os totais e o hash.
        const { nativeBaseline: _baseline, ...preview } = await measureActivation(
          tx,
          current,
          await readCreationCut(tx, current, cutId),
          at,
        )
        return preview
      },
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
        // Os sujeitos pulados ativos com histórico só passam com a raiz exata da prévia.
        if (
          command.acceptedSkipsRoot !== undefined &&
          command.acceptedSkipsRoot !== measured.activeSkipped.root
        )
          throw new CreationCutConflictError()
        const accepted = command.acceptedSkipsRoot === measured.activeSkipped.root
        const blockers = Object.entries(measured.blockers).filter(
          ([name]) => !(name === 'active_skipped_subjects' && accepted),
        )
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
            acceptedSkips:
              command.acceptedSkipsRoot === undefined
                ? null
                : {
                    subjects: measured.activeSkipped.subjects,
                    root: measured.activeSkipped.root,
                  },
            importedRows: measured.rows.importedRows,
            erasedDuringFreeze: measured.rows.erased,
            native: {
              projection: CREATION_SOURCE_NATIVE_PROJECTION,
              ...measured.native,
            },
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
          nativeBaseline: measured.nativeBaseline,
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
 * A prova SQL de nenhuma escrita nativa desde a ativação: a impressão nativa de cada sujeito não
 * fechado (as linhas e as intenções, em todas as tabelas canônicas nativas) igual à linha de base
 * da ativação, nenhum sujeito novo com escrita nativa, toda linha importada igual ao livro e
 * nenhuma sumida sem apagamento legítimo. O sujeito fechado agora (apagado ou cercado) fica fora
 * dos dois lados: um apagamento legítimo não trava a volta.
 */
async function deactivationProof(
  tx: Tx,
  current: CreationHistoryContext,
  activation: CreationSourceActivationRecord,
): Promise<CreationSourceDeactivationProof> {
  const beforeSql = () => current.beforeSql(tx)
  await beforeSql()
  const [stored] = await tx
    .select({ baseline: creationSourceOperations.nativeBaseline })
    .from(creationSourceOperations)
    .where(eq(creationSourceOperations.id, activation.command.id))
  const parsed = z.array(CreationSourceNativeBaselineEntrySchema).safeParse(stored?.baseline)
  if (
    !parsed.success ||
    creationSourceNativeBaselineHash(parsed.data) !== activation.proof.native.baselineHash
  )
    throw new CreationHistoryConflictError()
  const now = await readNativeCreationRowsOn(tx, beforeSql)
  const before = new Map(parsed.data.map((entry) => [entry.subject, entry]))
  const after = new Map(now.map((entry) => [entry.subject, entry]))
  // Um sujeito da linha de base que sumiu agora: fechado (apagamento legítimo) ou apagado por uma
  // escrita nativa.
  const vanished = parsed.data.filter((entry) => !after.has(entry.subject)).map((e) => e.subject)
  const closed = await readClosedSubjectsOn(tx, beforeSql, vanished)
  let changedSubjects = 0
  for (const [subject, entry] of after) {
    const base = before.get(subject)
    if (
      !base ||
      base.hash !== entry.hash ||
      base.rows !== entry.rows ||
      base.intents !== entry.intents
    )
      changedSubjects++
  }
  for (const subject of vanished) if (!closed.has(subject)) changedSubjects++
  const kept = parsed.data.filter((entry) => !closed.has(entry.subject))
  const rows = await readCreationImportProofOn(tx, beforeSql, activation.command.cutId)
  return {
    nativeRows: now.reduce((sum, entry) => sum + entry.rows, 0),
    nativeIntents: now.reduce((sum, entry) => sum + entry.intents, 0),
    baselineRows: kept.reduce((sum, entry) => sum + entry.rows, 0),
    baselineIntents: kept.reduce((sum, entry) => sum + entry.intents, 0),
    changedSubjects,
    importedRows: rows.importedRows,
    importedRowsChanged: rows.changed,
    importedRowsMissing: rows.missing,
    erasedDuringFreeze: rows.erased,
    zeroNativeWrites: changedSubjects === 0 && rows.changed === 0 && rows.missing === 0,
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
): Promise<
  CreationSourceActivationPreview & { nativeBaseline: CreationSourceNativeBaselineEntry[] }
> {
  const beforeSql = () => current.beforeSql(tx)
  // ⚠️ A medida roda uma vez, na janela de 2 s da autoridade (a ativação, sob a trava exclusiva da
  // fonte). O JIT, escolhido pelo custo estimado (a união de todas as fontes do histórico e a função
  // da cerca por linha), compila por segundos o que executa em milissegundos e estoura a janela: no
  // CI, a ativação da fixture em banco novo (tabelas sem estatística). Desligado só nesta transação.
  await beforeSql()
  await tx.execute(sql`set local jit = off`)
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
  // Um apagamento legítimo durante a pausa não trava a ativação: a chave do livro do selo e a do
  // sujeito fechado (apagado ou cercado) ficam fora das contas de admissão, de commit e de objetos.
  const skippedKey = (alias: string) =>
    sql`exists(select 1 from ${skipLedger} s where s.cut_id=${cut.id}::uuid and s.key_hash=${sql.raw(alias)}.key_hash)`
  const closedTarget = (alias: string) =>
    subjectClosedSql(
      sql.raw(`${alias}.target_kind`),
      sql.raw(`${alias}.target_id`),
      sql.raw(`${alias}.target_creator_account_snapshot_id`),
    )
  const itemKind = sql`(case when i.physical_audience='adult' then 'adult_account' else 'learner_profile' end)`
  const closedItem = subjectClosedSql(
    itemKind,
    sql.raw('i.user_id'),
    sql`(select g.creator_account_snapshot_id from members.creation_subject_generations g
      where g.subject_kind=${itemKind} and g.subject_id=i.user_id)`,
  )
  await beforeSql()
  const imports = await tx.execute<{
    key: string
    admission: string
    commit: string | null
    target: string | null
    receipts: string | null
    retirement: string | null
    excluded: boolean
  }>(sql`select a.key_hash as key, a.id::text as admission, c.id::text as commit,
      c.record#>>'{command,targetRecordHash}' as target,
      c.record#>>'{command,objectReceiptsRoot}' as receipts,
      c.record#>>'{command,retirementPlanHash}' as retirement,
      (${skippedKey('a')} or ${closedTarget('a')}) as excluded
    from ${operations} a left join ${operations} c
      on c.cut_id=a.cut_id and c.kind='import_commit' and c.admission_id=a.id
    where a.cut_id=${cut.id}::uuid and a.kind='import_admission'
    order by a.key_hash collate "C", a.id`)
  const committed = Array.from(imports).filter((row) => row.commit !== null)
  await beforeSql()
  // O commit vale pela revisão atual do item (o hash do item), não só pela chave.
  const [counts] = await tx.execute<{ keys: number; missing: number }>(sql`select
    (select count(*)::int from ${items} i where i.cut_id=${cut.id}::uuid and i.is_current) as keys,
    (select count(*)::int from ${items} i where i.cut_id=${cut.id}::uuid and i.is_current
      and not ${skippedKey('i')} and not ${closedItem}
      and not exists(select 1 from ${operations} a join ${operations} c
        on c.cut_id=a.cut_id and c.kind='import_commit' and c.admission_id=a.id
        where a.cut_id=i.cut_id and a.kind='import_admission' and a.key_hash=i.key_hash
          and a.item_hash=i.item_hash)) as missing`)
  await beforeSql()
  const measuredObjects = await tx.execute<{
    state: string
    hash: string | null
    equal: boolean
    excluded: boolean
  }>(
    sql`select o.state, o.receipt_hash as hash, coalesce(
        (o.receipt->>'sourceGzipSha256')=(o.receipt->>'targetGzipSha256')
        and (o.receipt->>'sourceJsonSha256')=(o.receipt->>'targetJsonSha256')
        and (o.receipt->>'sourceBytes')=(o.receipt->>'targetBytes'),false) as equal,
        (${skippedKey('o')} or ${closedTarget('o')}) as excluded
      from ${objects} o where o.cut_id=${cut.id}::uuid`,
  )
  const kept = Array.from(measuredObjects).filter((row) => !row.excluded)
  const measuredRows = kept.filter((row) => row.state === 'measured')
  await beforeSql()
  const v1Exists = sql.join(
    Object.values(CREATION_HISTORY_V1_TABLES).map(
      (table) => sql`exists(select 1 from members.${sql.identifier(table)} v
        where v.user_id=s.subject_id and v.audience=(case when s.subject_kind='adult_account' then 'adult' else 'kids' end))`,
    ),
    sql` or `,
  )
  const skippedActive = await tx.execute<{
    kind: string
    id: string
    reason: CreationCutSkipReason
  }>(sql`select distinct s.subject_kind as kind, s.subject_id::text as id, s.reason
    from ${skipLedger} s where s.cut_id=${cut.id}::uuid and s.reason not in ('fenced','erased')
      and (${v1Exists})
      and not ${subjectClosedSql(
        sql.raw('s.subject_kind'),
        sql.raw('s.subject_id'),
        sql`(select g.creator_account_snapshot_id from members.creation_subject_generations g
          where g.subject_kind=s.subject_kind and g.subject_id=s.subject_id)`,
      )}
    order by 1, 2`)
  // Depois da virada (09/12/2026): o sujeito ativo com histórico sem âncora e sem nenhuma linha V1
  // não está no corte (não tem chave V1), mas o primeiro acesso dele recusa em `canonical`. Conta
  // aqui também: ancorar antes (o qualify o seleciona) ou aceitar a lista (só na staging).
  await beforeSql()
  const historyActive = await tx.execute<{ kind: string; id: string }>(
    activeUnanchoredHistoryWithoutV1Sql(),
  )
  const activeList: { subjectKind: string; subjectId: string; reason: CreationActiveSkipReason }[] =
    [
      ...Array.from(skippedActive).map((row) => ({
        subjectKind: row.kind,
        subjectId: row.id,
        reason: row.reason,
      })),
      ...Array.from(historyActive).map((row) => ({
        subjectKind: row.kind,
        subjectId: row.id,
        reason: 'unanchored_history' as const,
      })),
    ]
  const activeReasons: Partial<Record<CreationActiveSkipReason, number>> = {}
  for (const entry of activeList)
    activeReasons[entry.reason] = (activeReasons[entry.reason] ?? 0) + 1
  const rows = await readCreationImportProofOn(tx, beforeSql, cut.id)
  const nativeBaseline = await readNativeCreationRowsOn(tx, beforeSql)
  const preview: CreationSourceActivationPreview & {
    nativeBaseline: CreationSourceNativeBaselineEntry[]
  } = {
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
    admissionsWithoutCommit: Array.from(imports).filter((row) => !row.commit && !row.excluded)
      .length,
    objects: {
      measured: measuredRows.length,
      planned: kept.length - measuredRows.length,
      unequal: measuredRows.filter((row) => !row.equal).length,
      root: creationCutValueHash('objects_root', measuredRows.map((row) => row.hash ?? '').sort()),
    },
    retirementRoot: creationCutValueHash(
      'retirement_root',
      committed.map((row) => row.retirement),
    ),
    rows,
    activeSkipped: {
      subjects: activeList.length,
      reasons: activeReasons,
      root: creationCutValueHash('accepted_skips', activeList),
      list: activeList,
    },
    native: {
      subjects: nativeBaseline.length,
      rows: nativeBaseline.reduce((sum, entry) => sum + entry.rows, 0),
      intents: nativeBaseline.reduce((sum, entry) => sum + entry.intents, 0),
      baselineHash: creationSourceNativeBaselineHash(nativeBaseline),
    },
    nativeBaseline,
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
  block('active_skipped_subjects', activeList.length)
  preview.blockers = blockers
  return preview
}
