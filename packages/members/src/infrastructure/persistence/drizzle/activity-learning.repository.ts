import { DESTINO_NA_FAMILIA } from '@sistemazero/core/activity-games/jogos-de-matematica'
import {
  ACTIVITY_LEARNING_NOTICE,
  type ActivityAssessmentCandidatesQuery,
  ActivityAssessmentCandidatesSchema,
  type ActivityAssessmentStoredReport,
  type ActivityLearningQuery,
  ActivityLearningReportSchema,
  ActivitySkillObservationSchema,
  activityAssessmentReport,
  REALIZADOR_SIMULADO_FAMILY_PREFIX,
} from '@sistemazero/core/activity-learning'
import { sql } from 'drizzle-orm'
import { z } from 'zod'
import type { Database } from './db'

import { realizadorVariant } from './realizador-attempt'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Budget = () => Promise<void>
const instant = (column: ReturnType<typeof sql>) =>
  sql`to_char(${column} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`

/** Only pinned, own attempts. A saved answer and an adult demo are not an observation. */
function scoped(profileId: string, audience: 'learner' | 'guardian' = 'learner') {
  return sql`scoped as materialized (
    select a.*, r.title, r.number as revision_number, r.content->'learning' as learning, v as variant,
      coalesce(v->'interactionPolicy'->>'mode','mastery') as mode
    from members.activity_attempts a
    join members.activity_revisions r on r.id=a.revision_id
    cross join lateral jsonb_array_elements(r.content->'variants') v
    where a.profile_id=${profileId}::uuid and v->>'id'=a.variant_id::text
      and r.content->'learning'->>'sourceNamespace' is not null
      ${audience === 'guardian' ? sql`and not ${realizadorVariant(sql`v`)}` : sql``}
  )`
}

/** O jogo ou a missão que treina a questão mora na família dela, mas não a muda: sai antes de comparar. */
const semTreino = (family: ReturnType<typeof sql>) =>
  sql`regexp_replace(${family},${sql.raw(`'${DESTINO_NA_FAMILIA}'`)},'')`
/** Family identities include the editorial namespace, never a household identity. */
const familyKey = (namespace: ReturnType<typeof sql>, family: ReturnType<typeof sql>) =>
  sql`jsonb_build_array(${namespace},${semTreino(family)})::text`

const nullableText = z.string().nullable()
/** What the SQL below projects from the pinned revision and the child's own latest evidence. */
const AssessmentReportRowSchema = z.object({
  attemptId: z.string(),
  startedAt: z.string(),
  completedAt: z.string(),
  /** O título da revisão fixada (o resumo do Realizador mostra). */
  title: z.string(),
  /** O plano da prova do Arquiteto e do Visionário (`activity_assessment_plans`); null sem plano. */
  plan: z
    .object({
      strategy: z.string(),
      goalMinutes: z.number(),
      shareProcess: z.boolean(),
      shareLevel: z.string().nullable().optional(),
      todaySections: z.number().nullable().optional(),
      calculator: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  steps: z.array(
    z.object({
      title: z.string(),
      criterion: nullableText,
      skillKey: nullableText,
      problemFamilyKey: nullableText,
      kind: z.string(),
      choices: z.array(z.object({ id: z.string(), label: z.string() })).nullable(),
      answerId: nullableText,
      feedbackByChoiceId: z.record(z.string(), z.string()).nullable(),
      /** O tipo do engano de cada errada e os erros típicos da numérica (Arquiteto). */
      errorKindByChoiceId: z.record(z.string(), z.string()).nullable().optional(),
      misreads: z
        .array(z.object({ feedback: z.string(), kind: z.string().nullable().optional() }))
        .nullable()
        .optional(),
      /** A faixa da estimativa em que a certa está (Visionário). */
      estimateBand: z.number().nullable().optional(),
      response: z
        .object({
          result: z.string(),
          submitted: z.boolean(),
          choiceId: nullableText,
          summary: z.string(),
          feedback: z.string(),
          /** From the latest response's `support` (saved or submitted); null before measuring. */
          readAloud: z.number().nullable(),
          activeSeconds: z.number().nullable(),
          /** A bandeirinha (`support.flagged`) e a numérica em branco (`state.blank`). */
          flagged: z.boolean().nullable(),
          /** O "conferi" (`support.checked`) e o relógio à vista (`support.clockShown`), do Inventor. */
          checked: z.boolean().nullable().optional(),
          clockShown: z.boolean().nullable().optional(),
          /** Como conferiu, o que riscou e a nota que se deu no item c (Arquiteto). */
          checkMethod: z.string().nullable().optional(),
          struck: z.array(z.string()).nullable().optional(),
          selfGrade: z.number().nullable().optional(),
          /** A estimativa, a consulta e o motivo de pular (Visionário). */
          estimate: z.number().nullable().optional(),
          consulted: z.boolean().nullable().optional(),
          skipReason: z.string().nullable().optional(),
          /** A calculadora (Realizador). */
          calculator: z.boolean().nullable().optional(),
          blank: z.boolean().nullable(),
        })
        .nullable(),
      /** A nota do responsável no item c (`activity_assessment_grades`); null sem nota. */
      grade: z.number().nullable().optional(),
      /** Só nos passos `justification`: o que a criança respondeu e a solução fixada. */
      explained: z
        .object({
          stepId: z.string(),
          answer: z.string(),
          drawing: z.unknown(),
          voice: z.unknown(),
          sampleResponse: nullableText,
          rubric: z.array(z.unknown()),
        })
        .nullable()
        .optional(),
    }),
  ),
})

type AssessmentReportRow = z.infer<typeof AssessmentReportRowSchema>

function reportOf(
  row: AssessmentReportRow,
  audience: 'guardian' | 'owner' | 'link-scores' | 'link-process',
): ActivityAssessmentStoredReport {
  return activityAssessmentReport({
    startedAt: row.startedAt,
    completedAt: row.completedAt,
    plan: row.plan ?? null,
    audience,
    steps: row.steps.map((step) => ({
      ...step,
      explained: step.explained
        ? {
            ...step.explained,
            rubric: step.explained.rubric.filter(
              (line): line is string => typeof line === 'string',
            ),
          }
        : null,
    })),
  })
}

/** Read through the caller's existing learner/guardian transaction and authority deadline. */
export class DrizzleActivityLearningRepository {
  constructor(
    private readonly label: (namespace: string, skill: string) => string = (_n, s) => s,
  ) {}

  async report(
    tx: Tx,
    budget: Budget,
    profileId: string,
    query: ActivityLearningQuery,
    now: Date,
    /** O responsável não soma as provas do Visionário em que a pessoa escolheu mostrar só que fez. */
    audience: 'learner' | 'guardian' = 'learner',
  ) {
    await budget()
    const rows = await tx.execute<Record<string, unknown>>(sql`
      with ${scoped(profileId, audience)}, events as (
        select a.learning->>'sourceNamespace' as namespace,
          s->'learning'->>'skillKey' as skill,
          s->'learning'->>'sourceItemId' as item,
          s->'learning'->>'problemFamilyKey' as family,
          s->'learning'->>'purpose' as purpose,
          a.mode,a.id as attempt_id,a.started_at as attempt_started_at,e.result,e.with_support,e.recorded_at,e.sequence,
          coalesce(e.interaction_payload#>>'{support,access}','false')='true' as access_support,
          coalesce((e.interaction_payload#>>'{support,openedHints}')::int,0) as hints,
          row_number() over(partition by e.attempt_id,e.step_id order by e.sequence desc) as latest_in_step
        from scoped a
        cross join lateral jsonb_array_elements(a.variant->'steps') s
        join members.participation_evidence e on e.attempt_id=a.id and e.step_id::text=s->>'id'
          and e.actor_id=${profileId}::uuid and e.kind='interactive_response' and e.source='system'
          and e.interaction_payload->>'submitted'='true'
        where s->'learning'->>'sourceItemId' is not null
          and (a.mode<>'assessment' or a.state='completed')
          ${
            audience === 'guardian'
              ? sql`and not exists (select 1 from members.activity_assessment_plans p
                  where p.attempt_id=a.id and p.profile_id=${profileId}::uuid and p.share_level='done')`
              : sql``
          }
      ), responses as (
        select *,
          row_number() over(partition by namespace,skill,item order by recorded_at,attempt_started_at,attempt_id,sequence) as ordinal,
          count(*) over(partition by namespace,skill,item)::int as responses,
          count(*) filter(where with_support) over(partition by namespace,skill,item)::int as supported,
          count(*) filter(where access_support) over(partition by namespace,skill,item)::int as access_supported,
          sum(case when latest_in_step=1 then hints else 0 end) over(partition by namespace,skill,item)::int as opened_hints,
          count(*) filter(where result='recorded') over(partition by namespace,skill,item)::int as explanations,
          max(recorded_at) over(partition by namespace,skill,item) as last_at
        from events
      ), observed as (
        select *, (mode<>'assessment' and purpose='independent-practice' and not with_support
          and result='passed') as independent from responses where ordinal=1
      ), totals as (
        select namespace,skill,count(*)::int as answered,sum(responses)::int as submitted,
          sum(supported)::int as supported,sum(explanations)::int as explanations,
          sum(access_supported)::int as access_supported,sum(opened_hints)::int as opened_hints,
          count(*) filter(where independent)::int as independent,
          count(distinct family) filter(where independent)::int as families,
          count(distinct (recorded_at at time zone 'America/Sao_Paulo')::date)
            filter(where independent)::int as days,
          count(*) filter(where mode='assessment')::int as assessments,
          count(*) filter(where mode='assessment' and result='passed')::int as correct_assessments,
          max(last_at) as last_at
        from observed group by namespace,skill
      ), attempts as (
        select a.learning->>'sourceNamespace' as namespace,k as skill,count(distinct a.id)::int as started,
          count(distinct a.id) filter(where a.state='completed')::int as completed
        from scoped a cross join lateral jsonb_array_elements_text(a.learning->'skillKeys') k
        group by a.learning->>'sourceNamespace',k
      )
      select coalesce(t.namespace,a.namespace) as "sourceNamespace",coalesce(t.skill,a.skill) as "skillKey",
        coalesce(a.started,0) as "startedAttempts",coalesce(a.completed,0) as "completedAttempts",
        coalesce(t.answered,0) as "answeredItems",coalesce(t.submitted,0) as "submittedResponses",
        coalesce(t.supported,0) as "supportedResponses",coalesce(t.explanations,0) as "recordedExplanations",
        coalesce(t.access_supported,0) as "accessSupportedResponses",coalesce(t.opened_hints,0) as "openedHints",
        coalesce(t.independent,0) as "independentItems",coalesce(t.families,0) as "independentFamilies",
        coalesce(t.days,0) as "independentDays",coalesce(t.assessments,0) as "assessmentItems",
        coalesce(t.correct_assessments,0) as "correctAssessmentItems",${instant(sql`t.last_at`)} as "lastActivityAt"
      from totals t full join attempts a using(namespace,skill)
      order by coalesce(t.namespace,a.namespace),coalesce(t.skill,a.skill) limit 1001`)
    // Do not silently present an incomplete report as the whole history.
    if (rows.length > 1000)
      throw new Error('O histórico excedeu o limite de habilidades desta visão.')
    const skills = rows
      .map((row) =>
        ActivitySkillObservationSchema.parse({
          ...row,
          label: this.label(String(row.sourceNamespace), String(row.skillKey)),
          mastery: 'not_inferred',
          observation:
            Number(row.independentFamilies) >= 3 && Number(row.independentDays) >= 2
              ? 'varied_practice'
              : Number(row.independentItems) > 0
                ? 'first_independent_answers'
                : 'participation',
        }),
      )
      .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'))
    await budget()
    const history = await tx.execute<Record<string, unknown>>(sql`
      with ${scoped(profileId, audience)}, page as (
        select * from scoped a where a.mode='assessment'
        and ${query.before ? sql`(a.started_at,a.id)<(${query.before}::timestamptz,${query.beforeId}::uuid)` : sql`true`}
        order by a.started_at desc,a.id desc limit 21
      )
      select a.id as "attemptId",a.activity_id as "activityId",a.library_id as "libraryId",a.revision_id as "revisionId",a.revision_number as "revisionNumber",a.title,a.state,
        case when a.learning->>'sourceKey' like 'bank:diagnostic:%' then 'diagnostic'
          when a.learning->>'sourceKey' like 'bank:exam:%' then 'exam' else 'assessment' end as mode,
        ${instant(sql`a.started_at`)} as "startedAt",${instant(sql`a.completed_at`)} as "completedAt",
        case when families.total=0 or families.familiar=families.total then 'practice'
          when families.familiar=0 then 'fresh' else 'mixed' end as novelty,
        answers.items,answers.submitted as "submittedItems",
        case when a.state='completed' then answers.correct else null end as "correctItems",
        case when a.state='completed' then answers.explanations else null end as "recordedExplanations",
        answers.supported as "withSupport",answers.access_supported as "withAccessSupport",answers.opened_hints as "openedHints"
      from page a
      cross join lateral (
        select count(*)::int as items,
          count(*) filter(where e.interaction_payload->>'submitted'='true')::int as submitted,
          count(*) filter(where e.result='passed')::int as correct,
          count(*) filter(where e.result='recorded')::int as explanations,
          coalesce(bool_or(e.with_support),false) as supported,
          coalesce(bool_or(e.interaction_payload#>>'{support,access}'='true'),false) as access_supported,
          coalesce(sum((e.interaction_payload#>>'{support,openedHints}')::int),0)::int as opened_hints
        from jsonb_array_elements(a.variant->'steps') s
        left join lateral (select e.* from members.participation_evidence e
          where e.attempt_id=a.id and e.actor_id=${profileId}::uuid and e.step_id::text=s->>'id'
            and e.kind='interactive_response' order by e.sequence desc limit 1) e on true
        where s->'workspace'->>'kind'='interactive'
      ) answers
      cross join lateral (
        select count(*)::int as total,count(*) filter(where exists(
          select 1 from scoped prior cross join lateral jsonb_array_elements(prior.variant->'steps') ps
          where prior.id<>a.id and prior.started_at<=a.started_at
            and prior.learning->>'sourceNamespace'=a.learning->>'sourceNamespace'
            and ${semTreino(sql`ps->'learning'->>'problemFamilyKey'`)}=f.key))::int as familiar
        from (select distinct ${semTreino(sql`s->'learning'->>'problemFamilyKey'`)} as key
          from jsonb_array_elements(a.variant->'steps') s
          where s->'learning'->>'problemFamilyKey' is not null) f
      ) families order by a.started_at desc,a.id desc`)
    const items = Array.from(history).slice(0, 20),
      last = items.at(-1)
    return ActivityLearningReportSchema.parse({
      generatedAt: now.toISOString(),
      notice: ACTIVITY_LEARNING_NOTICE,
      skills,
      assessments: {
        items,
        next:
          history.length > 20 && last ? { before: last.startedAt, beforeId: last.attemptId } : null,
      },
    })
  }

  /**
   * Per-question detail of the child's own COMPLETED assessments, with the pinned solution.
   * Guardian-only: the learner route never calls this, and the SQL re-checks owner and state.
   */
  async assessmentReports(
    tx: Tx,
    budget: Budget,
    profileId: string,
    attemptIds: readonly string[],
    /** A quem o relatório se destina (só muda as provas do Realizador; ver o core). */
    audience: 'guardian' | 'owner' | 'link-scores' | 'link-process' = 'guardian',
  ): Promise<Map<string, ActivityAssessmentStoredReport>> {
    return new Map(
      [...(await this.assessmentRows(tx, budget, profileId, attemptIds))].map(([id, row]) => [
        id,
        reportOf(row, audience),
      ]),
    )
  }

  /**
   * O resumo do Realizador de UMA tentativa encerrada da própria pessoa (ou do link): o título, a
   * data e o relatório no recorte pedido. `null` quando a tentativa não é dela, não acabou, não é
   * prova ou não é do Realizador.
   */
  async realizadorSummary(
    tx: Tx,
    budget: Budget,
    profileId: string,
    attemptId: string,
    audience: 'owner' | 'link-scores' | 'link-process',
  ): Promise<{
    title: string
    completedAt: string
    report: ActivityAssessmentStoredReport
  } | null> {
    const row = (await this.assessmentRows(tx, budget, profileId, [attemptId])).get(attemptId)
    if (
      !row?.steps.length ||
      !row.steps.every((step) =>
        step.problemFamilyKey?.startsWith(REALIZADOR_SIMULADO_FAMILY_PREFIX),
      )
    )
      return null
    return { title: row.title, completedAt: row.completedAt, report: reportOf(row, audience) }
  }

  private async assessmentRows(
    tx: Tx,
    budget: Budget,
    profileId: string,
    attemptIds: readonly string[],
  ): Promise<Map<string, AssessmentReportRow>> {
    const reports = new Map<string, AssessmentReportRow>()
    if (!attemptIds.length) return reports
    if (attemptIds.length > 20) throw new Error('O relatório cobre no máximo uma página.')
    await budget()
    const rows = await tx.execute<Record<string, unknown>>(sql`
      select a.id::text as "attemptId",${instant(sql`a.started_at`)} as "startedAt",
        ${instant(sql`a.completed_at`)} as "completedAt", r.title as "title",
        -- O plano do Arquiteto e do Visionário: sem a escolha da pessoa, o relatório guarda o
        -- processo; no Visionário, o nível escolhido decide o que o adulto vê.
        (select jsonb_build_object('strategy',p.strategy,'goalMinutes',p.goal_minutes,
            'shareProcess',p.share_process,'shareLevel',p.share_level,
            'todaySections',p.today_sections,'calculator',p.calculator)
          from members.activity_assessment_plans p
          where p.attempt_id=a.id and p.profile_id=${profileId}::uuid) as plan,
        coalesce((select jsonb_agg(jsonb_build_object(
          'title',coalesce(t.step->>'title',''),
          'criterion',(select c->>'statement' from jsonb_array_elements(
              case when jsonb_typeof(r.content->'criteria')='array' then r.content->'criteria' else '[]'::jsonb end) c
            where c->>'id'=t.step->'criterionIds'->>0 limit 1),
          'skillKey',t.step->'learning'->>'skillKey',
          'problemFamilyKey',t.step->'learning'->>'problemFamilyKey',
          'kind',coalesce(t.step->'workspace'->'interaction'->>'kind',''),
          'choices',case when jsonb_typeof(t.step#>'{workspace,interaction,config,choices}')='array'
            then (select jsonb_agg(jsonb_build_object('id',x.choice->>'id','label',x.choice->>'label') order by x.ord)
              from jsonb_array_elements(t.step#>'{workspace,interaction,config,choices}') with ordinality x(choice,ord))
            end,
          'answerId',t.step#>>'{workspace,interaction,solution,answerId}',
          'feedbackByChoiceId',case when jsonb_typeof(t.step#>'{workspace,interaction,solution,feedbackByChoiceId}')='object'
            then t.step#>'{workspace,interaction,solution,feedbackByChoiceId}' end,
          'errorKindByChoiceId',case when jsonb_typeof(t.step#>'{workspace,interaction,solution,errorKindByChoiceId}')='object'
            then t.step#>'{workspace,interaction,solution,errorKindByChoiceId}' end,
          'misreads',case when jsonb_typeof(t.step#>'{workspace,interaction,solution,misreads}')='array'
            then (select jsonb_agg(jsonb_build_object('feedback',coalesce(m->>'feedback',''),'kind',m->>'kind'))
              from jsonb_array_elements(t.step#>'{workspace,interaction,solution,misreads}') m) end,
          'estimateBand',case when jsonb_typeof(t.step#>'{workspace,interaction,solution,estimateBand}')='number'
            then t.step#>'{workspace,interaction,solution,estimateBand}' end,
          'response',case when e.id is not null then jsonb_build_object('result',e.result,
              'submitted',coalesce(e.interaction_payload->>'submitted','false')='true',
              'choiceId',e.interaction_payload#>>'{state,choiceId}',
              'summary',coalesce(e.interaction_payload->>'summary',''),
              'feedback',coalesce(e.interaction_payload->>'feedback',''),
              'readAloud',case when jsonb_typeof(e.interaction_payload#>'{support,readAloud}')='number'
                then e.interaction_payload#>'{support,readAloud}' end,
              'activeSeconds',case when jsonb_typeof(e.interaction_payload#>'{support,activeSeconds}')='number'
                then e.interaction_payload#>'{support,activeSeconds}' end,
              'flagged',case when jsonb_typeof(e.interaction_payload#>'{support,flagged}')='boolean'
                then e.interaction_payload#>'{support,flagged}' end,
              'checked',case when jsonb_typeof(e.interaction_payload#>'{support,checked}')='boolean'
                then e.interaction_payload#>'{support,checked}' end,
              'clockShown',case when jsonb_typeof(e.interaction_payload#>'{support,clockShown}')='boolean'
                then e.interaction_payload#>'{support,clockShown}' end,
              'checkMethod',e.interaction_payload#>>'{support,checkMethod}',
              'struck',case when jsonb_typeof(e.interaction_payload#>'{support,struck}')='array'
                then e.interaction_payload#>'{support,struck}' end,
              'selfGrade',case when jsonb_typeof(e.interaction_payload#>'{state,selfGrade}')='number'
                then e.interaction_payload#>'{state,selfGrade}' end,
              'estimate',case when jsonb_typeof(e.interaction_payload#>'{support,estimate}')='number'
                then e.interaction_payload#>'{support,estimate}' end,
              'consulted',case when jsonb_typeof(e.interaction_payload#>'{support,consulted}')='boolean'
                then e.interaction_payload#>'{support,consulted}' end,
              'skipReason',e.interaction_payload#>>'{support,skipReason}',
              'calculator',case when jsonb_typeof(e.interaction_payload#>'{support,calculator}')='boolean'
                then e.interaction_payload#>'{support,calculator}' end,
              'blank',coalesce(e.interaction_payload#>>'{state,blank}','false')='true') end,
          -- A nota do responsável no item c (2ª fase da OBMEP do Inventor).
          'grade',g.points,
          -- A questão explicada: o passo, o que a criança respondeu (texto, desenho e fala; o
          -- desenho e a fala são só a CHAVE) e a resposta-modelo e a rubrica da revisão fixada.
          'explained',case when t.step#>>'{workspace,interaction,kind}'='justification' then jsonb_build_object(
            'stepId',t.step->>'id',
            'answer',coalesce(e.interaction_payload#>>'{state,answer}',''),
            'drawing',e.interaction_payload#>'{state,drawing}',
            'voice',e.interaction_payload#>'{state,voice}',
            'sampleResponse',t.step#>>'{workspace,interaction,solution,sampleResponse}',
            'rubric',case when jsonb_typeof(t.step#>'{workspace,interaction,solution,rubric}')='array'
              then t.step#>'{workspace,interaction,solution,rubric}' else '[]'::jsonb end) end
        ) order by t.ord)
        from jsonb_array_elements(chosen.v->'steps') with ordinality t(step,ord)
        left join lateral (select e.* from members.participation_evidence e
          where e.attempt_id=a.id and e.actor_id=${profileId}::uuid and e.step_id::text=t.step->>'id'
            and e.kind='interactive_response' order by e.sequence desc limit 1) e on true
        left join members.activity_assessment_grades g
          on g.attempt_id=a.id and g.step_id::text=t.step->>'id'
        where t.step->'workspace'->>'kind'='interactive'),'[]'::jsonb) as steps
      from members.activity_attempts a
      join members.activity_revisions r on r.id=a.revision_id
      cross join lateral (select v from jsonb_array_elements(r.content->'variants') v
        where v->>'id'=a.variant_id::text limit 1) chosen
      where a.profile_id=${profileId}::uuid and a.state='completed' and a.completed_at is not null
        and coalesce(chosen.v->'interactionPolicy'->>'mode','mastery')='assessment'
        and a.id in (${sql.join(
          attemptIds.map((id) => sql`${id}::uuid`),
          sql`, `,
        )})`)
    for (const raw of rows) {
      const row = AssessmentReportRowSchema.parse(raw)
      reports.set(row.attemptId, row)
    }
    return reports
  }

  async candidates(
    tx: Tx,
    budget: Budget,
    profileId: string,
    query: ActivityAssessmentCandidatesQuery,
  ) {
    await budget()
    const rows = await tx.execute<Record<string, unknown>>(sql`
      with ${scoped(profileId)}, exposed as (
        select distinct ${familyKey(sql`a.learning->>'sourceNamespace'`, sql`s->'learning'->>'problemFamilyKey'`)} as key
        from scoped a cross join lateral jsonb_array_elements(a.variant->'steps') s
        where s->'learning'->>'problemFamilyKey' is not null
      ), page as (
        select a.id,r.id as revision_id,r.title,r.content,v as variant
        from members.activities a join members.activity_libraries l on l.id=a.library_id
        join members.activity_revisions r on r.id=a.current_revision_id
        -- A primeira forma da prova, na ordem da atividade.
        cross join lateral (select t.v from jsonb_array_elements(r.content->'variants')
          with ordinality t(v,ord)
          where t.v->>'audience'='home' and t.v->'interactionPolicy'->>'mode'='assessment'
          order by t.ord limit 1) chosen
        left join members.activity_revision_withdrawals w on w.revision_id=r.id
        where l.id=${query.libraryId}::uuid and l.state='published' and w.revision_id is null
          and ${query.after ? sql`a.id>${query.after}::uuid` : sql`true`}
        order by a.id limit 21
      )
      select a.id as "activityId",a.revision_id as "revisionId",a.variant->>'id' as "variantId",
        ${query.libraryId}::text as "libraryId",a.title,
        case when a.content->'learning'->>'sourceKey' like 'bank:diagnostic:%' then 'diagnostic'
          when a.content->'learning'->>'sourceKey' like 'bank:exam:%' then 'exam' else 'assessment' end as mode,
        (select count(*)::int from jsonb_array_elements(a.variant->'steps') s
          where s->'workspace'->>'kind'='interactive') as items,
        coalesce(jsonb_array_length(a.content->'learning'->'skillKeys'),0) as "skillCount",
        coalesce((a.variant->>'estimatedMinutes')::int,0) as "estimatedMinutes",
        case when f.total=0 or f.familiar=f.total then 'practice'
          when f.familiar=0 then 'fresh' else 'mixed' end as novelty
      from page a cross join lateral (
        select count(*)::int as total,count(*) filter(where exists(select 1 from exposed e where e.key=s.key))::int as familiar
        from (select distinct ${familyKey(sql`a.content->'learning'->>'sourceNamespace'`, sql`s->'learning'->>'problemFamilyKey'`)} as key
          from jsonb_array_elements(a.variant->'steps') s
          where s->'learning'->>'problemFamilyKey' is not null) s
      ) f order by a.id`)
    const items = Array.from(rows).slice(0, 20)
    return ActivityAssessmentCandidatesSchema.parse({
      items,
      next: rows.length > 20 ? items.at(-1)?.activityId : null,
    })
  }
}
