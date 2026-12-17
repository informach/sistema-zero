import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import {
  VILA_AVANCADO,
  VILA_INTERMEDIARIO,
  VILA_MISSOES,
  type VilaTier,
  vilaTitle,
} from '@sistemazero/core/activity-games/vila'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import type { VilaProgress } from '@sistemazero/member-shell/components/activity-library/games/vila/screen'

const titles = new Map<string, { game: number; tier: VilaTier }>([
  ...VILA_MISSOES.map(
    (g) => [vilaTitle(g.title), { game: g.id, tier: 'basico' as const }] as const,
  ),
  ...VILA_AVANCADO.map(
    (g) => [vilaTitle(g.title, 'avancado'), { game: g.id, tier: 'avancado' as const }] as const,
  ),
  ...VILA_INTERMEDIARIO.map(
    (g) =>
      [
        vilaTitle(g.title, 'intermediario'),
        { game: g.id, tier: 'intermediario' as const },
      ] as const,
  ),
])
export const vilaNumber = (title: string) => titles.get(title)?.game
export function vilaTier(items: readonly { title: string }[]) {
  const tier = items[0] && titles.get(items[0].title)?.tier
  return tier && items.every((i) => titles.get(i.title)?.tier === tier) ? tier : undefined
}
export function vilaGame(content: LearnerActivityContent) {
  if (content.interactionPolicy?.mode !== 'mastery' || content.steps.length !== 3) return
  let game: number | undefined
  let tier: VilaTier | undefined
  for (const [level, { workspace }] of content.steps.entries()) {
    if (workspace.kind !== 'interactive' || workspace.interaction.kind !== 'faisca_game') return
    const config = workspace.interaction.config
    if (config.mechanic !== 'vila' || config.round !== level + 1) return
    game ??= config.game
    tier ??= config.tier ?? 'basico'
    if (config.game !== game || tier !== (config.tier ?? 'basico')) return
  }
  return game && tier ? { game, tier } : undefined
}
export function vilaProgress(view: ActivityPlayerView, includePassed = false): VilaProgress {
  const game = vilaGame(view.content)?.game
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
