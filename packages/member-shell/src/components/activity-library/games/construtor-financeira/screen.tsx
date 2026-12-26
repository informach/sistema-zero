'use client'
import type {
  ConstructorPlay,
  FinanceTier,
} from '@sistemazero/core/activity-games/construtor-financas'
import type { InventorPlay } from '@sistemazero/core/activity-games/inventor-financas'
import { libraryLearnerName } from '@sistemazero/core/activity-library/learner-names'
import { type CSSProperties, lazy, Suspense, useEffect, useRef } from 'react'
import { registerLessonMedia, requestLessonMediaFocus } from '../../../../lib/lesson-media-focus'
import { EsperaDaFaixa } from '../../../estados/estados-da-faixa'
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
const editions = {
  basico: 'construtor-basico',
  intermediario: 'construtor-intermediario',
  avancado: 'construtor-avancado',
  inventor: 'inventor-basico',
  'inventor-intermediario': 'inventor-intermediario',
  'inventor-avancado': 'inventor-avancado',
  arquiteto: 'arquiteto-basico',
  'arquiteto-intermediario': 'arquiteto-intermediario',
  'arquiteto-avancado': 'arquiteto-avancado',
  visionario: 'visionario-basico',
  'visionario-intermediario': 'visionario-intermediario',
  'visionario-avancado': 'visionario-avancado',
  realizador: 'realizador-basico',
  'realizador-intermediario': 'realizador-intermediario',
  'realizador-avancado': 'realizador-avancado',
} satisfies Record<FinanceEdition, string>
function financeLabel(tier: FinanceEdition = 'basico') {
  return libraryLearnerName(`educacao-financeira-${editions[tier]}`)?.title ?? 'Educação financeira'
}

export type FinancePlay =
  | import('@sistemazero/core/activity-games/arquiteto-financas').VisionarioPlay
  | import('@sistemazero/core/activity-games/arquiteto-financas').RealizadorPlay
  | ConstructorPlay
  | InventorPlay
  | import('@sistemazero/core/activity-games/arquiteto-financas').ArquitetoPlay
export type FinanceProgress = {
  done: Record<string, number>
  /** Sem a jogada, só diz que a rodada está aberta: é o que as janelas do mapa mostram. */
  draft: Record<string, { play?: FinancePlay; feedback?: string | null }>
  last: number
  rounds: Record<number, number>
}
export type FinanceReply = { passed: boolean; feedback?: string | null; marks?: readonly string[] }
type Options = {
  tier?: FinanceEdition
  projectKey?: string
  attemptId?: string
  /** O jogo (`attempt`), o jogo dentro de uma aula (`field`) ou só uma janela dele (`janela`). */
  screen: 'attempt' | 'field' | 'janela'
  /** Qual janela abrir: `projects`, `goalsR`, `reviewVA`… */
  acao?: string
  onFechar?: () => void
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
export type FinanceHost = Options & {
  speak: (texts: string[]) => void
  stop: () => void
}
const POR_CIMA: CSSProperties = { position: 'fixed', inset: 0, visibility: 'hidden' }
const Screen = lazy(async () => {
  const { mountFinance } = await import('./board.js')
  function Mounted(options: Options) {
    const node = useRef<HTMLDivElement>(null)
    const dialog = useRef<HTMLDialogElement>(null)
    const voice = useNarracaoZappy()
    const latest = useRef({ options, voice })
    latest.current = { options, voice }
    const update = useRef<((speaking: boolean, failed: boolean) => void) | null>(null)
    const { screen, acao, game, level, tier, projectKey } = options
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
        acao,
        tier,
        projectKey,
        game,
        level,
        onFechar: () => latest.current.options.onFechar?.(),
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
    }, [screen, acao, game, level, tier, projectKey])
    useEffect(() => {
      update.current?.(voice.carregando || voice.falando, voice.indisponivel)
    }, [voice.carregando, voice.falando, voice.indisponivel])
    const body = (
      <div
        ref={node}
        inert={options.locked}
        style={
          // Só o `<dialog>` da janela aparece, por cima do mapa.
          screen === 'janela'
            ? POR_CIMA
            : { height: screen === 'field' ? 'min(780px,90dvh)' : '100%', width: '100%' }
        }
      />
    )
    if (screen !== 'attempt') return body
    return (
      <dialog
        ref={dialog}
        aria-label={financeLabel(tier)}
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
      </dialog>
    )
  }
  return { default: Mounted }
})
export function FinanceScreen(props: Options) {
  return (
    <Suspense fallback={props.screen === 'janela' ? null : <EsperaDaFaixa ferramenta="jogo" />}>
      <Screen {...props} />
    </Suspense>
  )
}
