import { z } from 'zod'
import {
  ActivityFaiscaGameStateSchema,
  createFaiscaGameState,
  FaiscaGameConfigSchema,
  FaiscaGameSolutionSchema,
  faiscaGameSolutionIssue,
  parseFaiscaGameState,
} from '../activity-games/schemas'
import {
  ActivityLabConfigSchema,
  ActivityLabSolutionSchema,
  ActivityLabStateSchema,
  createActivityLabState,
  parseActivityLabState,
} from '../activity-labs/schemas'
import {
  ActivityPiecesConfigSchema,
  ActivityPiecesSolutionSchema,
  ActivityPiecesStateSchema,
  createActivityPiecesState,
  parseActivityPiecesArrangement,
  parseActivityPiecesState,
} from '../activity-pieces/schemas'
import {
  ACTIVITY_JUSTIFICATION_PART_MAX,
  ExamDrawingRefSchema,
  ExamVoiceRefSchema,
  justificationPartsAnswer,
} from './explained-answer'
import { ActivityInteractionFigureSchema } from './figures'
import {
  ACTIVITY_GRID_COMMANDS,
  activityGridPointInside,
  sameActivityGridPoint,
  shortestActivityGridPath,
} from './grid'
import { activityPatternTerm } from './pattern'
import {
  ACTIVITY_INTERACTION_FEEDBACK_MAX,
  ACTIVITY_JUSTIFICATION_ANSWER_MAX,
  ACTIVITY_NUMERIC_ANSWER_MAX,
  ActivityChoiceConfigSchema,
  ActivityChoiceSolutionSchema,
  ActivityInteractionReviewSchema,
  ActivityJustificationConfigSchema,
  ActivityJustificationSolutionSchema,
  ActivityNumericConfigSchema,
  ActivityNumericSolutionSchema,
} from './question-schemas'

export * from './explorador-figuras'
export * from './figures'
export * from './question-schemas'

export const ACTIVITY_INTERACTION_VERSION = 1
/** Duas montagens de laboratório e registros textuais, com envelope limitado. */
export const ACTIVITY_INTERACTION_REQUEST_MAX_BYTES = 128 * 1024
export const ACTIVITY_INTERACTION_ORDER_MAX = 8
export const ACTIVITY_INTERACTION_COMMANDS_MAX = 60
export const ACTIVITY_INTERACTION_ANSWER_MAX = 80
const key = z.string().regex(/^[a-z][a-z0-9_-]{0,59}$/)
const sentence = z.string().trim().min(1).max(800)
const unique = (values: readonly string[]) => new Set(values).size === values.length

export const ActivityInteractionProvenanceSchema = z
  .strictObject({
    repository: z
      .string()
      .regex(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/)
      .max(120),
    commit: z.string().regex(/^[a-f0-9]{40}$/),
    path: z.string().min(1).max(240),
    sourceActivityId: z.string().min(1).max(120),
    sourceVersion: z.number().int().min(1).max(10_000),
    adaptationVersion: z.number().int().min(1).max(10_000),
  })
  .readonly()

const common = {
  version: z.literal(ACTIVITY_INTERACTION_VERSION),
  prompt: z.string().trim().min(1).max(1_600),
  hints: z.array(z.string().trim().min(1).max(500)).max(4).readonly(),
  // Sem default: as revisões publicadas antes deste campo mantêm seus bytes.
  figure: ActivityInteractionFigureSchema.optional(),
  /** Apoio autoral opcional, sem gabarito e sem avaliação automática da representação. */
  representationTools: z.literal('math-board').optional(),
}

export const ActivityOrderingConfigSchema = z
  .strictObject({
    steps: z
      .array(z.strictObject({ id: key, label: z.string().trim().min(1).max(160) }).readonly())
      .min(2)
      .max(ACTIVITY_INTERACTION_ORDER_MAX)
      .refine(
        (steps) => unique(steps.map((step) => step.id)),
        'Os passos precisam de ids diferentes.',
      )
      .readonly(),
  })
  .readonly()

const point = z
  .strictObject({ x: z.number().int().min(-10).max(10), y: z.number().int().min(-10).max(10) })
  .readonly()
export const ActivityGridPathConfigSchema = z
  .strictObject({
    bounds: z
      .strictObject({
        minX: z.number().int().min(-10).max(10),
        maxX: z.number().int().min(-10).max(10),
        minY: z.number().int().min(-10).max(10),
        maxY: z.number().int().min(-10).max(10),
      })
      .readonly(),
    start: point,
    target: point,
    obstacles: z.array(point).max(40).readonly(),
    allowedCommands: z
      .array(z.enum(ACTIVITY_GRID_COMMANDS))
      .min(1)
      .max(4)
      .refine(unique)
      .readonly(),
    maxCommands: z.number().int().min(1).max(ACTIVITY_INTERACTION_COMMANDS_MAX),
  })
  .superRefine((config, ctx) => {
    const { minX, maxX, minY, maxY } = config.bounds
    if (maxX <= minX || maxY <= minY || maxX - minX > 10 || maxY - minY > 10) {
      ctx.addIssue({
        code: 'custom',
        path: ['bounds'],
        message: 'Use uma malha entre 2 × 2 e 11 × 11 casas.',
      })
      return
    }
    if (
      [config.start, config.target, ...config.obstacles].some(
        (value) => !activityGridPointInside(value, config.bounds),
      )
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Começo, destino e bloqueios precisam estar dentro da malha.',
      })
    if (sameActivityGridPoint(config.start, config.target))
      ctx.addIssue({
        code: 'custom',
        path: ['target'],
        message: 'O destino precisa ser diferente do começo.',
      })
    if (
      new Set(config.obstacles.map((value) => `${value.x},${value.y}`)).size !==
      config.obstacles.length
    )
      ctx.addIssue({ code: 'custom', path: ['obstacles'], message: 'Não repita o mesmo bloqueio.' })
    if (
      config.obstacles.some(
        (value) =>
          sameActivityGridPoint(value, config.start) || sameActivityGridPoint(value, config.target),
      )
    )
      ctx.addIssue({
        code: 'custom',
        path: ['obstacles'],
        message: 'O começo e o destino precisam ficar livres.',
      })
    // A verificação só roda com coordenadas admitidas: nenhum mapa arbitrário aumenta a busca.
    try {
      if (
        [config.start, config.target, ...config.obstacles].every((value) =>
          activityGridPointInside(value, config.bounds),
        ) &&
        shortestActivityGridPath(config) === null
      )
        ctx.addIssue({
          code: 'custom',
          message: 'O destino precisa ser alcançável com os comandos e o limite configurados.',
        })
    } catch {
      ctx.addIssue({
        code: 'custom',
        message: 'A malha e os comandos precisam respeitar os limites da atividade.',
      })
    }
  })
  .readonly()

export const ActivityPatternConfigSchema = z
  .strictObject({
    representation: z.enum(['cycle', 'squares', 'machine']),
    ruleDescription: z.string().trim().min(1).max(400),
    terms: z
      .array(
        z
          .strictObject({
            input: z.number().int().min(-20).max(30),
            value: z.string().min(1).max(60),
          })
          .readonly(),
      )
      .min(1)
      .max(8)
      .refine((terms) => new Set(terms.map((term) => term.input)).size === terms.length)
      .readonly(),
    targetInput: z.number().int().min(-20).max(30),
    answerLabel: z.string().trim().min(1).max(160),
    answerKind: z.enum(['choice', 'integer']),
    choices: z
      .array(
        z
          .strictObject({
            id: key,
            label: z.string().trim().min(1).max(80),
            symbol: z.string().min(1).max(8).optional(),
          })
          .readonly(),
      )
      .max(6)
      .refine((choices) => unique(choices.map((choice) => choice.id)))
      .readonly(),
  })
  .superRefine((config, ctx) => {
    if (config.answerKind === 'choice' && config.choices.length < 2)
      ctx.addIssue({
        code: 'custom',
        path: ['choices'],
        message: 'Ofereça pelo menos duas escolhas.',
      })
    if (config.answerKind === 'integer' && config.choices.length > 0)
      ctx.addIssue({
        code: 'custom',
        path: ['choices'],
        message: 'A resposta numérica não usa alternativas.',
      })
    if (
      config.representation !== 'machine' &&
      (config.targetInput < 1 || config.terms.some((term) => term.input < 1))
    )
      ctx.addIssue({ code: 'custom', message: 'As posições da sequência começam em 1.' })
    if (config.terms.some((term) => term.input === config.targetInput))
      ctx.addIssue({
        code: 'custom',
        path: ['terms'],
        message: 'O caso a resolver precisa ser diferente dos exemplos mostrados.',
      })
    if ((config.representation === 'cycle') !== (config.answerKind === 'choice'))
      ctx.addIssue({
        code: 'custom',
        path: ['answerKind'],
        message: 'O ciclo usa figuras; quadrados e máquina usam número inteiro.',
      })
  })
  .readonly()

const orderingSolution = z.discriminatedUnion('mode', [
  z
    .strictObject({
      mode: z.literal('exact'),
      order: z.array(key).min(2).max(8).refine(unique).readonly(),
      explanation: sentence,
    })
    .readonly(),
  z
    .strictObject({
      mode: z.literal('precedence'),
      constraints: z
        .array(z.tuple([key, key]).readonly())
        .min(1)
        .max(28)
        .readonly(),
      explanation: sentence,
    })
    .readonly(),
])
const patternSolution = z.discriminatedUnion('mode', [
  z
    .strictObject({
      mode: z.literal('cycle'),
      symbolIds: z.array(key).min(2).max(6).readonly(),
      explanation: sentence,
    })
    .readonly(),
  z
    .strictObject({
      mode: z.literal('squares'),
      fixedPieces: z.number().int().min(0).max(20),
      explanation: sentence,
    })
    .readonly(),
  z
    .strictObject({
      mode: z.literal('machine'),
      multiplier: z.number().int().min(1).max(10),
      addition: z.number().int().min(-20).max(20),
      multiplyFirst: z.boolean(),
      explanation: sentence,
    })
    .readonly(),
])

export const LearnerActivityInteractionSchema = z
  .discriminatedUnion('kind', [
    z
      .strictObject({ ...common, kind: z.literal('faisca_game'), config: FaiscaGameConfigSchema })
      .readonly(),
    z
      .strictObject({ ...common, kind: z.literal('pieces'), config: ActivityPiecesConfigSchema })
      .readonly(),
    z
      .strictObject({ ...common, kind: z.literal('lab'), config: ActivityLabConfigSchema })
      .readonly(),
    z
      .strictObject({
        ...common,
        kind: z.literal('ordering'),
        config: ActivityOrderingConfigSchema,
      })
      .readonly(),
    z
      .strictObject({
        ...common,
        kind: z.literal('grid_path'),
        config: ActivityGridPathConfigSchema,
      })
      .readonly(),
    z
      .strictObject({ ...common, kind: z.literal('pattern'), config: ActivityPatternConfigSchema })
      .readonly(),
    z
      .strictObject({ ...common, kind: z.literal('choice'), config: ActivityChoiceConfigSchema })
      .readonly(),
    z
      .strictObject({ ...common, kind: z.literal('numeric'), config: ActivityNumericConfigSchema })
      .readonly(),
    z
      .strictObject({
        ...common,
        kind: z.literal('justification'),
        config: ActivityJustificationConfigSchema,
      })
      .readonly(),
  ])
  .readonly()
export type LearnerActivityInteraction = z.infer<typeof LearnerActivityInteractionSchema>

export const ActivityInteractionDefinitionSchema = z
  .discriminatedUnion('kind', [
    z
      .strictObject({
        ...common,
        kind: z.literal('faisca_game'),
        config: FaiscaGameConfigSchema,
        solution: FaiscaGameSolutionSchema,
        provenance: ActivityInteractionProvenanceSchema.optional(),
      })
      .readonly(),
    z
      .strictObject({
        ...common,
        kind: z.literal('pieces'),
        config: ActivityPiecesConfigSchema,
        solution: ActivityPiecesSolutionSchema,
        provenance: ActivityInteractionProvenanceSchema.optional(),
      })
      .readonly(),
    z
      .strictObject({
        ...common,
        kind: z.literal('lab'),
        config: ActivityLabConfigSchema,
        solution: ActivityLabSolutionSchema,
        provenance: ActivityInteractionProvenanceSchema.optional(),
      })
      .readonly(),
    z
      .strictObject({
        ...common,
        kind: z.literal('ordering'),
        config: ActivityOrderingConfigSchema,
        solution: orderingSolution,
        provenance: ActivityInteractionProvenanceSchema.optional(),
      })
      .readonly(),
    z
      .strictObject({
        ...common,
        kind: z.literal('grid_path'),
        config: ActivityGridPathConfigSchema,
        solution: z
          .strictObject({ goal: z.enum(['reach', 'shortest']), explanation: sentence })
          .readonly(),
        provenance: ActivityInteractionProvenanceSchema.optional(),
      })
      .readonly(),
    z
      .strictObject({
        ...common,
        kind: z.literal('pattern'),
        config: ActivityPatternConfigSchema,
        solution: patternSolution,
        provenance: ActivityInteractionProvenanceSchema.optional(),
      })
      .readonly(),
    z
      .strictObject({
        ...common,
        kind: z.literal('choice'),
        config: ActivityChoiceConfigSchema,
        solution: ActivityChoiceSolutionSchema,
        provenance: ActivityInteractionProvenanceSchema.optional(),
      })
      .readonly(),
    z
      .strictObject({
        ...common,
        kind: z.literal('numeric'),
        config: ActivityNumericConfigSchema,
        solution: ActivityNumericSolutionSchema,
        provenance: ActivityInteractionProvenanceSchema.optional(),
      })
      .readonly(),
    z
      .strictObject({
        ...common,
        kind: z.literal('justification'),
        config: ActivityJustificationConfigSchema,
        solution: ActivityJustificationSolutionSchema,
        provenance: ActivityInteractionProvenanceSchema.optional(),
      })
      .readonly(),
  ])
  .superRefine((definition, ctx) => {
    if (definition.kind === 'faisca_game') {
      const issue = faiscaGameSolutionIssue(definition.config, definition.solution)
      if (issue) ctx.addIssue({ code: 'custom', path: ['solution'], message: issue })
    }
    if (definition.kind === 'pieces') {
      try {
        const arrangement = parseActivityPiecesArrangement(
          definition.config.challenge,
          definition.solution.referenceArrangement,
        )
        if (
          definition.config.challenge.pecas.some(
            (piece) => !Object.hasOwn(arrangement.poses, piece.id),
          )
        )
          throw new Error('A referência precisa conter todas as peças.')
      } catch (error) {
        ctx.addIssue({
          code: 'custom',
          path: ['solution', 'referenceArrangement'],
          message: error instanceof Error ? error.message : 'Montagem de referência inválida.',
        })
      }
    }
    if (
      definition.kind === 'choice' &&
      (definition.config.estimate === undefined) !==
        (definition.solution.estimateBand === undefined)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['solution', 'estimateBand'],
        message: 'As faixas da estimativa e a faixa certa vêm juntas.',
      })
    if (definition.kind === 'choice') {
      const ids = new Set(definition.config.choices.map((choice) => choice.id))
      if (!ids.has(definition.solution.answerId))
        ctx.addIssue({
          code: 'custom',
          path: ['solution', 'answerId'],
          message: 'A resposta correta precisa pertencer às alternativas.',
        })
      if (Object.keys(definition.solution.feedbackByChoiceId).some((id) => !ids.has(id)))
        ctx.addIssue({
          code: 'custom',
          path: ['solution', 'feedbackByChoiceId'],
          message: 'A devolutiva precisa pertencer a uma alternativa existente.',
        })
      for (const id of ids)
        if (
          id !== definition.solution.answerId &&
          !Object.hasOwn(definition.solution.feedbackByChoiceId, id)
        )
          ctx.addIssue({
            code: 'custom',
            path: ['solution', 'feedbackByChoiceId', id],
            message: 'Escreva uma devolutiva para cada alternativa incorreta.',
          })
    }
    if (definition.kind === 'numeric') {
      if (!definition.config.unit && definition.solution.unitAliases?.length)
        ctx.addIssue({
          code: 'custom',
          path: ['solution', 'unitAliases'],
          message: 'Informe a unidade antes de cadastrar outros nomes para ela.',
        })
      if (
        definition.config.acceptedForms.length === 1 &&
        definition.config.acceptedForms[0] === 'integer' &&
        Math.abs(Math.round(definition.solution.value) - definition.solution.value) >
          definition.solution.tolerance
      )
        ctx.addIssue({
          code: 'custom',
          path: ['config', 'acceptedForms'],
          message: 'A solução precisa poder ser escrita no formato inteiro solicitado.',
        })
    }
    if (definition.kind === 'ordering') {
      const ids = new Set(definition.config.steps.map((step) => step.id))
      if (definition.solution.mode === 'exact') {
        if (
          definition.solution.order.length !== ids.size ||
          definition.solution.order.some((id) => !ids.has(id))
        )
          ctx.addIssue({
            code: 'custom',
            path: ['solution', 'order'],
            message: 'A solução precisa usar todos os passos, uma vez cada.',
          })
      } else {
        const constraints = definition.solution.constraints
        if (
          constraints.some(
            ([before, after]) => before === after || !ids.has(before) || !ids.has(after),
          ) ||
          new Set(constraints.map(([before, after]) => `${before}:${after}`)).size !==
            constraints.length
        ) {
          ctx.addIssue({
            code: 'custom',
            path: ['solution', 'constraints'],
            message: 'Use dependências diferentes entre passos existentes.',
          })
          return
        }
        const pending = new Set(ids)
        while (pending.size) {
          const ready = [...pending].filter(
            (id) => !constraints.some(([before, after]) => after === id && pending.has(before)),
          )
          if (ready.length === 0) {
            ctx.addIssue({
              code: 'custom',
              path: ['solution', 'constraints'],
              message: 'As dependências não podem formar um ciclo.',
            })
            break
          }
          for (const id of ready) pending.delete(id)
        }
      }
    }
    if (definition.kind === 'pattern') {
      const { config, solution } = definition
      if (config.representation !== solution.mode) {
        ctx.addIssue({
          code: 'custom',
          path: ['solution'],
          message: 'A regra precisa corresponder à representação mostrada.',
        })
        return
      }
      // Configurações inválidas continuam sendo erros de schema, nunca exceções do motor numérico.
      if (solution.mode !== 'machine' && config.terms.some((term) => term.input < 1)) return
      if (
        solution.mode === 'cycle' &&
        solution.symbolIds.some((id) => !config.choices.some((choice) => choice.id === id))
      )
        ctx.addIssue({
          code: 'custom',
          path: ['solution', 'symbolIds'],
          message: 'Cada figura do bloco precisa existir nas escolhas.',
        })
      try {
        if (
          config.terms.some(
            (term) => String(activityPatternTerm(solution, term.input)) !== term.value,
          )
        )
          ctx.addIssue({
            code: 'custom',
            path: ['config', 'terms'],
            message: 'Os exemplos precisam seguir a regra declarada.',
          })
      } catch {
        ctx.addIssue({
          code: 'custom',
          path: ['solution'],
          message: 'A regra e os exemplos precisam respeitar os limites da atividade.',
        })
      }
    }
  })
  .readonly()
export type ActivityInteractionDefinition = z.infer<typeof ActivityInteractionDefinitionSchema>
export type ActivityInteractionProvenance = z.infer<typeof ActivityInteractionProvenanceSchema>

/**
 * "Como você conferiu?" (proposta visual do Arquiteto, 11/12/2026): a explicação curta que a
 * criança escreve ou fala junto da resposta de escolha, número ou padrão. Opcional e fora da
 * correção: só fica guardada com a resposta para quem acompanha.
 */
export const ACTIVITY_CHECKED_MAX = 600
const checked = z.string().max(ACTIVITY_CHECKED_MAX).optional()

export const ActivityInteractionStateSchema = z
  .discriminatedUnion('kind', [
    ActivityFaiscaGameStateSchema,
    ActivityLabStateSchema,
    ActivityPiecesStateSchema,
    z
      .strictObject({
        kind: z.literal('ordering'),
        order: z.array(key).max(ACTIVITY_INTERACTION_ORDER_MAX).refine(unique).readonly(),
      })
      .readonly(),
    z
      .strictObject({
        kind: z.literal('grid_path'),
        commands: z
          .array(z.enum(ACTIVITY_GRID_COMMANDS))
          .max(ACTIVITY_INTERACTION_COMMANDS_MAX)
          .readonly(),
      })
      .readonly(),
    z
      .strictObject({
        kind: z.literal('pattern'),
        answer: z.string().max(ACTIVITY_INTERACTION_ANSWER_MAX),
        checked,
      })
      .readonly(),
    z.strictObject({ kind: z.literal('choice'), choiceId: key.nullable(), checked }).readonly(),
    z
      .strictObject({
        kind: z.literal('numeric'),
        answer: z.string().max(ACTIVITY_NUMERIC_ANSWER_MAX),
        checked,
        /** Prova: a questão ficou em branco (pulada e entregue assim). Conta como respondida. */
        blank: z.literal(true).optional(),
      })
      .readonly(),
    z
      .strictObject({
        kind: z.literal('justification'),
        answer: z.string().max(ACTIVITY_JUSTIFICATION_ANSWER_MAX),
        /** Prova (item c da 2ª fase do Inventor): o desenho e a fala, só a chave e as medidas. */
        drawing: ExamDrawingRefSchema.optional(),
        voice: ExamVoiceRefSchema.optional(),
        /** Prova: o item ficou em branco (pulado e entregue assim). Conta como respondido. */
        blank: z.literal(true).optional(),
        /** Arquiteto: o argumento em três partes (o que vou mostrar, por quê, como conferi). A
         * `answer` é a junção delas, para o relatório e o avaliador. */
        parts: z
          .strictObject({
            claim: z.string().max(ACTIVITY_JUSTIFICATION_PART_MAX),
            reason: z.string().max(ACTIVITY_JUSTIFICATION_PART_MAX),
            check: z.string().max(ACTIVITY_JUSTIFICATION_PART_MAX),
          })
          .readonly()
          .optional(),
        /** Arquiteto: a nota que a criança se dá depois de revisar com os critérios. */
        selfGrade: z.union([z.literal(10), z.literal(6), z.literal(2), z.literal(0)]).optional(),
      })
      .readonly(),
  ])
  .readonly()
export type ActivityInteractionState = z.infer<typeof ActivityInteractionStateSchema>

export const ACTIVITY_INTERACTION_MARKS_MAX = 60
export const ActivityInteractionMarksSchema = z
  .array(z.string().regex(/^[a-z0-9][a-z0-9_,-]{0,39}$/))
  .min(1)
  .max(ACTIVITY_INTERACTION_MARKS_MAX)
  .readonly()

export const ActivityInteractionEvaluationSchema = z
  .strictObject({
    result: z.enum(['passed', 'not_yet', 'recorded']),
    feedback: z.string().trim().min(1).max(ACTIVITY_INTERACTION_FEEDBACK_MAX),
    summary: z.string().min(1).max(1_200),
    review: ActivityInteractionReviewSchema.optional(),
    /** O que a tela destaca depois da conferência (ids públicos de figuras, cartas, casas). */
    marks: ActivityInteractionMarksSchema.optional(),
  })
  .refine((evaluation) => !evaluation.review || evaluation.result === 'recorded', {
    path: ['review'],
    message: 'A referência da justificativa só acompanha uma resposta registrada.',
  })
  .readonly()
export type ActivityInteractionEvaluation = z.infer<typeof ActivityInteractionEvaluationSchema>

/** Lista de permitidos. Nem solution nem provenance viajam à criança. */
export function toLearnerActivityInteraction(
  definition: ActivityInteractionDefinition,
): LearnerActivityInteraction {
  const parsed = ActivityInteractionDefinitionSchema.parse(definition)
  return LearnerActivityInteractionSchema.parse({
    kind: parsed.kind,
    version: parsed.version,
    prompt: parsed.prompt,
    hints: parsed.hints,
    config: parsed.config,
    ...(parsed.figure ? { figure: parsed.figure } : {}),
    ...(parsed.representationTools ? { representationTools: parsed.representationTools } : {}),
  })
}

export function createActivityInteractionState(
  definition: LearnerActivityInteraction,
): ActivityInteractionState {
  switch (definition.kind) {
    case 'faisca_game':
      return createFaiscaGameState(definition.config)
    case 'lab':
      return createActivityLabState(definition.config)
    case 'pieces':
      return createActivityPiecesState(definition.config)
    case 'ordering':
      return { kind: 'ordering', order: definition.config.steps.map((step) => step.id) }
    case 'grid_path':
      return { kind: 'grid_path', commands: [] }
    case 'pattern':
      return { kind: 'pattern', answer: '' }
    case 'choice':
      return { kind: 'choice', choiceId: null }
    case 'numeric':
      return { kind: 'numeric', answer: '' }
    case 'justification':
      return { kind: 'justification', answer: '' }
  }
}

/** Estado incompleto é salvável; campos extras, ids desconhecidos e comandos proibidos não são. */
export function parseActivityInteractionState(
  definition: ActivityInteractionDefinition | LearnerActivityInteraction,
  raw: unknown,
): ActivityInteractionState {
  const state = ActivityInteractionStateSchema.parse(raw)
  if (state.kind !== definition.kind)
    throw new Error('A resposta pertence a outro tipo de atividade.')
  if (
    definition.kind === 'ordering' &&
    state.kind === 'ordering' &&
    state.order.some((id) => !definition.config.steps.some((step) => step.id === id))
  )
    throw new Error('A resposta contém um passo que não pertence à atividade.')
  if (
    definition.kind === 'grid_path' &&
    state.kind === 'grid_path' &&
    (state.commands.length > definition.config.maxCommands ||
      state.commands.some((command) => !definition.config.allowedCommands.includes(command)))
  )
    throw new Error('A sequência contém um comando não permitido ou está longa demais.')
  if (
    definition.kind === 'pattern' &&
    state.kind === 'pattern' &&
    definition.config.answerKind === 'choice' &&
    state.answer !== '' &&
    !definition.config.choices.some((choice) => choice.id === state.answer)
  )
    throw new Error('A resposta precisa ser uma das figuras desta atividade.')
  if (
    definition.kind === 'choice' &&
    state.kind === 'choice' &&
    state.choiceId !== null &&
    !definition.config.choices.some((choice) => choice.id === state.choiceId)
  )
    throw new Error('A resposta precisa ser uma das alternativas desta atividade.')
  if (
    definition.kind === 'justification' &&
    state.kind === 'justification' &&
    state.answer.length > definition.config.maxLength
  )
    throw new Error('A justificativa ultrapassa o limite desta atividade.')
  if (state.kind === 'numeric' && state.blank && state.answer !== '')
    throw new Error('Uma questão em branco não pode ter uma resposta.')
  if (
    state.kind === 'justification' &&
    state.blank &&
    (state.answer.trim() !== '' ||
      state.drawing ||
      state.voice ||
      state.selfGrade !== undefined ||
      (state.parts && Object.values(state.parts).some((part) => part.trim() !== '')))
  )
    throw new Error('Uma questão em branco não pode ter uma resposta.')
  if (
    state.kind === 'justification' &&
    state.parts &&
    state.answer !==
      justificationPartsAnswer(
        state.parts,
        definition.kind === 'justification' ? definition.config.partPrompts : undefined,
      )
  )
    throw new Error('A resposta precisa juntar as três partes do argumento.')
  if (definition.kind === 'lab') return parseActivityLabState(definition.config, state)
  if (definition.kind === 'pieces') return parseActivityPiecesState(definition.config, state)
  if (definition.kind === 'faisca_game') return parseFaiscaGameState(definition.config, state)
  return state
}
