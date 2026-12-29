import { type SQL, sql } from 'drizzle-orm'
import {
  CREATION_CUT_BLOCKERS,
  CREATION_CUT_CANONICAL_TABLES,
  CREATION_CUT_INVENTORY_VERSION,
  CREATION_CUT_NOTICES,
  CREATION_CUT_V1_TABLES,
  type CreationCutCanonicalTable,
  type CreationCutConflict,
  type CreationCutInventory,
  CreationCutInventorySchema,
  type CreationCutInventorySubject,
  CreationCutInventorySubjectSchema,
  type CreationCutMeasured,
  type CreationCutV1Table,
} from '../../../domain/creations/creation-cut-inventory'
import { adultNamespaceClosed } from './adult-namespace-lifecycle'
import { CREATION_HISTORY_CANONICAL_TABLES } from './creation-history-import-conversion'
import { subjectClosedSql } from './creation-history-import-skips'
import { creationHistoryAllKeysSql } from './creation-history-source-sql'
import type { Database } from './db'

/**
 * Virada, lote V0: inventário só leitura. Uma transação `READ ONLY` em REPEATABLE READ, para todos
 * os números saírem da mesma fotografia. Nenhuma trava, nenhum R2, nenhuma escrita.
 */
export type CreationCutInventoryTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type Reader = Pick<Database, 'execute'>
type Row = Record<string, unknown>

export async function withCreationCutInventoryTransaction<T>(
  db: Database,
  work: (tx: CreationCutInventoryTransaction) => Promise<T>,
): Promise<T> {
  return db.transaction(
    async (tx) => {
      await tx.execute(sql`set local time zone 'UTC'`)
      return work(tx)
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  )
}

export async function readCreationCutInventory(
  db: Database,
  options: { subjects?: boolean } = {},
): Promise<{ inventory: CreationCutInventory; subjects: CreationCutInventorySubject[] | null }> {
  return withCreationCutInventoryTransaction(db, (tx) => readCreationCutInventoryOn(tx, options))
}

/** Lê dentro da transação de quem chama (a fotografia é a dela). */
export async function readCreationCutInventoryOn(
  tx: Reader,
  options: { subjects?: boolean } = {},
): Promise<{ inventory: CreationCutInventory; subjects: CreationCutInventorySubject[] | null }> {
  const [meta] = await rows(
    tx,
    sql`select current_database() as database,
      to_char(now() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as taken_at`,
  )
  const source = await readSource(tx)
  const v1 = await readMeasures(tx, CREATION_CUT_V1_TABLES, V1_MEASURES, ['kids', 'adult'] as const)
  const historyKeys = await readHistoryKeys(tx)
  const owners = await readOwners(tx)
  const registry = await readRegistry(tx)
  const canonical = await readMeasures(tx, CREATION_CUT_CANONICAL_TABLES, CANONICAL_MEASURES, [
    'adultAccount',
    'familyProfile',
    'institutionalProfile',
  ] as const)
  const history = await readHistory(tx)
  const cut = await readCut(tx)
  const subjects = summarizeSubjects(owners)
  const [historyOnly] = await rows(
    tx,
    sql`select count(*)::bigint as n from (${activeUnanchoredHistoryWithoutV1Sql()}) h`,
  )

  const taken = (owner: OwnerState) => !owner.fenced && !owner.erased
  const v1Flight = v1
    .filter((entry) => entry.table === 'creations' || entry.table === 'pinta_causal_units')
    .reduce((sum, entry) => sum + (entry.kids.inFlight ?? 0) + (entry.adult.inFlight ?? 0), 0)
  const blockerCounts: Record<keyof typeof CREATION_CUT_BLOCKERS, number> = {
    source_not_legacy: source.mode === 'legacy' ? 0 : 1,
    open_cut: cut.open,
    in_flight_reservations: v1Flight,
    conflicting_namespace: owners.filter((o) => taken(o) && o.conflicts.length > 0).length,
    unanchored_history: owners.filter((o) => taken(o) && o.state === 'unanchored_with_history')
      .length,
    canonical_family_rows: canonical.reduce(
      (sum, entry) => sum + entry.adultAccount.rows + entry.familyProfile.rows,
      0,
    ),
  }
  const noticeCounts: Record<keyof typeof CREATION_CUT_NOTICES, number> = {
    fenced_subjects: owners.filter((o) => o.fenced).length,
    erased_subjects: owners.filter((o) => o.erased).length,
    same_uuid_profiles: subjects.profiles.sameUuidAsAdultOwner,
    profiles_without_canonical_row: subjects.profiles.withoutCanonicalRow,
    // Lote V7a: o sujeito ativo (nem cercado nem apagado) com linhas V1 que a importação pula.
    active_skipped_with_history: owners.filter(
      (o) =>
        taken(o) &&
        o.v1Rows > 0 &&
        (!o.creationsDomainOrigin ||
          o.conflicts.length > 0 ||
          o.sameUuidAsAdultOwner ||
          o.nativeCanonical),
    ).length,
    // Depois da virada (09/12/2026): o histórico sem âncora e sem nenhuma linha V1. O corte não os
    // vê; a ativação conta cada um (`active_skipped_subjects`) e o qualify os ancora.
    unanchored_history_without_v1: number(historyOnly?.n),
  }
  const blockers = entries(CREATION_CUT_BLOCKERS).map(([code, label]) => ({
    code,
    label,
    count: blockerCounts[code],
  }))
  const inventory = CreationCutInventorySchema.parse({
    version: CREATION_CUT_INVENTORY_VERSION,
    database: text(meta?.database),
    takenAt: text(meta?.taken_at),
    source,
    v1: { tables: v1, historyKeys },
    subjects,
    registry,
    canonical,
    history,
    cut,
    blockers,
    notices: entries(CREATION_CUT_NOTICES).map(([code, label]) => ({
      code,
      label,
      count: noticeCounts[code],
    })),
    blocked: blockers.some((blocker) => blocker.count > 0),
  })
  return {
    inventory,
    subjects: options.subjects
      ? owners.map((owner) =>
          CreationCutInventorySubjectSchema.parse({
            kind: owner.kind,
            subjectId: owner.subjectId,
            v1Rows: owner.v1Rows,
            historyKeys: owner.historyKeys,
            inFlight: owner.inFlight,
            state: owner.state,
            creationsDomainOrigin: owner.creationsDomainOrigin,
            profileOrigin: owner.profileOrigin,
            canonicalProfile: owner.canonicalProfile,
            fenced: owner.fenced,
            erased: owner.erased,
            sameUuidAsAdultOwner: owner.sameUuidAsAdultOwner,
            conflicts: owner.conflicts,
          }),
        )
      : null,
  }
}

// ---------------------------------------------------------------------------------------------
// Medidas por tabela. Cada definição diz o balde (público ou classe do sujeito) e só as medidas
// para as quais a tabela tem coluna; sem a coluna, a medida sai `null`.
// ---------------------------------------------------------------------------------------------
interface MeasureDefinition {
  bucket: SQL
  tombstones?: SQL
  inFlight?: SQL
  reservedAhead?: SQL
  storedBytes?: { value: SQL; when: SQL }
}
const audience = sql.raw('audience')
const canonicalBucket = sql.raw(
  `case when subject_kind='adult_account' then 'adultAccount' when creator_account_snapshot_id is null then 'institutionalProfile' else 'familyProfile' end`,
)
/** A régua da cota: só criações vivas e confirmadas ocupam bytes. */
const creationMeasures = {
  tombstones: sql.raw('deleted_at is not null'),
  inFlight: sql.raw('pending_revision is not null'),
  reservedAhead: sql.raw('last_reserved_revision > revision'),
  storedBytes: {
    value: sql.raw('bytes'),
    when: sql.raw('deleted_at is null and storage_ref is not null'),
  },
}
const pintaUnitFlight = sql.raw(`state in ('collecting','reserved')`)
const intentFlight = sql.raw('ack is null and expires_at > now()')

/** Uma definição por tabela da lista do domínio: o tipo garante que nenhuma fica de fora. */
const V1_MEASURES: Record<CreationCutV1Table, MeasureDefinition> = {
  creations: { bucket: audience, ...creationMeasures },
  creation_inventory_floors: { bucket: audience },
  studio_sealed_heads: { bucket: audience },
  studio_sealed_objects: { bucket: audience },
  pinta_causal_units: { bucket: audience, inFlight: pintaUnitFlight },
  pinta_causal_objects: { bucket: audience },
  creation_subject_bindings: { bucket: sql.raw('physical_audience') },
  gallery_copy_attempts: {
    bucket: sql.raw(`case when subject_kind='adult_account' then 'adult' else 'kids' end`),
    // Retirada (lápide) e cópia ainda aberta: nem retirada, nem retida, nem concluída.
    tombstones: sql.raw('retired_at is not null'),
    inFlight: sql.raw('retired_at is null and retained_at is null and completed_at is null'),
  },
}
const CANONICAL_MEASURES: Record<CreationCutCanonicalTable, MeasureDefinition> = {
  learning_creations: { bucket: canonicalBucket, ...creationMeasures },
  learning_creation_inventory_floors: { bucket: canonicalBucket },
  learning_studio_sealed_heads: { bucket: canonicalBucket },
  learning_studio_sealed_objects: { bucket: canonicalBucket },
  learning_pinta_causal_units: { bucket: canonicalBucket, inFlight: pintaUnitFlight },
  learning_pinta_causal_objects: { bucket: canonicalBucket },
  learning_molda_objects: { bucket: canonicalBucket },
  learning_sonora_objects: { bucket: canonicalBucket },
  learning_lesson_creation_objects: { bucket: canonicalBucket },
  numbered_creation_intents: { bucket: canonicalBucket, inFlight: intentFlight },
  lesson_creation_intents: { bucket: canonicalBucket, inFlight: intentFlight },
}

async function readMeasures<T extends string, const B extends readonly string[]>(
  tx: Reader,
  tables: readonly T[],
  byTable: Record<T, MeasureDefinition>,
  buckets: B,
) {
  const definitions = tables.map((table) => ({ table, ...byTable[table] }))
  const optional = (value: SQL | undefined) =>
    value ? sql`count(*) filter (where ${value})` : sql`null`
  const found = await rows(
    tx,
    sql.join(
      definitions.map(
        (
          d,
        ) => sql`select ${d.table}::text as "table", ${d.bucket} as bucket, count(*)::bigint as rows,
          ${optional(d.tombstones)}::bigint as tombstones,
          ${optional(d.inFlight)}::bigint as in_flight,
          ${optional(d.reservedAhead)}::bigint as reserved_ahead,
          ${d.storedBytes ? sql`coalesce(sum(${d.storedBytes.value}) filter (where ${d.storedBytes.when}),0)` : sql`null`}::bigint as stored_bytes
          from members.${sql.identifier(d.table)} group by 2`,
      ),
      sql` union all `,
    ),
  )
  return definitions.map((d) => {
    const measure = (bucket: string): CreationCutMeasured => {
      const row = found.find((r) => r.table === d.table && r.bucket === bucket)
      const pick = (present: unknown, column: string) =>
        present ? (row ? number(row[column]) : 0) : null
      return {
        rows: row ? number(row.rows) : 0,
        tombstones: pick(d.tombstones, 'tombstones'),
        inFlight: pick(d.inFlight, 'in_flight'),
        reservedAhead: pick(d.reservedAhead, 'reserved_ahead'),
        storedBytes: pick(d.storedBytes, 'stored_bytes'),
      }
    }
    const known: readonly string[] = buckets
    const unknown = found.find((r) => r.table === d.table && !known.includes(text(r.bucket)))
    if (unknown) throw new Error(`Balde inesperado em ${d.table}.`)
    return {
      table: d.table,
      ...(Object.fromEntries(buckets.map((bucket) => [bucket, measure(bucket)])) as Record<
        B[number],
        CreationCutMeasured
      >),
    }
  })
}

// ---------------------------------------------------------------------------------------------
// Fonte, chaves do histórico, registro, livros.
// ---------------------------------------------------------------------------------------------
async function readSource(tx: Reader) {
  const [row] = await rows(
    tx,
    sql`select c.mode, c.version, c.operation_id::text as operation_id,
      (select count(*) from members.creation_source_operations)::bigint as operations
      from (select 1) one left join members.creation_source_controls c on c.id='creations'`,
  )
  const mode = row?.mode
  return {
    mode: mode === 'legacy' || mode === 'frozen' || mode === 'canonical' ? mode : null,
    version: row?.version === null || row?.version === undefined ? null : number(row?.version),
    operationId: typeof row?.operation_id === 'string' ? row.operation_id : null,
    operations: number(row?.operations),
  }
}

async function readHistoryKeys(tx: Reader) {
  const found = await rows(
    tx,
    sql`select k.physical_audience as bucket, count(*)::bigint as n
      from (${creationHistoryAllKeysSql()}) k group by 1`,
  )
  return { kids: pickCount(found, 'kids'), adult: pickCount(found, 'adult') }
}

async function readRegistry(tx: Reader) {
  const [row] = await rows(
    tx,
    sql`select
      (select count(*) filter (where subject_kind='adult_account') from members.creation_subject_generations)::bigint as gen_adult,
      (select count(*) filter (where subject_kind='learner_profile' and creator_account_snapshot_id is not null) from members.creation_subject_generations)::bigint as gen_family,
      (select count(*) filter (where subject_kind='learner_profile' and creator_account_snapshot_id is null) from members.creation_subject_generations)::bigint as gen_institutional,
      (select count(*) filter (where subject_kind='adult_account') from members.subject_domain_origins where domain='creations')::bigint as origin_adult,
      (select count(*) filter (where subject_kind='learner_profile' and creator_account_snapshot_id is not null) from members.subject_domain_origins where domain='creations')::bigint as origin_family,
      (select count(*) filter (where subject_kind='learner_profile' and creator_account_snapshot_id is null) from members.subject_domain_origins where domain='creations')::bigint as origin_institutional,
      (select count(*) filter (where creator_account_snapshot_id is not null) from members.canonical_learner_profiles)::bigint as profiles_family,
      (select count(*) filter (where creator_account_snapshot_id is null) from members.canonical_learner_profiles)::bigint as profiles_institutional,
      (select count(*) filter (where deleted_at is not null) from members.canonical_learner_profiles)::bigint as profiles_deleted,
      (select count(*) filter (where origin='institutional') from members.creation_profile_origins)::bigint as origins_institutional,
      (select count(*) filter (where origin='legacy_file_write') from members.creation_profile_origins)::bigint as origins_legacy,
      (select count(*) from members.learner_profile_erasure_fences)::bigint as fences,
      (select count(*) filter (where completed_at is null) from members.creation_subject_erasures)::bigint as erasures_open,
      (select count(*) filter (where completed_at is not null) from members.creation_subject_erasures)::bigint as erasures_completed`,
  )
  const n = (column: string) => number(row?.[column])
  return {
    generations: {
      adultAccount: n('gen_adult'),
      familyProfile: n('gen_family'),
      institutionalProfile: n('gen_institutional'),
    },
    creationsDomainOrigins: {
      adultAccount: n('origin_adult'),
      familyProfile: n('origin_family'),
      institutionalProfile: n('origin_institutional'),
    },
    canonicalProfiles: {
      family: n('profiles_family'),
      institutional: n('profiles_institutional'),
      deleted: n('profiles_deleted'),
    },
    profileOrigins: {
      institutional: n('origins_institutional'),
      legacyFileWrite: n('origins_legacy'),
    },
    erasureFences: n('fences'),
    subjectErasures: { open: n('erasures_open'), completed: n('erasures_completed') },
  }
}

async function readHistory(tx: Reader) {
  const [totals] = await rows(
    tx,
    sql`select (select count(*) from members.creation_history_plans)::bigint as plans,
      (select count(*) filter (where physical_audience='kids') from members.creation_history_items)::bigint as items_kids,
      (select count(*) filter (where physical_audience='adult') from members.creation_history_items)::bigint as items_adult,
      (select count(*) filter (where source='native_reservation') from members.creation_subject_bindings)::bigint as bindings_native,
      (select count(*) filter (where source='reviewed_history') from members.creation_subject_bindings)::bigint as bindings_reviewed`,
  )
  const decisions = await rows(
    tx,
    sql`select state, target_kind,
      case when state='retained_review' then record#>>'{command,decision,reason}' end as reason,
      count(*)::bigint as n
      from members.creation_history_decisions group by 1,2,3`,
  )
  const heads = await rows(
    tx,
    sql`select d.state as bucket, count(*)::bigint as n from members.creation_history_heads h
      join members.creation_history_decisions d on d.id=h.decision_id group by 1`,
  )
  const retainedReview = {
    insufficient_provenance: 0,
    conflicting_namespace: 0,
    orphan: 0,
    missing_current_identity: 0,
    unrecognized: 0,
  }
  const assigned = { learnerProfile: 0, adultAccount: 0 }
  for (const row of decisions) {
    const n = number(row.n)
    if (row.state === 'assigned') {
      if (row.target_kind === 'adult_account') assigned.adultAccount += n
      else assigned.learnerProfile += n
    } else {
      const reason = typeof row.reason === 'string' ? row.reason : ''
      if (reason in retainedReview && reason !== 'unrecognized')
        retainedReview[reason as keyof typeof retainedReview] += n
      else retainedReview.unrecognized += n
    }
  }
  return {
    plans: number(totals?.plans),
    items: { kids: number(totals?.items_kids), adult: number(totals?.items_adult) },
    decisions: { assigned, retainedReview },
    heads: {
      assigned: pickCount(heads, 'assigned'),
      retainedReview: pickCount(heads, 'retained_review'),
    },
    bindings: {
      nativeReservation: number(totals?.bindings_native),
      reviewedHistory: number(totals?.bindings_reviewed),
    },
  }
}

async function readCut(tx: Reader) {
  const cuts = await rows(
    tx,
    sql`select state as bucket, count(*)::bigint as n from members.creation_source_cuts group by 1`,
  )
  const operations = await rows(
    tx,
    sql`select kind as bucket, count(*)::bigint as n from members.creation_source_cut_operations group by 1`,
  )
  const [items] = await rows(
    tx,
    sql`select count(*)::bigint as revisions,
      count(*) filter (where is_current)::bigint as current,
      count(*) filter (where is_current and classification='anchored')::bigint as anchored
      from members.creation_source_cut_items`,
  )
  const unresolved = await rows(
    tx,
    sql`select resolution_reason as bucket, count(*)::bigint as n from members.creation_source_cut_items
      where is_current and classification='needs_resolution' group by 1`,
  )
  const objects = await rows(
    tx,
    sql`select state as bucket, count(*)::bigint as n from members.creation_source_import_objects group by 1`,
  )
  const states = {
    capturing: pickCount(cuts, 'capturing'),
    captured: pickCount(cuts, 'captured'),
    manifest_sealed: pickCount(cuts, 'manifest_sealed'),
    aborted: pickCount(cuts, 'aborted'),
    activated: pickCount(cuts, 'activated'),
  }
  return {
    cuts: states,
    open: states.capturing + states.captured + states.manifest_sealed,
    operations: {
      begin: pickCount(operations, 'begin'),
      capture: pickCount(operations, 'capture'),
      reconcile: pickCount(operations, 'reconcile'),
      seal_manifest: pickCount(operations, 'seal_manifest'),
      abort: pickCount(operations, 'abort'),
      import_admission: pickCount(operations, 'import_admission'),
      import_commit: pickCount(operations, 'import_commit'),
      activate: pickCount(operations, 'activate'),
    },
    items: {
      revisions: number(items?.revisions),
      current: number(items?.current),
      anchored: number(items?.anchored),
      needsResolution: {
        unclassified: pickCount(unresolved, 'unclassified'),
        retained_review: pickCount(unresolved, 'retained_review'),
        generation_unclassified: pickCount(unresolved, 'generation_unclassified'),
        binding_unproven: pickCount(unresolved, 'binding_unproven'),
        origin_unproven: pickCount(unresolved, 'origin_unproven'),
      },
    },
    importObjects: {
      planned: pickCount(objects, 'planned'),
      measured: pickCount(objects, 'measured'),
    },
  }
}

// ---------------------------------------------------------------------------------------------
// Sujeitos: os donos das seis tabelas V1 (a mesma unidade da captura do histórico).
// ---------------------------------------------------------------------------------------------

/** Fatos de sujeito com o público físico da linha (a mesma lista de `hasUnanchoredSubjectHistoryOn`). */
const UNANCHORED_AUDIENCE_FACTS = [
  'gamification_profiles',
  'xp_events',
  'coin_events',
  'user_badges',
  'mission_claims',
  'avatar_configs',
  'avatar_inventory',
  'room_state',
  'room_inventory',
  'morada_houses',
  'creator_journey_course_grants',
  'mastery_submissions',
  'mastery_awards',
  'studio_block_grants',
] as const
const UNANCHORED_CANONICAL_FACTS = [
  'learning_creations',
  'learning_creation_inventory_floors',
  'learning_studio_sealed_heads',
  'learning_studio_sealed_objects',
  'learning_pinta_causal_units',
  'learning_pinta_causal_objects',
] as const
const UNANCHORED_PROFILE_FACTS = [
  ['kids_journey_earned', 'user_id'],
  ['parent_controls', 'user_id'],
  ['usage_time_days', 'user_id'],
  ['usage_time_clocks', 'user_id'],
  ['live_enrollments', 'learner_id'],
] as const
const UNANCHORED_ADULT_FACTS = [
  ['adult_journey_grants', 'user_id'],
  ['adult_journey_reached', 'user_id'],
] as const

/**
 * A condição de `hasUnanchoredSubjectHistoryOn`, por linha: `o` tem `user_id`, `audience` (texto) e
 * `subject_kind`. O teste de unidade confere que as duas leem as mesmas tabelas.
 */
export function unanchoredSubjectHistoryByRowSql(): SQL {
  const exists = (table: string, where: SQL) =>
    sql`exists(select 1 from members.${sql.identifier(table)} x where ${where})`
  const any = (parts: SQL[]) => sql`(${sql.join(parts, sql` or `)})`
  return any([
    ...UNANCHORED_AUDIENCE_FACTS.map((table) =>
      exists(table, sql`x.user_id=o.user_id and x.audience::text=o.audience`),
    ),
    exists(
      'learning_lesson_subjects',
      sql`x.subject_kind=o.subject_kind and x.subject_id=o.user_id`,
    ),
    ...UNANCHORED_CANONICAL_FACTS.map((table) =>
      exists(table, sql`x.subject_kind=o.subject_kind and x.subject_id=o.user_id`),
    ),
    sql`(o.subject_kind='learner_profile' and ${any(
      UNANCHORED_PROFILE_FACTS.map(([table, column]) =>
        exists(table, sql`x.${sql.identifier(column)}=o.user_id`),
      ),
    )})`,
    sql`(o.subject_kind='adult_account' and ${any(
      UNANCHORED_ADULT_FACTS.map(([table, column]) =>
        exists(table, sql`x.${sql.identifier(column)}=o.user_id`),
      ),
    )})`,
  ])
}

const V1_OWNER_TABLES = [
  'creations',
  'creation_inventory_floors',
  'studio_sealed_heads',
  'studio_sealed_objects',
  'pinta_causal_units',
  'pinta_causal_objects',
] as const

/**
 * Depois da virada (09/12/2026): os sujeitos com histórico nas fontes de
 * `hasUnanchoredSubjectHistoryOn` que não têm âncora nem nenhuma linha V1 das criações no próprio
 * público (as seis tabelas V1). O primeiro acesso deles recusa e o corte não os vê (não têm chave
 * V1). Colunas: `user_id` (uuid), `audience` (texto) e `subject_kind` (texto).
 *
 * Cada ramo da união é o predicado do guarda na própria tabela, com a mesma chave (o público da
 * linha; o tipo do sujeito nas tabelas nativas; só perfil nas fontes do perfil e só adulto nas da
 * Jornada adulta): estar na união JÁ é a condição por linha, e o teste de unidade compara as
 * tabelas com o guarda (tabela nova no guarda entra aqui). ⚠️ Roda dentro da janela de 2 s da
 * ativação: nada de OR de EXISTS por linha (subplanos que o Postgres não vira junção e cujo custo
 * estimado dispara o JIT); a âncora e as seis tabelas V1 são NOT EXISTS no AND de cima (anti-junções).
 */
export function unanchoredHistoryWithoutV1Sql(): SQL {
  const from = (table: string, user: string, audience: SQL) =>
    sql`select ${sql.identifier(user)} as user_id, ${audience} as audience from members.${sql.identifier(table)}`
  const facts = sql.join(
    [
      ...UNANCHORED_AUDIENCE_FACTS.map((table) => from(table, 'user_id', sql`audience::text`)),
      ...(['learning_lesson_subjects', ...UNANCHORED_CANONICAL_FACTS] as const).map((table) =>
        from(
          table,
          'subject_id',
          sql`case when subject_kind='adult_account' then 'adult' else 'kids' end`,
        ),
      ),
      ...UNANCHORED_PROFILE_FACTS.map(([table, column]) => from(table, column, sql`'kids'`)),
      ...UNANCHORED_ADULT_FACTS.map(([table, column]) => from(table, column, sql`'adult'`)),
    ],
    sql` union `,
  )
  const withoutV1 = sql.join(
    V1_OWNER_TABLES.map(
      (table) => sql`not exists(select 1 from members.${sql.identifier(table)} v
        where v.user_id=o.user_id and v.audience::text=o.audience)`,
    ),
    sql` and `,
  )
  return sql`select o.user_id, o.audience, o.subject_kind from (
      select f.user_id, f.audience,
        case when f.audience='adult' then 'adult_account' else 'learner_profile' end as subject_kind
      from (${facts}) f where f.user_id is not null
    ) o
    where not exists(select 1 from members.creation_subject_generations g
        where g.subject_kind=o.subject_kind and g.subject_id=o.user_id)
      and ${withoutV1}`
}

/**
 * O perfil da escola (sem conta criadora) entre os sujeitos com histórico sem âncora: o marcador
 * institucional, a linha canônica sem criador ou a Jornada e a gamificação sem conta. A âncora dele
 * só vem pela admissão; a casa dele recusa sem ela em qualquer modo, então a ativação não muda nada.
 */
export function historySchoolOriginSql(alias: string): SQL {
  const id = sql.raw(`${alias}.user_id`),
    kind = sql.raw(`${alias}.subject_kind`)
  return sql`(${kind}='learner_profile' and (
    exists(select 1 from members.creation_profile_origins po where po.profile_id=${id} and po.origin='institutional')
    or exists(select 1 from members.canonical_learner_profiles cp where cp.profile_id=${id} and cp.creator_account_snapshot_id is null)
    or exists(select 1 from members.kids_journey_earned kj where kj.user_id=${id} and kj.account_id is null)
    or exists(select 1 from members.gamification_profiles gp where gp.user_id=${id} and gp.audience='kids' and gp.account_id is null)))`
}

/**
 * Os de `unanchoredHistoryWithoutV1Sql` que a ativação quebra: nem cercados nem apagados (a mesma
 * régua do selo, `subjectClosedSql`, com a conta criadora pela linha canônica ou pela Jornada) e
 * fora da origem escola. Colunas: `kind` e `id` (texto), na ordem do tipo e do UUID. O inventário
 * conta (`unanchored_history_without_v1`) e a ativação lista (`active_skipped_subjects`).
 */
export function activeUnanchoredHistoryWithoutV1Sql(): SQL {
  const creator = sql`coalesce(
    (select cp.creator_account_snapshot_id from members.canonical_learner_profiles cp where cp.profile_id=h.user_id),
    (select kj.account_id from members.kids_journey_earned kj where kj.user_id=h.user_id))`
  return sql`select h.subject_kind as kind, h.user_id::text as id
    from (${unanchoredHistoryWithoutV1Sql()}) h
    where not ${historySchoolOriginSql('h')}
      and not ${subjectClosedSql(sql.raw('h.subject_kind'), sql.raw('h.user_id'), creator)}
    order by h.subject_kind, h.user_id`
}

interface OwnerState {
  kind: 'learner_profile' | 'adult_account'
  subjectId: string
  v1Rows: number
  historyKeys: number
  inFlight: number
  anchored: boolean
  state: CreationCutInventorySubject['state']
  creationsDomainOrigin: boolean
  profileOrigin: 'legacy_file_write' | 'institutional' | null
  canonicalProfile: 'family' | 'institutional' | 'absent' | null
  fenced: boolean
  erased: boolean
  sameUuidAsAdultOwner: boolean
  /** Lote V7a: já grava no canônico (linha nativa de família ou adulto): a importação pula. */
  nativeCanonical: boolean
  conflicts: CreationCutConflict[]
}

async function readOwners(tx: Reader): Promise<OwnerState[]> {
  const found = await rows(
    tx,
    sql`with v1 as (${sql.join(
      V1_OWNER_TABLES.map(
        (table) => sql`select user_id, audience, account_id from members.${sql.identifier(table)}`,
      ),
      sql` union all `,
    )}), owners as (
      select user_id, audience,
        case when audience='adult' then 'adult_account' else 'learner_profile' end as subject_kind,
        count(*)::bigint as v1_rows,
        count(distinct account_id)::bigint as origin_count,
        min(account_id::text)::uuid as origin
      from v1 group by user_id, audience
    ), keys as (
      select k.user_id, k.physical_audience as audience, count(*)::bigint as n
      from (${creationHistoryAllKeysSql()}) k group by 1,2
    ), flight as (
      select f.user_id, f.audience, count(*)::bigint as n from (
        select user_id, audience from members.creations where pending_revision is not null
        union all select user_id, audience from members.pinta_causal_units where state in ('collecting','reserved')
      ) f group by 1,2
    )
    select o.user_id::text as subject_id, o.subject_kind as kind, o.v1_rows,
      o.origin_count, coalesce(k.n,0)::bigint as history_keys, coalesce(f.n,0)::bigint as in_flight,
      (g.subject_id is not null) as anchored,
      (o.origin_count=1 and g.subject_id is not null and g.creator_account_snapshot_id is distinct from o.origin) as anchor_mismatch,
      exists(select 1 from members.subject_domain_origins d
        where d.subject_kind=o.subject_kind and d.subject_id=o.user_id and d.domain='creations') as creations_origin,
      ${unanchoredSubjectHistoryByRowSql()} as history,
      po.origin as profile_origin,
      case when o.subject_kind<>'learner_profile' then null when cp.profile_id is null then 'absent'
        when cp.creator_account_snapshot_id is null then 'institutional' else 'family' end as canonical_profile,
      (o.origin_count=1 and cp.profile_id is not null and cp.creator_account_snapshot_id is distinct from o.origin) as canonical_mismatch,
      (o.origin_count=1 and kj.user_id is not null and kj.account_id is distinct from o.origin) as journey_mismatch,
      (o.subject_kind='adult_account' and o.origin_count=1 and o.origin<>o.user_id) as adult_mismatch,
      case when o.subject_kind='learner_profile' then members.learner_profile_creations_closed(o.user_id)
        else ${adultNamespaceClosed(sql.raw('o.user_id'))} end as fenced,
      exists(select 1 from members.creation_subject_erasures e
        where e.subject_kind=o.subject_kind and e.subject_id=o.user_id) as erased,
      (o.subject_kind='learner_profile' and exists(select 1 from owners a
        where a.audience='adult' and a.user_id=o.user_id)) as same_uuid,
      (${sql.join(
        Object.values(CREATION_HISTORY_CANONICAL_TABLES).map(
          (table) => sql`exists(select 1 from members.${sql.identifier(table)} c
            where c.subject_kind=o.subject_kind and c.subject_id=o.user_id
              and c.provenance in ('native_intent','profile_merge') and c.creator_account_snapshot_id is not null)`,
        ),
        sql` or `,
      )}) as native_canonical
    from owners o
    left join keys k on k.user_id=o.user_id and k.audience=o.audience
    left join flight f on f.user_id=o.user_id and f.audience=o.audience
    left join members.creation_subject_generations g on g.subject_kind=o.subject_kind and g.subject_id=o.user_id
    left join members.creation_profile_origins po on o.subject_kind='learner_profile' and po.profile_id=o.user_id
    left join members.canonical_learner_profiles cp on o.subject_kind='learner_profile' and cp.profile_id=o.user_id
    left join members.kids_journey_earned kj on o.subject_kind='learner_profile' and kj.user_id=o.user_id
    order by o.subject_kind, o.user_id`,
  )
  return found.map((row) => {
    const anchored = flag(row.anchored)
    const conflicts: CreationCutConflict[] = []
    if (number(row.origin_count) > 1) conflicts.push('multiple_origins')
    if (flag(row.adult_mismatch)) conflicts.push('adult_origin_mismatch')
    if (flag(row.anchor_mismatch)) conflicts.push('anchor_origin_mismatch')
    if (flag(row.canonical_mismatch)) conflicts.push('canonical_profile_mismatch')
    if (flag(row.journey_mismatch)) conflicts.push('journey_account_mismatch')
    const kind = row.kind === 'adult_account' ? 'adult_account' : 'learner_profile'
    const profileOrigin = row.profile_origin
    const canonicalProfile = row.canonical_profile
    return {
      kind,
      subjectId: text(row.subject_id),
      v1Rows: number(row.v1_rows),
      historyKeys: number(row.history_keys),
      inFlight: number(row.in_flight),
      anchored,
      state: anchored
        ? 'anchored'
        : flag(row.history)
          ? 'unanchored_with_history'
          : 'unanchored_clean',
      creationsDomainOrigin: flag(row.creations_origin),
      profileOrigin:
        profileOrigin === 'legacy_file_write' || profileOrigin === 'institutional'
          ? profileOrigin
          : null,
      canonicalProfile:
        canonicalProfile === 'family' ||
        canonicalProfile === 'institutional' ||
        canonicalProfile === 'absent'
          ? canonicalProfile
          : null,
      fenced: flag(row.fenced),
      erased: flag(row.erased),
      sameUuidAsAdultOwner: flag(row.same_uuid),
      nativeCanonical: flag(row.native_canonical),
      conflicts,
    } satisfies OwnerState
  })
}

function summarizeSubjects(owners: readonly OwnerState[]): CreationCutInventory['subjects'] {
  const split = (test: (owner: OwnerState) => boolean) => ({
    learnerProfile: owners.filter((o) => o.kind === 'learner_profile' && test(o)).length,
    adultAccount: owners.filter((o) => o.kind === 'adult_account' && test(o)).length,
  })
  const profiles = owners.filter((o) => o.kind === 'learner_profile')
  const conflict = (code: CreationCutConflict) => split((o) => o.conflicts.includes(code))
  return {
    owners: split(() => true),
    anchored: split((o) => o.anchored),
    creationsDomainOrigin: split((o) => o.creationsDomainOrigin),
    unanchoredWithHistory: split((o) => o.state === 'unanchored_with_history'),
    unanchoredWithoutHistory: split((o) => o.state === 'unanchored_clean'),
    fenced: split((o) => o.fenced),
    erased: split((o) => o.erased),
    withInFlightReservations: split((o) => o.inFlight > 0),
    conflictingNamespace: split((o) => o.conflicts.length > 0),
    conflicts: {
      multiple_origins: conflict('multiple_origins'),
      adult_origin_mismatch: conflict('adult_origin_mismatch'),
      anchor_origin_mismatch: conflict('anchor_origin_mismatch'),
      canonical_profile_mismatch: conflict('canonical_profile_mismatch'),
      journey_account_mismatch: conflict('journey_account_mismatch'),
    },
    profiles: {
      schoolOrigin: profiles.filter((o) => o.profileOrigin === 'institutional').length,
      legacyFileWriteOrigin: profiles.filter((o) => o.profileOrigin === 'legacy_file_write').length,
      withCanonicalRow: profiles.filter((o) => o.canonicalProfile !== 'absent').length,
      withoutCanonicalRow: profiles.filter((o) => o.canonicalProfile === 'absent').length,
      sameUuidAsAdultOwner: profiles.filter((o) => o.sameUuidAsAdultOwner).length,
    },
    archivedProfiles: { known: false, decision: 'convert' },
  }
}

// ---------------------------------------------------------------------------------------------
async function rows(tx: Reader, query: SQL): Promise<Row[]> {
  return Array.from(await tx.execute<Row>(query))
}
function number(value: unknown): number {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN
  if (!Number.isSafeInteger(parsed) || parsed < 0)
    throw new Error('Contagem inválida no inventário.')
  return parsed
}
function text(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Texto ausente no inventário.')
  return value
}
function flag(value: unknown): boolean {
  if (typeof value !== 'boolean') throw new Error('Estado ausente no inventário.')
  return value
}
function pickCount(found: readonly Row[], bucket: string) {
  const row = found.find((r) => r.bucket === bucket)
  return row ? number(row.n) : 0
}
function entries<K extends string, V>(record: Record<K, V>) {
  return Object.entries(record) as [K, V][]
}

/** Lote V7b-admin: a pré-cópia planejada e medida (a página mostra o andamento dos bytes). */
export async function readCreationPrecopyCounts(db: Database) {
  const [row] = await db.execute<{ planned: number; measured: number }>(
    sql`select count(*) filter (where state='planned')::int as planned,
      count(*) filter (where state='measured')::int as measured
      from members.creation_history_precopies`,
  )
  return { planned: Number(row?.planned ?? 0), measured: Number(row?.measured ?? 0) }
}
