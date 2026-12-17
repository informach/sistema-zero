import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { VILA_MISSOES, vilaTitle } from '@sistemazero/core/activity-games/vila'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import type { VilaProgress } from '@sistemazero/member-shell/components/activity-library/games/vila/screen'

const titles = new Map(VILA_MISSOES.map((g) => [vilaTitle(g.title), g.id]))
export const vilaNumber = (title: string) => titles.get(title)
export function vilaGame(content: LearnerActivityContent) {
  if (content.interactionPolicy?.mode !== 'mastery' || content.steps.length !== 3) return
  let game: number | undefined
  for (const [level, { workspace }] of content.steps.entries()) {
    if (workspace.kind !== 'interactive' || workspace.interaction.kind !== 'faisca_game') return
    const config = workspace.interaction.config
    if (config.mechanic !== 'vila' || config.round !== level + 1) return
    game ??= config.game
    if (config.game !== game) return
  }
  return game
}
export function vilaProgress(view: ActivityPlayerView, includePassed = false): VilaProgress {
  const game = vilaGame(view.content)
  const state: VilaProgress = { won: [], drafts: {} }
  if (!game) return state
  for (const [level, step] of view.content.steps.entries()) {
    const key = game + '-' + level
    const interaction = view.interactions?.find((i) => i.stepId === step.id)
    const done = view.steps.some((s) => s.stepId === step.id && s.done)
    if (done) state.won.push(key)
    const stored = interaction?.state
    if (
      interaction &&
      (!done || includePassed) &&
      stored?.kind === 'faisca_game' &&
      stored.play.mechanic === 'vila'
    )
      state.drafts[key] = { play: stored.play, touched: Date.parse(interaction.recordedAt) }
  }
  return state
}
