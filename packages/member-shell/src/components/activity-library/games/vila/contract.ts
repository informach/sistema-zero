import type { VilaPlay, VilaTier } from '@sistemazero/core/activity-games/vila'
export type VilaProgress = {
  won: string[]
  drafts: Record<string, { touched: number; play?: VilaPlay }>
  area?: number
}
export type VilaReply = {
  passed: boolean
  retryReason?: boolean
  completedGames?: number[]
  feedback?: string | null
}
export type VilaOptions = {
  screen: 'map' | 'sheet' | 'attempt' | 'field'
  tier?: VilaTier
  game?: number
  level?: number
  progress?: VilaProgress
  locked?: boolean
  completed?: boolean
  noNext?: boolean
  start?: (level: number) => void
  /** O nome da saída do mapa (sem ele, "Voltar às bibliotecas"). */
  exitLabel?: string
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
