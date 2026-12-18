import { z } from 'zod'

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
  })
  .readonly()

export const ActivityChoiceSolutionSchema = z
  .strictObject({
    answerId: key,
    feedbackByChoiceId: z.record(key, explanation).readonly(),
    explanation,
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
      .array(z.strictObject({ value: safeNumber, feedback: explanation }).readonly())
      .max(6)
      .readonly(),
    explanation,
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

export const ActivityJustificationConfigSchema = z
  .strictObject({
    answerLabel,
    maxLength: z.number().int().min(1).max(ACTIVITY_JUSTIFICATION_ANSWER_MAX),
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
  /** Marcas que ligam e desligam: vale a mais nova (ausente nos dois = ausente). */
  const maisNova = (campo: 'flagged' | 'checked') =>
    typeof current.support?.[campo] === 'boolean'
      ? { [campo]: current.support[campo] }
      : typeof previous?.support?.[campo] === 'boolean'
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
