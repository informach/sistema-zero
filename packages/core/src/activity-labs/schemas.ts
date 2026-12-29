import { z } from 'zod'
import { ACTIVITY_LAB_ENGINE_VERSION, activityLabChoices, findActivityLabMode } from './catalog'
import { ActivityLabToolStateSchema, parseActivityLabToolState } from './state-value'
import { toolFamilySchema } from './types'

export const ACTIVITY_LAB_STAGES = [
  'prediction',
  'investigate',
  'observe',
  'explain',
  'transfer',
] as const

export const ActivityLabLaunchSchema = z
  .strictObject({
    family: toolFamilySchema,
    mode: z.string().regex(/^[a-z0-9][a-z0-9-]{0,119}$/),
    grade: z.number().int().min(2).max(12),
    variant: z.union([z.literal(0), z.literal(1)]),
  })
  .superRefine((launch, ctx) => {
    const mode = findActivityLabMode(launch)
    if (!mode?.grades.includes(launch.grade))
      ctx.addIssue({
        code: 'custom',
        message: 'Este modo e ano não pertencem ao laboratório selecionado.',
      })
  })
  .readonly()

export const ActivityLabActivitySchema = z
  .strictObject({
    title: z.string().trim().min(1).max(240),
    prompt: z.string().trim().min(1).max(2_000),
    prediction: z.string().trim().min(1).max(1_000),
    observation: z.string().trim().min(1).max(1_000),
    explanationPrompt: z.string().trim().min(1).max(2_000),
    answerLabel: z.string().trim().min(1).max(300),
    answerHint: z.string().trim().min(1).max(1_000).optional(),
    choices: z.array(z.string().trim().min(1).max(300)).min(2).max(16).readonly().optional(),
    inputSymbols: z
      .array(z.enum(['decimal', 'fraction', 'negative', 'power', 'root', 'parentheses']))
      .max(6)
      .refine((values) => new Set(values).size === values.length)
      .readonly()
      .optional(),
  })
  .readonly()

const caseShape = {
  launch: ActivityLabLaunchSchema,
  activity: ActivityLabActivitySchema,
  initialState: ActivityLabToolStateSchema,
}
export const ActivityLabConfigSchema = z
  .strictObject({
    ...caseShape,
    transfer: z.strictObject(caseShape).readonly(),
  })
  .superRefine((config, ctx) => {
    if (
      config.launch.family !== config.transfer.launch.family ||
      config.launch.mode !== config.transfer.launch.mode ||
      config.launch.grade !== config.transfer.launch.grade ||
      config.launch.variant === config.transfer.launch.variant
    )
      ctx.addIssue({
        code: 'custom',
        path: ['transfer', 'launch'],
        message: 'O novo caso precisa usar o mesmo laboratório e a outra variante.',
      })
    for (const [entry, path] of [
      [config, []],
      [config.transfer, ['transfer']],
    ] as const) {
      try {
        parseActivityLabToolState(entry.launch, entry.initialState)
      } catch {
        ctx.addIssue({
          code: 'custom',
          path: [...path, 'initialState'],
          message: 'A montagem inicial não pertence a este modo ou excede seus limites.',
        })
      }
      if (
        JSON.stringify(entry.activity.choices) !== JSON.stringify(activityLabChoices(entry.launch))
      )
        ctx.addIssue({
          code: 'custom',
          path: [...path, 'activity', 'choices'],
          message:
            'As alternativas precisam preservar os valores reconhecidos pelo motor deste modo.',
        })
    }
  })
  .readonly()

const rubric = z.array(z.string().trim().min(1).max(1_600)).min(1).max(6).readonly()
export const ActivityLabSolutionSchema = z
  .strictObject({
    engineVersion: z.literal(ACTIVITY_LAB_ENGINE_VERSION),
    explanation: z.string().trim().min(1).max(4_000),
    rubric,
    transferRubric: rubric,
  })
  .readonly()

export const ActivityLabStateSchema = z
  .strictObject({
    kind: z.literal('lab'),
    stage: z.enum(ACTIVITY_LAB_STAGES),
    toolState: ActivityLabToolStateSchema,
    transferState: ActivityLabToolStateSchema,
    prediction: z.string().max(1_000),
    observation: z.string().max(1_000),
    explanation: z.string().max(2_000),
    answer: z.string().max(1_000),
    transferAnswer: z.string().max(1_000),
  })
  .readonly()

export type ActivityLabConfig = z.infer<typeof ActivityLabConfigSchema>
export type ActivityLabSolution = z.infer<typeof ActivityLabSolutionSchema>
export type ActivityLabState = z.infer<typeof ActivityLabStateSchema>
export type ActivityLabActivity = z.infer<typeof ActivityLabActivitySchema>

export function createActivityLabState(config: ActivityLabConfig): ActivityLabState {
  const valid = ActivityLabConfigSchema.parse(config)
  return {
    kind: 'lab',
    stage: 'prediction',
    toolState: structuredClone(valid.initialState),
    transferState: structuredClone(valid.transfer.initialState),
    prediction: '',
    observation: '',
    explanation: '',
    answer: '',
    transferAnswer: '',
  }
}

export function parseActivityLabState(config: ActivityLabConfig, raw: unknown): ActivityLabState {
  const state = ActivityLabStateSchema.parse(raw)
  const toolState = parseActivityLabToolState(config.launch, state.toolState)
  const transferState = parseActivityLabToolState(config.transfer.launch, state.transferState)
  return { ...state, toolState, transferState }
}

/** Envio completo registra reflexão; o tamanho do texto não comprova compreensão. */
export function isActivityLabAnswered(config: ActivityLabConfig, raw: unknown): boolean {
  let state: ActivityLabState
  try {
    state = parseActivityLabState(config, raw)
  } catch {
    return false
  }
  const validAnswer = (answer: string, choices: readonly string[] | undefined) =>
    answer.trim().length > 0 && (!choices || choices.includes(answer.trim()))
  return (
    state.stage === 'transfer' &&
    [state.prediction, state.observation, state.explanation].every(
      (text) => text.trim().length > 0,
    ) &&
    validAnswer(state.answer, config.activity.choices) &&
    validAnswer(state.transferAnswer, config.transfer.activity.choices)
  )
}
