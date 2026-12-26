'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import type { ActivityVariantStudio } from '@sistemazero/core/activity-library'
import type { EstadoDoGuardado } from '@sistemazero/ui/kids'
import { type ComponentType, useCallback, useEffect, useRef } from 'react'
import { createMeasurementQueue, createStepTimer } from '../../lib/activity-measurement'
import type { TrainingRound } from '../../lib/training-round'
import type { ActivityPlayerApi, SavedProject } from './activity-player-api'
import { AtividadeEmEtapas } from './atividade/atividade-em-etapas'
import { usePartida } from './atividade/partida'
import type { AtividadeNaTela } from './atividade/tela'
import type { FaiscaGameChrome } from './games/faisca-game-chrome'
import { PartidaDoJogo } from './games/partida-do-jogo'

export type ActivityWorkspaceProps = Readonly<{
  attemptId: string
  stepId: string
  tool: 'studio' | 'pinta' | 'molda' | 'pensa'
  api: ActivityPlayerApi
  readOnly: boolean
  /** O Estúdio da variante (paleta, extensões e montador do Jogo de Treino); ausente = o de sempre. */
  studio?: ActivityVariantStudio
  /** Revisão carregada ou salva por último (o que a conferência e o jogar usam). */
  onRevision: (saved: SavedProject) => void
  onConflict: () => void
  /** Se o projeto está guardado: quem mostra é a barra da atividade. */
  onEstado?: (estado: EstadoDoGuardado) => void
}>
export type ActivityPlayStageProps = Readonly<{
  project: unknown
  title: string
  /** Rodada nova do Jogo de Treino nesta execução (o player registra a partida sozinho). */
  onRoundPlayed?: (round: TrainingRound) => void
}>

/**
 * Medição agregada do Jogo de Treino: tempo à vista em cada etapa e as rodadas que o jogo conta.
 * Manda a cada 10 s, ao trocar de etapa, ao esconder a aba e ao sair (com `keepalive`); erro some
 * calado. Nada aqui muda a tela nem decide conclusão.
 */
export function useActivityMeasurement(
  api: ActivityPlayerApi,
  attemptId: string,
  stepId: string,
  afterCompletion: boolean,
) {
  const queueRef = useRef<ReturnType<typeof createMeasurementQueue> | null>(null)
  useEffect(() => {
    const queue = createMeasurementQueue((items, options) => api.measure(attemptId, items, options))
    const timer = createStepTimer(() => performance.now())
    queueRef.current = queue
    const visible = () => typeof document === 'undefined' || document.visibilityState !== 'hidden'
    const settle = () => {
      const slice = timer.stop()
      if (slice) queue.push(slice)
    }
    if (stepId && visible()) timer.start(stepId, afterCompletion)
    const onVisibility = () => {
      if (visible()) {
        if (stepId && timer.stepId === null) timer.start(stepId, afterCompletion)
        return
      }
      settle()
      queue.flush(true)
    }
    const onPageHide = () => {
      settle()
      queue.flush(true)
    }
    const interval = setInterval(() => {
      const slice = timer.sample()
      if (slice) queue.push(slice)
      queue.flush()
    }, 10_000)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onPageHide)
      settle()
      queue.flush(true)
      if (queueRef.current === queue) queueRef.current = null
    }
  }, [api, attemptId, stepId, afterCompletion])
  return useCallback(
    (roundStepId: string, round: TrainingRound) => {
      queueRef.current?.push({
        kind: 'round',
        stepId: roundStepId,
        afterCompletion,
        correct: round.correct,
        firstTry: round.firstTry,
      })
    },
    [afterCompletion],
  )
}

/**
 * Player de uma atividade de biblioteca (P1-11). Com todas as etapas sendo rodadas de jogo e o Kids
 * dando a tela, é o jogo; o resto (montar, jogar, contar, responder) vai em etapas.
 */
export function ActivityPlayer({
  initial,
  api,
  atividade,
  workspace,
  playStage,
  onRestarted,
  comoConferiu,
  game,
}: Readonly<{
  initial: ActivityPlayerView
  api: ActivityPlayerApi
  /** De onde a atividade foi aberta e a faixa de quem a faz. */
  atividade: AtividadeNaTela
  workspace: ComponentType<ActivityWorkspaceProps>
  playStage: ComponentType<ActivityPlayStageProps>
  onRestarted?: (attemptId: string) => void
  /** "Como você conferiu?" nas respostas (a faixa Arquiteto); ausente, como sempre. */
  comoConferiu?: { viewerId: string | null }
  /** A tela do jogo: o lugar, a saída, a gaveta do adulto e o fim. */
  game?: FaiscaGameChrome
}>) {
  const partida = usePartida(initial, api)
  const { attempt, current, view } = partida
  const measureRound = useActivityMeasurement(
    api,
    attempt.id,
    current,
    attempt.state === 'completed',
  )
  const soRodadas =
    view.content.steps.length > 0 &&
    view.content.steps.every(
      (item) =>
        item.workspace.kind === 'interactive' && item.workspace.interaction.kind === 'faisca_game',
    )
  return game && soRodadas ? (
    <PartidaDoJogo partida={partida} game={game} onRestarted={onRestarted} />
  ) : (
    <AtividadeEmEtapas
      partida={partida}
      naTela={atividade}
      workspace={workspace}
      playStage={playStage}
      measureRound={measureRound}
      onRestarted={onRestarted}
      comoConferiu={comoConferiu}
    />
  )
}
