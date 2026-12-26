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
  type FinanceTier,
  intermediateGames,
} from '@sistemazero/core/activity-games/construtor-financas'
import {
  inventorAdvancedGames,
  inventorGames,
  inventorIntermediateGames,
  inventorTitle,
} from '@sistemazero/core/activity-games/inventor-financas'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import type {
  FinanceEdition,
  FinanceProgress,
} from '@sistemazero/member-shell/components/activity-library/games/construtor-financeira/screen'

/** O que o mapa e os jogos leem de um jogo de Educação financeira, igual do Construtor ao Realizador. */
export interface JogoDeFinancas {
  title: string
  /** O assunto, onde o título é o de uma situação (do Arquiteto Intermediário em diante). */
  original?: string
  skill?: string
  objective?: string
  words: readonly string[]
  rounds: readonly { h: string; ask?: string; forecast?: readonly string[] }[]
}
export type FaixaDeFinancas = Exclude<AgeBand, 'faisca' | 'explorador'>
interface Edicao {
  faixa: FaixaDeFinancas
  nivel: FinanceTier
  jogos: readonly JogoDeFinancas[]
}

const EDICOES: Record<FinanceEdition, Edicao> = {
  basico: { faixa: 'construtor', nivel: 'basico', jogos: constructorGames },
  intermediario: { faixa: 'construtor', nivel: 'intermediario', jogos: intermediateGames },
  avancado: { faixa: 'construtor', nivel: 'avancado', jogos: advancedGames },
  inventor: { faixa: 'inventor', nivel: 'basico', jogos: inventorGames },
  'inventor-intermediario': {
    faixa: 'inventor',
    nivel: 'intermediario',
    jogos: inventorIntermediateGames,
  },
  'inventor-avancado': { faixa: 'inventor', nivel: 'avancado', jogos: inventorAdvancedGames },
  arquiteto: { faixa: 'arquiteto', nivel: 'basico', jogos: arquitetoGames },
  'arquiteto-intermediario': {
    faixa: 'arquiteto',
    nivel: 'intermediario',
    jogos: arquitetoIntermediateGames,
  },
  'arquiteto-avancado': { faixa: 'arquiteto', nivel: 'avancado', jogos: arquitetoAdvancedGames },
  visionario: { faixa: 'visionario', nivel: 'basico', jogos: visionarioGames },
  'visionario-intermediario': {
    faixa: 'visionario',
    nivel: 'intermediario',
    jogos: visionarioIntermediateGames,
  },
  'visionario-avancado': {
    faixa: 'visionario',
    nivel: 'avancado',
    jogos: visionarioAdvancedGames,
  },
  realizador: { faixa: 'realizador', nivel: 'basico', jogos: realizadorGames },
  'realizador-intermediario': {
    faixa: 'realizador',
    nivel: 'intermediario',
    jogos: realizadorIntermediateGames,
  },
  'realizador-avancado': { faixa: 'realizador', nivel: 'avancado', jogos: realizadorAdvancedGames },
}
// Do Inventor em diante o Básico não leva nível no título nem na configuração do jogo.
const acimaDoBasico = (nivel: FinanceTier) => (nivel === 'basico' ? undefined : nivel)
const NO_CATALOGO: Record<FaixaDeFinancas, (nome: string, nivel: FinanceTier) => string> = {
  construtor: constructorTitle,
  inventor: (nome, nivel) => inventorTitle(nome, acimaDoBasico(nivel)),
  arquiteto: (nome, nivel) => arquitetoTitle(nome, acimaDoBasico(nivel)),
  visionario: (nome, nivel) => visionarioTitle(nome, acimaDoBasico(nivel)),
  realizador: (nome, nivel) => realizadorTitle(nome, acimaDoBasico(nivel)),
}

const titles = new Map(
  (Object.entries(EDICOES) as [FinanceEdition, Edicao][]).flatMap(
    ([tier, { faixa, nivel, jogos }]) =>
      jogos.map(
        ({ title }, i) => [NO_CATALOGO[faixa](title, nivel), { game: i + 1, tier }] as const,
      ),
  ),
)
export const financeEdition = (tier: FinanceEdition) => EDICOES[tier]
export const financeSize = (tier: FinanceEdition) => EDICOES[tier].jogos.length
export const financeNumber = (title: string) => titles.get(title)?.game
export const financeTier = (title: string) => titles.get(title)?.tier
/** Onde o projeto e os registros desta pessoa, nesta biblioteca, ficam guardados na aba. */
export const chaveDoProjeto = (subjectKey: string | null | undefined, library: string) =>
  subjectKey ? `${subjectKey}.${library}` : undefined

export function financeLibrary(items: readonly { title: string }[]) {
  const tier = financeTier(items[0]?.title ?? '')
  return tier && items.every((i) => financeTier(i.title) === tier) ? tier : undefined
}
const mecanica = (faixa: FaixaDeFinancas) => `fin_${faixa}` as const
export function financeGame(content: LearnerActivityContent) {
  if (content.interactionPolicy?.mode !== 'mastery' || content.steps.length !== 3) return
  const game = financeNumber(content.title)
  const tier = financeTier(content.title)
  if (!game || !tier) return
  const { faixa, nivel } = EDICOES[tier]
  for (const [index, { workspace }] of content.steps.entries()) {
    if (workspace.kind !== 'interactive' || workspace.interaction.kind !== 'faisca_game') return
    const c = workspace.interaction.config
    if (
      (c.mechanic !== 'fin_construtor' &&
        c.mechanic !== 'fin_inventor' &&
        c.mechanic !== 'fin_arquiteto' &&
        c.mechanic !== 'fin_visionario' &&
        c.mechanic !== 'fin_realizador') ||
      c.mechanic !== mecanica(faixa) ||
      (c.tier ?? 'basico') !== nivel ||
      c.game !== game ||
      c.round !== index + 1
    )
      return
  }
  return game
}
export const empty = (): FinanceProgress => ({ last: 1, rounds: {}, done: {}, draft: {} })
export function financeProgress(view: ActivityPlayerView) {
  const progress = empty()
  const game = financeGame(view.content)
  const tier = financeTier(view.content.title)
  if (!game || !tier) return progress
  const expected = mecanica(EDICOES[tier].faixa)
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
