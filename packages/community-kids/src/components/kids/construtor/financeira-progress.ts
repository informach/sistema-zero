import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import {
  constructorGames,
  constructorTitle,
} from '@sistemazero/core/activity-games/construtor-financas'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import type { FinanceProgress } from '@sistemazero/member-shell/components/activity-library/games/construtor-financeira/screen'

const titles = new Map(constructorGames.map((g, i) => [constructorTitle(g.title), i + 1]))
export const financeNumber = (title: string) => titles.get(title)
export function financeGame(content: LearnerActivityContent) {
  if (content.interactionPolicy?.mode !== 'mastery' || content.steps.length !== 3) return
  const game = financeNumber(content.title)
  if (!game) return
  for (const [index, { workspace }] of content.steps.entries()) {
    if (workspace.kind !== 'interactive' || workspace.interaction.kind !== 'faisca_game') return
    const c = workspace.interaction.config
    if (c.mechanic !== 'fin_construtor' || c.game !== game || c.round !== index + 1) return
  }
  return game
}
export const empty = (): FinanceProgress => ({ last: 1, rounds: {}, done: {}, draft: {} })
export function financeProgress(view: ActivityPlayerView) {
  const game = financeGame(view.content)
  const progress = empty()
  if (!game) return progress
  progress.last = game
  let touched = -1
  for (const [level, step] of view.content.steps.entries()) {
    const key = game + '-' + level
    const interaction = view.interactions?.find((i) => i.stepId === step.id)
    const done = view.steps.some((s) => s.stepId === step.id && s.done)
    if (done) progress.done[key] = 1
    const stored = interaction?.state
    if (
      interaction &&
      stored?.kind === 'faisca_game' &&
      stored.play.mechanic === 'fin_construtor'
    ) {
      progress.draft[key] = { play: stored.play, feedback: interaction.feedback }
      const at = Date.parse(interaction.recordedAt)
      if (!done && at > touched) {
        progress.rounds[game] = level
        touched = at
      }
    }
  }
  return progress
}
