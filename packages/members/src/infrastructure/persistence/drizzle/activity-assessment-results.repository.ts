import { sql } from 'drizzle-orm'
import { z } from 'zod'
import {
  type ActivityAssessmentLatestResponse,
  assessmentStepFacts,
} from '../../../domain/activity-attempts/assessment-step-facts'
import {
  type ActivityAssessmentDelivery,
  type ActivityAssessmentResultsRepository,
  ASSESSMENT_RESULTS_MAX_DELIVERIES_PER_REVISION,
  ASSESSMENT_RESULTS_MAX_REVISIONS,
} from '../../../domain/ports/activity-assessment-results-repository.port'
import type { Database } from './db'

/** Leitura da equipe, sem lock de escrita; prazo próprio para não prender o pool. */
const STATEMENT_TIMEOUT_MS = 10_000

const nullableText = z.string().nullable()
/** O Core arredonda e limita (`measured`); um valor torto não derruba o painel. */
const nullableCount = z.number().nullable()

/** Uma entrega: só número/ids da revisão e variante (para achar as questões) e as respostas. */
const DeliveryRowSchema = z.object({
  revisionNumber: z.number().int().positive(),
  revisionId: z.string(),
  variantId: z.string(),
  state: z.string(),
  mode: z.string(),
  responses: z.record(
    z.string(),
    z.object({
      result: z.string(),
      submitted: z.boolean(),
      choiceId: nullableText,
      readAloud: nullableCount,
      activeSeconds: nullableCount,
      flagged: z.boolean().nullable().optional(),
      checked: z.boolean().nullable().optional(),
      clockShown: z.boolean().nullable().optional(),
      /** A nota que a criança se deu no item c (Arquiteto): número, nunca texto. */
      selfGrade: z.number().nullable().optional(),
      blank: z.boolean().nullable().optional(),
      /** Só na questão de número: os algarismos digitados e a devolutiva do sistema (nunca texto livre). */
      numericAnswer: nullableText.optional(),
      numericFeedback: nullableText.optional(),
    }),
  ),
})

/** As questões da variante na revisão fixada (imutável), na ordem das etapas interativas. */
const TemplateRowSchema = z.object({
  variantNumber: z.number().int().positive().nullable(),
  revisionId: z.string(),
  variantId: z.string(),
  steps: z.array(
    z.object({
      stepId: z.string(),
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
    }),
  ),
})

const supportCount = (key: 'readAloud' | 'activeSeconds') =>
  sql.raw(
    `case when jsonb_typeof(l.interaction_payload#>'{support,${key}}')='number' then l.interaction_payload#>'{support,${key}}' end`,
  )

/**
 * Agregado do simulado (Admin): lê as entregas ENCERRADAS da atividade cuja variante é de
 * avaliação e devolve os fatos por questão, sem perfil nem tentativa.
 *
 * Duas consultas numa transação só de leitura:
 * 1. entregas: `activity_attempts` da atividade com `state = 'completed'` e variante com
 *    `interactionPolicy.mode = 'assessment'`, nas 50 revisões mais novas que têm entrega e, em cada
 *    uma, as 2000 mais recentes por `completed_at`; de cada uma, só a ÚLTIMA resposta de cada
 *    etapa (`participation_evidence`, `interactive_response`, autor = a própria criança): resultado,
 *    se foi enviada, a escolha e o `support` (leituras e segundos). O texto livre não é lido.
 * 2. questões: uma vez por (revisão, variante) encontrada, o mesmo recorte do relatório da família
 *    (critério `id` de `criterionIds[0]`, habilidade, família, alternativas, solução e porquês).
 *
 * ⚠️ Mesma régua do `assessmentReports` (activity-learning.repository.ts), duplicada de propósito
 * para não mexer no relatório da família: mudou o recorte lá, mude aqui.
 * ⚠️ Não há índice em `activity_attempts(activity_id)`: a leitura varre as tentativas. Serve para a
 * equipe abrir um painel; se pesar, criar o índice (migration gerada) antes de ampliar os tetos.
 */
export class DrizzleActivityAssessmentResultsRepository
  implements ActivityAssessmentResultsRepository
{
  constructor(private readonly db: Database) {}

  async deliveries(activityId: string): Promise<readonly ActivityAssessmentDelivery[]> {
    const { deliveries, templates } = await this.db.transaction(
      async (tx) => {
        await tx.execute(
          sql`select set_config('statement_timeout',${`${STATEMENT_TIMEOUT_MS}ms`},true)`,
        )
        const deliveries = Array.from(
          await tx.execute<Record<string, unknown>>(sql`
            with done as materialized (
              select a.id,a.profile_id,a.revision_id,a.variant_id,a.state,a.completed_at,
                r.number,chosen.mode
              from members.activity_attempts a
              join members.activity_revisions r on r.id=a.revision_id and r.activity_id=a.activity_id
              cross join lateral (select coalesce(v->'interactionPolicy'->>'mode','mastery') as mode
                from jsonb_array_elements(r.content->'variants') v
                where v->>'id'=a.variant_id::text limit 1) chosen
              where a.activity_id=${activityId}::uuid and a.state='completed'
                and a.completed_at is not null and chosen.mode='assessment'
            ), revs as (
              select number from done group by number order by number desc
              limit ${ASSESSMENT_RESULTS_MAX_REVISIONS}
            ), picked as (
              select * from (
                select d.*,row_number() over (partition by d.number
                  order by d.completed_at desc,d.id desc) as position
                from done d where d.number in (select number from revs)
              ) ranked where position<=${ASSESSMENT_RESULTS_MAX_DELIVERIES_PER_REVISION}
            )
            select p.number as "revisionNumber",p.revision_id::text as "revisionId",
              p.variant_id::text as "variantId",p.state,p.mode,
              coalesce((select jsonb_object_agg(l.step_id::text,jsonb_build_object(
                  'result',l.result,
                  'submitted',coalesce(l.interaction_payload->>'submitted','false')='true',
                  'choiceId',l.interaction_payload#>>'{state,choiceId}',
                  'readAloud',${supportCount('readAloud')},
                  'activeSeconds',${supportCount('activeSeconds')},
                  'flagged',case when jsonb_typeof(l.interaction_payload#>'{support,flagged}')='boolean'
                    then l.interaction_payload#>'{support,flagged}' end,
                  'checked',case when jsonb_typeof(l.interaction_payload#>'{support,checked}')='boolean'
                    then l.interaction_payload#>'{support,checked}' end,
                  'clockShown',case when jsonb_typeof(l.interaction_payload#>'{support,clockShown}')='boolean'
                    then l.interaction_payload#>'{support,clockShown}' end,
                  'selfGrade',case when jsonb_typeof(l.interaction_payload#>'{state,selfGrade}')='number'
                    then l.interaction_payload#>'{state,selfGrade}' end,
                  'blank',coalesce(l.interaction_payload#>>'{state,blank}','false')='true',
                  'numericAnswer',case when l.interaction_payload#>>'{state,kind}'='numeric'
                    then left(l.interaction_payload#>>'{state,answer}',40) end,
                  'numericFeedback',case when l.interaction_payload#>>'{state,kind}'='numeric'
                    then left(l.interaction_payload->>'feedback',2000) end))
                from (select distinct on (e.step_id) e.step_id,e.result,e.interaction_payload
                  from members.participation_evidence e
                  where e.attempt_id=p.id and e.actor_id=p.profile_id
                    and e.kind='interactive_response'
                  order by e.step_id,e.sequence desc) l),'{}'::jsonb) as responses
            from picked p
            order by p.number desc,p.completed_at desc,p.id desc`),
        ).map((raw) => DeliveryRowSchema.parse(raw))
        const revisionIds = [...new Set(deliveries.map((row) => row.revisionId))]
        if (!revisionIds.length) return { deliveries, templates: [] }
        const templates = Array.from(
          await tx.execute<Record<string, unknown>>(sql`
            select r.id::text as "revisionId",chosen.v->>'id' as "variantId",
              case when jsonb_array_length(r.content->'variants') > 1
                then chosen.ord::integer end as "variantNumber",
              coalesce((select jsonb_agg(jsonb_build_object(
                'stepId',t.step->>'id',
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
                    from jsonb_array_elements(t.step#>'{workspace,interaction,solution,misreads}') m) end
              ) order by t.ord)
              from jsonb_array_elements(chosen.v->'steps') with ordinality t(step,ord)
              where t.step->'workspace'->>'kind'='interactive'),'[]'::jsonb) as steps
            from members.activity_revisions r
            cross join lateral jsonb_array_elements(r.content->'variants') with ordinality chosen(v,ord)
            where r.activity_id=${activityId}::uuid
              and r.id in (${sql.join(
                revisionIds.map((id) => sql`${id}::uuid`),
                sql`,`,
              )})`),
        ).map((raw) => TemplateRowSchema.parse(raw))
        return { deliveries, templates }
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
    const steps = new Map(
      templates.map((row) => [`${row.revisionId}:${row.variantId}`, row] as const),
    )
    return deliveries.flatMap((row) => {
      const template = steps.get(`${row.revisionId}:${row.variantId}`)
      if (!template) return []
      const responses = new Map<string, ActivityAssessmentLatestResponse>(
        Object.entries(row.responses),
      )
      return [
        {
          revisionNumber: row.revisionNumber,
          state: row.state,
          mode: row.mode,
          ...(template.variantNumber === null ? {} : { variantNumber: template.variantNumber }),
          steps: assessmentStepFacts(template.steps, responses),
        },
      ]
    })
  }
}
