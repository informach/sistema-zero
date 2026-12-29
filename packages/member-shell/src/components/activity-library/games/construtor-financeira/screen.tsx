'use client'
import type { ConstructorPlay } from '@sistemazero/core/activity-games/construtor-financas'
import type { EdicaoDeFinancas } from '@sistemazero/core/activity-games/edicoes-financas'
import type { InventorPlay } from '@sistemazero/core/activity-games/inventor-financas'
import { type CSSProperties, lazy, Suspense, useEffect, useRef } from 'react'
import { registerLessonMedia, requestLessonMediaFocus } from '../../../../lib/lesson-media-focus'
import { EsperaDaFaixa } from '../../../estados/estados-da-faixa'
import { useNarracaoZappy } from '../../../use-narracao-zappy'
import type { ArtesDaTela } from '../moldura-das-financas/tela'
import { prepararJogo } from './preparar-jogo'

export type { ArtesDaTela }

export type FinanceEdition = EdicaoDeFinancas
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
  /** As figuras da festa e do "Para o adulto", na idade da faixa. */
  artes?: ArtesDaTela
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
  edicao: Awaited<ReturnType<typeof prepararJogo>>
  speak: (texts: string[]) => void
  stop: () => void
}
/** Na biblioteca, a tela enche o quadro de quem a chamou. */
const ALTURA = { attempt: '100%', field: 'min(780px,90dvh)' }
const POR_CIMA: CSSProperties = { position: 'fixed', inset: 0, visibility: 'hidden' }
// Os componentes são estáveis por edição. O motor e os dados chegam em paralelo,
// sem montar a edição anterior quando a pessoa troca de mapa durante o carregamento.
function telaDaEdicao(tier: FinanceEdition) {
  return lazy(async () => {
    const [{ mountFinance }, edicao] = await Promise.all([import('./board.js'), prepararJogo(tier)])
    function Mounted(options: Options) {
      const node = useRef<HTMLDivElement>(null)
      const voice = useNarracaoZappy()
      const latest = useRef({ options, voice })
      latest.current = { options, voice }
      const update = useRef<((speaking: boolean, failed: boolean) => void) | null>(null)
      const { screen, acao, game, level, tier, projectKey } = options
      useEffect(() => {
        const host = node.current
        if (!host) return
        const owner = Symbol('financas-construtor')
        const stop = () => latest.current.voice.parar()
        const cleanup = registerLessonMedia(owner, stop, { tipo: 'fala' })
        const board = mountFinance(host, {
          ...latest.current.options,
          edicao,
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
        }
      }, [screen, acao, game, level, tier, projectKey])
      useEffect(() => {
        update.current?.(voice.carregando || voice.falando, voice.indisponivel)
      }, [voice.carregando, voice.falando, voice.indisponivel])
      return (
        <div
          ref={node}
          inert={options.locked}
          // Da janela aberta por cima do mapa, só o `<dialog>` aparece.
          style={screen === 'janela' ? POR_CIMA : { height: ALTURA[screen], width: '100%' }}
        />
      )
    }
    return { default: Mounted }
  })
}
const telas = new Map<FinanceEdition, ReturnType<typeof telaDaEdicao>>()
function tela(tier: FinanceEdition) {
  const anterior = telas.get(tier)
  if (anterior) return anterior
  const nova = telaDaEdicao(tier)
  telas.set(tier, nova)
  return nova
}
export function FinanceScreen(props: Options) {
  const Screen = tela(props.tier ?? 'basico')
  return (
    <Suspense fallback={props.screen === 'janela' ? null : <EsperaDaFaixa ferramenta="jogo" />}>
      <Screen {...props} />
    </Suspense>
  )
}
