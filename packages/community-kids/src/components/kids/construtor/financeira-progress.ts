import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import {
  arquitetoAdvancedGames,
  arquitetoGames,
  arquitetoIntermediateGames,
  arquitetoTitle,
  realizadorAdvancedGames,
  realizadorGames,
  realizadorIntermediateGames,
  realizadorTitle,
  visionarioAdvancedGames,
  visionarioGames,
  visionarioIntermediateGames,
  visionarioTitle,
} from '@sistemazero/core/activity-games/arquiteto-financas'
import {
  advancedGames,
  constructorGames,
  constructorTitle,
  intermediateGames,
} from '@sistemazero/core/activity-games/construtor-financas'
import {
  inventorAdvancedGames,
  inventorGames,
  inventorIntermediateGames,
  inventorTitle,
} from '@sistemazero/core/activity-games/inventor-financas'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import type {
  FinanceEdition,
  FinanceProgress,
} from '@sistemazero/member-shell/components/activity-library/games/construtor-financeira/screen'

const titles = new Map<string, { game: number; tier: FinanceEdition }>()
for (const tier of ['basico', 'intermediario', 'avancado'] as const) {
  const games =
    tier === 'avancado' ? advancedGames : tier === 'basico' ? constructorGames : intermediateGames
  games.forEach((g, i) => {
    titles.set(constructorTitle(g.title, tier), { game: i + 1, tier })
  })
}
inventorGames.forEach((g, i) => {
  titles.set(inventorTitle(g.title), { game: i + 1, tier: 'inventor' })
})
inventorIntermediateGames.forEach((g, i) => {
  titles.set(inventorTitle(g.title, 'intermediario'), {
    game: i + 1,
    tier: 'inventor-intermediario',
  })
})
inventorAdvancedGames.forEach((g, i) => {
  titles.set(inventorTitle(g.title, 'avancado'), { game: i + 1, tier: 'inventor-avancado' })
})
arquitetoAdvancedGames.forEach((g, i) => {
  titles.set(arquitetoTitle(g.title, 'avancado'), { game: i + 1, tier: 'arquiteto-avancado' })
})
arquitetoIntermediateGames.forEach((g, i) => {
  titles.set(arquitetoTitle(g.title, 'intermediario'), {
    game: i + 1,
    tier: 'arquiteto-intermediario',
  })
})
visionarioAdvancedGames.forEach((g, i) => {
  titles.set(visionarioTitle(g.title, 'avancado'), { game: i + 1, tier: 'visionario-avancado' })
})
visionarioIntermediateGames.forEach((g, i) => {
  titles.set(visionarioTitle(g.title, 'intermediario'), {
    game: i + 1,
    tier: 'visionario-intermediario',
  })
})
realizadorAdvancedGames.forEach((g, i) => {
  titles.set(realizadorTitle(g.title, 'avancado'), { game: i + 1, tier: 'realizador-avancado' })
})
realizadorIntermediateGames.forEach((g, i) => {
  titles.set(realizadorTitle(g.title, 'intermediario'), {
    game: i + 1,
    tier: 'realizador-intermediario',
  })
})
realizadorGames.forEach((g, i) => {
  titles.set(realizadorTitle(g.title), { game: i + 1, tier: 'realizador' })
})
visionarioGames.forEach((g, i) => {
  titles.set(visionarioTitle(g.title), { game: i + 1, tier: 'visionario' })
})
arquitetoGames.forEach((g, i) => {
  titles.set(arquitetoTitle(g.title), { game: i + 1, tier: 'arquiteto' })
})
export const financeSize = (tier: FinanceEdition) =>
  Array.from(titles.values()).filter((v) => v.tier === tier).length
export const financeNumber = (title: string) => titles.get(title)?.game
export const financeTier = (title: string) => titles.get(title)?.tier
export function financeLibrary(items: readonly { title: string }[]) {
  const tier = financeTier(items[0]?.title ?? '')
  return tier && items.every((i) => financeTier(i.title) === tier) ? tier : undefined
}
export function financeGame(content: LearnerActivityContent) {
  if (content.interactionPolicy?.mode !== 'mastery' || content.steps.length !== 3) return
  const game = financeNumber(content.title)
  if (!game) return
  for (const [index, { workspace }] of content.steps.entries()) {
    if (workspace.kind !== 'interactive' || workspace.interaction.kind !== 'faisca_game') return
    const c = workspace.interaction.config
    if (
      (c.mechanic !== 'fin_realizador' &&
        c.mechanic !== 'fin_visionario' &&
        c.mechanic !== 'fin_arquiteto' &&
        c.mechanic !== 'fin_inventor' &&
        c.mechanic !== 'fin_construtor') ||
      (c.mechanic === 'fin_realizador'
        ? c.tier
          ? `realizador-${c.tier}`
          : 'realizador'
        : c.mechanic === 'fin_visionario'
          ? c.tier
            ? `visionario-${c.tier}`
            : 'visionario'
          : c.mechanic === 'fin_arquiteto'
            ? c.tier
              ? `arquiteto-${c.tier}`
              : 'arquiteto'
            : c.mechanic === 'fin_inventor'
              ? c.tier
                ? `inventor-${c.tier}`
                : 'inventor'
              : (c.tier ?? 'basico')) !== financeTier(content.title) ||
      c.game !== game ||
      c.round !== index + 1
    )
      return
  }
  return game
}
export const empty = (): FinanceProgress => ({ last: 1, rounds: {}, done: {}, draft: {} })
export function financeProgress(view: ActivityPlayerView) {
  const game = financeGame(view.content)
  const expected = financeTier(view.content.title)?.startsWith('realizador')
    ? 'fin_realizador'
    : financeTier(view.content.title)?.startsWith('visionario')
      ? 'fin_visionario'
      : financeTier(view.content.title)?.startsWith('arquiteto')
        ? 'fin_arquiteto'
        : financeTier(view.content.title)?.startsWith('inventor')
          ? 'fin_inventor'
          : 'fin_construtor'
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
    if (interaction && stored?.kind === 'faisca_game' && stored.play.mechanic === expected) {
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
