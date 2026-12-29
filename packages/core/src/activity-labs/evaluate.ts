import { getActivityLabEngine } from './engine/registry'
import type { ActivityLabConfig, ActivityLabSolution } from './schemas'
import {
  ActivityLabConfigSchema,
  ActivityLabSolutionSchema,
  isActivityLabAnswered,
  parseActivityLabState,
} from './schemas'

/** Somente servidor: nunca recebe uma definição fornecida pela criança. */
export function evaluateActivityLab(
  configInput: ActivityLabConfig,
  solutionInput: ActivityLabSolution,
  raw: unknown,
) {
  const config = ActivityLabConfigSchema.parse(configInput)
  const solution = ActivityLabSolutionSchema.parse(solutionInput)
  const state = parseActivityLabState(config, raw)
  if (!isActivityLabAnswered(config, state))
    return {
      result: 'not_yet' as const,
      feedback:
        'Registre sua previsão, o que observou e como pensou. Depois responda também ao novo caso.',
      summary: 'Investigação ainda em andamento.',
    }
  const tool = getActivityLabEngine(config.launch.family)
  const main = tool.assess(config.launch, state.toolState, state.answer)
  const transfer = tool.assess(config.transfer.launch, state.transferState, state.transferAnswer)
  const summary = `Investigação: ${main.summary}\nNovo caso: ${transfer.summary}`.slice(0, 1_200)
  if (main.correct === false || transfer.correct === false)
    return {
      result: 'not_yet' as const,
      feedback: `Investigação: ${main.message}\nNovo caso: ${transfer.message}`.slice(0, 4_000),
      summary,
    }
  if (main.correct === null || transfer.correct === null)
    return {
      result: 'recorded' as const,
      feedback: solution.explanation,
      summary,
      review: { rubric: solution.rubric, transferRubric: solution.transferRubric },
    }
  return {
    result: 'recorded' as const,
    review: { rubric: solution.rubric, transferRubric: solution.transferRubric },
    feedback: `Investigação: ${main.message}\nNovo caso: ${transfer.message}`.slice(0, 4_000),
    summary,
  }
}
