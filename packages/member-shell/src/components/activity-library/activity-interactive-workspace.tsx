'use client'

import type {
  ActivityInteractionView,
  ActivityPlayerView,
} from '@sistemazero/core/activity-attempts'
import { isFaiscaGameAnswered } from '@sistemazero/core/activity-games'
import {
  ACTIVITY_CHECKED_MAX,
  type ActivityInteractionState,
  createActivityInteractionState,
  type LearnerActivityInteraction,
} from '@sistemazero/core/activity-interactions'
import { isActivityLabAnswered } from '@sistemazero/core/activity-labs'
import { isActivityPiecesAnswered } from '@sistemazero/core/activity-pieces'
import { Button } from '@sistemazero/ui/button'
import { ArrowRight, CheckCircle2, Lightbulb, Save } from 'lucide-react'
import { lazy, type Ref, Suspense, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { EsperaDaFaixa } from '../estados/estados-da-faixa'
import { Botao } from '../kids'
import { ZappyStill } from '../lesson-ui/mascot'
import { VoiceInputButton } from '../voice-input/voice-input-button'
import { ZappyOuvirButton } from '../zappy-ouvir-button'
import { ActivityInteractionFields } from './activity-interaction-fields'
import { type ActivityPlayerApi, ActivityRequestError } from './activity-player-api'
import {
  AvisoDoJogo,
  ComUmAdulto,
  type FaiscaGameChrome,
  IrParaOMapa,
} from './games/faisca-game-chrome'
import { FaiscaGameStage } from './games/faisca-game-stage'
import type { TelaDoPlayer } from './games/tela-do-jogo'

const MathRepresentationBoard = lazy(() =>
  import('./math-representation-board').then((module) => ({
    default: module.MathRepresentationBoard,
  })),
)

/** Estado local preservado numa falha; o mesmo comando repete o mesmo id até receber resposta. */
export function ActivityInteractiveWorkspace({
  attemptId,
  stepId,
  expectedVersion,
  interaction,
  response,
  api,
  readOnly,
  busy,
  onView,
  onBusy,
  onDirty,
  saveOnExit,
  feedbackMode = 'immediate',
  comoConferiu,
  tela,
  game,
}: Readonly<{
  attemptId: string
  stepId: string
  expectedVersion: number
  interaction: LearnerActivityInteraction
  response?: ActivityInteractionView
  api: ActivityPlayerApi
  readOnly: boolean
  busy: boolean
  onView: (view: ActivityPlayerView) => void
  onBusy: (busy: boolean) => void
  onDirty: (dirty: boolean) => void
  saveOnExit?: Ref<() => Promise<ActivityPlayerView | undefined>>
  feedbackMode?: 'immediate' | 'after_finish'
  /**
   * "Como você conferiu?" com "Explicar falando" (proposta visual do Arquiteto): o campo opcional
   * junto da resposta de escolha, número ou padrão. Ausente, a área fica como sempre.
   */
  comoConferiu?: { viewerId: string | null }
  /** A tela do jogo das bibliotecas no Kids. O que falha na rodada aparece nela. */
  tela?: Omit<TelaDoPlayer, 'conferindo'>
  game?: Pick<FaiscaGameChrome, 'faixa' | 'onExit'>
}>) {
  const [state, setState] = useState<ActivityInteractionState>(
    () => response?.state ?? createActivityInteractionState(interaction),
  )
  const [withSupport, setWithSupport] = useState(response?.withSupport ?? false)
  const [accessSupport, setAccessSupport] = useState(response?.support?.access ?? false)
  const [hintCount, setHintCount] = useState(response?.support?.openedHints ?? 0)
  const savedState = response?.state
  const [conferiu, setConferiu] = useState(
    savedState && 'checked' in savedState ? (savedState.checked ?? '') : '',
  )
  const pedeConferiu =
    comoConferiu !== undefined &&
    (interaction.kind === 'choice' ||
      interaction.kind === 'numeric' ||
      interaction.kind === 'pattern')
  const [dirty, setDirty] = useState(false)
  const [result, setResult] = useState(response)
  const [error, setError] = useState<string | null>(null)
  const [conflict, setConflict] = useState(false)
  const pending = useRef<{ key: string; operationId: string } | null>(null)
  const inFlight = useRef(false)
  /** A versão mais nova da tentativa: a conferência na fila sai antes de o pai redesenhar. */
  const version = useRef(expectedVersion)
  if (!inFlight.current) version.current = Math.max(version.current, expectedVersion)
  /** O estado na tela agora: uma resposta que chega atrasada não apaga uma jogada mais nova. */
  const latest = useRef(state)
  latest.current = state
  /** Jogo da Faísca: a jogada que decide enquanto outra ainda está sendo conferida. */
  const queued = useRef<ActivityInteractionState | null>(null)
  /** O próprio jogo conferindo: o jogo segue na mão da criança, sem apagar. */
  const [checking, setChecking] = useState(false)
  const [retryGame, setRetryGame] = useState(false)
  /** Na tela do jogo: o que não chegou ao servidor e qual pedido repetir. */
  const [falha, setFalha] = useState<{
    qual: 'semInternet' | 'naoGuardou' | null
    texto: string
    repetir: 'save' | 'submit'
    vista: boolean
  } | null>(null)
  const disabled = readOnly || busy || conflict
  const delayedFeedback = feedbackMode === 'after_finish'
  const recordingExplanation = interaction.kind === 'justification'
  const hasResponse =
    interaction.kind === 'faisca_game' && state.kind === 'faisca_game'
      ? isFaiscaGameAnswered(interaction.config, state)
      : interaction.kind === 'lab' && state.kind === 'lab'
        ? isActivityLabAnswered(interaction.config, state)
        : interaction.kind === 'pieces' && state.kind === 'pieces'
          ? isActivityPiecesAnswered(interaction.config, state)
          : state.kind === 'choice'
            ? state.choiceId !== null
            : state.kind === 'numeric' || state.kind === 'justification'
              ? state.answer.trim().length > 0
              : true
  const instructionsToRead = [
    interaction.prompt,
    ...(interaction.figure ? [interaction.figure.title, interaction.figure.description] : []),
    ...(interaction.kind === 'choice'
      ? interaction.config.choices.map((choice) => choice.label)
      : []),
    ...(interaction.kind === 'numeric' || interaction.kind === 'justification'
      ? [interaction.config.answerLabel]
      : []),
    ...(interaction.kind === 'ordering' ? interaction.config.steps.map((step) => step.label) : []),
    ...(interaction.kind === 'pattern'
      ? [
          interaction.config.ruleDescription,
          ...interaction.config.choices.map((choice) => choice.label),
        ]
      : []),
  ]
  const feedback =
    result?.result === 'saved'
      ? 'Resposta guardada. Você pode continuar depois.'
      : delayedFeedback || result?.result === 'pending'
        ? result
          ? 'Resposta registrada. Você poderá rever os resultados ao concluir a atividade.'
          : undefined
        : result?.feedback

  useEffect(() => {
    if (!dirty) setResult(response)
  }, [response, dirty])

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function markDirty() {
    setDirty(true)
    onDirty(true)
    setError(null)
    setFalha(null)
  }

  async function record(action: 'save' | 'submit', played?: ActivityInteractionState) {
    if (readOnly || conflict) return
    if (inFlight.current) {
      if (played) queued.current = played
      return
    }
    if (busy && !played) return
    const current = played ?? state
    const input = {
      expectedVersion: version.current,
      stepId,
      action,
      // Sem o campo (outra faixa ou app), o "Como você conferiu?" já guardado segue intacto.
      state: pedeConferiu ? comConferiu(current, conferiu) : current,
      withSupport,
      support: { access: accessSupport, solutionHint: withSupport, openedHints: hintCount },
    }
    const key = JSON.stringify(input)
    if (pending.current?.key !== key) pending.current = { key, operationId: crypto.randomUUID() }
    inFlight.current = true
    setRetryGame(false)
    if (played) setChecking(true)
    onBusy(true)
    setError(null)
    setFalha(null)
    let ok = false
    let confirmed: ActivityPlayerView | undefined
    try {
      const next = await api.interact(attemptId, {
        ...input,
        operationId: pending.current.operationId,
      })
      pending.current = null
      ok = true
      version.current = next.attempt.version
      const saved = next.interactions?.find((item) => item.stepId === stepId)
      setResult(saved)
      setWithSupport(saved?.withSupport ?? withSupport)
      setAccessSupport(saved?.support?.access ?? accessSupport)
      setHintCount(saved?.support?.openedHints ?? hintCount)
      // A criança mexeu enquanto conferia: o resultado é da jogada anterior e fica guardado.
      const stillThere = latest.current === current
      if (stillThere) confirmed = next
      setDirty(!stillThere)
      onDirty(!stillThere)
      onView(next)
    } catch (failure) {
      // Tocar a mesma alternativa não muda a resposta. A repetição explícita usa
      // o operationId pendente se a partida e a jogada continuarem iguais.
      if (played && (!(failure instanceof ActivityRequestError) || failure.status >= 500))
        setRetryGame(true)
      if (failure instanceof ActivityRequestError && failure.status === 409) {
        setConflict(true)
        setDirty(true)
        onDirty(true)
        setError(
          'Esta atividade mudou em outra tela. Sua resposta continua aqui. Reabra a atividade para carregar a versão guardada.',
        )
      } else {
        setError(
          failure instanceof ActivityRequestError
            ? failure.message
            : 'Não deu para guardar agora. Sua resposta continua aqui; tente de novo.',
        )
        const { qual, texto } = falhaDaRodada(failure)
        // Ao sair, o que não foi guardado é a jogada pela metade: a janela da estrela não cabe.
        const semEstrela = action === 'save' && qual === 'naoGuardou'
        setFalha({ qual: semEstrela ? null : qual, texto, repetir: action, vista: false })
      }
    } finally {
      inFlight.current = false
      setChecking(false)
      onBusy(false)
    }
    const after = queued.current
    queued.current = null
    if (ok && after) await record('submit', after)
    return confirmed
  }

  // A saída usa o mesmo controle de versão, repetição e conflito do botão de guardar.
  useImperativeHandle(saveOnExit, () => () => record('save'))

  /** A partida andou em outro lugar, e a criança segue daqui: a resposta dela vale na versão nova. */
  async function ficarAqui() {
    if (inFlight.current) return
    inFlight.current = true
    onBusy(true)
    try {
      const next = await api.get(attemptId)
      version.current = next.attempt.version
      pending.current = null
      setConflict(false)
      setError(null)
      onView(next)
    } catch (failure) {
      setFalha({ ...falhaDaRodada(failure), repetir: 'submit', vista: false })
    } finally {
      inFlight.current = false
      onBusy(false)
    }
  }

  async function reloadSaved() {
    if (inFlight.current) return
    inFlight.current = true
    onBusy(true)
    setError(null)
    try {
      const next = await api.get(attemptId)
      const saved = next.interactions?.find((item) => item.stepId === stepId)
      const restoredHintCount = Math.max(saved?.support?.openedHints ?? 0, hintCount)
      const restoredAccess = !!saved?.support?.access || accessSupport
      const restoredSupport = !!saved?.withSupport || withSupport || restoredHintCount > 0
      const stillOpen = ['created', 'in_progress', 'paused', 'ready_for_review'].includes(
        next.attempt.state,
      )
      const supportChanged =
        stillOpen &&
        (restoredSupport !== (saved?.withSupport ?? false) ||
          restoredAccess !== (saved?.support?.access ?? false) ||
          restoredHintCount !== (saved?.support?.openedHints ?? 0))
      setState(saved?.state ?? createActivityInteractionState(interaction))
      setWithSupport(restoredSupport)
      setAccessSupport(restoredAccess)
      setHintCount(restoredHintCount)
      setResult(saved)
      setDirty(supportChanged)
      setConflict(false)
      setFalha(null)
      pending.current = null
      onDirty(supportChanged)
      onView(next)
    } catch (failure) {
      setError(
        failure instanceof ActivityRequestError
          ? failure.message
          : 'Não deu para abrir a resposta guardada. Tente novamente.',
      )
    } finally {
      inFlight.current = false
      onBusy(false)
    }
  }

  const problems = (
    <>
      {error ? (
        <p role="alert" className="rounded-2xl border border-border p-3 text-sm">
          {error}
        </p>
      ) : null}
      {conflict ? (
        <div className="flex flex-col items-start gap-2 rounded-2xl border border-border p-4">
          <p className="text-sm">
            Você pode carregar a resposta guardada. Isso substitui as mudanças que ainda estão nesta
            tela.
          </p>
          <Button
            className="min-h-11 rounded-full px-4"
            variant="outline"
            disabled={busy}
            onClick={reloadSaved}
          >
            Carregar resposta guardada
          </Button>
        </div>
      ) : null}
    </>
  )

  if (interaction.kind === 'faisca_game' && state.kind === 'faisca_game') {
    const repetir = () =>
      void (falha?.repetir === 'save' ? record('save') : record('submit', state))
    const jogo = (
      <FaiscaGameStage
        stepId={stepId}
        prompt={interaction.prompt}
        hints={interaction.hints}
        config={interaction.config}
        state={state}
        result={dirty ? undefined : result}
        disabled={readOnly || conflict || (busy && !checking)}
        readOnly={readOnly}
        canCheck={!disabled && hasResponse}
        delayed={delayedFeedback}
        hintCount={hintCount}
        onHint={() => {
          setHintCount((value) => value + 1)
          setWithSupport(true)
          markDirty()
        }}
        onChange={(next) => {
          setState(next)
          markDirty()
        }}
        onReset={() => {
          setRetryGame(false)
          setState(createActivityInteractionState(interaction))
          markDirty()
        }}
        onCheck={() => record('submit')}
        onDecide={(next) => {
          setState(next)
          latest.current = next
          markDirty()
          void record('submit', next)
        }}
        tela={
          tela && {
            ...tela,
            conferindo: busy,
            falha: falha ? { texto: falha.texto, tentar: repetir } : tela.falha,
          }
        }
      />
    )
    if (tela)
      return (
        <>
          {jogo}
          {conflict ? (
            <AvisoDoJogo
              qual="outroLugar"
              acoes={
                <>
                  <Botao
                    papel="seguir"
                    icone={ArrowRight}
                    ocupado={busy && 'Abrindo'}
                    onClick={reloadSaved}
                  >
                    Seguir de lá
                  </Botao>
                  {game?.faixa === 'faisca' ? (
                    <Botao papel="outro" disabled={busy} onClick={ficarAqui}>
                      Ficar aqui
                    </Botao>
                  ) : null}
                </>
              }
            />
          ) : falha?.qual && !falha.vista && game?.faixa === 'faisca' ? (
            <AvisoDoJogo
              qual={falha.qual}
              onFechar={() => setFalha({ ...falha, vista: true })}
              acoes={
                <>
                  <Botao papel="denovo" onClick={repetir}>
                    Tentar de novo
                  </Botao>
                  {falha.qual === 'semInternet' ? (
                    <IrParaOMapa game={game} nome="Voltar ao mapa" />
                  ) : (
                    <ComUmAdulto />
                  )}
                </>
              }
            />
          ) : null}
        </>
      )
    return (
      <div className="flex flex-col gap-4">
        {jogo}
        {problems}
        {retryGame && !readOnly && !conflict && hasResponse ? (
          <Button
            className="min-h-14 self-center rounded-full px-6 text-lg"
            disabled={busy}
            onClick={() => void record('submit', state)}
          >
            Tentar de novo
          </Button>
        ) : null}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start gap-3 rounded-2xl bg-muted/40 p-4 sm:p-5">
        <ZappyStill expression="thinking" />
        <p className="min-w-0 flex-1 whitespace-pre-line text-base font-medium leading-relaxed">
          {interaction.prompt}
        </p>
        <ZappyOuvirButton textos={instructionsToRead} rotulo="Ouvir as instruções" />
      </div>
      {!delayedFeedback && interaction.representationTools === 'math-board' ? (
        <Suspense fallback={<EsperaDaFaixa ferramenta="pecas" lugar="parte" />}>
          <MathRepresentationBoard
            key={`${attemptId}:${stepId}`}
            draftKey={`${attemptId}:${stepId}`}
            disabled={disabled}
            onRecord={
              state.kind === 'justification' && interaction.kind === 'justification'
                ? (text) => {
                    const answer = `${state.answer.trim() ? `${state.answer}\n\n` : ''}${text}`
                    if (answer.length > interaction.config.maxLength) {
                      setError(
                        'Seu registro já está longo. Revise a resposta antes de acrescentar a representação.',
                      )
                      return
                    }
                    setState({ ...state, answer })
                    markDirty()
                  }
                : undefined
            }
          />
        </Suspense>
      ) : null}
      <ActivityInteractionFields
        id={stepId}
        interaction={interaction}
        state={state}
        disabled={disabled}
        hideResults={delayedFeedback}
        onChange={(next) => {
          setState(next)
          markDirty()
        }}
      />
      {pedeConferiu ? (
        <div className="flex flex-col gap-2">
          <label htmlFor={`${stepId}-conferiu`} className="font-semibold">
            Como você conferiu?
          </label>
          <textarea
            id={`${stepId}-conferiu`}
            value={conferiu}
            maxLength={ACTIVITY_CHECKED_MAX}
            disabled={disabled}
            rows={3}
            placeholder="Conte o que você fez para ter certeza da resposta."
            onChange={(event) => {
              setConferiu(event.target.value)
              markDirty()
            }}
            className="min-h-24 rounded-xl border-2 border-input bg-background p-3 text-base"
          />
          <VoiceInputButton
            viewerId={comoConferiu?.viewerId ?? null}
            context="Como você conferiu a resposta da atividade"
            value={conferiu}
            maxLength={ACTIVITY_CHECKED_MAX}
            textareaId={`${stepId}-conferiu`}
            disabled={disabled}
            onChange={(next) => {
              setConferiu(next)
              markDirty()
            }}
            onSpoken={() => undefined}
          />
        </div>
      ) : null}
      {!delayedFeedback && interaction.hints.length ? (
        <div className="flex flex-col items-start gap-2">
          {interaction.hints.slice(0, hintCount).map((hint, index) => (
            <div
              key={hint}
              className="flex flex-wrap items-center gap-3 rounded-xl bg-muted/40 p-3 text-sm"
            >
              <p className="min-w-0 flex-1">
                Pista {index + 1}: {hint}
              </p>
              <ZappyOuvirButton textos={[hint]} rotulo={`Ouvir pista ${index + 1}`} />
            </div>
          ))}
          <Button
            type="button"
            className="min-h-11 rounded-full px-4"
            variant="outline"
            disabled={disabled || hintCount >= interaction.hints.length}
            onClick={() => {
              setHintCount((value) => value + 1)
              setWithSupport(true)
              markDirty()
            }}
          >
            <Lightbulb className="size-4" aria-hidden="true" /> Ver uma pista
          </Button>
        </div>
      ) : null}
      {!readOnly ? (
        <>
          {delayedFeedback ? (
            <p className="rounded-2xl bg-muted/40 p-4 text-sm leading-relaxed">
              Registre suas respostas no seu ritmo. As explicações aparecem quando você concluir a
              atividade.
            </p>
          ) : null}
          <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
            <input
              type="checkbox"
              className="size-5"
              checked={accessSupport}
              disabled={disabled || response?.support?.access === true}
              onChange={(event) => {
                setAccessSupport(event.target.checked)
                markDirty()
              }}
            />
            Recebi ajuda para ler ou usar os botões
          </label>
          <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
            <input
              type="checkbox"
              className="size-5"
              checked={withSupport}
              disabled={disabled || hintCount > 0 || response?.withSupport === true}
              onChange={(event) => {
                setWithSupport(event.target.checked)
                markDirty()
              }}
            />
            Recebi uma pista sobre a resposta
          </label>
          <p className="text-sm text-muted-foreground">
            Ouvir as instruções ou receber ajuda para usar os botões não conta como pista.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              className="min-h-12 rounded-full px-5"
              variant="outline"
              disabled={disabled || (!dirty && !!result)}
              onClick={() => record('save')}
            >
              <Save className="size-4" aria-hidden="true" /> Salvar resposta
            </Button>
            <Button
              type="button"
              className="min-h-12 rounded-full px-5"
              disabled={disabled || !hasResponse}
              onClick={() => record('submit')}
            >
              <CheckCircle2 className="size-4" aria-hidden="true" />{' '}
              {interaction.kind === 'lab'
                ? 'Registrar investigação'
                : delayedFeedback || recordingExplanation
                  ? 'Registrar resposta'
                  : 'Conferir resposta'}
            </Button>
          </div>
        </>
      ) : null}
      {problems}
      {dirty ? (
        <p role="status" className="text-sm">
          Você mudou a resposta. Salve ou registre antes de trocar de etapa.
        </p>
      ) : result && feedback ? (
        <div
          role="status"
          className={`flex flex-wrap items-center gap-3 rounded-2xl border p-4 font-medium ${!delayedFeedback && result.result === 'passed' ? 'border-success/30 bg-success/10' : 'border-border bg-muted/40'}`}
        >
          <p className="min-w-0 flex-1">{feedback}</p>
          <ZappyOuvirButton textos={[feedback]} rotulo="Ouvir o resultado" />
        </div>
      ) : null}
      {!dirty && !delayedFeedback && result?.review ? (
        <section
          className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5"
          aria-label="Rever sua explicação"
        >
          <h3 className="sz-display text-xl font-semibold">Vamos olhar para o seu raciocínio?</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Sua explicação foi registrada. Use estas referências para comparar caminhos e pensar no
            que você acrescentaria.
          </p>
          <div className="space-y-2">
            <h4 className="font-semibold">Pontos para observar</h4>
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
              {result.review.rubric.map((criterion) => (
                <li key={criterion}>{criterion}</li>
              ))}
            </ul>
          </div>
          {result.review.transferRubric ? (
            <div className="space-y-2">
              <h4 className="font-semibold">No novo caso</h4>
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
                {result.review.transferRubric.map((criterion) => (
                  <li key={criterion}>{criterion}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {result.review.sampleResponse ? (
            <div className="space-y-2 rounded-xl bg-muted/40 p-4">
              <h4 className="font-semibold">Um jeito de explicar</h4>
              <p className="whitespace-pre-line text-sm leading-relaxed">
                {result.review.sampleResponse}
              </p>
            </div>
          ) : null}
          <ZappyOuvirButton
            textos={[
              ...result.review.rubric,
              ...(result.review.transferRubric ?? []),
              ...(result.review.sampleResponse ? [result.review.sampleResponse] : []),
            ]}
            rotulo="Ouvir as referências"
          />
        </section>
      ) : null}
    </div>
  )
}

/** O que o Zappy diz quando a jogada não chegou ao servidor. O motivo do serviço vem como ele mandou. */
function falhaDaRodada(failure: unknown) {
  if (failure instanceof ActivityRequestError && failure.status === 0)
    return {
      qual: 'semInternet',
      texto: 'Estamos sem internet. A sua resposta continua aqui.',
    } as const
  if (failure instanceof ActivityRequestError && failure.status < 500)
    return { qual: null, texto: failure.message }
  return {
    qual: 'naoGuardou',
    texto: 'Não consegui guardar. Vamos tentar de novo?',
  } as const
}

/** A resposta com o "Como você conferiu?" junto (só nos tipos que o aceitam; vazio sai). */
function comConferiu(state: ActivityInteractionState, texto: string): ActivityInteractionState {
  if (state.kind !== 'choice' && state.kind !== 'numeric' && state.kind !== 'pattern') return state
  const { checked: _antes, ...resto } = state
  const limpo = texto.trim()
  return (limpo ? { ...resto, checked: limpo } : resto) as ActivityInteractionState
}
