'use client'

import {
  type ActivityAttemptState,
  type ActivityPlayerView,
  type ActivityStage,
  PARTICIPATION_STATEMENT_MAX,
} from '@sistemazero/core/activity-attempts'
import {
  ACTIVITY_FORMAT_LABELS,
  ACTIVITY_REFLECTION_STATEMENT_MAX,
  ACTIVITY_REFLECTION_STATEMENTS_MAX,
  type ActivityVariantStudio,
  activityLevelsLabel,
} from '@sistemazero/core/activity-library'
import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import { Button } from '@sistemazero/ui/button'
import { TelaDoJogo } from '@sistemazero/ui/kids/jogo'
import { ArrowRight, Info, Play, Star, Trophy } from 'lucide-react'
import {
  type ComponentType,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { createMeasurementQueue, createStepTimer } from '../../lib/activity-measurement'
import type { TrainingRound } from '../../lib/training-round'
import { AvisoCurto, Botao, Recado } from '../kids'
import { ZappyOuvirButton } from '../zappy-ouvir-button'
import { ActivityInteractiveWorkspace } from './activity-interactive-workspace'
import {
  type ActivityPlayerApi,
  ActivityRequestError,
  type SavedProject,
} from './activity-player-api'
import { ComputingAssessmentReview } from './computing-assessment-review'
import {
  AdultoDoJogo,
  AvisoDoJogo,
  BarraDaPartida,
  type FaiscaGameChrome,
  IrParaOMapa,
  RodadaGanha,
  SairDoJogo,
} from './games/faisca-game-chrome'
import type { TelaDoPlayer } from './games/tela-do-jogo'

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
}>
export type ActivityPlayStageProps = Readonly<{
  project: unknown
  title: string
  /** Rodada nova do Jogo de Treino nesta execução (o player registra a partida sozinho). */
  onRoundPlayed?: (round: TrainingRound) => void
}>

/**
 * As quatro etapas que a criança vê (canvas do Jogo de Treino): Construir, Conferir, Jogar e
 * Fechar. Explorar (ver o exemplo) é um passo do Construir.
 */
type Phase = 'build' | 'test' | 'play' | 'close'
const PHASES: readonly Phase[] = ['build', 'test', 'play', 'close']
const PHASE_OF: Record<ActivityStage, Phase> = {
  explore: 'build',
  create: 'build',
  test: 'test',
  play: 'play',
  close: 'close',
}
const PHASE_LABEL: Record<Phase, string> = {
  build: 'Construir',
  test: 'Conferir',
  play: 'Jogar',
  close: 'Fechar',
}
/** O texto livre do Contar com frases escolhidas: as frases e o texto cabem num relato só. */
const REFLECTION_TEXT_WITH_STATEMENTS_MAX =
  PARTICIPATION_STATEMENT_MAX -
  ACTIVITY_REFLECTION_STATEMENTS_MAX * (ACTIVITY_REFLECTION_STATEMENT_MAX + 1)
const STATE_LABEL: Record<ActivityAttemptState, string> = {
  created: 'Em construção',
  in_progress: 'Em construção',
  paused: 'Em pausa',
  ready_for_review: 'Em fechamento',
  completed: 'Concluída',
  closed_pending_validation: 'Aguardando validação',
  abandoned: 'Encerrada',
  blocked_by_policy: 'Retirada',
}
const CHECK_LABEL = {
  passed: 'Está funcionando',
  not_yet: 'Ainda não',
  technical_unavailable: 'Não deu para conferir agora',
} as const
const OPEN: readonly ActivityAttemptState[] = [
  'created',
  'in_progress',
  'paused',
  'ready_for_review',
]

function missingText(
  view: ActivityPlayerView,
  item: ActivityPlayerView['missing'][number],
): string {
  const criterion = item.criterionId
    ? view.content.criteria.find((entry) => entry.id === item.criterionId)?.statement
    : null
  switch (item.kind) {
    case 'authored_revision':
      return 'Mude o projeto do seu jeito e salve.'
    case 'system_check':
      return 'Confira a versão mais recente do projeto.'
    case 'playtest':
      return 'Jogue a versão mais recente do projeto.'
    case 'learner_declaration':
      return criterion ? `Conte se conseguiu: ${criterion}` : 'Conte como foi a atividade.'
    case 'authorized_confirmation':
      return 'Um profissional precisa confirmar esta parte.'
    case 'interactive_response':
      return 'Resolva a atividade e confira sua resposta.'
  }
}

/**
 * Player de uma atividade de biblioteca (P1-11). Construir, conferir, jogar e fechar são etapas
 * separadas; a conferência e a conclusão são decididas no servidor. Biblioteca não mostra XP,
 * posto nem ranking: o reconhecimento é o projeto e o relato da criança.
 */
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

export function ActivityPlayer({
  initial,
  api,
  workspace: Workspace,
  playStage: PlayStage,
  helpAction,
  onRestarted,
  comoConferiu,
  game,
}: Readonly<{
  initial: ActivityPlayerView
  api: ActivityPlayerApi
  workspace: ComponentType<ActivityWorkspaceProps>
  playStage: ComponentType<ActivityPlayStageProps>
  helpAction?: ReactNode
  onRestarted?: (attemptId: string) => void
  /** "Como você conferiu?" nas respostas (a faixa Arquiteto); ausente, como sempre. */
  comoConferiu?: { viewerId: string | null }
  /**
   * A tela do jogo das bibliotecas (o Kids): com todas as etapas `faisca_game`, entram a barra, a
   * fala, o palco e o pé do design system no lugar do cabeçalho e do rodapé de atividade. Ausente, o
   * modo jogo de sempre.
   */
  game?: FaiscaGameChrome
}>) {
  const [view, setView] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ tone: 'info' | 'error'; text: string } | null>(null)
  const [saved, setSaved] = useState<Record<string, SavedProject>>({})
  const [conflict, setConflict] = useState(false)
  const [withSupport, setWithSupport] = useState(false)
  const [reflection, setReflection] = useState('')
  const [chosenStatements, setChosenStatements] = useState<readonly string[]>([])
  const saveOnExit = useRef<() => Promise<ActivityPlayerView | undefined>>(null)
  const [interactionDirty, setInteractionDirty] = useState(false)
  const [versionConflict, setVersionConflict] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  /** Tela de jogo: a gaveta do adulto ou o Sair abertos, e a rodada que acabou de virar estrela. */
  const [panel, setPanel] = useState<'adulto' | 'sair' | null>(null)
  const [win, setWin] = useState<string | null>(null)
  const [novidadeVista, setNovidadeVista] = useState(false)
  /** A partida já foi pausada para sair: a tela espera o mapa sem dizer que o jogo descansa. */
  const [saindo, setSaindo] = useState(false)
  const restart = useRef<{ key: string; operationId: string } | null>(null)
  const doneBefore = useRef(new Set(initial.steps.filter((s) => s.done).map((s) => s.stepId)))
  const attempt = view.attempt
  const interactive = view.content.modality === 'interactive'
  const phaseLabel = (phase: Phase) =>
    interactive && phase === 'build' ? 'Resolver' : PHASE_LABEL[phase]
  const open = OPEN.includes(attempt.state)
  const firstPending = view.steps.find((step) => !step.done)?.stepId ?? view.steps[0]?.stepId ?? ''
  const [current, setCurrent] = useState(firstPending)
  const step = view.content.steps.find((item) => item.id === current)
  const progress = view.steps.find((item) => item.stepId === current)
  const measureRound = useActivityMeasurement(
    api,
    attempt.id,
    current,
    attempt.state === 'completed',
  )

  const run = useCallback(async (work: () => Promise<ActivityPlayerView>, success?: string) => {
    setBusy(true)
    setMessage(null)
    try {
      const next = await work()
      setView(next)
      setVersionConflict(false)
      if (success) setMessage({ tone: 'info', text: success })
      return next
    } catch (error) {
      if (error instanceof ActivityRequestError && error.status === 409) setVersionConflict(true)
      setMessage({
        tone: 'error',
        text:
          error instanceof ActivityRequestError
            ? error.message
            : 'Não deu para falar com a atividade agora. Tente de novo.',
      })
      return null
    } finally {
      setBusy(false)
    }
  }, [])

  const readyToPlay = useMemo(
    () =>
      view.missing.length > 0 &&
      view.missing.every((item) => item.kind === 'playtest' || item.kind === 'learner_declaration'),
    [view.missing],
  )
  const chip =
    !interactive && open && attempt.state !== 'paused' && readyToPlay
      ? 'Pronta para jogar'
      : interactive && (attempt.state === 'created' || attempt.state === 'in_progress')
        ? 'Em andamento'
        : STATE_LABEL[attempt.state]

  const onRevision = useCallback((stepId: string, revision: SavedProject) => {
    setSaved((all) => ({ ...all, [stepId]: revision }))
  }, [])

  const workspace = step?.workspace
  const projectStepId =
    workspace?.kind === 'project'
      ? step?.id
      : workspace?.kind === 'playtest'
        ? workspace.projectStepId
        : null
  const latest = projectStepId ? saved[projectStepId] : undefined
  // Retomar direto em "Jogar": busca a revisão salva do projeto jogado.
  const playtestStepId = workspace?.kind === 'playtest' ? workspace.projectStepId : null
  const needsPlayProject = playtestStepId !== null && !saved[playtestStepId]
  useEffect(() => {
    if (!playtestStepId || !needsPlayProject) return
    let alive = true
    api
      .loadProject(attempt.id, playtestStepId)
      .then((loaded) => {
        if (alive)
          onRevision(playtestStepId, { revision: loaded.revision, sha256: '', text: loaded.text })
      })
      .catch(() => {
        if (alive)
          setMessage({ tone: 'error', text: 'Não deu para abrir o projeto agora. Tente de novo.' })
      })
    return () => {
      alive = false
    }
  }, [api, attempt.id, playtestStepId, needsPlayProject, onRevision])
  // O projeto jogado, lido uma vez por revisão (o palco remonta quando a revisão muda).
  const playProject = useMemo(
    () => (playtestStepId && latest && latest.revision > 0 ? JSON.parse(latest.text) : null),
    [playtestStepId, latest],
  )
  // Partida contada pelo jogo: na primeira rodada jogada da revisão atual, registra a partida
  // como a criança faria em "Joguei esta versão". Uma vez por (tentativa, etapa, revisão);
  // falhou, a próxima rodada tenta de novo. Nunca conclui nada sozinho.
  const playedByGame = useRef(new Set<string>())
  const playtestPending =
    workspace?.kind === 'playtest' &&
    view.missing.some((item) => item.kind === 'playtest' && item.stepId === step?.id)
  const recordPlayFromGame = (round: TrainingRound) => {
    // Toda rodada nova conta na medição (também depois de concluir: "voltou para jogar?").
    if (step?.workspace.kind === 'playtest') measureRound(step.id, round)
    if (!open || !playtestPending || busy || !step || !latest || latest.revision === 0) return
    const key = `${attempt.id}:${step.id}:${latest.revision}`
    if (playedByGame.current.has(key)) return
    playedByGame.current.add(key)
    void run(
      () =>
        api.declare(attempt.id, {
          stepId: step.id,
          criterionId: null,
          projectRevision: latest.revision,
          statement: 'Partida registrada pelo jogo',
          withSupport,
        }),
      'O jogo registrou a sua partida.',
    ).then((next) => {
      if (!next) playedByGame.current.delete(key)
    })
  }
  const stepChecks = view.checks.filter((check) => check.stepId === projectStepId)
  const phases = PHASES.map((phase) => ({
    phase,
    steps: view.content.steps.flatMap((item, index) => {
      const entry = view.steps.find((candidate) => candidate.stepId === item.id)
      return PHASE_OF[entry?.stage ?? 'create'] === phase
        ? [
            {
              item,
              index,
              done: entry?.done === true && !(interactionDirty && item.id === current),
            },
          ]
        : []
    }),
  })).filter((group) => group.steps.length > 0)
  const currentPhase = phases.find((group) => group.steps.some(({ item }) => item.id === current))
  /** Rodadas da Faísca: todas as etapas são jogos; a navegação vira estrelas, sem texto. */
  const gameMode =
    view.content.steps.length > 0 &&
    view.content.steps.every(
      (item) =>
        item.workspace.kind === 'interactive' && item.workspace.interaction.kind === 'faisca_game',
    )
  const rounds = phases.flatMap((group) => group.steps).sort((a, b) => a.index - b.index)
  const currentRound = rounds.find((entry) => entry.item.id === current)
  const nextRound = rounds.find((entry) => !entry.done && entry.item.id !== current)
  const subtitle = [
    ACTIVITY_FORMAT_LABELS[view.content.format],
    view.content.levels ? activityLevelsLabel(view.content.levels) : null,
  ]
    .filter(Boolean)
    .join(' · ')
  // A faixa do Zappy: o que falta nesta etapa, com as mesmas frases do "Ainda falta".
  const stepMissing = view.missing.find((item) => item.stepId === current)
  const guidance = !open
    ? null
    : interactionDirty
      ? 'Confira a resposta que você mudou.'
      : stepMissing
        ? missingText(view, stepMissing)
        : progress?.done
          ? 'Esta etapa já está feita.'
          : null
  const statements = workspace?.kind === 'reflection' ? (workspace.statements ?? []) : []
  const reflectionStatement = [
    ...statements.filter((item) => chosenStatements.includes(item)),
    reflection.trim(),
  ]
    .filter(Boolean)
    .join('\n')
  const declarations = view.missing.filter(
    (item) => item.stepId === current && item.kind === 'learner_declaration' && item.criterionId,
  )

  const feedbackMode =
    view.content.interactionPolicy?.mode === 'assessment' && attempt.state !== 'completed'
      ? 'after_finish'
      : 'immediate'
  // A tela do jogo das bibliotecas: só com o host pedindo e com todas as etapas sendo rodadas de jogo.
  const faisca = gameMode && game ? game : null
  const naFaisca = faisca?.faixa === 'faisca'
  // Na Faísca, a rodada que acabou de passar abre a janela da estrela (não ao abrir uma tentativa já
  // andada). Nas outras faixas a estrela aparece na barra e o balão conta.
  useEffect(() => {
    const now = view.steps.filter((entry) => entry.done).map((entry) => entry.stepId)
    const fresh = now.find((stepId) => !doneBefore.current.has(stepId))
    doneBefore.current = new Set(now)
    if (fresh && naFaisca && OPEN.includes(view.attempt.state)) setWin(fresh)
  }, [view.steps, view.attempt.state, naFaisca])
  // Quem parou e guardou volta jogando: a pausa da tela de jogo se desfaz sozinha ao abrir.
  // Só a pausa que veio na abertura. A que acabamos de gravar ao sair precisa permanecer.
  const resumeOnOpen = useRef(initial.attempt.state === 'paused')
  useEffect(() => {
    if (!faisca || !resumeOnOpen.current || attempt.state !== 'paused') return
    resumeOnOpen.current = false
    void run(() => api.resume(attempt.id, attempt.version))
  }, [faisca, attempt.state, attempt.id, attempt.version, api, run])
  const roundsDone = rounds.filter((entry) => entry.done).length
  const winWorkspace = rounds.find((entry) => entry.item.id === win)?.item.workspace
  const winInteraction = winWorkspace?.kind === 'interactive' ? winWorkspace.interaction : null
  const winState = view.interactions?.find((entry) => entry.stepId === win)?.state
  const winDecision =
    winInteraction?.kind === 'faisca_game' &&
    winInteraction.config.mechanic === 'decisoes' &&
    winState?.kind === 'faisca_game' &&
    winState.play.mechanic === 'decisoes'
      ? { config: winInteraction.config, play: winState.play }
      : undefined
  const allDone = rounds.length > 0 && roundsDone === rounds.length
  async function leave(chrome: FaiscaGameChrome) {
    if (busy) return
    // Uma jogada parcial só existe no aparelho. A pausa precisa da versão devolvida pelo salvamento.
    const saved = interactionDirty ? await saveOnExit.current?.() : view
    if (!saved) {
      setPanel(null)
      return
    }
    const { id, version, state } = saved.attempt
    const shouldPause = OPEN.includes(state) && state !== 'paused'
    if (shouldPause) setSaindo(true)
    const result = shouldPause ? await run(() => api.pause(id, version)) : saved
    setPanel(null)
    if (result) chrome.onExit()
    else setSaindo(false)
  }
  if (faisca && attempt.state === 'completed')
    return faisca.finish(view, {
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
        if (next) onRestarted?.(next.attempt.id)
      },
    })
  // O andamento mudou em outra tela: relê a partida e a resposta guardada.
  const seguirDeLa = async () => {
    const next = await run(() => api.get(attempt.id))
    if (!next) return
    setReloadKey((value) => value + 1)
    setInteractionDirty(false)
  }
  if (faisca && step && workspace?.kind === 'interactive') {
    const concluir = async () => {
      await run(() => api.complete(attempt.id, attempt.version))
      setWin(null)
    }
    const irParaAProxima = () => {
      setWin(null)
      if (nextRound) setCurrent(nextRound.item.id)
    }
    const adiante =
      !open || !currentRound?.done || (!allDone && !nextRound) ? undefined : (
        <Botao
          papel={naFaisca ? 'seguir' : 'terminar'}
          icone={allDone ? Star : ArrowRight}
          iconeNoFim={!allDone}
          ocupado={busy && allDone && 'Guardando'}
          onClick={allDone ? concluir : irParaAProxima}
        >
          {allDone ? 'Ver as estrelas' : 'Próxima rodada'}
        </Botao>
      )
    const tela: Omit<TelaDoPlayer, 'conferindo'> = {
      barra: (apoio) => (
        <BarraDaPartida
          game={faisca}
          rodadas={rounds.map((entry) => entry.done)}
          agora={rounds.findIndex((entry) => entry.item.id === current) + 1}
          abrir={(rodada) => setCurrent(rounds[rodada - 1]?.item.id ?? current)}
          desligada={busy || interactionDirty}
          onSair={() => setPanel('sair')}
          onAdulto={() => setPanel('adulto')}
          apoio={apoio}
        />
      ),
      lugar: faisca.lugar,
      adiante,
      falha: message?.tone === 'error' ? { texto: message.text } : null,
      aviso:
        view.revisionWithdrawn && !naFaisca ? (
          <AvisoCurto icone={Info}>
            Este jogo ganhou uma versão nova. Você continua nesta, com tudo o que já fez.
          </AvisoCurto>
        ) : undefined,
      exemplo: faisca.exemplo,
      comDesfazer: !naFaisca,
    }
    const descansando =
      attempt.state === 'paused' && !busy && !saindo && !versionConflict && !resumeOnOpen.current
    const encerrada = open
      ? null
      : attempt.state === 'blocked_by_policy'
        ? ({
            titulo: 'Este jogo foi trocado por um novo',
            frase: 'As suas estrelas continuam guardadas.',
          } as const)
        : ({ titulo: 'Este jogo já terminou', frase: 'O que você fez continua guardado.' } as const)
    if (encerrada)
      return (
        <TelaDoJogo barra={tela.barra()}>
          <Recado
            titulo={encerrada.titulo}
            ouvir={[`${encerrada.titulo}.`, encerrada.frase]}
            acoes={<IrParaOMapa game={faisca} />}
          >
            {encerrada.frase}
          </Recado>
        </TelaDoJogo>
      )
    return (
      <>
        <ActivityInteractiveWorkspace
          key={`${attempt.id}:${step.id}:${reloadKey}`}
          attemptId={attempt.id}
          stepId={step.id}
          expectedVersion={attempt.version}
          interaction={workspace.interaction}
          response={view.interactions?.find((item) => item.stepId === step.id)}
          api={api}
          readOnly={attempt.state === 'paused'}
          feedbackMode={feedbackMode}
          busy={busy}
          onView={setView}
          onBusy={setBusy}
          onDirty={setInteractionDirty}
          saveOnExit={saveOnExit}
          tela={tela}
          game={faisca}
        />
        {win ? (
          <RodadaGanha
            decisao={winDecision}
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
              naFaisca || allDone
                ? 'O jogo fica guardado.'
                : `O jogo fica guardado na rodada ${rounds.findIndex((entry) => entry.item.id === current) + 1}.`
            }
            ocupado={busy}
            onFicar={() => setPanel(null)}
            onSair={() => void leave(faisca)}
          />
        ) : panel === 'adulto' ? (
          <AdultoDoJogo onFechar={() => setPanel(null)}>
            {faisca.adult({ done: roundsDone, total: rounds.length })}
          </AdultoDoJogo>
        ) : versionConflict ? (
          <AvisoDoJogo
            qual="outroLugar"
            acoes={
              <Botao
                papel="seguir"
                icone={ArrowRight}
                ocupado={busy && 'Abrindo'}
                onClick={seguirDeLa}
              >
                Seguir de lá
              </Botao>
            }
          />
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
                <IrParaOMapa game={faisca} />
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

  return (
    <section className="flex flex-col gap-4" aria-labelledby="atividade-titulo">
      <header className="flex flex-wrap items-center gap-3">
        <div className="flex flex-col">
          <h1
            id="atividade-titulo"
            className={
              interactive
                ? 'sz-display text-3xl font-bold leading-tight sm:text-4xl'
                : 'text-2xl font-semibold'
            }
          >
            {activityLearnerTitle(view.activityTitle)}
          </h1>
          {subtitle ? <p className="text-sm text-muted-foreground">{subtitle}</p> : null}
        </div>
        <span
          className="rounded-full border border-border px-3 py-1 text-sm"
          data-state={attempt.state}
        >
          {chip}
        </span>
        <div className="ml-auto flex flex-wrap gap-2">
          {helpAction}
          {open ? (
            <Button
              variant="outline"
              className={interactive ? 'min-h-11 rounded-full px-4' : undefined}
              disabled={busy || (interactionDirty && attempt.state !== 'paused')}
              onClick={() =>
                run(() =>
                  attempt.state === 'paused'
                    ? api.resume(attempt.id, attempt.version)
                    : api.pause(attempt.id, attempt.version),
                )
              }
            >
              {attempt.state === 'paused' ? 'Continuar' : 'Pausar'}
            </Button>
          ) : null}
        </div>
      </header>

      <ComputingAssessmentReview view={view} />

      {view.revisionWithdrawn ? (
        <p role="status" className="rounded-2xl border border-border p-3 text-sm">
          Esta atividade ganhou uma versão nova. Você continua nesta, com tudo o que já fez.
        </p>
      ) : null}
      {conflict ? (
        <p role="alert" className="rounded-2xl border border-border p-3 text-sm">
          O projeto foi salvo em outra tela. Recarregue a página para continuar de onde parou.
        </p>
      ) : null}
      {message ? (
        <p
          role={message.tone === 'error' ? 'alert' : 'status'}
          className="rounded-2xl border border-border p-3 text-sm"
        >
          {message.text}
        </p>
      ) : null}
      {interactive && versionConflict ? (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4">
          <p className="min-w-0 flex-1 text-sm">
            O andamento mudou em outra tela. Atualize para continuar. Se mudou a resposta aqui, use
            a opção de carregar a resposta guardada no desafio.
          </p>
          <Button
            className="min-h-11 rounded-full px-4"
            variant="outline"
            disabled={busy || interactionDirty}
            onClick={seguirDeLa}
          >
            Atualizar andamento
          </Button>
        </div>
      ) : null}

      {gameMode ? (
        <nav aria-label="Rodadas" className="flex flex-wrap items-center justify-center gap-3">
          {rounds.map((entry, index) => (
            <button
              key={entry.item.id}
              type="button"
              aria-current={entry.item.id === current ? 'step' : undefined}
              aria-label={`Rodada ${index + 1}${entry.done ? ', feita' : ''}`}
              disabled={busy || interactionDirty}
              onClick={() => setCurrent(entry.item.id)}
              className="flex size-16 items-center justify-center rounded-full bg-card shadow-[0_5px_0_rgb(15_23_42/0.12)] aria-[current=step]:ring-4 aria-[current=step]:ring-amber-300 disabled:opacity-60"
            >
              <Star
                className={
                  entry.done ? 'size-10 fill-yellow-300 text-yellow-500' : 'size-10 text-slate-300'
                }
                aria-hidden="true"
              />
            </button>
          ))}
        </nav>
      ) : null}

      <nav aria-label="Etapas da atividade" className={gameMode ? 'hidden' : 'flex flex-col gap-2'}>
        <ol className="flex flex-wrap gap-2">
          {phases.map((group, index) => {
            const only = group.steps.length === 1 ? group.steps[0] : undefined
            const done = group.steps.every((entry) => entry.done)
            const target = group.steps.find((entry) => !entry.done) ?? group.steps[0]
            return (
              <li key={group.phase}>
                <button
                  type="button"
                  aria-current={group === currentPhase ? 'step' : undefined}
                  disabled={busy || interactionDirty}
                  className="min-h-11 rounded-full border border-border bg-card px-4 py-2 text-left text-sm aria-[current=step]:border-primary aria-[current=step]:bg-primary aria-[current=step]:font-semibold aria-[current=step]:text-primary-foreground disabled:opacity-60"
                  onClick={() => target && setCurrent(target.item.id)}
                >
                  {index + 1}. {phaseLabel(group.phase)}
                  {only ? `: ${only.item.title}` : ''}
                  {done ? ' (feito)' : ''}
                </button>
              </li>
            )
          })}
        </ol>
        {currentPhase && currentPhase.steps.length > 1 ? (
          <ol
            className="flex flex-wrap gap-2"
            aria-label={`Passos de ${phaseLabel(currentPhase.phase)}`}
          >
            {currentPhase.steps.map((entry, index) => (
              <li key={entry.item.id}>
                <button
                  type="button"
                  aria-current={entry.item.id === current ? 'step' : undefined}
                  disabled={busy || interactionDirty}
                  className="min-h-11 rounded-full px-3 py-2 text-left text-sm underline-offset-4 aria-[current=step]:font-semibold aria-[current=step]:underline"
                  onClick={() => setCurrent(entry.item.id)}
                >
                  {index + 1} · {entry.item.title}
                  {entry.done ? ' (feito)' : ''}
                </button>
              </li>
            ))}
          </ol>
        ) : null}
      </nav>

      {step && progress ? (
        <div
          className={
            interactive
              ? 'kids-carta flex min-w-0 flex-col gap-5 rounded-3xl bg-card p-4 text-card-foreground sm:p-7'
              : 'flex flex-col gap-3 rounded-3xl border border-border p-4'
          }
        >
          <h2
            className={
              gameMode
                ? 'sr-only'
                : interactive
                  ? 'sz-display text-2xl font-bold'
                  : 'text-lg font-semibold'
            }
          >
            {step.title}
          </h2>
          {guidance && workspace?.kind !== 'interactive' ? (
            <div
              className="flex flex-wrap items-center gap-3 rounded-2xl bg-muted/40 p-3"
              data-activity-guidance
            >
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-full bg-primary font-semibold text-primary-foreground"
              >
                Z
              </span>
              <p className="min-w-0 flex-1 text-sm">{guidance}</p>
              <ZappyOuvirButton textos={[guidance]} rotulo="Ouvir o que falta" />
            </div>
          ) : null}
          {step.learnerDocument ? (
            <a
              className="text-sm underline"
              href={api.materialUrl(attempt.id, step.learnerDocument.materialId)}
              target="_blank"
              rel="noreferrer"
            >
              Ver as instruções desta etapa
            </a>
          ) : null}

          {workspace?.kind === 'interactive' ? (
            <ActivityInteractiveWorkspace
              key={`${attempt.id}:${step.id}:${reloadKey}`}
              attemptId={attempt.id}
              stepId={step.id}
              expectedVersion={attempt.version}
              interaction={workspace.interaction}
              response={view.interactions?.find((item) => item.stepId === step.id)}
              api={api}
              readOnly={!open || attempt.state === 'paused'}
              feedbackMode={feedbackMode}
              busy={busy}
              onView={setView}
              onBusy={setBusy}
              onDirty={setInteractionDirty}
              comoConferiu={comoConferiu}
            />
          ) : null}
          {gameMode && currentRound?.done && nextRound ? (
            <div className="flex justify-center">
              <Button
                className="min-h-16 gap-2 rounded-full px-8 text-xl"
                disabled={busy || interactionDirty}
                onClick={() => setCurrent(nextRound.item.id)}
              >
                Próxima rodada <ArrowRight className="size-7" aria-hidden="true" />
              </Button>
            </div>
          ) : null}

          {workspace?.kind === 'project' ? (
            <>
              {workspace.tool === 'studio' ? (
                <Workspace
                  attemptId={attempt.id}
                  stepId={step.id}
                  tool={workspace.tool}
                  api={api}
                  readOnly={!open}
                  studio={view.content.studio}
                  onRevision={(revision) => onRevision(step.id, revision)}
                  onConflict={() => setConflict(true)}
                />
              ) : (
                <p role="status" className="text-sm">
                  Esta etapa usa uma ferramenta que ainda não abre aqui. Seu progresso fica
                  guardado.
                </p>
              )}
              {stepChecks.length ? (
                <ul className="flex flex-col gap-1 text-sm" aria-label="Resultado da conferência">
                  {stepChecks.map((check) => (
                    <li key={`${check.criterionId}:${check.revision}`}>
                      {
                        view.content.criteria.find((item) => item.id === check.criterionId)
                          ?.statement
                      }
                      {': '}
                      {CHECK_LABEL[check.result]}
                    </li>
                  ))}
                </ul>
              ) : null}
              {open && workspace.tool === 'studio' ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    disabled={busy || !latest || latest.revision === 0}
                    onClick={() =>
                      latest &&
                      run(
                        () => api.verify(attempt.id, step.id, latest),
                        'Conferência pronta. Veja o resultado abaixo do projeto.',
                      )
                    }
                  >
                    Conferir
                  </Button>
                  {!latest || latest.revision === 0 ? (
                    <span className="text-sm">Salve uma mudança para poder conferir.</span>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : null}

          {workspace?.kind === 'playtest' ? (
            <>
              {latest && playProject ? (
                <PlayStage
                  key={`${attempt.id}:${step.id}:${projectStepId}:${latest.revision}`}
                  project={playProject}
                  title={activityLearnerTitle(view.activityTitle)}
                  onRoundPlayed={recordPlayFromGame}
                />
              ) : (
                <p role="status" className="text-sm">
                  Abra a etapa de construir e salve o projeto para poder jogar.
                </p>
              )}
              {open ? (
                <div className="flex flex-col gap-2">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={withSupport}
                      onChange={(event) => setWithSupport(event.target.checked)}
                    />
                    Tive ajuda de alguém
                  </label>
                  <Button
                    disabled={busy || !latest || latest.revision === 0}
                    onClick={() =>
                      latest &&
                      run(
                        () =>
                          api.declare(attempt.id, {
                            stepId: step.id,
                            criterionId: null,
                            projectRevision: latest.revision,
                            statement: 'Joguei',
                            withSupport,
                          }),
                        'Partida registrada.',
                      )
                    }
                  >
                    Joguei esta versão
                  </Button>
                  <p className="text-sm text-muted-foreground">
                    Se o jogo conta as rodadas, a partida fica registrada sozinha quando você joga.
                  </p>
                </div>
              ) : null}
            </>
          ) : null}

          {workspace?.kind === 'reflection' && open ? (
            <div className="flex flex-col gap-2">
              {statements.length ? (
                <fieldset className="flex min-w-0 flex-col gap-2">
                  <legend className="mb-1 text-sm font-semibold">
                    Escolha o que vale para você
                  </legend>
                  <ul className="flex flex-wrap gap-2">
                    {statements.map((item) => {
                      const chosen = chosenStatements.includes(item)
                      return (
                        <li key={item}>
                          <button
                            type="button"
                            aria-pressed={chosen}
                            className="min-h-11 rounded-2xl border border-border px-4 py-2 text-left text-sm aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:font-semibold"
                            onClick={() =>
                              setChosenStatements((all) =>
                                all.includes(item)
                                  ? all.filter((entry) => entry !== item)
                                  : [...all, item],
                              )
                            }
                          >
                            {item}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </fieldset>
              ) : null}
              <label className="flex flex-col gap-1 text-sm">
                {statements.length
                  ? 'Ou conte com as suas palavras (pode ser curto)'
                  : interactive
                    ? 'Conte como você pensou (pode ser curto)'
                    : 'Conte o que você criou e o que mudou (pode ser curto)'}
                <textarea
                  className="min-h-24 rounded-2xl border border-border p-3"
                  maxLength={
                    statements.length
                      ? REFLECTION_TEXT_WITH_STATEMENTS_MAX
                      : PARTICIPATION_STATEMENT_MAX
                  }
                  value={reflection}
                  onChange={(event) => setReflection(event.target.value)}
                />
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={withSupport}
                  onChange={(event) => setWithSupport(event.target.checked)}
                />
                Tive ajuda de alguém
              </label>
              <Button
                disabled={busy}
                onClick={() =>
                  run(
                    () =>
                      api.declare(attempt.id, {
                        stepId: step.id,
                        criterionId: null,
                        projectRevision: null,
                        statement: reflectionStatement,
                        withSupport,
                      }),
                    'Guardado.',
                  )
                }
              >
                Terminei de contar
              </Button>
            </div>
          ) : null}

          {open && declarations.length ? (
            <ul className="flex flex-col gap-2" aria-label="O que você conseguiu">
              {declarations.map((item) => (
                <li key={item.criterionId}>
                  <Button
                    variant="outline"
                    disabled={busy || (projectStepId !== null && !latest)}
                    onClick={() =>
                      run(() =>
                        api.declare(attempt.id, {
                          stepId: step.id,
                          criterionId: item.criterionId,
                          projectRevision: projectStepId ? (latest?.revision ?? null) : null,
                          statement: 'Consegui',
                          withSupport,
                        }),
                      )
                    }
                  >
                    {missingText(view, item)}
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {open && gameMode && view.missing.length === 0 && !interactionDirty ? (
        <div className="flex flex-col items-center gap-3">
          <Button
            className="min-h-16 gap-2 rounded-full px-8 text-xl"
            disabled={busy || attempt.state === 'paused'}
            onClick={() =>
              run(() => api.complete(attempt.id, attempt.version), 'Atividade concluída.')
            }
          >
            <Trophy className="size-7" aria-hidden="true" /> Terminei!
          </Button>
        </div>
      ) : null}
      {open && !gameMode ? (
        <footer
          className={`flex flex-col gap-3 rounded-3xl border border-border p-4 ${interactive ? 'bg-card sm:p-6' : ''}`}
        >
          {view.missing.length ? (
            <>
              <h2 className="text-base font-semibold">Ainda falta</h2>
              <ul className="list-disc pl-5 text-sm">
                {[...new Set(view.missing.map((item) => missingText(view, item)))].map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-sm">
              {interactionDirty
                ? 'Guarde a resposta que você mudou antes de concluir.'
                : 'Tudo pronto. Você pode concluir a atividade.'}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              className={interactive ? 'min-h-12 rounded-full px-5' : undefined}
              disabled={
                busy || interactionDirty || attempt.state === 'paused' || view.missing.length > 0
              }
              onClick={() =>
                run(() => api.complete(attempt.id, attempt.version), 'Atividade concluída.')
              }
            >
              Concluir atividade
            </Button>
            <Button
              variant="outline"
              className={interactive ? 'min-h-11 rounded-full px-4' : undefined}
              disabled={busy || interactionDirty}
              onClick={async () => {
                const next = await run(() => api.restart(attempt.id, attempt.version))
                if (next) onRestarted?.(next.attempt.id)
              }}
            >
              Recomeçar do zero
            </Button>
          </div>
        </footer>
      ) : open ? null : (
        <p role="status" className="rounded-3xl border border-border p-4 text-sm">
          {attempt.state === 'completed'
            ? interactive
              ? 'Você concluiu esta atividade. Suas respostas continuam guardadas.'
              : 'Você concluiu esta atividade. O projeto continua guardado.'
            : attempt.state === 'closed_pending_validation'
              ? 'Esta atividade ficou guardada esperando a confirmação de um profissional.'
              : 'Esta tentativa foi encerrada. O que você fez continua guardado.'}
        </p>
      )}
    </section>
  )
}
