'use client'
import type {
  ConstructorPlay,
  FinanceTier,
} from '@sistemazero/core/activity-games/construtor-financas'
import type { InventorPlay } from '@sistemazero/core/activity-games/inventor-financas'
import { lazy, type ReactNode, Suspense, useEffect, useRef } from 'react'
import { registerLessonMedia, requestLessonMediaFocus } from '../../../../lib/lesson-media-focus'
import { useNarracaoZappy } from '../../../use-narracao-zappy'

export type FinanceEdition =
  | FinanceTier
  | 'visionario-avancado'
  | 'visionario-intermediario'
  | 'realizador-avancado'
  | 'realizador-intermediario'
  | 'realizador'
  | 'visionario'
  | 'arquiteto-avancado'
  | 'arquiteto-intermediario'
  | 'arquiteto'
  | 'inventor'
  | 'inventor-intermediario'
  | 'inventor-avancado'
export type FinancePlay =
  | import('@sistemazero/core/activity-games/arquiteto-financas').VisionarioPlay
  | import('@sistemazero/core/activity-games/arquiteto-financas').RealizadorPlay
  | ConstructorPlay
  | InventorPlay
  | import('@sistemazero/core/activity-games/arquiteto-financas').ArquitetoPlay
export type FinanceProgress = {
  done: Record<string, number>
  draft: Record<string, { play: FinancePlay; feedback?: string | null }>
  last: number
  rounds: Record<number, number>
}
export type FinanceReply = { passed: boolean; feedback?: string | null; marks?: readonly string[] }
type Options = {
  tier?: FinanceEdition
  projectKey?: string
  attemptId?: string
  screen: 'map' | 'attempt' | 'field'
  extra?: ReactNode
  warning?: boolean
  game?: number
  level?: number
  locked?: boolean
  progress: FinanceProgress
  noNext?: boolean
  open?: (game: number) => Promise<void> | void
  exit?: () => Promise<void> | void
  restart?: () => Promise<void>
  onChange?: (play: FinancePlay) => void
  onRound?: (level: number) => void
  onHint?: (level: number) => void
  save?: (level: number, play: FinancePlay) => Promise<void>
  submit?: (level: number, play: FinancePlay) => Promise<FinanceReply>
}
export type FinanceHost = Options & { speak: (texts: string[]) => void; stop: () => void }
const Screen = lazy(async () => {
  const { mountFinance } = await import('./board.js')
  function Mounted(options: Options) {
    const node = useRef<HTMLDivElement>(null)
    const dialog = useRef<HTMLDialogElement>(null)
    const voice = useNarracaoZappy()
    const latest = useRef({ options, voice })
    latest.current = { options, voice }
    const update = useRef<((speaking: boolean, failed: boolean) => void) | null>(null)
    const { screen, game, level, tier, projectKey } = options
    useEffect(() => {
      const host = node.current
      if (!host) return
      const modal = dialog.current
      const prior = document.body.style.overflow
      if (modal) {
        modal.showModal()
        document.body.style.overflow = 'hidden'
      }
      const owner = Symbol('financas-construtor')
      const stop = () => latest.current.voice.parar()
      const cleanup = registerLessonMedia(owner, stop, { tipo: 'fala' })
      const board = mountFinance(host, {
        ...latest.current.options,
        screen,
        tier,
        projectKey,
        game,
        level,
        onChange: (p: FinancePlay) => latest.current.options.onChange?.(p),
        speak: (texts: string[]) => {
          void requestLessonMediaFocus(owner)
          latest.current.voice.falar(texts)
        },
        stop,
      })
      update.current = board.audio
      return () => {
        update.current = null
        board.destroy()
        cleanup()
        if (modal) {
          modal.close()
          document.body.style.overflow = prior
        }
      }
    }, [screen, game, level, tier, projectKey])
    useEffect(() => {
      update.current?.(voice.carregando || voice.falando, voice.indisponivel)
    }, [voice.carregando, voice.falando, voice.indisponivel])
    const body = (
      <div
        ref={node}
        inert={options.locked}
        style={{ height: screen === 'field' ? 'min(780px,90dvh)' : '100%', width: '100%' }}
      />
    )
    if (screen === 'field') return body
    return (
      <dialog
        ref={dialog}
        aria-label={
          tier === 'realizador-avancado'
            ? 'Educação financeira · Realizador · Avançado'
            : tier === 'realizador-intermediario'
              ? 'Educação financeira · Realizador · Intermediário'
              : tier === 'realizador'
                ? 'Educação financeira · Realizador · Básico'
                : tier === 'visionario-avancado'
                  ? 'Educação financeira · Visionário · Avançado'
                  : tier === 'visionario-intermediario'
                    ? 'Educação financeira · Visionário · Intermediário'
                    : tier === 'visionario'
                      ? 'Educação financeira · Visionário · Básico'
                      : tier === 'arquiteto-avancado'
                        ? 'Educação financeira · Arquiteto · Avançado'
                        : tier === 'arquiteto-intermediario'
                          ? 'Educação financeira · Arquiteto · Intermediário'
                          : tier === 'arquiteto'
                            ? 'Educação financeira · Arquiteto · Básico'
                            : tier === 'inventor-avancado'
                              ? 'Educação financeira · Inventor · Avançado'
                              : tier === 'inventor-intermediario'
                                ? 'Educação financeira · Inventor · Intermediário'
                                : tier === 'inventor'
                                  ? 'Educação financeira · Inventor · Básico'
                                  : 'Educação financeira · Construtor · ' +
                                    (tier === 'avancado'
                                      ? 'Avançado'
                                      : tier === 'intermediario'
                                        ? 'Intermediário'
                                        : 'Básico')
        }
        onCancel={(e) => e.preventDefault()}
        style={{
          position: 'fixed',
          inset: 0,
          width: '100%',
          height: '100%',
          maxWidth: '100%',
          maxHeight: '100%',
          padding: 0,
          border: 0,
          margin: 0,
          background: '#edf3ff',
        }}
      >
        {body}
        {options.extra}
      </dialog>
    )
  }
  return { default: Mounted }
})
export function FinanceScreen(props: Options) {
  return (
    <Suspense fallback={<p role="status">Abrindo a atividade…</p>}>
      <Screen {...props} />
    </Suspense>
  )
}
