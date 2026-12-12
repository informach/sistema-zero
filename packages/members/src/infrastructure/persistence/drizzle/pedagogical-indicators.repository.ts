import { AGE_BAND_DEFINITIONS, AGE_BANDS } from '@sistemazero/core/age-bands'
import {
  indicatorGuideReferences,
  PEDAGOGICAL_GUIDE_EDITION,
  PEDAGOGICAL_GUIDE_SOURCE,
} from '@sistemazero/core/pedagogical-guide/indicator-references'
import {
  observationIndicatorGroups,
  PEDAGOGICAL_OBSERVATION_MEASURES,
  type PedagogicalIndicatorFilters,
  type PedagogicalIndicators,
  type PedagogicalMeasureCounts,
  type PedagogicalMeasureSpec,
  protectPedagogicalMeasures,
} from '@sistemazero/core/pedagogical-indicators'
import { PEDAGOGICAL_OBSERVATION_STATES } from '@sistemazero/core/pedagogical-observations'
import { type SQL, sql } from 'drizzle-orm'
import type { PedagogicalIndicatorsReader } from '../../../application/editorial/pedagogical-indicators.service'
import type { Database } from './db'
import {
  canonicalLearnerProfiles,
  courses,
  creationSubjectGenerations,
  learnerBandSnapshots,
  learningConversations,
  learningLessonSubjects,
  lessons,
  modules,
  pedagogicalCreationEvents,
  pedagogicalObservations,
  pensaBoards,
} from './schema'

type ReadDb = Pick<Database, 'execute'>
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
const usageSpecs: Spec[] = [
  {
    id: 'saves',
    label: 'Versões salvas na nuvem',
    unit: 'versions',
    predicate: all,
    definition:
      'Versões confirmadas pela fonte canônica. Reenvios e prévias não contam; salvar não comprova aprendizagem.',
    basis: 'Versões registradas no recorte.',
  },
  {
    id: 'creators',
    label: 'Pessoas que salvaram',
    unit: 'people',
    predicate: all,
    definition: 'Identidades canônicas distintas que publicaram uma versão no recorte.',
    basis: 'Pessoas com salvamento capturado no período.',
  },
  {
    id: 'projects_content',
    label: 'Projetos com conteúdo verificado',
    unit: 'projects',
    predicate: sql`has_content is true`,
    definition:
      'Projetos com pelo menos uma versão que contém elementos reconhecidos pelos leitores nativos. Não é avaliação de qualidade.',
    basis: 'Projetos com salvamento registrado no recorte, inclusive os de conteúdo desconhecido.',
  },
  {
    id: 'first_content',
    label: 'Projetos com primeiro conteúdo confirmado',
    unit: 'projects',
    predicate: sql`first_content_confirmed`,
    definition:
      'Projetos cuja primeira versão com conteúdo aparece neste recorte, com início do histórico comprovado e versões anteriores conhecidas. Histórico incompleto não permite confirmar a primeira criação com conteúdo.',
    basis: 'Projetos com salvamento capturado no recorte, inclusive os de histórico incompleto.',
  },
  {
    id: 'resumed',
    label: 'Projetos retomados com mudança',
    unit: 'projects',
    predicate: sql`resumed`,
    definition:
      'Mudança de documento com conteúdo, após uma versão com conteúdo em outra sessão autenticada do mesmo projeto. É um mínimo confirmado pelo histórico capturado.',
    basis:
      'Projetos com salvamento registrado no recorte. Sem prova não significa ausência de retomada.',
  },
  {
    id: 'returned',
    label: 'Pessoas que voltaram em outro dia',
    unit: 'people',
    predicate: sql`returned`,
    definition:
      'Um salvamento da mesma ferramenta em dia posterior a outro salvamento capturado, pelo calendário de São Paulo.',
    basis: 'Pessoas com salvamento registrado no recorte.',
  },
  {
    id: 'band_known',
    label: 'Faixa do evento conhecida',
    unit: 'versions',
    predicate: sql`band is not null`,
    definition:
      'Faixa capturada no dia do salvamento. O histórico não recebe a faixa atual do cadastro.',
    basis: 'Versões registradas no recorte.',
  },
  {
    id: 'content_known',
    label: 'Conteúdo com critério disponível',
    unit: 'versions',
    predicate: sql`has_content is not null`,
    definition:
      'Versões com critério técnico de presença de conteúdo. Formatos ainda sem critério ficam desconhecidos.',
    basis: 'Versões registradas no recorte.',
  },
  {
    id: 'history_start_known',
    label: 'Projetos com início do histórico conhecido',
    unit: 'projects',
    predicate: sql`history_start_known`,
    definition:
      'Projetos com o primeiro salvamento comprovado no histórico capturado. Isso não atesta aprendizagem e não completa metadados antigos por suposição.',
    basis: 'Projetos com salvamento capturado no recorte.',
  },
  {
    id: 'session_known',
    label: 'Sessão registrada',
    unit: 'versions',
    predicate: sql`session_key is not null`,
    definition:
      'Versões com chave de sessão protegida por hash, usada somente para continuidade. Backfill não inventa sessões antigas.',
    basis: 'Versões registradas no recorte.',
  },
]
export class DrizzlePedagogicalIndicatorsRepository implements PedagogicalIndicatorsReader {
  constructor(private readonly db: Database) {}
  async contents(
    query: import('@sistemazero/core/pedagogical-indicators').PedagogicalContentQuery,
    courseIds: readonly string[] | null,
  ) {
    const scope =
      courseIds === null ? all : courseIds.length ? sql`c.id in (${quoted(courseIds)})` : sql`false`
    const rows = await this.db.execute<{ id: string; label: string }>(
      sql`select l.id,left(c.title||' · '||l.title,600) as label from ${lessons} l join ${modules} m on m.id=l.module_id join ${courses} c on c.id=m.course_id where ${scope} and l.archived_at is null and m.archived_at is null and c.status<>'archived' and (${query.q ?? ''}='' or c.title||' '||l.title ilike ${`%${query.q ?? ''}%`} or l.id::text=${query.selected ?? ''}) order by (l.id::text=${query.selected ?? ''}) desc,c.title,l.title,l.id limit 21`,
    )
    return { items: Array.from(rows).slice(0, 20), hasMore: rows.length > 20 }
  }
  read(input: Parameters<PedagogicalIndicatorsReader['read']>[0]): Promise<PedagogicalIndicators> {
    return this.db.transaction(
      async (tx) => {
        await tx.execute(sql`set local statement_timeout='15s'`)
        const { filters: f, courseIds, excludeAccountIds: excluded, now } = input
        const excludes = (expr: SQL) =>
          excluded.length ? sql`coalesce(${expr} not in (${quoted(excluded)}),true)` : all
        const course =
          courseIds === null
            ? all
            : courseIds.length
              ? sql`c.course_id in (${quoted(courseIds)})`
              : sql`false`
        const humanSource = sql`select * from (
 select distinct on(o.id) o.id::text as unit,c.subject_kind||':'||c.subject_id::text as person,
 o.record->'observation'->>'observedOn' as day,o.record->'observation'->>'ageBand' as band,
 o.record->'observation'->>'objectiveRef' as objective_ref,o.record->'observation'->>'state' as state,
 o.record->'observation'->>'decisionBy' as decision_by,o.record->'observation'->>'operationBy' as operation_by,
 o.record->'observation'->>'taskDifficulty' as difficulty,o.record->'observation'->>'tool' as tool,
 o.record->'observation'->'supportKinds' as support_kinds,
 (o.record->'observation'->'transfer' is not null and o.record->'observation'->'transfer'<>'null'::jsonb) as has_comparison,
 c.lesson_id::text as content_id,${knownReference("o.record->'observation'")} as reference_known
 from ${pedagogicalObservations} o join ${learningConversations} c on c.id=o.conversation_id
 join ${lessons} l on l.id=c.lesson_id join ${modules} m on m.id=l.module_id and m.course_id=c.course_id
 where c.context_type<>'general' and ${course} and ${excludes(sql`case when c.subject_kind='adult_account' then c.subject_id else c.creator_account_snapshot_id end`)}
 and exists(select 1 from ${learningLessonSubjects} b where b.subject_id=c.subject_id and b.subject_kind=c.subject_kind and b.lesson_id=c.lesson_id and b.creator_account_snapshot_id is not distinct from c.creator_account_snapshot_id and b.institution_origin_sha256 is not distinct from c.institution_origin_sha256)
 and ((c.subject_kind='adult_account' and c.creator_account_snapshot_id=c.subject_id) or exists(select 1 from ${canonicalLearnerProfiles} cp where cp.profile_id=c.subject_id and cp.deleted_at is null and cp.creator_account_snapshot_id is not distinct from c.creator_account_snapshot_id and cp.institution_origin_sha256 is not distinct from c.institution_origin_sha256))
 order by o.id,o.revision desc) latest where day>=${f.from} and day<=${f.to}`
        const human = await measureCounts(
          tx,
          humanSource,
          humanFilter(f),
          humanIndicatorPredicates(),
        )
        const groups = observationIndicatorGroups(human)
        const taskFilter = Boolean(f.area || f.objectiveRef || f.difficulty || f.contentId)
        if (courseIds === null && !taskFilter) {
          const basis =
            f.bandBasis === 'chronological' ? sql`e.chronological_band` : sql`e.effective_band`
          const project = sql`e.subject_kind||':'||e.subject_id::text||':'||e.subject_generation::text||':'||e.tool||':'||e.item_id`
          const usageSource = sql`select e.event_key as unit,${project} as project,e.subject_kind||':'||e.subject_id::text||':'||e.subject_generation::text as person,e.tool,${basis} as band,e.has_content,e.session_key,
 exists(select 1 from ${pedagogicalCreationEvents} root where root.subject_kind=e.subject_kind and root.subject_id=e.subject_id and root.subject_generation=e.subject_generation and root.tool=e.tool and root.item_id=e.item_id and root.revision<=e.revision and root.first_project_save is true) as history_start_known,
 (e.has_content is true
 and exists(select 1 from ${pedagogicalCreationEvents} root where root.subject_kind=e.subject_kind and root.subject_id=e.subject_id and root.subject_generation=e.subject_generation and root.tool=e.tool and root.item_id=e.item_id and root.revision<=e.revision and root.first_project_save is true)
 and not exists(select 1 from ${pedagogicalCreationEvents} prior where prior.subject_kind=e.subject_kind and prior.subject_id=e.subject_id and prior.subject_generation=e.subject_generation and prior.tool=e.tool and prior.item_id=e.item_id and prior.revision<e.revision and (prior.has_content is true or prior.has_content is null))) as first_content_confirmed,
 (e.has_content is true and e.content_changed is true and e.session_key is not null and exists(select 1 from ${pedagogicalCreationEvents} previous where previous.subject_kind=e.subject_kind and previous.subject_id=e.subject_id and previous.subject_generation=e.subject_generation and previous.tool=e.tool and previous.item_id=e.item_id and previous.revision<e.revision and previous.has_content is true and previous.session_key<>e.session_key)) as resumed,
 exists(select 1 from ${pedagogicalCreationEvents} previous where previous.subject_kind=e.subject_kind and previous.subject_id=e.subject_id and previous.subject_generation=e.subject_generation and previous.tool=e.tool and previous.occurred_at<e.occurred_at and (previous.occurred_at at time zone 'America/Sao_Paulo')::date<(e.occurred_at at time zone 'America/Sao_Paulo')::date) as returned
 from ${pedagogicalCreationEvents} e left join ${creationSubjectGenerations} g on g.subject_kind=e.subject_kind and g.subject_id=e.subject_id and g.auth_created_at=e.subject_generation
 left join ${canonicalLearnerProfiles} cp on e.subject_kind='learner_profile' and cp.profile_id=e.subject_id
 where ((e.source='native_commit' and g.subject_id is not null) or (e.tool='pensa' and e.source in ('pensa_board','pensa_backfill') and exists(select 1 from ${pensaBoards} b where b.id::text=e.item_id and b.subject_kind=e.subject_kind and b.subject_id=e.subject_id and b.subject_generation=to_char(e.subject_generation at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))))
 and ((e.subject_kind='adult_account' and e.creator_account_snapshot_id=e.subject_id) or (e.subject_kind='learner_profile' and cp.profile_id is not null and cp.deleted_at is null and (e.creator_account_snapshot_id is null or e.creator_account_snapshot_id=cp.creator_account_snapshot_id)))
 and
 e.occurred_at>=(${f.from}::date::timestamp at time zone 'America/Sao_Paulo') and e.occurred_at<(((${f.to}::date+1)::timestamp) at time zone 'America/Sao_Paulo') and ${excludes(sql`case when e.subject_kind='adult_account' then e.subject_id else coalesce(e.creator_account_snapshot_id,g.creator_account_snapshot_id,cp.creator_account_snapshot_id) end`)}`
          const parts: SQL[] = []
          if (f.band) parts.push(sql`band=${f.band}`)
          if (f.tool) parts.push(sql`tool=${f.tool}`)
          const measures = await measureCounts(tx, usageSource, both(parts), usageSpecs)
          groups.unshift({
            id: 'usage',
            title: 'Uso e continuidade das ferramentas',
            description: `Criação livre: Pensa, Molda, Estúdio e Pinta. Faixa ${f.bandBasis === 'chronological' ? 'cronológica' : 'efetiva'} capturada no evento. Estes números descrevem salvamentos, sem avaliar aprendizagem.`,
            measures: measures.filter(
              (m) =>
                !['band_known', 'content_known', 'session_known', 'history_start_known'].includes(
                  m.id,
                ),
            ),
          })
          groups.push({
            id: 'usage_coverage',
            title: 'Cobertura dos salvamentos',
            description:
              'A captura começou nesta implantação; o backfill do Pensa abrange apenas versões retidas. Histórico ausente continua desconhecido.',
            measures: measures.filter((m) =>
              ['band_known', 'content_known', 'session_known', 'history_start_known'].includes(
                m.id,
              ),
            ),
          })
        }
        let stock: PedagogicalIndicators['stock'] = null
        if (courseIds === null) {
          const specs: Spec[] = AGE_BANDS.map((band) => ({
            id: `stock_${band}`,
            label: AGE_BAND_DEFINITIONS[band].defaultName,
            unit: 'people',
            partition: 'stock',
            predicate: sql`band=${band}`,
            definition:
              'Última faixa efetiva registrada em cadastros infantis não excluídos. Não informa presença, uso no período ou confirmação da situação atual de acesso.',
            basis: 'Cadastros infantis não excluídos, inclusive os sem retrato de faixa.',
          }))
          specs.push({
            id: 'stock_unknown',
            label: 'Sem retrato de faixa',
            unit: 'people',
            partition: 'stock',
            predicate: sql`band is null`,
            definition: 'Perfil sem retrato de faixa disponível.',
            basis: 'Cadastros infantis não excluídos.',
          })
          const measures = await measureCounts(
            tx,
            sql`select cp.profile_id::text as person,cp.profile_id::text as unit,s.band from ${canonicalLearnerProfiles} cp left join ${learnerBandSnapshots} s on s.profile_id=cp.profile_id where cp.deleted_at is null and ${excludes(sql`cp.creator_account_snapshot_id`)}`,
            all,
            specs,
          )
          stock = {
            asOf: now.toISOString(),
            description:
              'Retrato do cadastro: última faixa conhecida. Não mede atividade no período nem confirma a situação atual de acesso. Separado dos eventos; não é filtrado pelo período, pela ferramenta ou pela tarefa acima.',
            measures,
          }
        }
        return {
          version: 1,
          scope: courseIds === null ? 'platform' : 'courses',
          generatedAt: now.toISOString(),
          window: { from: f.from, to: f.to, timeZone: 'America/Sao_Paulo' },
          groups,
          stock,
          coverage: {
            testExclusions: courseIds === null ? 'applied' : 'unavailable',
            notes: [
              'Agregados exigem dez pessoas por grupo e pelo complemento. Grupos protegidos não exibem denominador nem número de participantes. Uma partição insegura fica inteiramente oculta.',
              'As observações usam a data observada e sua última correção. Faixa de referência da tarefa e faixa do salvamento são dimensões diferentes.',
              ...(taskFilter
                ? [
                    'Filtros de área, objetivo, dificuldade e conteúdo se aplicam aos registros humanos. Criações livres não são atribuídas a cursos por suposição.',
                  ]
                : []),
              ...(courseIds !== null
                ? [
                    'Somente observações agregadas dos seus cursos. Criações livres e o cadastro geral estão fora deste escopo. Contas de teste podem entrar neste recorte.',
                  ]
                : []),
              'Os dados legados do painel anterior têm cobertura própria; a coorte comercial continua identificada como legado.',
            ],
          },
        }
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
}
