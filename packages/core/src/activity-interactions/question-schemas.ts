import { z } from 'zod'
import { ActivityInvestigateSchema } from './investigate'

export const ACTIVITY_NUMERIC_ANSWER_MAX = 160
export const ACTIVITY_JUSTIFICATION_ANSWER_MAX = 4_000
export const ACTIVITY_INTERACTION_FEEDBACK_MAX = 4_000

const key = z.string().regex(/^[a-z][a-z0-9_-]{0,59}$/)
const explanation = z.string().trim().min(1).max(ACTIVITY_INTERACTION_FEEDBACK_MAX)
const safeNumber = z.number().finite().min(-Number.MAX_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER)
const answerLabel = z.string().trim().min(1).max(160)

/** Formas do cartão de desafio e as três que o colar da prova usa. */
export const ACTIVITY_CHOICE_SHAPES = [
  'estrela',
  'bola',
  'quadrado',
  'triangulo',
  'coracao',
  'lua',
  'sol',
  'nuvem',
] as const
export const ACTIVITY_CHOICE_ARROWS = ['cima', 'direita', 'baixo', 'esquerda', 'diagonal'] as const

export const ActivityChoiceVisualSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('forma'), shape: z.enum(ACTIVITY_CHOICE_SHAPES) }).readonly(),
    z.strictObject({ kind: z.literal('seta'), arrow: z.enum(ACTIVITY_CHOICE_ARROWS) }).readonly(),
  ])
  .readonly()
export type ActivityChoiceVisual = z.infer<typeof ActivityChoiceVisualSchema>

/** As três faixas da estimativa (Visionário), da menor para a maior. */
export const ActivityEstimateConfigSchema = z
  .strictObject({
    bands: z
      .tuple([
        z.string().trim().min(1).max(60),
        z.string().trim().min(1).max(60),
        z.string().trim().min(1).max(60),
      ])
      .refine((bands) => new Set(bands).size === 3, 'As faixas precisam de textos diferentes.')
      .readonly(),
  })
  .readonly()
export type ActivityEstimateConfig = z.infer<typeof ActivityEstimateConfigSchema>
export const ActivityEstimateBandSchema = z.union([z.literal(0), z.literal(1), z.literal(2)])
export type ActivityEstimateBand = z.infer<typeof ActivityEstimateBandSchema>

/**
 * "Ler em partes" (Realizador): o enunciado separado em o que a pessoa já sabe (1 a 5 frases) e o
 * que a pergunta pede. Público (a pessoa vê antes de responder): só o que o enunciado já diz.
 */
export const ActivityReadingPartsSchema = z
  .strictObject({
    know: z.array(z.string().trim().min(1).max(240)).min(1).max(5).readonly(),
    asks: z.string().trim().min(1).max(240),
  })
  .readonly()
export type ActivityReadingParts = z.infer<typeof ActivityReadingPartsSchema>

/** "Onde isso aparece" (Realizador): onde a conta aparece na vida. Só na correção. */
const whereItAppears = z.string().trim().min(1).max(400)

export const ActivityChoiceConfigSchema = z
  .strictObject({
    choices: z
      .array(
        z
          .strictObject({
            id: key,
            label: z.string().trim().min(1).max(1_600),
            /** Desenho da alternativa (provas do Explorador); o label continua sendo o que se lê. */
            visual: ActivityChoiceVisualSchema.optional(),
          })
          .readonly(),
      )
      .min(2)
      .max(6)
      .refine(
        (choices) => new Set(choices.map((choice) => choice.id)).size === choices.length,
        'As alternativas precisam de ids diferentes.',
      )
      .refine(
        (choices) => new Set(choices.map((choice) => choice.label)).size === choices.length,
        'As alternativas precisam de textos diferentes.',
      )
      .readonly(),
    /** Visionário: "Antes da conta: quanto deve dar?", três faixas opcionais acima das
     * alternativas. A faixa certa é da solução (só sai na correção). */
    estimate: ActivityEstimateConfigSchema.optional(),
    /** Realizador: "Ler em partes", o que eu sei e o que pede. */
    readingParts: ActivityReadingPartsSchema.optional(),
  })
  .readonly()

/**
 * O que o engano indica (provas do Arquiteto; o guia pede separar a dificuldade de calcular, de ler
 * e de compreender a relação): respondeu outra pergunta (`question`), usou uma relação que não vale
 * (`relation`), contou de menos ou de mais (`cases`: casos, dias, parcelas, custos) ou faltou testar no enunciado (`test`).
 */
export const ACTIVITY_ERROR_KINDS = ['question', 'relation', 'cases', 'test'] as const
export const ActivityErrorKindSchema = z.enum(ACTIVITY_ERROR_KINDS)
export type ActivityErrorKind = z.infer<typeof ActivityErrorKindSchema>

/** O segundo caminho da correção ("Outro caminho: em símbolos", "pelo pior caso de cada cor"). */
export const ActivityAlternatePathSchema = z
  .strictObject({ label: z.string().trim().min(1).max(80), text: explanation })
  .readonly()
export type ActivityAlternatePath = z.infer<typeof ActivityAlternatePathSchema>

/** O "E se…?" da correção: uma pergunta com uma mudança e a resposta curta, com o porquê. */
export const ActivityVariationSchema = z
  .strictObject({
    prompt: z.string().trim().min(1).max(600),
    answer: z.string().trim().min(1).max(1_600),
  })
  .readonly()
export type ActivityVariation = z.infer<typeof ActivityVariationSchema>

/** Duas respostas de exemplo para comparar na correção do item c (qual cumpre mais critérios). */
export const ActivityComparisonSchema = z
  .strictObject({
    answers: z.tuple([z.string().trim().min(1).max(1_600), z.string().trim().min(1).max(1_600)]),
    better: z.union([z.literal(0), z.literal(1)]),
    why: z.string().trim().min(1).max(1_600),
  })
  .readonly()
export type ActivityComparison = z.infer<typeof ActivityComparisonSchema>

export const ActivityChoiceSolutionSchema = z
  .strictObject({
    answerId: key,
    feedbackByChoiceId: z.record(key, explanation).readonly(),
    explanation,
    /** O tipo do engano de cada errada (Arquiteto); a certa e o branco nunca levam. */
    errorKindByChoiceId: z.record(key, ActivityErrorKindSchema).readonly().optional(),
    alternatePath: ActivityAlternatePathSchema.optional(),
    variation: ActivityVariationSchema.optional(),
    /** Visionário: a faixa da estimativa em que a certa está. */
    estimateBand: ActivityEstimateBandSchema.optional(),
    /** Visionário: o valor para mexer na correção. */
    investigate: ActivityInvestigateSchema.optional(),
    /** Realizador: "Onde isso aparece". */
    whereItAppears: whereItAppears.optional(),
  })
  .refine((solution) => !solution.errorKindByChoiceId?.[solution.answerId], {
    path: ['errorKindByChoiceId'],
    message: 'A alternativa certa não tem tipo de engano.',
  })
  .readonly()

export const ActivityNumericConfigSchema = z
  .strictObject({
    answerLabel,
    acceptedForms: z
      .array(z.enum(['integer', 'decimal', 'fraction']))
      .min(1)
      .max(3)
      .refine((forms) => new Set(forms).size === forms.length)
      .readonly(),
    unit: z
      .strictObject({ symbol: z.string().trim().min(1).max(40) })
      .readonly()
      .optional(),
    /** Realizador: "Ler em partes". */
    readingParts: ActivityReadingPartsSchema.optional(),
  })
  .readonly()

export const ActivityNumericSolutionSchema = z
  .strictObject({
    value: safeNumber,
    tolerance: safeNumber.nonnegative(),
    unitAliases: z
      .array(z.string().trim().min(1).max(40))
      .max(20)
      .refine(
        (aliases) => new Set(aliases.map((alias) => alias.toLowerCase())).size === aliases.length,
        'Use nomes de unidade diferentes.',
      )
      .readonly()
      .optional(),
    misreads: z
      .array(
        z
          .strictObject({
            value: safeNumber,
            feedback: explanation,
            /** O tipo do engano (Arquiteto). */
            kind: ActivityErrorKindSchema.optional(),
          })
          .readonly(),
      )
      .max(6)
      .readonly(),
    explanation,
    alternatePath: ActivityAlternatePathSchema.optional(),
    variation: ActivityVariationSchema.optional(),
    investigate: ActivityInvestigateSchema.optional(),
    whereItAppears: whereItAppears.optional(),
  })
  .superRefine((solution, ctx) => {
    for (const [index, misread] of solution.misreads.entries()) {
      if (Math.abs(misread.value - solution.value) <= solution.tolerance)
        ctx.addIssue({
          code: 'custom',
          path: ['misreads', index, 'value'],
          message: 'Uma leitura equivocada não pode ser aceita como resposta correta.',
        })
      if (
        solution.misreads
          .slice(0, index)
          .some((other) => Math.abs(other.value - misread.value) <= 2 * solution.tolerance)
      )
        ctx.addIssue({
          code: 'custom',
          path: ['misreads', index, 'value'],
          message: 'As faixas das leituras equivocadas precisam ser diferentes.',
        })
    }
  })
  .readonly()

/** Os rótulos das três partes do argumento (Visionário: "O que o modelo prevê", "Por que deixa de
 * valer", "O que eu mudaria"); as chaves continuam `claim`, `reason` e `check`. */
const partPrompt = z
  .strictObject({
    label: z.string().trim().min(1).max(60),
    placeholder: z.string().trim().min(1).max(160),
  })
  .readonly()
export const ActivityJustificationConfigSchema = z
  .strictObject({
    answerLabel,
    maxLength: z.number().int().min(1).max(ACTIVITY_JUSTIFICATION_ANSWER_MAX),
    partPrompts: z
      .tuple([partPrompt, partPrompt, partPrompt])
      .refine(
        (prompts) => new Set(prompts.map((prompt) => prompt.label)).size === 3,
        'As partes precisam de rótulos diferentes.',
      )
      .readonly()
      .optional(),
  })
  .readonly()

export const ActivityJustificationReviewSchema = z
  .strictObject({
    sampleResponse: z.string().trim().min(1).max(ACTIVITY_JUSTIFICATION_ANSWER_MAX).optional(),
    rubric: z.array(z.string().trim().min(1).max(1_600)).min(1).max(6).readonly(),
  })
  .readonly()

export const ActivityInteractionReviewSchema = z
  .strictObject({
    ...ActivityJustificationReviewSchema.unwrap().shape,
    transferRubric: ActivityJustificationReviewSchema.unwrap().shape.rubric.optional(),
  })
  .readonly()

export const ACTIVITY_READ_ALOUD_MAX = 99
export const ACTIVITY_ACTIVE_SECONDS_MAX = 7_200

/** Como a criança conferiu a resposta (Arquiteto). */
export const ACTIVITY_CHECK_METHODS = ['back', 'estimate', 'other-way', 'case'] as const
export type ActivityCheckMethod = (typeof ACTIVITY_CHECK_METHODS)[number]

/** Por que a pessoa pulou a questão (Visionário). */
export const ACTIVITY_SKIP_REASONS = ['start', 'long', 'think', 'none'] as const
export type ActivitySkipReason = (typeof ACTIVITY_SKIP_REASONS)[number]

/** Apoio de acesso não equivale a uma pista sobre como resolver a tarefa. */
export const ActivityInteractionSupportSchema = z
  .strictObject({
    access: z.boolean(),
    solutionHint: z.boolean(),
    openedHints: z.number().int().min(0).max(4),
    /** Quantas vezes pediu a leitura em voz alta (acumulado no aparelho; apoio de acesso). */
    readAloud: z.number().int().min(0).max(ACTIVITY_READ_ALOUD_MAX).optional(),
    /** Segundos com a questão na tela e a página visível (acumulado no aparelho; não é prova). */
    activeSeconds: z.number().int().min(0).max(ACTIVITY_ACTIVE_SECONDS_MAX).optional(),
    /** Marcada para revisar (a bandeirinha da prova); liga e desliga, vale a mais nova. No Inventor
     * é o "vou verificar": a resposta é uma hipótese a conferir. */
    flagged: z.boolean().optional(),
    /** "Conferi" (Inventor): a criança diz que já conferiu a resposta; vale a mais nova. */
    checked: z.boolean().optional(),
    /** O relógio esteve à vista com a questão na tela (Inventor); uma vez `true`, fica `true`. */
    clockShown: z.boolean().optional(),
    /** Como a criança conferiu (Arquiteto): a conta de volta, a estimativa, outro caminho ou um
     * caso testado. Vale o mais novo; com método, `checked` vai `true`. Processo da criança: o
     * responsável só vê quando ela escolhe mostrar. */
    checkMethod: z.enum(ACTIVITY_CHECK_METHODS).optional(),
    /** As alternativas que a criança riscou (Arquiteto), ids da questão; vale a lista mais nova. */
    struck: z
      .array(key)
      .max(5)
      .refine((ids) => new Set(ids).size === ids.length, 'Risque cada alternativa uma vez.')
      .readonly()
      .optional(),
    /** A faixa que a pessoa estimou antes da conta (Visionário); vale a mais nova. Processo da
     * pessoa, como o método. */
    estimate: z.union([z.literal(0), z.literal(1), z.literal(2)]).optional(),
    /** Abriu a folha de consulta com a questão na tela (Visionário); uma vez `true`, fica. */
    consulted: z.boolean().optional(),
    /** Por que pulou (Visionário): não sabe por onde começar, a conta é longa, quer pensar mais ou
     * só pulou; vale o mais novo. */
    skipReason: z.enum(ACTIVITY_SKIP_REASONS).optional(),
    /** Usou a calculadora ("=") com a questão na tela (Realizador); uma vez `true`, fica. */
    calculator: z.boolean().optional(),
  })
  .readonly()
export type ActivityInteractionSupport = z.infer<typeof ActivityInteractionSupportSchema>

/** O histórico da mesma etapa conserva os apoios já declarados, inclusive ao trocar de aba. */
export function mergeActivityInteractionSupport(
  current: { withSupport: boolean; support?: ActivityInteractionSupport },
  previous?: { withSupport: boolean; support?: ActivityInteractionSupport },
): { withSupport: boolean; support?: ActivityInteractionSupport } {
  /** O aparelho manda o acumulado: fica o maior valor já declarado (ausente nos dois = ausente). */
  const maior = (campo: 'readAloud' | 'activeSeconds') => {
    const valores = [current.support?.[campo], previous?.support?.[campo]].filter(
      (valor): valor is number => typeof valor === 'number',
    )
    return valores.length ? { [campo]: Math.max(...valores) } : {}
  }
  /** Marcas que ligam e desligam (e o método e as riscadas do Arquiteto): vale a mais nova
   * (ausente nos dois = ausente). */
  const maisNova = (
    campo: 'flagged' | 'checked' | 'checkMethod' | 'struck' | 'estimate' | 'skipReason',
  ) =>
    current.support?.[campo] !== undefined
      ? { [campo]: current.support[campo] }
      : previous?.support?.[campo] !== undefined
        ? { [campo]: previous.support[campo] }
        : {}
  const support =
    current.support || previous?.support
      ? {
          access:
            !!current.support?.access ||
            !!previous?.support?.access ||
            (current.support?.readAloud ?? 0) > 0 ||
            (previous?.support?.readAloud ?? 0) > 0,
          solutionHint: !!current.support?.solutionHint || !!previous?.support?.solutionHint,
          openedHints: Math.max(
            current.support?.openedHints ?? 0,
            previous?.support?.openedHints ?? 0,
          ),
          ...maior('readAloud'),
          ...maior('activeSeconds'),
          ...maisNova('flagged'),
          ...maisNova('checked'),
          ...maisNova('checkMethod'),
          ...maisNova('struck'),
          ...maisNova('estimate'),
          ...maisNova('skipReason'),
          ...(current.support?.consulted || previous?.support?.consulted
            ? { consulted: true }
            : typeof current.support?.consulted === 'boolean' ||
                typeof previous?.support?.consulted === 'boolean'
              ? { consulted: false }
              : {}),
          ...(current.support?.calculator || previous?.support?.calculator
            ? { calculator: true }
            : typeof current.support?.calculator === 'boolean' ||
                typeof previous?.support?.calculator === 'boolean'
              ? { calculator: false }
              : {}),
          ...(current.support?.clockShown || previous?.support?.clockShown
            ? { clockShown: true }
            : typeof current.support?.clockShown === 'boolean' ||
                typeof previous?.support?.clockShown === 'boolean'
              ? { clockShown: false }
              : {}),
        }
      : undefined
  return {
    withSupport:
      current.withSupport ||
      !!previous?.withSupport ||
      !!support?.solutionHint ||
      (support?.openedHints ?? 0) > 0,
    ...(support ? { support } : {}),
  }
}

export const ActivityJustificationSolutionSchema = z
  .strictObject({
    ...ActivityJustificationReviewSchema.unwrap().shape,
    explanation,
    alternatePath: ActivityAlternatePathSchema.optional(),
    variation: ActivityVariationSchema.optional(),
    comparison: ActivityComparisonSchema.optional(),
    investigate: ActivityInvestigateSchema.optional(),
    whereItAppears: whereItAppears.optional(),
  })
  .readonly()

export type ActivityChoiceConfig = z.infer<typeof ActivityChoiceConfigSchema>
export type ActivityChoiceSolution = z.infer<typeof ActivityChoiceSolutionSchema>
export type ActivityNumericConfig = z.infer<typeof ActivityNumericConfigSchema>
export type ActivityNumericSolution = z.infer<typeof ActivityNumericSolutionSchema>
export type ActivityJustificationConfig = z.infer<typeof ActivityJustificationConfigSchema>
export type ActivityJustificationSolution = z.infer<typeof ActivityJustificationSolutionSchema>
export type ActivityJustificationReview = z.infer<typeof ActivityJustificationReviewSchema>
export type ActivityInteractionReview = z.infer<typeof ActivityInteractionReviewSchema>
