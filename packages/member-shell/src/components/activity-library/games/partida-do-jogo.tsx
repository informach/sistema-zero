'use client'

import type { FaiscaGameConfig } from '@sistemazero/core/activity-games'
import { avancoDaDigitacao } from '@sistemazero/ui/kids/computador/avanco'
import { TelaDoJogo } from '@sistemazero/ui/kids/jogo'
import { ArrowRight, Info, Play, Star } from 'lucide-react'
import { type ComponentProps, useEffect, useRef, useState } from 'react'
import { AvisoCurto, Botao, Recado } from '../../kids'
import { ActivityInteractiveWorkspace } from '../activity-interactive-workspace'
import { estaAberta, type Partida } from '../atividade/partida'
import {
  AdultoDoJogo,
  AvisoDoJogo,
  BarraDaPartida,
  ConflitoDoJogo,
  type FaiscaGameChrome,
  IrParaOMapa,
  nomeDoAdiante,
  RodadaGanha,
  SairDoJogo,
} from './faisca-game-chrome'
import type { TelaDoPlayer } from './tela-do-jogo'

/** A rodada é um programa do computador das atividades (Digitação, Oficina de Ideias, Sonora, missões)? */
const noComputador = (step: Partida['step']) =>
  step?.workspace.kind === 'interactive' &&
  step.workspace.interaction.kind === 'faisca_game' &&
  ['simulador', 'sonora'].includes(step.workspace.interaction.config.mechanic)

/** A decisão da rodada que acabou de passar, para a janela da estrela. */
function decisaoDe(
  { view }: Partida,
  stepId: string | null,
): ComponentProps<typeof RodadaGanha>['decisao'] {
  const workspace = view.content.steps.find(({ id }) => id === stepId)?.workspace
  const config: FaiscaGameConfig | null =
    workspace?.kind === 'interactive' && workspace.interaction.kind === 'faisca_game'
      ? workspace.interaction.config
      : null
  const state = view.interactions?.find((entry) => entry.stepId === stepId)?.state
  return config?.mechanic === 'decisoes' &&
    state?.kind === 'faisca_game' &&
    state.play.mechanic === 'decisoes'
    ? { config, play: state.play }
    : undefined
}

/**
 * O jogo das bibliotecas: rodadas, estrelas e a tela do design system. A Faísca abre uma janela a
 * cada estrela, menos nos programas do computador; nas outras faixas a estrela acende na barra e o
 * Zappy conta.
 */
export function PartidaDoJogo({
  partida,
  game,
  onRestarted,
}: Readonly<{
  partida: Partida
  game: FaiscaGameChrome
  onRestarted?: (attemptId: string) => void
}>) {
  const {
    api,
    view,
    busy,
    message,
    interactionDirty,
    versionConflict,
    current,
    setCurrent,
    run,
    attempt,
    open,
    step,
    rounds,
  } = partida
  /** A gaveta do adulto ou o Sair abertos, e a rodada que acabou de virar estrela. */
  const [panel, setPanel] = useState<'adulto' | 'sair' | null>(null)
  const [win, setWin] = useState<string | null>(null)
  const [novidadeVista, setNovidadeVista] = useState(false)
  /** A partida já foi pausada para sair: a tela espera o mapa sem dizer que o jogo descansa. */
  const [saindo, setSaindo] = useState(false)
  const terminando = useRef(false)
  const restart = useRef<{ key: string; operationId: string } | null>(null)
  const doneBefore = useRef(new Set(view.steps.filter((s) => s.done).map((s) => s.stepId)))
  const naFaisca = game.faixa === 'faisca'
  const { desafio = false } = game
  const comJanela = naFaisca && !desafio && !noComputador(step)

  // Na Faísca, a rodada que acabou de passar abre a janela da estrela (não ao abrir uma tentativa já
  // andada). No desafio, nas outras faixas e nos programas do computador, a barra marca a rodada, o
  // balão conta e o que a criança fez continua à vista, sem janela por cima.
  useEffect(() => {
    const now = view.steps.filter((entry) => entry.done).map((entry) => entry.stepId)
    const fresh = now.find((stepId) => !doneBefore.current.has(stepId))
    doneBefore.current = new Set(now)
    if (fresh && comJanela && estaAberta(view.attempt.state)) setWin(fresh)
  }, [view.steps, view.attempt.state, comJanela])

  // Quem parou e guardou volta jogando: a pausa da tela de jogo se desfaz sozinha ao abrir.
  // Só a pausa que veio na abertura. A que acabamos de gravar ao sair precisa permanecer.
  const resumeOnOpen = useRef(attempt.state === 'paused')
  useEffect(() => {
    if (!resumeOnOpen.current || attempt.state !== 'paused') return
    resumeOnOpen.current = false
    void run(() => api.resume(attempt.id, attempt.version))
  }, [attempt.state, attempt.id, attempt.version, api, run])

  if (attempt.state === 'completed')
    return game.finish(view, {
      acabouDeJogar: terminando.current,
      busy,
      error: message?.tone === 'error' ? message.text : null,
      playAgain: async () => {
        if (busy) return
        // O servidor pode ter criado a nova tentativa antes de a resposta se perder.
        const key = `${attempt.id}:${attempt.version}`
        if (restart.current?.key !== key)
          restart.current = { key, operationId: crypto.randomUUID() }
        const { operationId } = restart.current
        const next = await run(() => api.restart(attempt.id, attempt.version, operationId))
        if (next) {
          terminando.current = false
          onRestarted?.(next.attempt.id)
        }
      },
    })
  if (step?.workspace.kind !== 'interactive') return null

  const roundsDone = rounds.filter((entry) => entry.done).length
  const allDone = roundsDone === rounds.length
  const nextRound = rounds.find((entry) => !entry.done && entry.item.id !== current)
  const agora = rounds.findIndex((entry) => entry.item.id === current) + 1

  const leave = async () => {
    if (busy) return
    // Uma jogada parcial só existe no aparelho. A pausa precisa da versão devolvida pelo salvamento.
    const saved = interactionDirty ? await partida.saveOnExit.current?.() : view
    if (!saved) {
      setPanel(null)
      return
    }
    const { id, version, state } = saved.attempt
    const shouldPause = estaAberta(state) && state !== 'paused'
    if (shouldPause) setSaindo(true)
    const result = shouldPause ? await run(() => api.pause(id, version)) : saved
    setPanel(null)
    if (result) game.onExit()
    else setSaindo(false)
  }
  const concluir = async () => {
    terminando.current = true
    await run(() => api.complete(attempt.id, attempt.version))
    setWin(null)
  }
  const irParaAProxima = () => {
    setWin(null)
    if (nextRound) setCurrent(nextRound.item.id)
  }
  const config =
    step.workspace.interaction.kind === 'faisca_game' ? step.workspace.interaction.config : null
  const digitando = config?.mechanic === 'simulador' && config.apps.length === 1 && !!config.typing
  const adiante =
    !open || !rounds[agora - 1]?.done || (!allDone && !nextRound) ? undefined : (
      <Botao
        {...(digitando && !busy ? avancoDaDigitacao : {})}
        papel={naFaisca ? 'seguir' : 'terminar'}
        icone={allDone ? Star : ArrowRight}
        iconeNoFim={!allDone}
        ocupado={busy && allDone && 'Guardando'}
        onClick={allDone ? concluir : irParaAProxima}
      >
        {nomeDoAdiante(allDone, desafio)}
      </Botao>
    )
  const tela: Omit<TelaDoPlayer, 'conferindo'> = {
    barra: (apoio) => (
      <BarraDaPartida
        game={game}
        rodadas={rounds.map((entry) => entry.done)}
        agora={agora}
        abrir={(rodada) => setCurrent(rounds[rodada - 1]?.item.id ?? current)}
        desligada={busy || interactionDirty}
        onSair={() => setPanel('sair')}
        onAdulto={() => setPanel('adulto')}
        apoio={apoio}
      />
    ),
    lugar: game.lugar,
    adiante,
    falha: message?.tone === 'error' ? { texto: message.text } : null,
    aviso:
      view.revisionWithdrawn && !naFaisca ? (
        <AvisoCurto icone={Info}>
          Este jogo ganhou uma versão nova. Você continua nesta, com tudo o que já fez.
        </AvisoCurto>
      ) : undefined,
    exemplo: game.exemplo,
    comDesfazer: !naFaisca,
    desafio,
  }

  if (!open) {
    const [titulo, frase] =
      attempt.state === 'blocked_by_policy'
        ? ['Este jogo foi trocado por um novo', 'As suas estrelas continuam guardadas.']
        : ['Este jogo já terminou', 'O que você fez continua guardado.']
    return (
      <TelaDoJogo barra={tela.barra()}>
        <Recado titulo={titulo} ouvir={[`${titulo}.`, frase]} acoes={<IrParaOMapa game={game} />}>
          {frase}
        </Recado>
      </TelaDoJogo>
    )
  }

  const descansando =
    attempt.state === 'paused' && !busy && !saindo && !versionConflict && !resumeOnOpen.current
  return (
    <>
      <ActivityInteractiveWorkspace
        key={`${attempt.id}:${step.id}:${partida.reloadKey}`}
        attemptId={attempt.id}
        stepId={step.id}
        expectedVersion={attempt.version}
        interaction={step.workspace.interaction}
        response={view.interactions?.find((item) => item.stepId === step.id)}
        api={api}
        readOnly={attempt.state === 'paused'}
        feedbackMode={partida.feedbackMode}
        busy={busy}
        onView={partida.setView}
        onBusy={partida.setBusy}
        onDirty={partida.setInteractionDirty}
        saveOnExit={partida.saveOnExit}
        tela={tela}
        game={game}
      />
      {win ? (
        <RodadaGanha
          decisao={decisaoDe(partida, win)}
          feitas={roundsDone}
          total={rounds.length}
          fala={view.interactions?.find((item) => item.stepId === win)?.feedback}
          ocupado={busy}
          onFechar={() => setWin(null)}
          onProxima={allDone ? concluir : irParaAProxima}
        />
      ) : panel === 'sair' ? (
        <SairDoJogo
          frase={
            desafio
              ? 'Suas histórias ficam guardadas.'
              : naFaisca || allDone
                ? 'O jogo fica guardado.'
                : `O jogo fica guardado na rodada ${agora}.`
          }
          ocupado={busy}
          onFicar={() => setPanel(null)}
          onSair={() => void leave()}
        />
      ) : panel === 'adulto' ? (
        <AdultoDoJogo faixa={game.faixa} onFechar={() => setPanel(null)}>
          {game.adult({ done: roundsDone, total: rounds.length })}
        </AdultoDoJogo>
      ) : versionConflict ? (
        <ConflitoDoJogo faixa={game.faixa} ocupado={busy} onSeguir={partida.seguirDeLa} />
      ) : descansando ? (
        <AvisoDoJogo
          qual="descansando"
          acoes={
            <>
              <Botao
                papel="seguir"
                icone={Play}
                onClick={() => run(() => api.resume(attempt.id, attempt.version))}
              >
                Voltar a jogar
              </Botao>
              <IrParaOMapa game={game} />
            </>
          }
        />
      ) : view.revisionWithdrawn && naFaisca && !novidadeVista ? (
        <AvisoDoJogo
          qual="novidade"
          acoes={
            <Botao papel="seguir" icone={Play} onClick={() => setNovidadeVista(true)}>
              Continuar
            </Botao>
          }
        />
      ) : null}
    </>
  )
}
