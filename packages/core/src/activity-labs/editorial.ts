import { ACTIVITY_LAB_ENGINE_VERSION, ACTIVITY_LAB_SOURCE_COMMIT } from './catalog'
import { getActivityLabEngine } from './engine/registry'
import type { ToolActivity } from './engine/types'
import {
  ActivityLabConfigSchema,
  ActivityLabLaunchSchema,
  ActivityLabSolutionSchema,
} from './schemas'
import type { ToolLaunch } from './types'

/** Projeção explícita: a pergunta da etapa Explicar é pública; a rubrica fica na solução. */
function publicActivity(activity: ToolActivity) {
  return {
    title: activity.title,
    prompt: activity.prompt,
    prediction: activity.prediction,
    observation: activity.observation,
    explanationPrompt: activity.explanation,
    answerLabel: activity.answerLabel,
    ...(activity.answerHint ? { answerHint: activity.answerHint } : {}),
    ...(activity.choices ? { choices: activity.choices } : {}),
    ...(activity.answerKeys ? { inputSymbols: activity.answerKeys } : {}),
  }
}

/** Autoria privada de uma atividade completa com os dois casos originais e proveniência fixada. */
export function createActivityLabInteraction(input: ToolLaunch) {
  const launch = ActivityLabLaunchSchema.parse(input)
  const transferLaunch = { ...launch, variant: launch.variant === 0 ? (1 as const) : (0 as const) }
  const tool = getActivityLabEngine(launch.family)
  const activity = tool.activity(launch)
  const transfer = tool.activity(transferLaunch)
  const config = ActivityLabConfigSchema.parse({
    launch,
    activity: publicActivity(activity),
    initialState: tool.parse(launch, activity.initialState),
    transfer: {
      launch: transferLaunch,
      activity: publicActivity(transfer),
      initialState: tool.parse(transferLaunch, transfer.initialState),
    },
  })
  const solution = ActivityLabSolutionSchema.parse({
    engineVersion: ACTIVITY_LAB_ENGINE_VERSION,
    explanation:
      'Sua investigação foi registrada. Compare a montagem e o novo caso com os pontos para reflexão.',
    rubric: activity.rubric,
    transferRubric: transfer.rubric,
  })
  return {
    version: 1 as const,
    kind: 'lab' as const,
    prompt: activity.prompt,
    hints: [] as string[],
    config,
    solution,
    provenance: {
      repository: 'informach/informach-apps',
      commit: ACTIVITY_LAB_SOURCE_COMMIT,
      path: 'apps/missao-saber/src/features/labs/runtime',
      sourceActivityId: `${launch.family}.${launch.mode}`,
      sourceVersion: 1,
      adaptationVersion: 1,
    },
  }
}
