import { randomUUID } from 'node:crypto'
import { CREATION_OBJECT_RELEASE_GRACE_MS, canonicalJson } from '@sistemazero/core/creations'
import {
  type CreationCutImportAdmission,
  CreationCutImportAdmissionSchema,
  CreationCutImportCommitSchema,
  type CreationCutObjectReceipt,
  CreationCutObjectReceiptSchema,
  type CreationCutView,
  CreationCutViewSchema,
  creationCutRequestHash,
  creationCutValueHash,
} from '@sistemazero/core/creations/creation-source-cut'
import { LessonCreationToolSchema } from '@sistemazero/core/creations/lesson-creation-intent'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type HistoryIdentityRecord,
  HistoryIdentityRecordSchema,
  type LearningStorageIdentity,
  type LearningSubject,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, gt, inArray, type SQL, sql } from 'drizzle-orm'
import { getTableConfig, type PgColumn, type PgTable } from 'drizzle-orm/pg-core'
import { z } from 'zod'
import {
  CreationHistoryConflictError,
  type CreationHistoryKey,
  CreationHistorySummarySchema,
} from '../../../domain/creations/creation-history'
import {
  CREATION_HISTORY_IMPORT_CONVERTER,
  CREATION_HISTORY_RETIREMENT_PLAN_HASH,
  type CreationHistoryImportBlock,
  CreationHistoryImportBlockedError,
  type CreationHistoryImportObject,
  type CreationHistoryImportTable,
  type CreationHistoryObjectMeasurement,
  CreationHistoryObjectMeasurementSchema,
  CreationHistoryObjectMismatchError,
  type CreationSourceUnfreeze,
  type CreationSourceUnfreezeRecord,
  CreationSourceUnfreezeRefusedError,
  CreationSourceUnfreezeSchema,
  creationHistoryReceiptFromMeasurement,
  creationHistoryReceiptHash,
  creationHistoryReceiptMatchesRow,
  creationHistoryReceiptsRoot,
  creationSourceUnfreezeRecordHash,
} from '../../../domain/creations/creation-history-import'
import {
  CreationCutConflictError,
  type CreationCutOperationRecord,
  CreationCutOperationRecordSchema,
  type CreationSourceNativeBaselineEntry,
  creationCutImportChainHash,
  creationCutOperationRecordHash,
} from '../../../domain/creations/creation-source-cut'
import type {
  CreationCutItemView,
  CreationHistoryImportRepository,
  CreationImportSelection,
  CreationImportStatus,
  CreationKeyImportState,
  CreationNativeWriteProof,
  CreationPrecopyEntry,
  CreationPrecopyPlanResult,
  CreationSourceUnfreezePreview,
} from '../../../domain/ports/creation-history-import.port'
import type { CreationHistoryAuthorityInput } from '../../../domain/ports/creation-history-repository.port'
import {
  type CreationHistoryContext,
  type CreationHistoryTransaction,
  creationHistoryAuditInstant,
  withCreationHistoryAuthority,
} from './creation-history-context'
import {
  creationHistoryImportRows,
  creationHistoryPrecopies,
  creationSourceUnfreezes,
} from './creation-history-import.schema'
import {
  CREATION_HISTORY_CANONICAL_TABLES,
  CREATION_HISTORY_V1_TABLES,
  type CreationHistoryImportTarget,
  type CreationHistoryKeyImportPlan,
  type CreationHistoryRowConversion,
  type CreationHistoryV1Row,
  type CreationHistoryV1Source,
  creationHistoryImportSourceTool,
  creationRowImportObjects,
  lessonCreationImportObjects,
  planCreationHistoryKeyImport,
} from './creation-history-import-conversion'
import {
  CREATION_HISTORY_ROW_DIGEST_VERSION,
  creationHistoryRowDigest,
} from './creation-history-import-digest'
import {
  skipOfFlags,
  subjectClosedSql,
  subjectFlagsSql,
  subjectSkipOn,
} from './creation-history-import-skips'
import { readCreationHistoryKeys } from './creation-history-source'
import { lockCreationSource, readCreationSourceState } from './creation-source-control'
import { creationCutHeaderValues } from './creation-source-cut.repository'
import {
  creationSourceCutItems as cutItems,
  creationSourceCuts as cuts,
  creationSourceImportObjects as importObjects,
  creationSourceCutOperations as operations,
} from './creation-source-cut.schema'
import {
  checkedCreationCutItem,
  creationCutItemColumns,
  readCreationCut,
  readCreationCutOperation,
} from './creation-source-cut-records'
import { readCreationCutSnapshots } from './creation-source-cut-snapshots'
import { creationAnchoringSelectionSql } from './creation-subject-anchoring'
import type { Database } from './db'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import { learningLessonCreationObjects as lessonObjects } from './lesson-creation-intent.schema'
import {
  creationHistoryItems,
  creationInventoryFloors,
  creationSourceControls,
  creations,
  pintaCausalObjects,
  pintaCausalUnits,
  studioSealedHeads,
  studioSealedObjects,
} from './schema'
import { readSubjectDomainOriginByKeyOn } from './subject-domain-origin'

type Row = Record<string, unknown>
type Tx = CreationHistoryTransaction
const UTC6 = 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
const FINGERPRINT = sql`encode(sha256(convert_to(concat_ws(':',
  (select system_identifier::text from pg_control_system()),
  (select oid::text from pg_database where datname=current_database()),
  current_database()),'UTF8')),'hex')`

const V1_TABLES: Record<CreationHistoryV1Source, PgTable> = {
  creations,
  inventoryFloors: creationInventoryFloors,
  studioHeads: studioSealedHeads,
  studioObjects: studioSealedObjects,
  pintaUnits: pintaCausalUnits,
  pintaObjects: pintaCausalObjects,
}

/** As fontes V1 de uma chave, pela mesma definição do leitor do histórico (`creation-history-source`). */
function keySources(key: CreationHistoryKey): CreationHistoryV1Source[] {
  if (key.scope === 'inventory') return ['inventoryFloors']
  if (key.scope === 'causal_unit') return key.tool === 'pinta' ? ['pintaUnits'] : []
  if (key.tool === 'studio') return ['creations', 'studioHeads', 'studioObjects']
  if (key.tool === 'pinta') return ['creations', 'pintaObjects']
  return ['creations']
}
function keyPredicate(source: CreationHistoryV1Source, key: CreationHistoryKey): SQL {
  const owner = sql`t.user_id=${key.userId}::uuid and t.audience=${key.physicalAudience}`
  switch (source) {
    case 'creations':
      return sql`${owner} and t.tool=${key.tool}::members.creation_tool and t.item_id=${key.scopeRef}`
    case 'inventoryFloors':
      return sql`${owner} and t.tool=${key.tool}::members.creation_tool and ${key.scopeRef}=''`
    case 'studioHeads':
    case 'studioObjects':
    case 'pintaObjects':
      return sql`${owner} and t.item_id=${key.scopeRef}`
    case 'pintaUnits':
      return sql`${owner} and t.op_id::text=${key.scopeRef}`
  }
}
async function readKeyRows(tx: Tx, key: CreationHistoryKey, beforeSql: () => Promise<void>) {
  const rows: CreationHistoryV1Row[] = []
  for (const source of keySources(key)) {
    await beforeSql()
    const found = await tx.execute<{ row: Row; digest: string }>(
      sql`select to_jsonb(t) as row, ${creationHistoryRowDigest('t', CREATION_HISTORY_V1_TABLES[source])} as digest from members.${sql.identifier(CREATION_HISTORY_V1_TABLES[source])} t where ${keyPredicate(source, key)} order by 2`,
    )
    for (const entry of found) rows.push({ source, row: entry.row, digest: entry.digest })
  }
  return rows
}

const subjectIdOf = (identity: LearningStorageIdentity | LearningSubject) =>
  identity.kind === 'adult_account' ? identity.accountId : identity.profileId
const audienceOf = (kind: LearningSubject['kind']) => (kind === 'adult_account' ? 'adult' : 'kids')

/** A linha `p` da pré-cópia é de um sujeito cercado ou apagado. */
function precopySubjectClosedSql() {
  return subjectClosedSql(
    sql.raw('p.subject_kind'),
    sql.raw('p.subject_id'),
    sql.raw('p.creator_account_snapshot_id'),
  )
}

/** O sujeito da decisão continua com os mesmos fatos do Auth (o arquivado vale; nada vem da audiência). */
function factsQualify(identity: LearningStorageIdentity, input: unknown): boolean {
  const parsed = HistoryIdentityRecordSchema.safeParse(input)
  if (!parsed.success) return false
  const facts: HistoryIdentityRecord = parsed.data
  if (facts.id !== subjectIdOf(identity)) return false
  if (identity.kind === 'adult_account')
    return (
      facts.account?.id === identity.accountId &&
      facts.account.status === 'active' &&
      !facts.account.removalMarked &&
      !facts.profile
    )
  return (
    !!facts.profile &&
    !facts.account &&
    facts.profile.id === identity.profileId &&
    (facts.profile.status === 'active' || facts.profile.status === 'archived') &&
    facts.profile.recordCreatorAccountId === identity.creatorAccountSnapshotId &&
    (!facts.creation || facts.creation.creatorAccountId === identity.creatorAccountSnapshotId)
  )
}

async function lockSubject(
  tx: Tx,
  current: CreationHistoryContext,
  identity: LearningStorageIdentity,
) {
  const id = subjectIdOf(identity)
  if (identity.kind === 'learner_profile') {
    await current.beforeSql(tx)
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`learner-profile:${id}`},0))`,
    )
  }
  await current.beforeSql(tx)
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${id}`},0))`)
}

async function readCurrentItem(
  tx: Tx,
  current: CreationHistoryContext,
  cutId: string,
  keyHash: string,
) {
  await current.beforeSql(tx)
  const [row] = await tx
    .select(creationCutItemColumns())
    .from(cutItems)
    .where(
      and(eq(cutItems.cutId, cutId), eq(cutItems.keyHash, keyHash), eq(cutItems.isCurrent, true)),
    )
  return row ? checkedCreationCutItem(row) : null
}

async function readPrecopyReceipts(
  tx: Tx,
  objects: readonly CreationHistoryImportObject[],
  beforeSql: () => Promise<void>,
) {
  if (!objects.length) return new Map<string, CreationCutObjectReceipt>()
  await beforeSql()
  const rows = await tx.execute<{
    target: string
    plan: string
    receipt: unknown
    hash: string | null
  }>(
    sql`select target_storage_key as target, plan_hash as plan, receipt, receipt_hash as hash from ${creationHistoryPrecopies}
      where state='measured' and target_key_hash in (${sql.join(
        objects.map((entry) => sql`${sha256Hex(entry.targetKey)}`),
        sql`,`,
      )})`,
  )
  const receipts = new Map<string, CreationCutObjectReceipt>()
  for (const row of rows) {
    const parsed = CreationCutObjectReceiptSchema.safeParse(row.receipt)
    if (parsed.success && row.hash === creationHistoryReceiptHash(parsed.data))
      receipts.set(`${row.target}\n${row.plan}`, parsed.data)
  }
  return receipts
}

/** O recibo da admissão: os bytes medidos na pré-cópia, com o fecho do plano desta admissão. */
function admissionReceipt(
  entry: CreationHistoryImportObject,
  precopy: CreationCutObjectReceipt,
): CreationCutObjectReceipt {
  return CreationCutObjectReceiptSchema.parse({
    ...precopy,
    conversionPlanHash: entry.planHash,
    closureHash: entry.closureHash,
  })
}

/** Verified-writer markers of 0220, only for the statement that needs them. */
async function setWriterMarkers(
  tx: Tx,
  conversion: CreationHistoryRowConversion,
  row: Row,
  beforeSql: () => Promise<void>,
) {
  const tool = row.tool
  const studio =
    (conversion.source === 'creations' && tool === 'studio') || conversion.source === 'studioHeads'
  const palette =
    (conversion.source === 'creations' &&
      tool === 'pinta' &&
      (row.item_id === 'sz-pinta-palettes' || row.kind === 'palette-library')) ||
    (conversion.source === 'inventoryFloors' && row.palette_generation !== null)
  const graph = conversion.source === 'creations' && tool === 'pinta' && !palette
  await beforeSql()
  await tx.execute(sql`select set_config('members.studio_sealed_writer',${studio ? 'studio-sealed-v1' : ''},true),
    set_config('members.pinta_palette_writer',${palette ? 'palette-cas-v1' : ''},true),
    set_config('members.pinta_graph_writer',${graph ? 'unit-v1' : ''},true)`)
}

function castValue(column: PgColumn, value: unknown): SQL {
  const type = column.getSQLType()
  if (value === null || value === undefined) return sql`null::${sql.raw(type)}`
  if (type === 'jsonb') return sql`${JSON.stringify(value)}::jsonb`
  return sql`${String(value)}::${sql.raw(type)}`
}

function rowPredicate(conversion: CreationHistoryRowConversion, key: CreationHistoryKey): SQL {
  switch (conversion.source) {
    case 'creations':
    case 'studioObjects':
    case 'pintaObjects':
      return sql`t.id=${conversion.rowKey}::uuid`
    case 'inventoryFloors':
      return sql`t.user_id=${key.userId}::uuid and t.audience=${key.physicalAudience} and t.tool=${conversion.rowKey}::members.creation_tool`
    case 'studioHeads':
      return sql`t.user_id=${key.userId}::uuid and t.audience=${key.physicalAudience} and t.item_id=${conversion.rowKey}`
    case 'pintaUnits':
      return sql`t.user_id=${key.userId}::uuid and t.audience=${key.physicalAudience} and t.op_id=${conversion.rowKey}::uuid`
  }
}

/** A linha canônica que ocuparia o mesmo lugar (chave primária ou única). */
function canonicalTwinPredicate(
  conversion: CreationHistoryRowConversion,
  identity: LearningStorageIdentity,
  row: Row,
): SQL {
  const owner = sql`c.subject_kind=${identity.kind} and c.subject_id=${subjectIdOf(identity)}::uuid`
  switch (conversion.source) {
    case 'creations':
      return sql`(c.id=${conversion.rowKey}::uuid or (${owner} and c.tool=${String(row.tool)}::members.creation_tool and c.item_id=${String(row.item_id)}))`
    case 'inventoryFloors':
      return sql`${owner} and c.tool=${conversion.rowKey}::members.creation_tool`
    case 'studioHeads':
      return sql`${owner} and c.item_id=${conversion.rowKey}`
    case 'studioObjects':
    case 'pintaObjects':
      return sql`(c.id=${conversion.rowKey}::uuid or c.object_key=${String(conversion.set.object_key)})`
    case 'pintaUnits':
      return sql`${owner} and c.op_id=${conversion.rowKey}::uuid`
  }
}

type Admission = Extract<CreationCutOperationRecord['command'], { action: 'import_admission' }>
type KeyEvaluation =
  | Exclude<CreationKeyImportState, { state: 'ready' | 'admitted' | 'committed' }>
  | {
      plan: CreationHistoryKeyImportPlan
      anchored: Extract<CreationCutItemView['snapshot']['classification'], { state: 'anchored' }>
      origin: CreationCutImportAdmission['domainOrigin']
    }
type Commit = Extract<CreationCutOperationRecord['command'], { action: 'import_commit' }>

/** Virada, lote V4 (escuro): admissão e commit por chave, pré-cópia e volta da pausa. */
export class DrizzleCreationHistoryImportRepository implements CreationHistoryImportRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  /** Uma fotografia só leitura: os donos V1 e os pulos, como a seleção do lote V3. */
  select(): Promise<CreationImportSelection> {
    return this.db.transaction(
      async (tx) => {
        await tx.execute(sql`set local time zone 'UTC'`)
        const [meta] = await tx.execute<Row>(sql`select current_database() as database,
          ${FINGERPRINT} as fingerprint, to_char(now() at time zone 'UTC',${UTC6}) as taken_at,
          (select mode from members.creation_source_controls where id='creations') as mode,
          (select operation_id::text from members.creation_source_controls where id='creations') as freeze,
          (select jsonb_build_object('id',c.id,'revision',c.revision,'state',c.state) from ${cuts} c
            join ${creationSourceControls} s on s.id='creations' and s.operation_id=c.freeze_operation_id
            where c.state<>'aborted' limit 1) as open_cut`)
        const rows = await tx.execute<Row>(creationAnchoringSelectionSql())
        // A régua da seleção do lote V3 e, para quem ela não pula, a mesma conferência da admissão
        // (`subjectFlagsSql`: a cerca da conta criadora e a linha canônica nativa também pulam).
        const subjects: CreationImportSelection['subjects'] = []
        for (const row of rows) {
          const id = String(row.subject_id)
          const subject: LearningSubject =
            row.kind === 'adult_account'
              ? { kind: 'adult_account', accountId: id }
              : { kind: 'learner_profile', profileId: id }
          let skip = skipOfFlags(row)
          if (!skip) {
            const [flags] = await tx.execute<Row>(subjectFlagsSql(subject))
            skip = skipOfFlags(flags)
          }
          subjects.push({ subject, skip })
        }
        const mode = meta?.mode
        const openCut = meta?.open_cut as { id: string; revision: number; state: string } | null
        return {
          database: String(meta?.database),
          databaseFingerprint: String(meta?.fingerprint),
          takenAt: String(meta?.taken_at),
          sourceMode: mode === 'legacy' || mode === 'frozen' || mode === 'canonical' ? mode : null,
          freezeOperationId: typeof meta?.freeze === 'string' ? meta.freeze : null,
          openCut: openCut ?? null,
          subjects,
        }
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  listCutItems(
    authority: CreationHistoryAuthorityInput,
    cutId: string,
    after: string | null,
    limit: number,
  ): Promise<CreationCutItemView[]> {
    const id = IdentityUuidSchema.parse(cutId),
      size = z.number().int().min(1).max(200).parse(limit)
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      false,
      async (tx, current) => {
        await current.beforeSql(tx)
        const rows = await tx
          .select(creationCutItemColumns())
          .from(cutItems)
          .where(
            and(
              eq(cutItems.cutId, id),
              eq(cutItems.isCurrent, true),
              after ? gt(cutItems.keyHash, after) : sql`true`,
            ),
          )
          .orderBy(cutItems.keyHash)
          .limit(size)
        const checked = rows.map(checkedCreationCutItem)
        if (!checked.length) return []
        await current.beforeSql(tx)
        const summaries = await tx.execute<{ plan: string; key: string; summary: unknown }>(
          sql`select plan_id::text as plan, key_hash as key, summary from ${creationHistoryItems}
            where (plan_id, key_hash) in (${sql.join(
              checked.map((item) => sql`(${item.planId}::uuid, ${item.snapshot.keyHash})`),
              sql`,`,
            )})`,
        )
        const byKey = new Map(
          Array.from(summaries).map((row) => [`${row.plan}\n${row.key}`, row.summary] as const),
        )
        // Lote V7a: a decisão da cabeça com outro hash do V1 (a chave mudou depois de uma volta).
        const decisionIds = [
          ...new Set<string>(
            checked.flatMap((item) =>
              item.snapshot.classification.decisionId
                ? [item.snapshot.classification.decisionId]
                : [],
            ),
          ),
        ]
        const decided = new Map<string, string>()
        if (decisionIds.length) {
          await current.beforeSql(tx)
          const rows = await tx.execute<{ id: string; source: string }>(
            sql`select id::text as id, source_hash as source from members.creation_history_decisions
              where id in (${sql.join(
                decisionIds.map((id) => sql`${id}::uuid`),
                sql`,`,
              )})`,
          )
          for (const row of rows) decided.set(row.id, row.source)
        }
        return checked.map((item) => {
          const classification = item.snapshot.classification,
            decision = classification.decisionId,
            decidedSource = decision === null ? undefined : decided.get(decision)
          const summary = CreationHistorySummarySchema.safeParse(
            byKey.get(`${item.planId}\n${item.snapshot.keyHash}`),
          )
          if (!summary.success || summary.data.sourceHash !== item.snapshot.sourceHash)
            throw new CreationCutConflictError()
          return {
            key: item.snapshot.key,
            keyHash: item.snapshot.keyHash,
            itemHash: item.hash,
            planId: item.planId,
            snapshot: item.snapshot,
            origins: [...summary.data.origins],
            originCount: summary.data.originCount,
            staleDecision:
              classification.state === 'needs_resolution' &&
              decidedSource !== undefined &&
              decidedSource !== item.snapshot.sourceHash,
          }
        })
      },
    )
  }

  /**
   * O retrato que um reconcile gravaria agora, só lendo: muda quando a decisão, o vínculo ou a
   * âncora apareceram depois da captura (ou um reconcile caiu no meio). Nunca grava nada.
   */
  recomputeCutItems(
    authority: CreationHistoryAuthorityInput,
    cutId: string,
    items: readonly CreationCutItemView[],
  ): Promise<{ keyHash: string; changed: boolean }[]> {
    IdentityUuidSchema.parse(cutId)
    if (!items.length) return Promise.resolve([])
    if (items.length > 200) throw new CreationCutConflictError()
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      false,
      async (tx, current) => {
        await current.beforeSql(tx)
        const summaries = await readCreationHistoryKeys(
          tx,
          items.map((item) => item.key),
        )
        const fresh = await readCreationCutSnapshots(tx, current, summaries)
        const byKey = new Map(fresh.map((snapshot) => [snapshot.keyHash, snapshot]))
        return items.map((item) => {
          const now = byKey.get(item.keyHash)
          return {
            keyHash: item.keyHash,
            changed:
              !now ||
              now.sourceHash !== item.snapshot.sourceHash ||
              now.summaryHash !== item.snapshot.summaryHash ||
              creationCutValueHash('classification', now.classification) !==
                creationCutValueHash('classification', item.snapshot.classification),
          }
        })
      },
    )
  }

  /** Com o legado vivo ou na pausa: só planeja os objetos imutáveis; nunca toca o V1. */
  planPrecopy(
    authority: CreationHistoryAuthorityInput,
    input: { operationId: string; subject: LearningSubject; apply: boolean },
  ): Promise<CreationPrecopyPlanResult> {
    const operationId = IdentityUuidSchema.parse(input.operationId),
      subject = input.subject,
      id = subjectIdOf(subject)
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      input.apply,
      async (tx, current, at) => {
        const before = () => current.beforeSql(tx)
        const result: CreationPrecopyPlanResult = {
          rows: 0,
          objects: 0,
          planned: 0,
          alreadyPlanned: 0,
          measured: 0,
          blocked: [],
        }
        const source = await readCreationSourceState(tx, current, 'snapshot')
        if (source.mode === 'canonical') throw new CreationHistoryConflictError()
        if (await subjectSkipOn(tx, subject, before)) {
          result.blocked.push('subject_skipped')
          return result
        }
        await before()
        const [generation] = await tx.execute<{ creator: string | null; birth: string }>(
          sql`select creator_account_snapshot_id::text as creator, to_char(auth_created_at at time zone 'UTC',${UTC6}) as birth
            from members.creation_subject_generations where subject_kind=${subject.kind} and subject_id=${id}::uuid`,
        )
        if (!generation?.creator) {
          result.blocked.push('subject_skipped')
          return result
        }
        const target: CreationHistoryImportTarget = {
          identity:
            subject.kind === 'adult_account'
              ? { kind: 'adult_account', accountId: id }
              : {
                  kind: 'learner_profile',
                  profileId: id,
                  creatorAccountSnapshotId: generation.creator,
                },
          generationCreatedAt: generation.birth,
        }
        await before()
        const rows = await tx.execute<{ row: Row }>(
          sql`select to_jsonb(t) as row from ${creations} t where t.user_id=${id}::uuid and t.audience=${audienceOf(subject.kind)} and t.storage_ref is not null`,
        )
        const entries: CreationHistoryImportObject[] = []
        for (const { row } of rows) {
          result.rows++
          try {
            entries.push(...creationRowImportObjects(target, row))
          } catch (error) {
            if (!(error instanceof CreationHistoryImportBlockedError)) throw error
            result.blocked.push(error.reason)
          }
        }
        result.objects = entries.length
        if (!entries.length) return result
        await before()
        const existing = await tx.execute<{ target: string; plan: string; state: string }>(
          sql`select target_storage_key as target, plan_hash as plan, state from ${creationHistoryPrecopies}
            where target_key_hash in (${sql.join(
              entries.map((entry) => sql`${sha256Hex(entry.targetKey)}`),
              sql`,`,
            )})`,
        )
        // Uma entrada por (destino, plano): uma chave reaproveitada ganha entrada nova, nunca
        // sobrescreve o recibo da antiga.
        const known = new Map(
          Array.from(existing).map((row) => [`${row.target}\n${row.plan}`, row.state]),
        )
        const fresh = entries.filter((entry) => {
          const state = known.get(`${entry.targetKey}\n${entry.planHash}`)
          if (state === undefined) return true
          result.alreadyPlanned++
          if (state === 'measured') result.measured++
          return false
        })
        if (!input.apply || !fresh.length) {
          result.planned = input.apply ? 0 : fresh.length
          return result
        }
        const plannedAt = creationHistoryAuditInstant(at)
        await before()
        const inserted = await tx
          .insert(creationHistoryPrecopies)
          .values(
            fresh.map((entry) => ({
              sourceKeyHash: sha256Hex(entry.sourceKey),
              targetKeyHash: sha256Hex(entry.targetKey),
              sourceStorageKey: entry.sourceKey,
              targetStorageKey: entry.targetKey,
              subjectKind: subject.kind,
              subjectId: id,
              creatorAccountSnapshotId: learningSubjectCoordinates(target.identity).accountId ?? id,
              tool: creationHistoryImportSourceTool(
                entry.sourceKey,
              ) as typeof creationHistoryPrecopies.$inferInsert.tool,
              role: entry.role,
              codec: entry.codec,
              planHash: entry.planHash,
              closureHash: entry.closureHash,
              operationId,
              plannedBy: current.audit.actorId,
              plannedAt,
              state: 'planned' as const,
            })),
          )
          .onConflictDoNothing()
          .returning({ target: creationHistoryPrecopies.targetStorageKey })
        result.planned = inserted.length
        current.assertCurrent()
        return result
      },
    )
  }

  /** O trabalhador do member-shell pega os objetos ainda sem recibo, em ordem estável. */
  async claimPrecopies(input: {
    after: string | null
    limit: number
  }): Promise<CreationPrecopyEntry[]> {
    const limit = z.number().int().min(1).max(100).parse(input.limit),
      after = input.after
        ? z
            .string()
            .regex(/^[0-9a-f]{64}:[0-9a-f]{64}:[0-9a-f]{64}$/)
            .parse(input.after)
        : null
    const [sourceAfter, targetAfter, planAfter] = after ? after.split(':') : ['', '', '']
    // Sujeito cercado ou apagado não ganha cópia nova: o apagamento retira as pastas dele.
    // Virada, lote V8: com a fonte em `canonical` nada é copiado (a pré-cópia já não planeja: a
    // importação acabou), para a limpeza dos órfãos (`canonical-precopy-orphans.repository.ts`)
    // nunca ver um destino retirado voltar ao R2. Em `legacy` e `frozen`, a mesma lista.
    const rows = await this.db.execute<{
      source_key_hash: string
      target_key_hash: string
      plan_hash: string
      source_storage_key: string
      target_storage_key: string
      tool: string
      role: 'main' | 'part'
      codec: string
    }>(sql`select p.source_key_hash,p.target_key_hash,p.plan_hash,p.source_storage_key,p.target_storage_key,
        p.tool::text as tool,p.role,p.codec
      from ${creationHistoryPrecopies} p where p.state='planned'
        and (p.source_key_hash,p.target_key_hash,p.plan_hash) > (${sourceAfter},${targetAfter},${planAfter})
        and not ${precopySubjectClosedSql()}
        and not exists(select 1 from members.creation_source_controls s
          where s.id='creations' and s.mode='canonical')
      order by p.source_key_hash,p.target_key_hash,p.plan_hash limit ${limit}`)
    return Array.from(rows).map((row) => ({
      sourceKeyHash: row.source_key_hash,
      targetKeyHash: row.target_key_hash,
      planHash: row.plan_hash,
      sourceKey: row.source_storage_key,
      targetKey: row.target_storage_key,
      tool: row.tool,
      role: row.role,
      codec: row.codec,
    }))
  }

  /** Só bytes idênticos viram recibo; repetir o mesmo recibo devolve `replayed`. */
  measurePrecopy(input: {
    sourceKeyHash: string
    targetKeyHash: string
    planHash: string
    measurement: CreationHistoryObjectMeasurement
  }): Promise<{ state: 'measured' | 'replayed' }> {
    const hash = z.string().regex(/^[0-9a-f]{64}$/)
    const sourceKeyHash = hash.parse(input.sourceKeyHash),
      targetKeyHash = hash.parse(input.targetKeyHash),
      planHash = hash.parse(input.planHash),
      measurement = CreationHistoryObjectMeasurementSchema.parse(input.measurement)
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .select()
        .from(creationHistoryPrecopies)
        .where(
          and(
            eq(creationHistoryPrecopies.sourceKeyHash, sourceKeyHash),
            eq(creationHistoryPrecopies.targetKeyHash, targetKeyHash),
            eq(creationHistoryPrecopies.planHash, planHash),
          ),
        )
        .for('update')
      const [closed] = row
        ? await tx.execute<{ closed: boolean }>(
            sql`select ${precopySubjectClosedSql()} as closed from ${creationHistoryPrecopies} p
              where p.source_key_hash=${sourceKeyHash} and p.target_key_hash=${targetKeyHash} and p.plan_hash=${planHash}`,
          )
        : []
      if (closed?.closed === true) throw new CreationHistoryImportBlockedError('subject_skipped')
      if (!row) throw new CreationHistoryConflictError()
      const entry = {
        sourceKey: row.sourceStorageKey,
        targetKey: row.targetStorageKey,
        codec: row.codec,
        planHash: row.planHash,
        closureHash: row.closureHash,
      }
      const at = this.clock()
      const receipt = creationHistoryReceiptFromMeasurement(
        entry,
        measurement,
        row.receipt?.measuredAt ?? at.toISOString(),
      )
      if (row.state === 'measured') {
        if (
          !row.receipt ||
          canonicalJson({ ...row.receipt, measuredAt: '' }) !==
            canonicalJson({ ...receipt, measuredAt: '' })
        )
          throw new CreationHistoryObjectMismatchError()
        return { state: 'replayed' as const }
      }
      await tx
        .update(creationHistoryPrecopies)
        .set({
          state: 'measured',
          receipt,
          receiptHash: creationHistoryReceiptHash(receipt),
          measuredAt: creationHistoryAuditInstant(at),
        })
        .where(
          and(
            eq(creationHistoryPrecopies.sourceKeyHash, sourceKeyHash),
            eq(creationHistoryPrecopies.targetKeyHash, targetKeyHash),
            eq(creationHistoryPrecopies.planHash, planHash),
            eq(creationHistoryPrecopies.state, 'planned'),
          ),
        )
      return { state: 'measured' as const }
    })
  }

  keyState(
    authority: CreationHistoryAuthorityInput,
    input: { cutId: string; keyHash: string },
  ): Promise<CreationKeyImportState> {
    const cutId = IdentityUuidSchema.parse(input.cutId),
      keyHash = z
        .string()
        .regex(/^[0-9a-f]{64}$/)
        .parse(input.keyHash)
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      false,
      async (tx, current) => {
        const cut = await readCreationCut(tx, current, cutId)
        const item = await readCurrentItem(tx, current, cut.id, keyHash)
        if (!item) throw new CreationCutConflictError()
        const recorded = await this.recordedImport(tx, current, cut.id, keyHash)
        if (recorded?.commit)
          return {
            state: 'committed',
            admissionId: recorded.admission.command.id,
            commitId: recorded.commit,
          }
        const evaluation = await this.evaluate(tx, current, authority, item.snapshot)
        if ('state' in evaluation) return evaluation
        if (recorded) {
          const receipts = await this.admissionReceipts(tx, current, recorded.admission.command.id)
          return {
            state: 'admitted',
            admissionId: recorded.admission.command.id,
            admissionHash: recorded.admissionHash,
            objectReceiptsRoot: creationHistoryReceiptsRoot(receipts),
            targetRecordHash: evaluation.plan.targetRecordHash,
            retirementPlanHash: CREATION_HISTORY_RETIREMENT_PLAN_HASH,
            objects: receipts.length,
          }
        }
        const missing = await this.missingPrecopies(tx, current, evaluation.plan.objects)
        if (missing) return { state: 'blocked', reason: missing }
        return {
          state: 'ready',
          admission: {
            cutId: cut.id,
            keyHash,
            itemHash: item.hash,
            sourceHash: item.snapshot.sourceHash,
            decisionId: evaluation.anchored.decisionId,
            decisionHash: evaluation.anchored.decisionHash,
            target: evaluation.anchored.target,
            domainOrigin: evaluation.origin,
            conversionPlanHash: evaluation.plan.conversionPlanHash,
            objectPlanHash: evaluation.plan.objectPlanHash,
          },
          targetRecordHash: evaluation.plan.targetRecordHash,
          objects: evaluation.plan.objects.length,
        }
      },
    )
  }

  admit(
    authority: CreationHistoryAuthorityInput,
    input: CreationCutImportAdmission,
  ): Promise<{ state: 'recorded' | 'replayed'; operation: CreationCutOperationRecord }> {
    const command = CreationCutImportAdmissionSchema.parse(input)
    const identity = command.target.identity
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      true,
      async (tx, current, at) => {
        const requestHash = creationCutRequestHash(current.audit.actorId, command)
        const replay = await this.replay(tx, current, command.id, requestHash)
        if (replay) return replay
        await lockSubject(tx, current, identity)
        const before = await this.lockedCut(tx, current, command.cutId, command.expectedRevision)
        await this.lockKey(tx, current, command.keyHash)
        const item = await readCurrentItem(tx, current, before.id, command.keyHash)
        if (!item || item.hash !== command.itemHash) throw new CreationCutConflictError()
        if (await this.recordedImport(tx, current, before.id, command.keyHash))
          throw new CreationCutConflictError()
        const evaluation = await this.evaluate(tx, current, authority, item.snapshot)
        if ('state' in evaluation)
          throw new CreationHistoryImportBlockedError(
            evaluation.state === 'skipped' ? 'subject_skipped' : evaluation.reason,
          )
        const { plan, anchored, origin } = evaluation
        const creator = learningSubjectCoordinates(identity).accountId
        if (!creator) throw new CreationHistoryImportBlockedError('subject_skipped')
        if (
          command.sourceHash !== item.snapshot.sourceHash ||
          command.decisionId !== anchored.decisionId ||
          command.decisionHash !== anchored.decisionHash ||
          canonicalJson(command.target) !== canonicalJson(anchored.target) ||
          canonicalJson(command.domainOrigin) !== canonicalJson(origin) ||
          command.conversionPlanHash !== plan.conversionPlanHash ||
          command.objectPlanHash !== plan.objectPlanHash
        )
          throw new CreationCutConflictError()
        const precopies = await readPrecopyReceipts(tx, plan.objects, () => current.beforeSql(tx))
        const receipts = plan.objects.map((entry) => {
          const precopy = precopies.get(`${entry.targetKey}\n${entry.planHash}`)
          if (!precopy) throw new CreationHistoryImportBlockedError('objects_pending')
          // O recibo medido tem de bater com os fatos da linha V1 (tamanho, hash do gzip).
          if (!creationHistoryReceiptMatchesRow(entry, precopy))
            throw new CreationHistoryImportBlockedError('object_mismatch')
          return { entry, receipt: admissionReceipt(entry, precopy) }
        })
        const view = this.nextView(
          before,
          at,
          creationCutImportChainHash(command, before.chainHash),
        )
        const operation = await this.record(tx, current, command, requestHash, before, view, {
          keyHash: command.keyHash,
          itemHash: command.itemHash,
          sourceHash: command.sourceHash,
          tool: item.snapshot.key.tool,
          scopeRef: item.snapshot.key.scopeRef,
          targetKind: identity.kind,
          targetId: subjectIdOf(identity),
          targetCreatorAccountSnapshotId: creator,
          targetAuthCreatedAt: command.target.generationCreatedAt,
          targetGenerationHash: command.target.generationHash,
          targetDomain: 'creations',
          targetDomainReceiptRef: command.domainOrigin.receiptRef,
          targetDomainOriginHash: command.domainOrigin.originHash,
        })
        if (receipts.length) {
          await current.beforeSql(tx)
          await tx.insert(importObjects).values(
            receipts.map(({ entry, receipt }) => ({
              admissionId: command.id,
              admissionKind: 'import_admission' as const,
              cutId: before.id,
              keyHash: command.keyHash,
              itemHash: command.itemHash,
              tool: item.snapshot.key.tool,
              scopeRef: item.snapshot.key.scopeRef,
              targetKind: identity.kind,
              targetId: subjectIdOf(identity),
              targetCreatorAccountSnapshotId: creator,
              targetAuthCreatedAt: command.target.generationCreatedAt,
              admissionHash: creationCutOperationRecordHash(operation),
              sourceKeyHash: receipt.sourceKeyHash,
              targetKeyHash: receipt.targetKeyHash,
              sourceStorageKey: entry.sourceKey,
              targetStorageKey: entry.targetKey,
              role: entry.role,
              state: 'measured' as const,
              receipt,
              receiptHash: creationHistoryReceiptHash(receipt),
            })),
          )
        }
        current.assertCurrent()
        return { state: 'recorded' as const, operation }
      },
      [learningSubjectCoordinates(identity).accountId ?? subjectIdOf(identity)],
    )
  }

  commit(
    authority: CreationHistoryAuthorityInput,
    input: Commit,
  ): Promise<{ state: 'recorded' | 'replayed'; operation: CreationCutOperationRecord }> {
    const command = CreationCutImportCommitSchema.parse(input)
    return this.withAdmissionSubject(command.admissionId, (creator) =>
      withCreationHistoryAuthority(
        this.db,
        authority,
        this.clock,
        true,
        async (tx, current, at) => {
          const requestHash = creationCutRequestHash(current.audit.actorId, command)
          const replay = await this.replay(tx, current, command.id, requestHash)
          if (replay) return replay
          const admission = await readCreationCutOperation(tx, current, command.admissionId)
          const admitted = admission?.command
          if (
            !admission ||
            admitted?.action !== 'import_admission' ||
            admitted.cutId !== command.cutId
          )
            throw new CreationCutConflictError()
          if (creationCutOperationRecordHash(admission) !== command.admissionHash)
            throw new CreationCutConflictError()
          const identity = admitted.target.identity
          await lockSubject(tx, current, identity)
          const before = await this.lockedCut(tx, current, command.cutId, command.expectedRevision)
          await this.lockKey(tx, current, admitted.keyHash)
          const recorded = await this.recordedImport(tx, current, before.id, admitted.keyHash)
          if (!recorded || recorded.admission.command.id !== admitted.id || recorded.commit)
            throw new CreationCutConflictError()
          const item = await readCurrentItem(tx, current, before.id, admitted.keyHash)
          if (!item || item.hash !== admitted.itemHash) throw new CreationCutConflictError()
          const evaluation = await this.evaluate(tx, current, authority, item.snapshot)
          if ('state' in evaluation)
            throw new CreationHistoryImportBlockedError(
              evaluation.state === 'skipped' ? 'subject_skipped' : evaluation.reason,
            )
          const { plan } = evaluation
          if (
            plan.conversionPlanHash !== admitted.conversionPlanHash ||
            plan.objectPlanHash !== admitted.objectPlanHash ||
            plan.targetRecordHash !== command.targetRecordHash ||
            command.retirementPlanHash !== CREATION_HISTORY_RETIREMENT_PLAN_HASH
          )
            throw new CreationCutConflictError()
          const receipts = await this.admissionReceipts(tx, current, admitted.id)
          if (
            receipts.length !== plan.objects.length ||
            creationHistoryReceiptsRoot(receipts) !== command.objectReceiptsRoot ||
            plan.objects.some(
              (entry) =>
                !receipts.some(
                  (receipt) =>
                    receipt.targetKeyHash === sha256Hex(entry.targetKey) &&
                    receipt.sourceKeyHash === sha256Hex(entry.sourceKey) &&
                    receipt.codec === entry.codec &&
                    receipt.conversionPlanHash === entry.planHash &&
                    receipt.closureHash === entry.closureHash &&
                    creationHistoryReceiptMatchesRow(entry, receipt) &&
                    receipt.sourceGzipSha256 === receipt.targetGzipSha256 &&
                    receipt.sourceJsonSha256 === receipt.targetJsonSha256 &&
                    receipt.sourceBytes === receipt.targetBytes,
                ),
            )
          )
            throw new CreationCutConflictError()
          // The canonical twins are checked BEFORE any write; adoption never rewrites a row.
          const rows = await readKeyRows(tx, item.snapshot.key, () => current.beforeSql(tx))
          const byKey = new Map(
            rows.map((row) => [`${row.source}\n${rowKeyOf(row)}`, row.row] as const),
          )
          const decisions: { conversion: CreationHistoryRowConversion; adopt: string | null }[] = []
          for (const conversion of plan.rows) {
            const source = byKey.get(`${conversion.source}\n${conversion.rowKey}`)
            if (!source) throw new CreationHistoryImportBlockedError('source_changed')
            decisions.push({
              conversion,
              adopt: await this.adoption(tx, current, conversion, identity, source),
            })
          }
          const view = this.nextView(
            before,
            at,
            creationCutImportChainHash(command, before.chainHash),
          )
          const operation = await this.record(tx, current, command, requestHash, before, view, {
            admissionId: admitted.id,
            admissionKind: 'import_admission',
            admissionHash: command.admissionHash,
          })
          const createdAt = creationHistoryAuditInstant(at)
          const ledger: (typeof creationHistoryImportRows.$inferInsert)[] = []
          for (const { conversion, adopt } of decisions) {
            const source = byKey.get(`${conversion.source}\n${conversion.rowKey}`) ?? {}
            const targetDigest =
              adopt ??
              (await this.insertCanonical(
                tx,
                current,
                conversion,
                item.snapshot.key,
                identity,
                admitted.id,
                source,
              ))
            ledger.push({
              commitId: command.id,
              commitKind: 'import_commit',
              admissionId: admitted.id,
              admissionKind: 'import_admission',
              cutId: before.id,
              targetTable: conversion.table,
              rowKey: conversion.rowKey,
              sourceDigest: conversion.sourceDigest,
              targetDigest,
              disposition: adopt ? 'adopted' : 'imported',
              inFlight: conversion.inFlight,
              rewrites: conversion.rewrites,
              converterVersion: CREATION_HISTORY_IMPORT_CONVERTER,
              digestVersion: CREATION_HISTORY_ROW_DIGEST_VERSION,
              createdAt,
            })
          }
          await this.resetWriterMarkers(tx, current)
          if (ledger.length) {
            await current.beforeSql(tx)
            await tx.insert(creationHistoryImportRows).values(ledger)
          }
          // O rascunho da aula: os objetos entram na fila da aula na mesma transação, para o
          // caminho canônico retirar a revisão anterior depois da ativação.
          for (const { conversion } of decisions) {
            if (conversion.source !== 'creations') continue
            const source = byKey.get(`${conversion.source}\n${conversion.rowKey}`) ?? {}
            const lesson = lessonCreationImportObjects(plan.target, source)
            if (lesson.length)
              await this.registerLessonObjects(tx, current, {
                identity,
                generationCreatedAt: plan.target.generationCreatedAt,
                rowId: conversion.rowKey,
                tool: String(source.tool),
                blockId: String(source.item_id),
                objects: lesson,
                receipts,
                at,
              })
          }
          current.assertCurrent()
          return { state: 'recorded' as const, operation }
        },
        [creator],
      ),
    )
  }

  status(authority: CreationHistoryAuthorityInput, cutId: string): Promise<CreationImportStatus> {
    const id = IdentityUuidSchema.parse(cutId)
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      false,
      async (tx, current) => {
        const cut = await readCreationCut(tx, current, id)
        await current.beforeSql(tx)
        const [counts] = await tx.execute<Row>(sql`select
        (select count(*)::int from ${cutItems} i where i.cut_id=${id}::uuid and i.is_current and i.classification='anchored') as anchored,
        (select coalesce(jsonb_object_agg(reason,n),'{}'::jsonb) from (select resolution_reason as reason,count(*)::int as n from ${cutItems} i
          where i.cut_id=${id}::uuid and i.is_current and i.classification='needs_resolution' group by 1) r) as pending,
        (select count(*)::int from ${operations} o where o.cut_id=${id}::uuid and o.kind='import_admission') as admissions,
        (select count(*)::int from ${operations} o where o.cut_id=${id}::uuid and o.kind='import_commit') as commits,
        (select count(*) filter (where state='measured')::int from ${importObjects} where cut_id=${id}::uuid) as measured,
        (select count(*) filter (where state='planned')::int from ${importObjects} where cut_id=${id}::uuid) as planned,
        (select coalesce(jsonb_object_agg(target_table,n),'{}'::jsonb) from (select target_table,count(*)::int as n from ${creationHistoryImportRows}
          where cut_id=${id}::uuid and disposition='imported' group by 1) r) as imported,
        (select count(*)::int from ${creationHistoryImportRows} where cut_id=${id}::uuid and disposition='adopted') as adopted,
        (select count(*)::int from ${creationHistoryImportRows} where cut_id=${id}::uuid and in_flight is not null) as in_flight,
        (select count(*) filter (where state='planned')::int from ${creationHistoryPrecopies}) as precopy_planned,
        (select count(*) filter (where state='measured')::int from ${creationHistoryPrecopies}) as precopy_measured`)
        return {
          cut: {
            id: cut.id,
            state: cut.state,
            revision: cut.revision,
            itemCount: cut.itemCount,
            unresolvedCount: cut.unresolvedCount,
          },
          items: {
            anchored: Number(counts?.anchored ?? 0),
            needsResolution: (counts?.pending ?? {}) as Record<string, number>,
          },
          admissions: Number(counts?.admissions ?? 0),
          commits: Number(counts?.commits ?? 0),
          objects: {
            measured: Number(counts?.measured ?? 0),
            planned: Number(counts?.planned ?? 0),
          },
          importedRows: (counts?.imported ?? {}) as Record<string, number>,
          adoptedRows: Number(counts?.adopted ?? 0),
          inFlightDropped: Number(counts?.in_flight ?? 0),
          precopies: {
            planned: Number(counts?.precopy_planned ?? 0),
            measured: Number(counts?.precopy_measured ?? 0),
          },
        }
      },
    )
  }

  /** Antes da ativação: volta ao legado só com todo corte do freeze abortado. */
  unfreeze(
    authority: CreationHistoryAuthorityInput,
    input: CreationSourceUnfreeze,
  ): Promise<{
    state: 'recorded' | 'replayed'
    abortedCuts: number
    purged: Record<string, number>
    forced: boolean
  }> {
    const command = CreationSourceUnfreezeSchema.parse(input)
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      true,
      async (tx, current, at) => {
        const requestHash = creationCutValueHash('source_unfreeze_request', {
          actorId: current.audit.actorId,
          command,
        })
        await current.beforeSql(tx)
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation-source-operation:${command.id}`},0))`,
        )
        await current.beforeSql(tx)
        const [previous] = await tx
          .select()
          .from(creationSourceUnfreezes)
          .where(eq(creationSourceUnfreezes.id, command.id))
        if (previous) {
          if (
            previous.actorId !== current.audit.actorId ||
            previous.requestHash !== requestHash ||
            creationSourceUnfreezeRecordHash(previous.record) !== previous.recordHash
          )
            throw new CreationHistoryConflictError()
          return {
            state: 'replayed' as const,
            abortedCuts: previous.record.abortedCuts.length,
            purged: previous.record.purged,
            forced: Boolean(previous.record.forced),
          }
        }
        await lockCreationSource(tx, current, 'exclusive')
        const source = await readCreationSourceState(tx, current, 'update')
        if (source.mode !== 'frozen' || source.operationId !== command.freezeOperationId)
          throw new CreationSourceUnfreezeRefusedError(
            'A fonte não está pausada por este freeze. Nada foi feito.',
          )
        const open = await this.freezeCuts(tx, current, command.freezeOperationId)
        if (open.some((cut) => cut.state !== 'aborted'))
          throw new CreationSourceUnfreezeRefusedError(
            'Há um corte deste freeze que não foi abortado. Aborte o corte antes de voltar ao legado.',
          )
        // O canônico volta ao estado de antes da importação: as linhas que os cortes abortados
        // deste freeze gravaram (pela admissão). Uma linha que mudou depois da importação recusa,
        // salvo a volta forçada pelo operador, com o mesmo conjunto mudado da prévia.
        const inventory = await this.purgeInventory(tx, current, command.freezeOperationId)
        const changedCount = Object.values(inventory.changed).reduce((sum, n) => sum + n, 0)
        if (command.force) {
          if (command.force.changedHash !== inventory.changedHash)
            throw new CreationSourceUnfreezeRefusedError(
              'As linhas mudadas não são as da prévia. Faça a prévia de novo. Nada foi feito.',
            )
        } else if (changedCount)
          throw new CreationSourceUnfreezeRefusedError(
            `Uma linha importada mudou depois da importação (${describeCounts(inventory.changed)}): voltar ao legado perderia esse trabalho. Nada foi feito.`,
          )
        const record: CreationSourceUnfreezeRecord = {
          version: 'creation-source-unfreeze-v1',
          command,
          actorId: current.audit.actorId,
          actorSessionId: current.audit.actorSessionId,
          abortedCuts: open.map((cut) => cut.id).sort(),
          purged: inventory.purged,
          purgedHash: creationCutValueHash('unfreeze_purge', inventory.fingerprints),
          forced:
            command.force && inventory.changedHash
              ? { changed: inventory.changed, changedHash: inventory.changedHash }
              : null,
          createdAt: creationHistoryAuditInstant(at),
        }
        await current.beforeSql(tx)
        await tx.insert(creationSourceUnfreezes).values({
          id: command.id,
          freezeOperationId: command.freezeOperationId,
          freezeMode: 'frozen',
          freezeVersion: 1,
          actorId: current.audit.actorId,
          actorSessionId: current.audit.actorSessionId,
          requestHash,
          record,
          recordHash: creationSourceUnfreezeRecordHash(record),
          createdAt: record.createdAt,
        })
        // As cercas da 0220/0290 reconhecem o gravador verificado no DELETE das criações; a cabeça
        // selada e a geração da paleta aceitam o DELETE só com a volta gravada nesta transação (0306).
        // Só o canônico: o V1 nunca é tocado.
        await current.beforeSql(tx)
        await tx.execute(sql`select set_config('members.studio_sealed_writer','studio-sealed-v1',true),
          set_config('members.pinta_palette_writer','palette-cas-v1',true),
          set_config('members.pinta_graph_writer','unit-v1',true)`)
        const admissions = freezeAdmissionsSql(command.freezeOperationId)
        if (inventory.purged.learning_lesson_creation_objects) {
          await current.beforeSql(tx)
          const removed = await tx.execute<{ key: string }>(
            sql`delete from members.learning_lesson_creation_objects
              where provenance='history_import' and import_admission_id in ${admissions}
              returning object_key as key`,
          )
          if (removed.length !== inventory.purged.learning_lesson_creation_objects)
            throw new CreationHistoryConflictError()
        }
        for (const table of PURGE_ORDER) {
          if (!inventory.purged[table]) continue
          await current.beforeSql(tx)
          const removed = await tx.execute<{ key: string }>(
            sql`delete from members.${sql.identifier(table)} c
              where c.provenance='history_import' and c.import_admission_id in ${admissions}
              returning ${purgeRowKey(table)} as key`,
          )
          if (removed.length !== inventory.purged[table]) throw new CreationHistoryConflictError()
        }
        await this.resetWriterMarkers(tx, current)
        await current.beforeSql(tx)
        await tx
          .update(creationSourceControls)
          .set({ mode: 'legacy', version: 0, operationId: null })
          .where(eq(creationSourceControls.id, 'creations'))
        current.assertCurrent()
        return {
          state: 'recorded' as const,
          abortedCuts: open.length,
          purged: inventory.purged,
          forced: record.forced !== null,
        }
      },
    )
  }

  /** A prévia da volta, só lendo: o que ela apagaria e o que mudou depois da importação. */
  unfreezePreview(
    authority: CreationHistoryAuthorityInput,
    freezeOperationId: string,
  ): Promise<CreationSourceUnfreezePreview> {
    const freeze = IdentityUuidSchema.parse(freezeOperationId)
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      false,
      async (tx, current) => {
        const cutsOfFreeze = await this.freezeCuts(tx, current, freeze)
        const inventory = await this.purgeInventory(tx, current, freeze)
        return {
          freezeOperationId: freeze,
          openCuts: cutsOfFreeze.filter((cut) => cut.state !== 'aborted').length,
          abortedCuts: cutsOfFreeze.filter((cut) => cut.state === 'aborted').length,
          purge: inventory.purged,
          changed: inventory.changed,
          changedRows: inventory.changedRows,
          changedHash: inventory.changedHash,
        }
      },
    )
  }

  private async freezeCuts(tx: Tx, current: CreationHistoryContext, freezeOperationId: string) {
    await current.beforeSql(tx)
    return tx
      .select({ id: cuts.id, state: cuts.state })
      .from(cuts)
      .where(eq(cuts.freezeOperationId, freezeOperationId))
  }

  /**
   * As linhas importadas pelos cortes abortados do freeze, tabela a tabela. Cada linha confere
   * com o livro pela projeção fixa da versão dela (uma coluna acrescentada depois não conta como
   * mudança). A chave da linha mudada sai só como hash, com o sujeito.
   */
  private async purgeInventory(tx: Tx, current: CreationHistoryContext, freezeOperationId: string) {
    const admissions = freezeAdmissionsSql(freezeOperationId)
    const purged: Record<string, number> = {},
      changed: Record<string, number> = {},
      fingerprints: string[] = [],
      changedFingerprints: string[] = [],
      changedRows: { table: string; keySha256: string }[] = []
    for (const table of PURGE_ORDER) {
      await current.beforeSql(tx)
      const rows = await tx.execute<{
        key: string
        subject: string
        kept: boolean
        digest: string
      }>(
        sql`select ${purgeRowKey(table)} as key, c.subject_kind||':'||c.subject_id::text as subject,
          ${creationHistoryRowDigest('c', table)} as digest, ${ledgerKeepsRow(table)} as kept
          from members.${sql.identifier(table)} c
          where c.provenance='history_import' and c.import_admission_id in ${admissions}`,
      )
      for (const row of rows) {
        const id = `${table}:${row.subject}:${row.key}`
        fingerprints.push(`${id}:${row.digest}`)
        if (row.kept) continue
        changed[table] = (changed[table] ?? 0) + 1
        changedFingerprints.push(`${id}:${row.digest}`)
        changedRows.push({ table, keySha256: sha256Hex(id) })
      }
      if (rows.length) purged[table] = rows.length
    }
    // A fila da aula: os objetos que a importação registrou saem junto (sem conferência de hash:
    // é metadado da fila, que só um gravador nativo mexe, e ele está parado na pausa).
    await current.beforeSql(tx)
    const queued = await tx.execute<{ key: string; subject: string }>(
      sql`select object_key as key, subject_kind||':'||subject_id::text as subject
        from members.learning_lesson_creation_objects
        where provenance='history_import' and import_admission_id in ${admissions}`,
    )
    for (const row of queued)
      fingerprints.push(`learning_lesson_creation_objects:${row.subject}:${row.key}`)
    if (queued.length) purged.learning_lesson_creation_objects = queued.length
    fingerprints.sort()
    changedFingerprints.sort()
    changedRows.sort((a, b) =>
      a.table === b.table ? a.keySha256.localeCompare(b.keySha256) : a.table.localeCompare(b.table),
    )
    return {
      purged,
      fingerprints,
      changed,
      changedRows,
      changedHash: changedFingerprints.length
        ? creationCutValueHash('unfreeze_changed', changedFingerprints)
        : null,
    }
  }

  /** A prova SQL de nenhuma escrita nativa (a desativação da V7 exige zero nas duas contagens). */
  nativeWriteProof(authority: CreationHistoryAuthorityInput): Promise<CreationNativeWriteProof> {
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      false,
      async (tx, current) => {
        const tables = Object.values(CREATION_HISTORY_CANONICAL_TABLES)
        await current.beforeSql(tx)
        const native = sql.join(
          tables.map(
            (table) =>
              sql`(select count(*) from members.${sql.identifier(table)} c where c.provenance in ('native_intent','profile_merge') and c.creator_account_snapshot_id is not null)`,
          ),
          sql`+`,
        )
        const imported = sql.join(
          tables.map(
            (table) =>
              sql`(select count(*) from members.${sql.identifier(table)} c where c.provenance='history_import')`,
          ),
          sql`+`,
        )
        const changed = sql.join(
          tables.map(
            (
              table,
            ) => sql`(select count(*) from members.${sql.identifier(table)} c where c.provenance='history_import'
            and not ${ledgerKeepsRow(table)})`,
          ),
          sql`+`,
        )
        // Uma linha do livro (de corte não abortado) sem a linha canônica: um trabalhador a apagou.
        // O sujeito apagado ou cercado (a exclusão legítima levou a cópia) conta à parte.
        const gone = (closed: boolean) =>
          sql.join(
            tables.map(
              (table) => sql`(select count(*) from ${creationHistoryImportRows} r
                join ${cuts} k on k.id=r.cut_id and k.state<>'aborted'
                join ${operations} o on o.id=r.admission_id
                where r.target_table=${table} and not exists(select 1 from members.${sql.identifier(table)} c
                  where ${purgeRowKey(table)}=r.row_key and c.subject_kind=o.target_kind and c.subject_id=o.target_id)
                  and ${closed ? sql`` : sql`not `}${subjectClosedSql(sql.raw('o.target_kind'), sql.raw('o.target_id'), sql.raw('o.target_creator_account_snapshot_id'))})`,
            ),
            sql`+`,
          )
        const [row] = await tx.execute<Row>(
          sql`select (${native})::int as native,(${imported})::int as imported,(${changed})::int as changed,
            (${gone(false)})::int as missing,(${gone(true)})::int as erased`,
        )
        const familyAdultNativeRows = Number(row?.native ?? 0),
          importedRowsChanged = Number(row?.changed ?? 0),
          importedRowsMissing = Number(row?.missing ?? 0)
        return {
          familyAdultNativeRows,
          importedRowsChanged,
          importedRows: Number(row?.imported ?? 0),
          importedRowsMissing,
          erasedDuringFreeze: Number(row?.erased ?? 0),
          zeroNativeWrites:
            familyAdultNativeRows === 0 && importedRowsChanged === 0 && importedRowsMissing === 0,
        }
      },
    )
  }

  // ---- in-transaction helpers -------------------------------------------------------------

  private async replay(tx: Tx, current: CreationHistoryContext, id: string, requestHash: string) {
    await current.beforeSql(tx)
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`creation-source-cut-operation:${id}`},0))`,
    )
    const previous = await readCreationCutOperation(tx, current, id)
    if (!previous) return null
    if (previous.actorId !== current.audit.actorId || previous.requestHash !== requestHash)
      throw new CreationCutConflictError()
    return { state: 'replayed' as const, operation: previous }
  }

  /** Conta → perfil → cota já tomadas; agora a fonte compartilhada e o cabeçalho do corte. */
  private async lockedCut(
    tx: Tx,
    current: CreationHistoryContext,
    cutId: string,
    expectedRevision: number,
  ): Promise<CreationCutView> {
    await lockCreationSource(tx, current, 'shared')
    const source = await readCreationSourceState(tx, current, 'share')
    const before = await readCreationCut(tx, current, cutId, true)
    if (
      before.revision !== expectedRevision ||
      before.state !== 'captured' ||
      source.mode !== 'frozen' ||
      source.version !== before.freeze.version ||
      source.operationId !== before.freeze.operationId
    )
      throw new CreationCutConflictError()
    return before
  }

  private async lockKey(tx: Tx, current: CreationHistoryContext, keyHash: string) {
    await current.beforeSql(tx)
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`creation-history-key:${keyHash}`},0))`,
    )
  }

  private nextView(before: CreationCutView, at: Date, chainHash: string): CreationCutView {
    return CreationCutViewSchema.parse({
      ...before,
      revision: before.revision + 1,
      updatedAt: creationHistoryAuditInstant(at),
      chainHash,
    })
  }

  private async record(
    tx: Tx,
    current: CreationHistoryContext,
    command: Admission | Commit,
    requestHash: string,
    before: CreationCutView,
    view: CreationCutView,
    columns: Partial<typeof operations.$inferInsert>,
  ) {
    await current.beforeSql(tx)
    const changed = await tx
      .update(cuts)
      .set(creationCutHeaderValues(view))
      .where(and(eq(cuts.id, before.id), eq(cuts.revision, before.revision)))
      .returning({ id: cuts.id })
    if (changed.length !== 1) throw new CreationCutConflictError()
    const operation = CreationCutOperationRecordSchema.parse({
      version: 'creation-source-cut-operation-v1',
      actorId: current.audit.actorId,
      command,
      requestHash,
      beforeView: before,
      result: { view, items: [] },
      createdAt: view.updatedAt,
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
      createdAt: view.updatedAt,
      ...columns,
    })
    return operation
  }

  /** A admissão (e o commit, se houver) desta chave neste corte. */
  private async recordedImport(
    tx: Tx,
    current: CreationHistoryContext,
    cutId: string,
    keyHash: string,
  ) {
    await current.beforeSql(tx)
    const [row] = await tx
      .select({ id: operations.id, recordHash: operations.recordHash })
      .from(operations)
      .where(
        and(
          eq(operations.cutId, cutId),
          eq(operations.kind, 'import_admission'),
          eq(operations.keyHash, keyHash),
        ),
      )
      .limit(1)
    if (!row) return null
    const admission = await readCreationCutOperation(tx, current, row.id)
    if (admission?.command.action !== 'import_admission') throw new CreationCutConflictError()
    await current.beforeSql(tx)
    const [commit] = await tx
      .select({ id: operations.id })
      .from(operations)
      .where(and(eq(operations.kind, 'import_commit'), eq(operations.admissionId, row.id)))
      .limit(1)
    return {
      admission: admission as CreationCutOperationRecord & { command: Admission },
      admissionHash: row.recordHash,
      commit: commit?.id ?? null,
    }
  }

  private async admissionReceipts(tx: Tx, current: CreationHistoryContext, admissionId: string) {
    await current.beforeSql(tx)
    const rows = await tx
      .select({
        state: importObjects.state,
        receipt: importObjects.receipt,
        receiptHash: importObjects.receiptHash,
      })
      .from(importObjects)
      .where(eq(importObjects.admissionId, admissionId))
    return rows.map((row) => {
      const parsed = CreationCutObjectReceiptSchema.safeParse(row.receipt)
      if (
        row.state !== 'measured' ||
        !parsed.success ||
        row.receiptHash !== creationHistoryReceiptHash(parsed.data)
      )
        throw new CreationHistoryImportBlockedError('objects_pending')
      return parsed.data
    })
  }

  private async missingPrecopies(
    tx: Tx,
    current: CreationHistoryContext,
    objects: readonly CreationHistoryImportObject[],
  ) {
    const receipts = await readPrecopyReceipts(tx, objects, () => current.beforeSql(tx))
    let pending: 'objects_pending' | 'object_mismatch' | null = null
    for (const entry of objects) {
      const receipt = receipts.get(`${entry.targetKey}\n${entry.planHash}`)
      if (!receipt) pending = 'objects_pending'
      else if (!creationHistoryReceiptMatchesRow(entry, receipt)) return 'object_mismatch'
    }
    return pending
  }

  /**
   * Tudo o que a admissão e o commit recalculam sob a autoridade atual: o item ancorado, o sujeito
   * não pulado, os fatos do Auth iguais, a origem `creations`, o V1 igual à captura e o plano.
   */
  private async evaluate(
    tx: Tx,
    current: CreationHistoryContext,
    authority: CreationHistoryAuthorityInput,
    snapshot: CreationCutItemView['snapshot'],
  ): Promise<KeyEvaluation> {
    const classification = snapshot.classification
    const before = () => current.beforeSql(tx)
    if (classification.state !== 'anchored') {
      // Só para o relatório: o dono V1 pela régua da seleção do lote V3 (`adult` é a conta).
      const owner: LearningSubject =
        snapshot.key.physicalAudience === 'adult'
          ? { kind: 'adult_account', accountId: snapshot.key.userId }
          : { kind: 'learner_profile', profileId: snapshot.key.userId }
      const skipped = await subjectSkipOn(tx, owner, before)
      return skipped
        ? { state: 'skipped', reason: skipped }
        : { state: 'blocked', reason: 'item_not_anchored' }
    }
    const identity = classification.target.identity
    const subject: LearningSubject =
      identity.kind === 'adult_account'
        ? { kind: 'adult_account', accountId: identity.accountId }
        : { kind: 'learner_profile', profileId: identity.profileId }
    const skip = await subjectSkipOn(tx, subject, before)
    if (skip) return { state: 'skipped', reason: skip }
    const ids = authority.expectedRequest.ids
    const facts = authority.inspection.records.find((record) => record.id === subjectIdOf(identity))
    if (!ids.includes(subjectIdOf(identity)) || !factsQualify(identity, facts))
      return { state: 'blocked', reason: 'identity_changed' }
    const origin = await readSubjectDomainOriginByKeyOn(
      tx,
      {
        identity,
        authCreatedAtUTC6: classification.target.generationCreatedAt,
        domain: 'creations',
      },
      { before, after: () => current.assertCurrent() },
    )
    if (!origin) return { state: 'skipped', reason: 'not_anchored' }
    await before()
    const [summary] = await readCreationHistoryKeys(tx, [snapshot.key])
    if (!summary || summary.sourceHash !== snapshot.sourceHash)
      return { state: 'blocked', reason: 'source_changed' }
    const rows = await readKeyRows(tx, snapshot.key, before)
    try {
      const plan = planCreationHistoryKeyImport({
        key: snapshot.key,
        target: { identity, generationCreatedAt: classification.target.generationCreatedAt },
        rows,
      })
      return { plan, anchored: classification, origin }
    } catch (error) {
      if (error instanceof CreationHistoryImportBlockedError)
        return { state: 'blocked', reason: error.reason as CreationHistoryImportBlock }
      throw error
    }
  }

  /**
   * Uma linha canônica no mesmo lugar só é adotada quando veio de uma importação de um corte
   * abortado, está igual ao livro e o V1 dela não mudou. Nativa ou diferente bloqueia a chave.
   */
  private async adoption(
    tx: Tx,
    current: CreationHistoryContext,
    conversion: CreationHistoryRowConversion,
    identity: LearningStorageIdentity,
    source: Row,
  ): Promise<string | null> {
    await current.beforeSql(tx)
    const twins = await tx.execute<{
      provenance: string
      admission: string | null
      digest: string
      adoptable: boolean
    }>(sql`select c.provenance, c.import_admission_id::text as admission, ${creationHistoryRowDigest('c', conversion.table)} as digest,
      exists(select 1 from ${creationHistoryImportRows} r join ${cuts} k on k.id=r.cut_id and k.state='aborted'
        where r.admission_id=c.import_admission_id and r.target_table=${conversion.table} and r.row_key=${conversion.rowKey}
          and r.digest_version=${CREATION_HISTORY_ROW_DIGEST_VERSION}
          and r.target_digest=${creationHistoryRowDigest('c', conversion.table)} and r.source_digest=${conversion.sourceDigest}) as adoptable
      from members.${sql.identifier(conversion.table)} c where ${canonicalTwinPredicate(conversion, identity, source)}`)
    if (!twins.length) return null
    const [twin, extra] = twins
    if (!twin || extra) throw new CreationHistoryImportBlockedError('canonical_conflict')
    if (twin.provenance !== 'history_import')
      throw new CreationHistoryImportBlockedError('canonical_conflict')
    if (!twin.adoptable) throw new CreationHistoryImportBlockedError('stale_previous_import')
    return twin.digest
  }

  /** INSERT ... SELECT da própria linha V1 (datas exatas), com as trocas do plano e o hash conferido. */
  private async insertCanonical(
    tx: Tx,
    current: CreationHistoryContext,
    conversion: CreationHistoryRowConversion,
    key: CreationHistoryKey,
    identity: LearningStorageIdentity,
    admissionId: string,
    source: Row,
  ): Promise<string> {
    const v1 = V1_TABLES[conversion.source]
    const columns = getTableConfig(v1).columns
    const target = columns.map((column) =>
      sql.identifier(
        column.name === 'user_id'
          ? 'subject_id'
          : column.name === 'account_id'
            ? 'creator_account_snapshot_id'
            : column.name,
      ),
    )
    const values = columns.map((column) =>
      Object.hasOwn(conversion.set, column.name)
        ? castValue(column, conversion.set[column.name])
        : sql`t.${sql.identifier(column.name)}`,
    )
    await setWriterMarkers(tx, conversion, source, () => current.beforeSql(tx))
    await current.beforeSql(tx)
    const [inserted] = await tx.execute<{
      digest: string
    }>(sql`insert into members.${sql.identifier(conversion.table)} as c
      (${sql.join(target, sql`,`)},subject_kind,provenance,import_admission_id)
      select ${sql.join(values, sql`,`)},${identity.kind}::text,'history_import',${admissionId}::uuid
      from members.${sql.identifier(CREATION_HISTORY_V1_TABLES[conversion.source])} t
      where ${rowPredicate(conversion, key)} and ${creationHistoryRowDigest('t', CREATION_HISTORY_V1_TABLES[conversion.source])}=${conversion.sourceDigest}
      returning ${creationHistoryRowDigest('c', conversion.table)} as digest`)
    if (!inserted) throw new CreationHistoryImportBlockedError('source_changed')
    return inserted.digest
  }

  /**
   * Registra os objetos de um rascunho da aula importado na fila da aula
   * (`learning_lesson_creation_objects`): `history_import`, a admissão da linha canônica e nenhum
   * bilhete (não há intenção nativa). Os bytes e o hash do gzip vêm do recibo medido. Uma chave
   * que já está na fila com outro dono ou outros fatos bloqueia a chave.
   */
  private async registerLessonObjects(
    tx: Tx,
    current: CreationHistoryContext,
    input: {
      identity: LearningStorageIdentity
      generationCreatedAt: string
      rowId: string
      tool: string
      blockId: string
      objects: { objectKey: string; role: 'main' | 'part'; revision: number }[]
      receipts: CreationCutObjectReceipt[]
      at: Date
    },
  ) {
    const blockId = IdentityUuidSchema.safeParse(input.blockId),
      tool = LessonCreationToolSchema.safeParse(input.tool)
    if (!blockId.success || !tool.success)
      throw new CreationHistoryImportBlockedError('key_unmappable')
    await current.beforeSql(tx)
    const [owner] = await tx.execute<{ admission: string | null }>(
      sql`select import_admission_id::text as admission from members.learning_creations
        where id=${input.rowId}::uuid and provenance='history_import'`,
    )
    if (!owner?.admission) throw new CreationHistoryImportBlockedError('canonical_conflict')
    const admission = owner.admission,
      coordinates = learningSubjectCoordinates(input.identity),
      notBefore = new Date(input.at.getTime() + CREATION_OBJECT_RELEASE_GRACE_MS)
    const values = input.objects.map((object) => {
      const receipt = input.receipts.find(
        (entry) => entry.targetKeyHash === sha256Hex(object.objectKey),
      )
      if (!receipt) throw new CreationHistoryImportBlockedError('objects_pending')
      return {
        id: randomUUID(),
        subjectKind: input.identity.kind,
        subjectId: coordinates.userId,
        creatorAccountSnapshotId: coordinates.accountId,
        authCreatedAt: input.generationCreatedAt,
        operationId: admission,
        tool: tool.data,
        blockId: blockId.data,
        revision: object.revision,
        ticketHash: null,
        objectKey: object.objectKey,
        role: object.role,
        gzipSha256: receipt.targetGzipSha256,
        bytes: receipt.targetBytes,
        notBefore,
        provenance: 'history_import' as const,
        importAdmissionId: admission,
      }
    })
    await current.beforeSql(tx)
    await tx
      .insert(lessonObjects)
      .values(values)
      .onConflictDoNothing({ target: lessonObjects.objectKey })
    await current.beforeSql(tx)
    const found = await tx
      .select()
      .from(lessonObjects)
      .where(
        inArray(
          lessonObjects.objectKey,
          values.map((value) => value.objectKey),
        ),
      )
    const registered = values.every((value) =>
      found.some(
        (row) =>
          row.objectKey === value.objectKey &&
          row.provenance === 'history_import' &&
          row.importAdmissionId === admission &&
          row.subjectKind === value.subjectKind &&
          row.subjectId === value.subjectId &&
          row.tool === value.tool &&
          row.blockId === value.blockId &&
          row.role === value.role &&
          row.revision === value.revision &&
          row.gzipSha256 === value.gzipSha256 &&
          row.bytes === value.bytes,
      ),
    )
    if (!registered) throw new CreationHistoryImportBlockedError('canonical_conflict')
  }

  private async resetWriterMarkers(tx: Tx, current: CreationHistoryContext) {
    await current.beforeSql(tx)
    await tx.execute(sql`select set_config('members.studio_sealed_writer','',true),
      set_config('members.pinta_palette_writer','',true),
      set_config('members.pinta_graph_writer','',true)`)
  }

  /** O commit trava a conta do criador antes de abrir a transação (a ordem conta → perfil). */
  private async withAdmissionSubject<T>(admissionId: string, run: (creator: string) => Promise<T>) {
    const id = IdentityUuidSchema.parse(admissionId)
    const [row] = await this.db
      .select({
        kind: operations.targetKind,
        target: operations.targetId,
        creator: operations.targetCreatorAccountSnapshotId,
      })
      .from(operations)
      .where(and(eq(operations.id, id), eq(operations.kind, 'import_admission')))
      .limit(1)
    if (!row?.creator) throw new CreationCutConflictError()
    return run(row.creator)
  }
}

/** As admissões dos cortes deste freeze (a volta só corre com todos abortados). */
function freezeAdmissionsSql(freezeOperationId: string) {
  return sql`(select o.id from ${operations} o join ${cuts} k on k.id=o.cut_id
    where k.freeze_operation_id=${freezeOperationId}::uuid and o.kind='import_admission')`
}

/** A linha canônica `c` está igual ao livro da admissão dela, pela projeção da versão do livro. */
function ledgerKeepsRow(table: CreationHistoryImportTable): SQL {
  return sql`exists(select 1 from ${creationHistoryImportRows} r where r.target_table=${table}
    and r.admission_id=c.import_admission_id and r.row_key=${purgeRowKey(table)}
    and r.target_digest=${creationHistoryRowDigest('c', table, sql.raw('r.digest_version'))})`
}

function describeCounts(counts: Record<string, number>) {
  return Object.entries(counts)
    .map(([table, n]) => `${table} ${n}`)
    .join(', ')
}

/** A ordem do DELETE da volta: as filas e as unidades, as criações, depois cabeças e pisos. */
const PURGE_ORDER = [
  'learning_pinta_causal_objects',
  'learning_studio_sealed_objects',
  'learning_pinta_causal_units',
  'learning_creations',
  'learning_studio_sealed_heads',
  'learning_creation_inventory_floors',
] as const satisfies readonly CreationHistoryImportTable[]

/** A chave da linha canônica `c` no livro das linhas importadas (a mesma de `rowKeyOf`). */
function purgeRowKey(table: CreationHistoryImportTable): SQL {
  switch (table) {
    case 'learning_creations':
    case 'learning_studio_sealed_objects':
    case 'learning_pinta_causal_objects':
      return sql.raw('c.id::text')
    case 'learning_creation_inventory_floors':
      return sql.raw('c.tool::text')
    case 'learning_studio_sealed_heads':
      return sql.raw('c.item_id::text')
    case 'learning_pinta_causal_units':
      return sql.raw('c.op_id::text')
  }
}

function rowKeyOf(entry: CreationHistoryV1Row): string {
  const row = entry.row
  switch (entry.source) {
    case 'creations':
    case 'studioObjects':
    case 'pintaObjects':
      return String(row.id)
    case 'inventoryFloors':
      return String(row.tool)
    case 'studioHeads':
      return String(row.item_id)
    case 'pintaUnits':
      return String(row.op_id)
  }
}

/**
 * Virada, lote V7a: a prova SQL das linhas importadas de UM corte, na transação de quem chama (a
 * ativação e a desativação, sob a trava exclusiva da fonte):
 *
 * - `importedRows`: as linhas `history_import` das seis tabelas canônicas;
 * - `changed`: as que não batem mais com o livro (pela projeção da versão do livro);
 * - `outside`: as que nenhum livro deste corte cobre (a cópia de um corte abortado que este corte
 *   não adotou viraria viva com a fonte em `canonical`);
 * - `missing` e `erased`: as linhas do livro deste corte que sumiram, à parte as de um apagamento
 *   legítimo (sujeito apagado ou cercado).
 */
export async function readCreationImportProofOn(
  tx: Tx,
  beforeSql: () => Promise<void>,
  cutId: string,
) {
  const tables = PURGE_ORDER
  const sum = (part: (table: CreationHistoryImportTable) => SQL) =>
    sql.join(
      tables.map((table) => sql`(${part(table)})`),
      sql`+`,
    )
  const imported = (table: CreationHistoryImportTable) =>
    sql`select count(*) from members.${sql.identifier(table)} c where c.provenance='history_import'`
  const changed = (table: CreationHistoryImportTable) =>
    sql`select count(*) from members.${sql.identifier(table)} c where c.provenance='history_import' and not ${ledgerKeepsRow(table)}`
  const outside = (table: CreationHistoryImportTable) =>
    sql`select count(*) from members.${sql.identifier(table)} c where c.provenance='history_import'
      and not exists(select 1 from ${creationHistoryImportRows} r join ${operations} o on o.id=r.admission_id
        where r.cut_id=${cutId}::uuid and r.target_table=${table} and r.row_key=${purgeRowKey(table)}
          and c.subject_kind=o.target_kind and c.subject_id=o.target_id)`
  const gone = (table: CreationHistoryImportTable, closed: boolean) =>
    sql`select count(*) from ${creationHistoryImportRows} r join ${operations} o on o.id=r.admission_id
      where r.cut_id=${cutId}::uuid and r.target_table=${table}
        and not exists(select 1 from members.${sql.identifier(table)} c
          where ${purgeRowKey(table)}=r.row_key and c.subject_kind=o.target_kind and c.subject_id=o.target_id)
        and ${closed ? sql`` : sql`not `}${subjectClosedSql(sql.raw('o.target_kind'), sql.raw('o.target_id'), sql.raw('o.target_creator_account_snapshot_id'))}`
  await beforeSql()
  const [row] = await tx.execute<Row>(sql`select (${sum(imported)})::int as imported,
    (${sum(changed)})::int as changed, (${sum(outside)})::int as outside,
    (${sum((table) => gone(table, false))})::int as missing,
    (${sum((table) => gone(table, true))})::int as erased`)
  return {
    importedRows: Number(row?.imported ?? 0),
    changed: Number(row?.changed ?? 0),
    outside: Number(row?.outside ?? 0),
    missing: Number(row?.missing ?? 0),
    erased: Number(row?.erased ?? 0),
  }
}

/**
 * Virada, lote V7a: a impressão nativa de família e adulto, por sujeito, em todas as tabelas
 * canônicas nativas (as seis da importação com a projeção fixa versionada, os objetos do Molda e da
 * aula e as intenções numeradas e da aula, por colunas fixas: uma coluna acrescentada depois não
 * muda nada). A ativação guarda como linha de base; a desativação compara. O perfil da escola
 * (criador nulo) grava nativo em qualquer modo e fica de fora; o sujeito fechado (apagado ou
 * cercado) também, para um apagamento legítimo não travar a volta.
 */
export async function readNativeCreationRowsOn(
  tx: Tx,
  beforeSql: () => Promise<void>,
): Promise<CreationSourceNativeBaselineEntry[]> {
  const fixed = (columns: string[]) =>
    sql`encode(sha256(convert_to(jsonb_build_array(${sql.raw(
      columns.map((column) => `c.${column}`).join(','),
    )})::text,'UTF8')),'hex')`
  const parts = [
    ...PURGE_ORDER.map(
      (table) =>
        sql`select c.subject_kind, c.subject_id, c.creator_account_snapshot_id, false as intent,
          ${table}::text||':'||${purgeRowKey(table)}||':'||${creationHistoryRowDigest('c', table)} as f
          from members.${sql.identifier(table)} c
          where c.provenance in ('native_intent','profile_merge') and c.creator_account_snapshot_id is not null`,
    ),
    sql`select c.subject_kind, c.subject_id, c.creator_account_snapshot_id, false as intent,
      'learning_molda_objects:'||${fixed(['id', 'item_id', 'object_key'])} as f
      from members.learning_molda_objects c where c.creator_account_snapshot_id is not null`,
    sql`select c.subject_kind, c.subject_id, c.creator_account_snapshot_id, false as intent,
      'learning_sonora_objects:'||${fixed(['id', 'item_id', 'object_key'])} as f
      from members.learning_sonora_objects c where c.creator_account_snapshot_id is not null`,
    sql`select c.subject_kind, c.subject_id, c.creator_account_snapshot_id, false as intent,
      'learning_lesson_creation_objects:'||${fixed(['id', 'operation_id', 'tool', 'block_id', 'revision', 'object_key', 'role', 'gzip_sha256', 'bytes'])} as f
      from members.learning_lesson_creation_objects c
      where c.provenance in ('native_intent','profile_merge') and c.creator_account_snapshot_id is not null`,
    sql`select c.subject_kind, c.subject_id, c.creator_account_snapshot_id, true as intent,
      'numbered_creation_intents:'||${fixed(['operation_id', 'tool', 'item_id', 'revision', 'request_hash', 'ticket_hash', 'ack_hash', 'proof_hash'])} as f
      from members.numbered_creation_intents c where c.creator_account_snapshot_id is not null`,
    sql`select c.subject_kind, c.subject_id, c.creator_account_snapshot_id, true as intent,
      'lesson_creation_intents:'||${fixed(['operation_id', 'tool', 'block_id', 'revision', 'request_hash', 'ticket_hash', 'ack_hash', 'proof_hash'])} as f
      from members.lesson_creation_intents c where c.creator_account_snapshot_id is not null`,
  ]
  await beforeSql()
  const rows = await tx.execute<{ subject: string; rows: number; intents: number; hash: string }>(
    sql`select x.subject_kind||':'||x.subject_id::text as subject,
        count(*) filter (where not x.intent)::int as rows, count(*) filter (where x.intent)::int as intents,
        encode(sha256(convert_to(string_agg(x.f, E'\n' order by x.f collate "C"),'UTF8')),'hex') as hash
      from (${sql.join(parts, sql` union all `)}) x
      where not ${subjectClosedSql(sql.raw('x.subject_kind'), sql.raw('x.subject_id'), sql.raw('x.creator_account_snapshot_id'))}
      group by x.subject_kind, x.subject_id
      order by x.subject_kind collate "C", x.subject_id::text collate "C"`,
  )
  return Array.from(rows).map((row) => ({
    subject: String(row.subject),
    rows: Number(row.rows),
    intents: Number(row.intents),
    hash: String(row.hash),
  }))
}

/** Virada, lote V7a: se cada sujeito (`kind:id`) está fechado agora (apagado ou cercado). */
export async function readClosedSubjectsOn(
  tx: Tx,
  beforeSql: () => Promise<void>,
  subjects: readonly string[],
) {
  if (!subjects.length) return new Set<string>()
  await beforeSql()
  const rows = await tx.execute<{ subject: string }>(
    sql`select x.subject from (values ${sql.join(
      subjects.map((subject) => {
        const [kind = '', id = ''] = subject.split(':')
        return sql`(${subject}::text, ${kind}::text, ${id}::uuid)`
      }),
      sql`,`,
    )}) as x(subject, kind, id)
      where ${subjectClosedSql(
        sql.raw('x.kind'),
        sql.raw('x.id'),
        sql`(select g.creator_account_snapshot_id from members.creation_subject_generations g
          where g.subject_kind=x.kind and g.subject_id=x.id)`,
      )}`,
  )
  return new Set<string>(Array.from(rows).map((row) => String(row.subject)))
}
