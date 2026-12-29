'use client'

import type {
  ActivityInteractionView,
  ActivityPlayerView,
} from '@sistemazero/core/activity-attempts'
import { faiscaGameHasCheckButton, isFaiscaGameAnswered } from '@sistemazero/core/activity-games'
import {
  ACTIVITY_CHECKED_MAX,
  type ActivityInteractionState,
  createActivityInteractionState,
  type LearnerActivityInteraction,
} from '@sistemazero/core/activity-interactions'
import { isActivityLabAnswered } from '@sistemazero/core/activity-labs'
import { isActivityPiecesAnswered } from '@sistemazero/core/activity-pieces'
import { Folha, Frases, Palco } from '@sistemazero/ui/kids/jogo'
import { Save } from 'lucide-react'
import { lazy, type Ref, Suspense, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { EsperaDaFaixa } from '../estados/estados-da-faixa'
import { Botao, BotaoComFigura, Caixinha, Campo } from '../kids'
import { VoiceInputButton } from '../voice-input/voice-input-button'
import { ZappyOuvirButton } from '../zappy-ouvir-button'
import { type ActivityPlayerApi, ActivityRequestError } from './activity-player-api'
import { MudouEmOutroLugar } from './atividade/avisos'
import { RespostaDaAtividade } from './atividade/resposta'
import { type MolduraDaAtividade, type RespostaFalada, TelaDaAtividade } from './atividade/tela'
import {
  AvisoDoJogo,
  ComUmAdulto,
  ConflitoDoJogo,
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
  moldura,
  onConflict,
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
  /** A barra e o que segue, da atividade que não é jogo. A tela inteira é montada aqui. */
  moldura?: MolduraDaAtividade
  /** A atividade mudou em outra tela: quem saía precisa escolher antes. */
  onConflict?: () => void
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
  /** "Conferir" sem resposta nenhuma: o balão diz o que falta. */
  const [ainda, setAinda] = useState(false)
  /** "Tentar de novo" tira a devolutiva da tela. A resposta continua onde estava. */
  const [tentando, setTentando] = useState(false)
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
  /** A resposta foi para a conferência. Guardar ou reler não é conferir. */
  const [conferindo, setConferindo] = useState(false)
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
  /** Esta etapa já tinha passado antes da mudança. */
  const feita = !!response && response.result !== 'saved' && response.result !== 'not_yet'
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
    setAinda(false)
    setTentando(false)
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
    if (played) setChecking(true)
    setConferindo(action === 'submit')
    setAinda(false)
    setTentando(false)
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
      // Tocar a mesma alternativa não muda a resposta. O "Tentar de novo" repete o operationId
      // pendente se a partida e a jogada continuarem iguais.
      if (failure instanceof ActivityRequestError && failure.status === 409) {
        setConflict(true)
        onConflict?.()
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
      setConferindo(false)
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
    if (inFlight.current) return false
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
      return true
    } catch (failure) {
      setError(
        failure instanceof ActivityRequestError
          ? failure.message
          : 'Não deu para abrir a resposta guardada. Tente novamente.',
      )
      return false
    } finally {
      inFlight.current = false
      onBusy(false)
    }
  }

  if (interaction.kind === 'faisca_game' && state.kind === 'faisca_game' && tela) {
    // No Explorador, uma falha do serviço mantém a ação de conferir. Sem rede ou nos
    // jogos que respondem ao toque, a criança precisa do botão de tentar novamente.
    const reconferir =
      game?.faixa === 'explorador' &&
      falha?.qual === 'naoGuardou' &&
      falha.repetir === 'submit' &&
      faiscaGameHasCheckButton(interaction.config)
    const repetir = () =>
      void (falha?.repetir === 'save' ? record('save') : record('submit', state))
    return (
      <>
        <FaiscaGameStage
          stepId={stepId}
          diario={`${attemptId}:${stepId}`}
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
          tela={{
            ...tela,
            conferindo,
            falha: falha
              ? {
                  texto: reconferir
                    ? 'Não consegui guardar. Toque em Conferir de novo.'
                    : falha.texto,
                  tentar: repetir,
                  reconferir,
                }
              : tela.falha,
          }}
        />
        {conflict ? (
          <ConflitoDoJogo
            faixa={game?.faixa}
            ocupado={busy}
            onSeguir={reloadSaved}
            onFicar={ficarAqui}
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
  }

  if (!moldura) return null
  const rever = !dirty && !delayedFeedback ? result?.review : undefined
  const quase = !dirty && !delayedFeedback && !tentando && result?.result === 'not_yet'
  const registra = delayedFeedback || recordingExplanation || interaction.kind === 'lab'
  const resposta: RespostaFalada | null = error
    ? { tipo: 'quase', texto: error }
    : ainda
      ? { texto: oQueFazerAntes(interaction, registra) }
      : dirty
        ? feita
          ? { texto: 'Você mudou a resposta. Confira de novo.' }
          : null
        : feedback && !tentando
          ? {
              tipo:
                delayedFeedback || (result?.result !== 'passed' && result?.result !== 'not_yet')
                  ? undefined
                  : quase
                    ? 'quase'
                    : 'certa',
              texto: feedback,
            }
          : delayedFeedback && !readOnly
            ? { texto: 'As explicações aparecem quando você concluir a atividade.' }
            : null
  const tentarDeNovo = (
    <Botao papel="denovo" onClick={() => setTentando(true)}>
      Tentar de novo
    </Botao>
  )
  const responder = () => {
    if (hasResponse) void record('submit')
    else setAinda(true)
  }
  return (
    <>
      <TelaDaAtividade
        moldura={moldura}
        fala={interaction.prompt}
        lida={instructionsToRead}
        pose="thinking"
        resposta={resposta}
        dica={
          !delayedFeedback && !readOnly && interaction.hints.length ? (
            <BotaoComFigura
              acao="dica"
              disabled={disabled || hintCount >= interaction.hints.length}
              onClick={() => {
                setHintCount((value) => value + 1)
                setWithSupport(true)
                markDirty()
              }}
            />
          ) : null
        }
        pe={
          readOnly ? null : (
            <>
              {quase && moldura.adiante ? tentarDeNovo : null}
              {dirty || !result ? (
                <Botao
                  papel="outro"
                  icone={Save}
                  disabled={disabled}
                  onClick={() => record('save')}
                >
                  Salvar resposta
                </Botao>
              ) : null}
            </>
          )
        }
        acao={
          readOnly ? null : quase ? (
            tentarDeNovo
          ) : (
            <Botao
              papel="terminar"
              ocupado={busy && (registra ? 'Guardando' : 'Conferindo')}
              disabled={conflict}
              onClick={responder}
            >
              {registra ? 'Registrar' : 'Conferir'}
            </Botao>
          )
        }
      >
        {!delayedFeedback && hintCount > 0 ? (
          <Folha titulo={hintCount > 1 ? 'Dicas' : 'Dica'}>
            <Frases
              itens={interaction.hints.slice(0, hintCount).map((hint) => (
                <span key={hint} className="kz-linha">
                  <span className="flex-1">{hint}</span>
                  <ZappyOuvirButton textos={[hint]} compacto />
                </span>
              ))}
            />
          </Folha>
        ) : null}
        <Palco>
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
          <RespostaDaAtividade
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
            <Campo
              id={`${stepId}-conferiu`}
              rotulo="Como você conferiu?"
              linhas={3}
              maxLength={ACTIVITY_CHECKED_MAX}
              placeholder="Conte o que você fez para ter certeza da resposta."
              value={conferiu}
              disabled={disabled}
              onChange={(event) => {
                setConferiu(event.target.value)
                markDirty()
              }}
              lado={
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
              }
            />
          ) : null}
        </Palco>
        {rever ? <ReverOCaminho review={rever} /> : null}
        {readOnly ? null : (
          <Folha aria-label="A ajuda que você recebeu">
            <Caixinha
              checked={accessSupport}
              disabled={disabled || response?.support?.access === true}
              onChange={(event) => {
                setAccessSupport(event.target.checked)
                markDirty()
              }}
            >
              Recebi ajuda para ler ou usar os botões
            </Caixinha>
            <Caixinha
              checked={withSupport}
              disabled={disabled || hintCount > 0 || response?.withSupport === true}
              ajuda="Ouvir as instruções ou receber ajuda para usar os botões não conta como dica."
              onChange={(event) => {
                setWithSupport(event.target.checked)
                markDirty()
              }}
            >
              Recebi uma dica sobre a resposta
            </Caixinha>
          </Folha>
        )}
      </TelaDaAtividade>
      {conflict ? (
        <MudouEmOutroLugar
          frase="O que você fez lá está guardado. Seguindo de lá, a resposta desta tela sai."
          ocupado={busy}
          onSeguir={reloadSaved}
        />
      ) : null}
    </>
  )
}

/** Depois de explicar: o que observar no próprio caminho e um jeito de contar. */
function ReverOCaminho({ review }: { review: NonNullable<ActivityInteractionView['review']> }) {
  const { rubric, transferRubric, sampleResponse } = review
  return (
    <Folha titulo="Vamos olhar para o seu raciocínio?">
      <p>
        Sua explicação foi registrada. Compare com estas referências e pense no que você
        acrescentaria.
      </p>
      <h3 className="kz-nome">Pontos para observar</h3>
      <Frases itens={rubric} />
      {transferRubric ? (
        <>
          <h3 className="kz-nome">No novo caso</h3>
          <Frases itens={transferRubric} />
        </>
      ) : null}
      {sampleResponse ? (
        <>
          <h3 className="kz-nome">Um jeito de explicar</h3>
          <p className="whitespace-pre-line">{sampleResponse}</p>
        </>
      ) : null}
      <ZappyOuvirButton
        textos={[...rubric, ...(transferRubric ?? []), ...(sampleResponse ? [sampleResponse] : [])]}
        rotulo="Ouvir as referências"
      />
    </Folha>
  )
}

/** Conferir tocado antes da hora: o que falta fazer, em vez de um botão apagado. */
function oQueFazerAntes({ kind }: LearnerActivityInteraction, registra: boolean): string {
  const para = registra ? 'registrar' : 'conferir'
  if (kind === 'choice' || kind === 'pattern') return `Escolha uma resposta para ${para}.`
  if (kind === 'numeric') return `Escreva a sua resposta para ${para}.`
  if (kind === 'justification') return `Conte como você pensou para ${para}.`
  if (kind === 'pieces') return `Mexa nas peças para ${para}.`
  return `Experimente antes de ${para}.`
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
