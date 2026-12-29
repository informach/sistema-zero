import {
  type CreationCutItemSnapshot,
  CreationCutItemSnapshotSchema,
} from '@sistemazero/core/creations/creation-source-cut'
import { sql } from 'drizzle-orm'
import {
  CreationHistoryConflictError,
  type CreationHistoryDecisionRecord,
  type CreationHistorySummary,
  creationHistoryKeyText,
  creationHistorySummaryHash,
  creationHistoryValueHash,
} from '../../../domain/creations/creation-history'
import type { CreationHistoryContext, CreationHistoryTransaction } from './creation-history-context'
import {
  creationHistoryKeyHash,
  readCreationHistoryDecisionRecords,
} from './creation-history-records'
import {
  creationSubjectBindingHashSql,
  creationSubjectBindingRenewalHashSql,
  effectiveCreationBindingSql,
} from './learning-creation-context'

export interface CreationCutProvenanceRow extends Record<string, unknown> {
  ordinal: number
  decisionId: string | null
  boundKind: string | null
  boundOrigin: string | null
  boundDecision: string | null
  boundSourceHash: string | null
  bindingHash: string | null
  bindingValid: boolean | null
  reviewed: boolean | null
  generationBirth: string | null
  generationOrigin: string | null
  generationHash: string | null
  generationValid: boolean | null
}

/** Snapshot only. This function never creates an anchor or treats a classification as a license. */
export async function readCreationCutSnapshots(
  tx: CreationHistoryTransaction,
  current: CreationHistoryContext,
  summaries: readonly CreationHistorySummary[],
  previous: ReadonlyMap<string, { snapshot: CreationCutItemSnapshot; hash: string }> = new Map(),
): Promise<CreationCutItemSnapshot[]> {
  if (!summaries.length) return []
  if (summaries.length > 200) throw new CreationHistoryConflictError()
  await current.beforeSql(tx)
  const rows =
    await tx.execute<CreationCutProvenanceRow>(sql`with requested(ordinal,user_id,physical_audience,scope,tool,scope_ref) as (values ${sql.join(
      summaries.map((summary, ordinal) => {
        const k = summary.key
        return sql`(${ordinal}::int,${k.userId}::uuid,${k.physicalAudience}::text,${k.scope}::text,${k.tool}::members.creation_tool,${k.scopeRef}::text)`
      }),
      sql`,`,
    )}) select r.ordinal,h.decision_id as "decisionId",b.subject_kind as "boundKind",
    b.creator_account_snapshot_id as "boundOrigin",
    coalesce(renewal.decision_id,b.decision_id) as "boundDecision",
    coalesce(renewal.source_hash,b.source_hash) as "boundSourceHash",
    coalesce(renewal.renewal_hash,b.binding_hash) as "bindingHash",
    (b.binding_hash=${creationSubjectBindingHashSql(sql.raw('b'))} and (renewal.user_id is null
      or (b.source='reviewed_history' and renewal.subject_kind=b.subject_kind
        and renewal.creator_account_snapshot_id=b.creator_account_snapshot_id
        and renewal.renewal_hash=${creationSubjectBindingRenewalHashSql(sql.raw('renewal'))}))) as "bindingValid",
    b.source='reviewed_history' as reviewed,
    to_char(g.auth_created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "generationBirth",
    g.creator_account_snapshot_id as "generationOrigin",g.generation_hash as "generationHash",
    g.generation_hash=encode(sha256(convert_to(jsonb_build_array('creation-subject-generation-v1',g.subject_kind,g.subject_id,
      g.creator_account_snapshot_id,to_char(g.auth_created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))::text,'UTF8')),'hex') as "generationValid"
    from requested r left join members.creation_history_heads h on (h.user_id,h.physical_audience,h.scope,h.tool,h.scope_ref)=(r.user_id,r.physical_audience,r.scope,r.tool,r.scope_ref)
    left join members.creation_subject_bindings b on (b.user_id,b.physical_audience,b.scope,b.tool,b.scope_ref)=(r.user_id,r.physical_audience,r.scope,r.tool,r.scope_ref)
    ${effectiveCreationBindingSql(sql.raw('b'))}
    left join members.creation_subject_generations g on g.subject_kind=b.subject_kind and g.subject_id=r.user_id
    order by r.ordinal`)
  if (rows.length !== summaries.length) throw new CreationHistoryConflictError()
  const records = await readCreationHistoryDecisionRecords(tx, current, [
    ...new Set(Array.from(rows).flatMap((row) => (row.decisionId ? [row.decisionId] : []))),
  ])
  const byId = new Map(records.map((record) => [record.view.id, record]))
  return summaries.map((summary, ordinal) => {
    const row = rows[ordinal],
      old = previous.get(creationHistoryKeyText(summary.key))
    if (!row || row.ordinal !== ordinal) throw new CreationHistoryConflictError()
    return creationCutSnapshot(
      summary,
      row,
      row.decisionId ? (byId.get(row.decisionId) ?? null) : null,
      old,
    )
  })
}

/** Pure projection of already checked SQL/decision facts; never an authorization or anchor writer. */
export function creationCutSnapshot(
  summary: CreationHistorySummary,
  row: CreationCutProvenanceRow,
  record: CreationHistoryDecisionRecord | null,
  old?: { snapshot: CreationCutItemSnapshot; hash: string },
): CreationCutItemSnapshot {
  const base = {
    revision: old ? old.snapshot.revision + 1 : 0,
    previousItemHash: old?.hash ?? null,
    key: summary.key,
    keyHash: creationHistoryKeyHash(summary.key),
    sourceHash: summary.sourceHash,
    summaryHash: creationHistorySummaryHash(summary),
  }
  const pending = (
    reason:
      | 'unclassified'
      | 'retained_review'
      | 'generation_unclassified'
      | 'binding_unproven'
      | 'origin_unproven',
  ) =>
    CreationCutItemSnapshotSchema.parse({
      ...base,
      classification: { state: 'needs_resolution', decisionId: row.decisionId, reason },
    })
  if (!row.decisionId) return pending('unclassified')
  if (
    !record ||
    record.view.id !== row.decisionId ||
    creationHistoryKeyText(record.view.key) !== creationHistoryKeyText(summary.key)
  )
    throw new CreationHistoryConflictError()
  const identity = record.view.subject
  if (record.view.state === 'retained_review' || !identity) return pending('retained_review')
  const origin =
    identity.kind === 'adult_account' ? identity.accountId : identity.creatorAccountSnapshotId
  if (
    record.view.sourceHash !== summary.sourceHash ||
    (summary.origins.length > 0 && summary.origins.some((value) => value !== origin))
  )
    return pending('origin_unproven')
  // Virada, lote V4: o vínculo de uma reserva nativa do MESMO sujeito (o rascunho da aula do adulto
  // do FAM115 grava no V1 com a autoridade do sujeito) prova tanto quanto o da revisão. Lote V7a: o
  // vínculo revisado vale pela renovação mais nova (a chave mudada depois de uma volta ao legado).
  const reviewedBinding =
      row.reviewed === true &&
      row.boundDecision === record.view.id &&
      row.boundSourceHash === summary.sourceHash,
    nativeBinding =
      row.reviewed === false && row.boundDecision === null && row.boundSourceHash === null
  if (
    row.boundKind !== identity.kind ||
    row.boundOrigin !== origin ||
    !(reviewedBinding || nativeBinding) ||
    row.bindingValid !== true ||
    !row.bindingHash
  )
    return pending('binding_unproven')
  const facts = record.identityFacts
  const birth =
    identity.kind === 'adult_account'
      ? facts.account?.id === identity.accountId
        ? facts.account.createdAt
        : null
      : facts.profile?.id === identity.profileId && facts.profile.recordCreatorAccountId === origin
        ? facts.profile.createdAt
        : null
  if (
    !birth ||
    row.generationBirth !== birth ||
    row.generationOrigin !== origin ||
    row.generationValid !== true ||
    !row.generationHash
  )
    return pending('generation_unclassified')
  return CreationCutItemSnapshotSchema.parse({
    ...base,
    classification: {
      state: 'anchored',
      decisionId: record.view.id,
      decisionHash: creationHistoryValueHash('decision_record', record),
      identityHash: record.view.identityHash,
      bindingHash: row.bindingHash,
      target: { identity, generationCreatedAt: birth, generationHash: row.generationHash },
    },
  })
}
