import {
  indicatorGuideReferences,
  PEDAGOGICAL_GUIDE_EDITION,
  PEDAGOGICAL_GUIDE_SOURCE,
} from '@sistemazero/core/pedagogical-guide/indicator-references'
import {
  PEDAGOGICAL_OBSERVATION_MEASURES,
  type PedagogicalIndicatorFilters,
  type PedagogicalMeasureCounts,
  type PedagogicalMeasureSpec,
  protectPedagogicalMeasures,
} from '@sistemazero/core/pedagogical-indicators'
import { PEDAGOGICAL_OBSERVATION_STATES } from '@sistemazero/core/pedagogical-observations'
import { type SQL, sql } from 'drizzle-orm'
import { assignmentPedagogicalObservations, assignments, classEnrollments } from './schema'
import type { Transaction } from './tenant'

type ReadDb = Pick<Transaction, 'execute'>
type Spec = PedagogicalMeasureSpec & { predicate: SQL }
const all = sql`true`
const both = (parts: SQL[]) => (parts.length ? sql.join(parts, sql` and `) : all)
const quoted = (values: readonly string[]) =>
  sql.join(
    values.map((v) => sql`${v}`),
    sql`, `,
  )
const field = (name: string) => sql.identifier(name)
/** Counts owners of remaining units, rather than subtracting overlapping owner sets. */
async function measureCounts(db: ReadDb, source: SQL, filter: SQL, specs: readonly Spec[]) {
  const queries = specs.map((spec) => {
    const unit =
      spec.unit === 'people'
        ? field('person')
        : spec.unit === 'projects'
          ? field('project')
          : field('unit')
    return sql`select ${spec.id}::text as id,
  (select count(distinct person)::int from base) as "populationPeople",
  (select count(distinct person)::int from filtered) as "filteredPeople",
  ${spec.unit === 'people' ? sql`(select count(distinct b.person)::int from base b where not exists(select 1 from filtered f where f.person=b.person))` : sql`(select count(distinct person)::int from tagged where included is not true)`} as "outsidePeople",
  count(*) filter(where chosen)::int as value,count(*)::int as denominator,
  count(distinct person) filter(where chosen)::int as "selectedPeople",
  count(distinct person) filter(where not chosen)::int as "complementPeople"
  from (select person,${unit} as measure_unit,bool_or((${spec.predicate}) is true) as chosen from filtered group by person,${unit}) units`
  })
  const rows = await db.execute<PedagogicalMeasureCounts>(
    sql`with base as materialized (${source}),tagged as (select *,(${filter}) as included from base),filtered as materialized (select * from tagged where included) ${sql.join(queries, sql` union all `)}`,
  )
  return protectPedagogicalMeasures(
    specs.map(({ predicate: _predicate, ...spec }) => spec),
    Array.from(rows),
  )
}
const knownReference = (alias: string) =>
  sql`(${sql.raw(alias)}->>'guideEdition'=${PEDAGOGICAL_GUIDE_EDITION} and ${sql.raw(alias)}->>'sourceSha256'=${PEDAGOGICAL_GUIDE_SOURCE.sha256} and ${sql.raw(alias)}->>'objectiveRef' in (${quoted(indicatorGuideReferences())}))`
export function humanIndicatorPredicates(): Spec[] {
  return PEDAGOGICAL_OBSERVATION_MEASURES.map((spec) => {
    let predicate: SQL | null =
      spec.id === 'observations' || spec.id === 'observed_people' ? all : null
    if (spec.id.startsWith('state_'))
      predicate = sql`state=${PEDAGOGICAL_OBSERVATION_STATES[Number(spec.id.slice(6))]}`
    else if (spec.id.startsWith('decision_')) predicate = sql`decision_by=${spec.id.slice(9)}`
    else if (spec.id.startsWith('operation_')) predicate = sql`operation_by=${spec.id.slice(10)}`
    else if (spec.id.startsWith('support_')) predicate = sql`support_kinds ? ${spec.id.slice(8)}`
    else if (spec.id === 'transfers') predicate = sql`has_comparison`
    else if (spec.id === 'difficulty_known')
      predicate = sql`difficulty in ('basic','intermediate','advanced')`
    else if (spec.id === 'supports_known')
      predicate = sql`jsonb_typeof(support_kinds)='array' and support_kinds <> '[]'::jsonb`
    else if (spec.id === 'tool_known') predicate = sql`tool in ('pensa','molda','studio','pinta')`
    else if (spec.id === 'reference_known') predicate = sql`reference_known`
    if (!predicate) throw new Error(`Indicador pedagógico sem critério explícito: ${spec.id}`)
    return { ...spec, predicate }
  })
}
function humanFilter(filters: PedagogicalIndicatorFilters) {
  const parts: SQL[] = []
  if (filters.band) parts.push(sql`band=${filters.band}`)
  if (filters.difficulty) parts.push(sql`difficulty=${filters.difficulty}`)
  if (filters.tool) parts.push(sql`tool=${filters.tool}`)
  if (filters.contentId) parts.push(sql`content_id=${filters.contentId}`)
  if (filters.area || filters.objectiveRef) {
    const refs = indicatorGuideReferences(filters)
    parts.push(
      refs.length ? sql`reference_known and objective_ref in (${quoted(refs)})` : sql`false`,
    )
  }
  return both(parts)
}

/** No names, situations, support text, actions, evidence identifiers or signature snapshots are read here. */
export async function readSchoolPedagogicalIndicators(
  tx: Transaction,
  institutionId: string,
  classId: string,
  f: PedagogicalIndicatorFilters,
) {
  const source = sql`select * from (
 select distinct on(o.id) o.id::text as unit,
 'registration:'||e.registration_id::text as person,
 o.record->'observation'->>'observedOn' as day,o.record->'observation'->>'ageBand' as band,
 o.record->'observation'->>'objectiveRef' as objective_ref,o.record->'observation'->>'state' as state,
 o.record->'observation'->>'decisionBy' as decision_by,o.record->'observation'->>'operationBy' as operation_by,
 o.record->'observation'->>'taskDifficulty' as difficulty,o.record->'observation'->>'tool' as tool,
 o.record->'observation'->'supportKinds' as support_kinds,
 (o.record->'observation'->'transfer' is not null and o.record->'observation'->'transfer'<>'null'::jsonb) as has_comparison,
 a.content_ref_id::text as content_id,${knownReference("o.record->'observation'")} as reference_known
 from ${assignmentPedagogicalObservations} o join ${assignments} a on a.id=o.assignment_id and a.institution_id=o.institution_id
 join ${classEnrollments} e on e.id=o.class_enrollment_id and e.institution_id=o.institution_id
 where o.institution_id=${institutionId}::uuid and a.class_id=${classId}::uuid and e.class_id=${classId}::uuid
 order by o.id,o.revision desc) latest where day>=${f.from} and day<=${f.to}`
  return measureCounts(tx, source, humanFilter(f), humanIndicatorPredicates())
}

export async function readSchoolPedagogicalContents(
  tx: Transaction,
  institutionId: string,
  classId: string,
  query: import('@sistemazero/core/pedagogical-indicators').PedagogicalContentQuery,
) {
  const rows = await tx.execute<{ id: string; label: string }>(
    sql`select id,label from (select distinct on(content_ref_id) content_ref_id::text as id,left(content_parent_title||' · '||content_title,600) as label from ${assignments} where institution_id=${institutionId}::uuid and class_id=${classId}::uuid and content_ref_id is not null order by content_ref_id,updated_at desc) catalog where (${query.q ?? ''}='' or label ilike ${`%${query.q ?? ''}%`} or id=${query.selected ?? ''}) order by (id=${query.selected ?? ''}) desc,label,id limit 21`,
  )
  return { items: Array.from(rows).slice(0, 20), hasMore: rows.length > 20 }
}
