import { z } from 'zod'
import { AgeBandSchema } from '../age-bands'

/**
 * Indicadores de aprendizagem (proposta de melhoria do admin, Lote 13). Grupos com menos de 10
 * pessoas não aparecem (o número vem `null`), e nada é listado por pessoa.
 */
export const LEARNING_INDICATORS_FLOOR = 10
export const LEARNING_INDICATORS_WEEKS = 8
export interface ParentActivationIndicator {
  newParents: number | null
  activated: number | null
  rate: number | null
}

const count = z.number().int().min(0).nullable()
const rate = z.number().min(0).max(1).nullable()
const uuid = z.string().uuid()

export const learningIndicatorsSchema = z
  .object({
    window: z.object({ from: z.string().datetime(), to: z.string().datetime() }).strict(),
    /**
     * `tudo` para a equipe; `meus_cursos` para o professor (Lote 16): só notas, quedas e dúvidas
     * dos cursos dele, e os números da plataforma inteira vêm vazios.
     */
    // Com padrão: resposta de um Members anterior ao Lote 16 (sem o campo) segue no contrato.
    coverage: z
      .object({
        version: z.literal(2),
        lessonFacts: z.literal('canonical_namespace'),
        commercialCohort: z.literal('legacy_entitlements'),
        bandHistory: z.literal('new_events_only'),
        toolSaves: z.literal('confirmed_cloud_versions'),
        unqualifiedLessonFacts: count,
        unqualifiedLessonPeople: count,
      })
      .strict()
      .optional(),
    scope: z.enum(['tudo', 'meus_cursos']).default('tudo'),
    /** Famílias com sete dias completos. O total e cada complemento respeitam o piso. */
    familyTrial: z
      .object({ activated: count, used: count, subscribed: count })
      .strict()
      .refine(({ activated, used, subscribed }) => {
        if (activated === null) return used === null && subscribed === null
        if (indicatorCount(activated) === null) return false
        return [used, subscribed].every(
          (value) => value === null || indicatorActivation(activated, value).activated === value,
        )
      }, 'Os indicadores da semana não podem revelar grupos pequenos.')
      .optional(),
    /**
     * Adultos cujo primeiro acesso a um curso da Família começou no período (e já teve os 7 dias
     * para começar) e que abriram ou concluíram uma aula de curso da Família em até 7 dias. O uso
     * só da criança não conta. Numerador e taxa só aparecem quando não recompõem um grupo
     * positivo de menos de dez pessoas, inclusive pelo complemento.
     */
    parentActivation: z
      .object({ newParents: count, activated: count, rate })
      .strict()
      .refine((value) => {
        if (value.newParents === null) return value.activated === null && value.rate === null
        if (value.newParents < LEARNING_INDICATORS_FLOOR) return false
        if (value.activated === null) return value.rate === null
        const safe = indicatorActivation(value.newParents, value.activated)
        return safe.activated === value.activated && safe.rate === value.rate
      }, 'A taxa não pode reconstruir um grupo pequeno.'),
    /**
     * Tempo de uso da área da criança, por semana (as 8 mais recentes). Semana com menos de 10
     * crianças ativas não mostra nem as crianças nem os minutos.
     */
    weeklyUsage: z.array(
      z
        .object({
          weekStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          activeChildren: count,
          minutes: count,
        })
        .strict(),
    ),
    /** Trilhas por faixa (U4): quantas crianças em cada faixa (o retrato da faixa de cada uma). */
    bandCounts: z.array(z.object({ band: AgeBandSchema, children: count }).strict()),
    /** As tentativas das atividades de biblioteca começadas no período, por etapa. */
    activitySteps: z.array(z.object({ state: z.string(), attempts: count }).strict()),
    /** Nota média dos cursos com pelo menos 10 avaliações (de 0,5 a 5). */
    courseRatings: z.array(
      z
        .object({
          courseId: uuid,
          title: z.string(),
          average: z.number().min(0).max(5),
          ratings: z.number().int().min(0),
        })
        .strict(),
    ),
    /** Em cada curso com pelo menos 10 alunos, a aula onde mais gente para. */
    biggestDrops: z.array(
      z
        .object({
          courseId: uuid,
          courseTitle: z.string(),
          lessonId: uuid,
          lessonTitle: z.string(),
          /** Pontos (0 a 1) a menos de quem começou o curso, da aula anterior para esta. */
          drop: z.number().min(0).max(1),
          /**
           * Menos de 10 pessoas concluíram esta aula: o número exato não aparece, e a queda é o
           * mínimo garantido ("pelo menos").
           */
          atLeast: z.boolean(),
        })
        .strict(),
    ),
    /** Quantas perguntas as pessoas fizeram nas aulas no período (agrupadas ou não). */
    questionsAsked: count,
    /** Os assuntos das dúvidas, pelos grupos da triagem com perguntas no período. */
    questionTopics: z.array(
      z
        .object({
          groupId: uuid,
          subject: z.string(),
          lessonTitle: z.string(),
          courseTitle: z.string(),
          questions: z.number().int().min(0),
        })
        .strict(),
    ),
  })
  .strict()
  .refine((data) => data.scope === 'tudo' || !data.familyTrial, 'Indicador exclusivo da equipe.')
export type LearningIndicators = z.infer<typeof learningIndicatorsSchema>

/** Até quantas contas de teste a leitura deixa de fora (a lista vem do Payments pelo BFF). */
export const LEARNING_INDICATORS_MAX_EXCLUSIONS = 200

/** O número com o piso de 10 pessoas. */
export function indicatorCount(value: number): number | null {
  return value >= LEARNING_INDICATORS_FLOOR ? value : null
}

/** O total divulgado não pode recompor um numerador ou complemento pequeno pela taxa. */
export function indicatorActivation(
  newParents: number,
  activated: number,
): ParentActivationIndicator {
  const total = indicatorCount(newParents)
  const safe = (value: number) => value === 0 || value >= LEARNING_INDICATORS_FLOOR
  if (
    total === null ||
    activated < 0 ||
    activated > newParents ||
    !safe(activated) ||
    !safe(newParents - activated)
  )
    return { newParents: total, activated: null, rate: null }
  return { newParents: total, activated, rate: activated / newParents }
}

export const ACTIVITY_STEP_LABELS: Record<string, string> = {
  created: 'Abriram',
  in_progress: 'Em andamento',
  paused: 'Pausaram',
  ready_for_review: 'Esperando revisão',
  completed: 'Concluíram',
  closed_pending_validation: 'Esperando conferência',
  abandoned: 'Desistiram',
  blocked_by_policy: 'Bloqueadas pela regra',
}
