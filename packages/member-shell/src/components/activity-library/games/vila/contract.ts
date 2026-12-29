import type { carregarMissoesDaVila } from '@sistemazero/core/activity-games/edicoes-vila'
import type { VilaPlay, VilaTier } from '@sistemazero/core/activity-games/vila'
import type { ArtesDaTela } from '../moldura-das-financas/tela'

export type VilaProgress = {
  won: string[]
  drafts: Record<string, { touched: number; play?: VilaPlay }>
}
export type VilaReply = {
  passed: boolean
  retryReason?: boolean
  completedGames?: number[]
  feedback?: string | null
}
export type VilaOptions = {
  missoes: Awaited<ReturnType<typeof carregarMissoesDaVila>>
  /** A ficha antes de jogar (`sheet`), o jogo (`attempt`) ou o jogo dentro de uma aula (`field`). */
  screen: 'sheet' | 'attempt' | 'field'
  tier?: VilaTier
  /** As figuras da festa e do "Para o adulto", na idade da faixa. */
  artes?: ArtesDaTela
  game?: number
  level?: number
  progress?: VilaProgress
  locked?: boolean
  completed?: boolean
  noNext?: boolean
  start?: (level: number) => void
  exit?: () => void | Promise<void>
  open?: (game: number) => void | Promise<void>
  submit?: (level: number, play: VilaPlay) => Promise<VilaReply>
  save?: (level: number, play: VilaPlay) => Promise<void>
  onChange?: (level: number, play: VilaPlay) => void
  onRound?: (level: number) => void
  onHint?: (level: number) => void
  restart?: () => void | Promise<void>
  speak: (texts: string[]) => void
  speaking: () => boolean
  stop: () => void
}
