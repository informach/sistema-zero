'use client'

import {
  gradeLearningQuiz,
  isManifestQuiz,
  validatePredictionQuiz,
} from '@sistemazero/core/learning'
import {
  falaDaExplicacaoDoQuiz,
  falaDaQuestaoDoQuiz,
  letraDaAlternativa,
} from '@sistemazero/core/learning/scene'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Spinner } from '@sistemazero/ui/spinner'
import { CheckCircle2, Timer, Trophy, XCircle } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { type ApiError, apiSend } from '../lib/api'
import { cn } from '../lib/cn'
import { renderMarkdown } from '../lib/markdown'
import { PendingLearningOperation } from '../lib/pending-learning-operation'
import type { QuizAttemptResultView, QuizBlock, QuizStateView } from '../lib/types'
import { useLessonPlayer } from './lesson-player-context'
import { useLessonPreview } from './lesson-preview-context'
import { PredictionQuiz } from './prediction-quiz'
import { VoiceInputButton } from './voice-input/voice-input-button'
import { ZappyOuvirButton } from './zappy-ouvir-button'

interface Props {
  blockId: string
  blockRevision?: string
  content: QuizBlock
  /** Estado das tentativas vindo do GET da aula (hidrata score/cooldown). */
  quizState: QuizStateView | null
}

/**
 * Quiz validado NO SERVIDOR: o GET da aula não traz gabarito; o submit devolve
 * score + correções/explicações. O servidor informa eventual espera no retry;
 * quizzes selecionados como critério de seção permitem corrigir imediatamente.
 * A conclusão respeita o critério publicado; aqui apenas refletimos esse estado.
 */
export function QuizBlockView(props: Props) {
  const predictionError = validatePredictionQuiz(props.content.questions)
  if (predictionError)
    return <p role="alert">Esta revisão precisa de um ajuste na autoria: {predictionError}</p>
  return props.content.questions.length > 0 &&
    props.content.questions.some((q) => q.predictionScene) ? (
    <PredictionQuiz key={`${props.blockId}:${JSON.stringify(props.content)}`} {...props} />
  ) : (
    <ClassicQuizBlockView {...props} />
  )
}
function ClassicQuizBlockView({ blockId, blockRevision, content, quizState }: Props) {
  const player = useLessonPlayer()
  return (
    <QuizSession
      key={`${player?.viewerId ?? 'preview'}:${player?.lessonId ?? ''}:${blockId}:${JSON.stringify(content)}`}
      blockId={blockId}
      blockRevision={blockRevision}
      content={content}
      quizState={quizState}
    />
  )
}

function QuizSession({ blockId, blockRevision, content, quizState }: Props) {
  const operation = useRef(new PendingLearningOperation())
  const player = useLessonPlayer()
  const rehearsal = useLessonPreview()
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<QuizAttemptResultView | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Cooldown vindo do 429 de corrida (a pré-checagem passou, o save atômico perdeu).
  const [cooldownUntil, setCooldownUntil] = useState<string | null>(null)
  // "Explique em uma frase (por escrito ou falando)" (proposta visual do Arquiteto, 11/12/2026):
  // vai com a tentativa e fica fora da nota. Só no Arquiteto e só na aula de verdade.
  const explica = player?.creatorBand === 'arquiteto' && !rehearsal
  const [explicacao, setExplicacao] = useState('')

  const questions = content.questions ?? []
  const draftKey = player ? `sz:quiz-draft:${player.viewerId}:${player.lessonId}:${blockId}` : null
  const signature = JSON.stringify(content)
  const initialRehearsalAnswers = useRef(rehearsal?.answers[blockId])
  useEffect(() => {
    let stored: unknown = initialRehearsalAnswers.current
    if (draftKey) {
      try {
        const value: unknown = JSON.parse(localStorage.getItem(draftKey) ?? 'null')
        if (
          value &&
          typeof value === 'object' &&
          'signature' in value &&
          value.signature === signature &&
          'answers' in value
        )
          stored = value.answers
      } catch {
        /* A quiz remains usable when local storage is unavailable. */
      }
    }
    if (!stored || typeof stored !== 'object') return
    const valid: Record<string, string> = {}
    for (const [id, selected] of Object.entries(stored)) {
      if (
        typeof selected === 'string' &&
        content.questions?.some(
          (q) => q.id === id && q.choices.some((choice) => choice.id === selected),
        )
      )
        valid[id] = selected
    }
    setAnswers(valid)
    // This keyed session restores once; changes in the preview provider are live edits.
  }, [draftKey, signature, content.questions])

  function choose(id: string, choice: string) {
    const next = { ...answers, [id]: choice }
    setAnswers(next)
    rehearsal?.onChange(blockId, next, 0)
    if (draftKey)
      try {
        localStorage.setItem(draftKey, JSON.stringify({ signature, answers: next }))
      } catch {
        /* Submission remains available. */
      }
  }
  const passed = result?.passed ?? quizState?.passed ?? false
  const lastScore = result?.score ?? quizState?.lastScore ?? null
  const passingScore = result?.passingScore ?? content.passingScore ?? 100
  const retryAvailableAt =
    result?.retryAvailableAt ?? cooldownUntil ?? quizState?.retryAvailableAt ?? null
  const cooldownLeft = useCooldown(passed ? null : retryAvailableAt)

  // Correções por questão (só existem após um submit nesta visita).
  const corrections = useMemo(() => {
    const map = new Map<string, QuizAttemptResultView['questions'][number]>()
    for (const q of result?.questions ?? []) map.set(q.questionId, q)
    return map
  }, [result])

  if (questions.length === 0) return null

  const allAnswered = questions.every((q) => answers[q.id])
  const formDisabled = submitting || passed || cooldownLeft !== null

  async function submit() {
    setSubmitting(true)
    setError(null)
    try {
      const body = Object.fromEntries(questions.map((q) => [q.id, [answers[q.id] ?? '']]))
      if (!player) {
        const authored = { ...content, passingScore: content.passingScore ?? 100 }
        if (!isManifestQuiz(authored))
          throw new Error('Complete o gabarito na autoria para ensaiar o quiz.')
        const grade = gradeLearningQuiz(
          { ...authored, passingScore: content.passingScore ?? undefined },
          body,
        )
        await rehearsal?.onQuiz(blockId, grade)
        setResult({
          ...grade,
          attemptsCount: (result?.attemptsCount ?? 0) + 1,
          retryAvailableAt: null,
        })
        return
      }
      const command = operation.current.capture(
        `${player.viewerId}:${player.lessonId}:${blockId}`,
        {
          revision: blockRevision,
          answers: body,
          ...(explica && explicacao.trim() ? { explanation: explicacao.trim().slice(0, 600) } : {}),
        },
      )
      const res = await apiSend<QuizAttemptResultView>(
        `/api/members/lessons/${encodeURIComponent(player?.lessonId ?? '')}/blocks/${encodeURIComponent(blockId)}/quiz-attempts`,
        'POST',
        command,
        { 'x-sz-viewer': player.viewerId ?? '' },
      )
      operation.current.confirmed(command.operationId)
      setResult(res)
      if (res.passed) {
        // Aprovado destrava o "Concluir aula" (gate do backend) → re-render da página.
        player?.refreshAfterQuiz?.()
      }
    } catch (err) {
      const apiErr = err as ApiError
      if (apiErr?.code === 'QUIZ_COOLDOWN') {
        if (apiErr.retryAvailableAt) setCooldownUntil(apiErr.retryAvailableAt)
        setError('Aguarde o tempo de espera para refazer o quiz.')
      } else if (apiErr?.code === 'LEARNING_CONFLICT') {
        setError(
          'Esta revisão mudou. Atualize a página e inicie uma nova tentativa com as perguntas atuais.',
        )
      } else {
        setError(
          !player && err instanceof Error
            ? err.message
            : 'Não foi possível enviar as respostas. Tente de novo.',
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card className="flex flex-col gap-5 p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="sz-display text-base">Teste seus conhecimentos</h3>
        {content.passingScore != null ? (
          <span className="text-xs text-muted-foreground">
            Nota mínima: <span className="sz-display">{passingScore}%</span>
          </span>
        ) : null}
      </div>

      {questions.map((q, qi) => {
        const chosen = answers[q.id]
        const correction = corrections.get(q.id)
        const fala = falaDaQuestaoDoQuiz(q)
        const promptId = `${blockId}-${q.id}-prompt`
        return (
          // ⚠️ "Ouvir" e a explicação ficam FORA do `fieldset`: depois de responder ele fica
          // `disabled`, e um `<fieldset disabled>` desliga todo botão de dentro — justo quando a
          // criança quer ouvir a correção.
          <div key={q.id} className="flex flex-col gap-2">
            <div className="flex items-start gap-3">
              <div
                id={promptId}
                className="flex flex-1 gap-1.5 text-sm font-medium text-foreground"
              >
                <span className="shrink-0">{qi + 1}.</span>
                {/* Enunciado em markdown (negrito/títulos/listas/imagens) — renderer puro/XSS-safe. */}
                <div className="lesson-prose flex-1">{renderMarkdown(q.prompt)}</div>
              </div>
              {fala ? (
                <ZappyOuvirButton
                  textos={[fala.visibleText]}
                  roteiros={[fala.speechText]}
                  vozes={content.vozes}
                  rotulo={`Ouvir a pergunta ${qi + 1}`}
                  className="shrink-0"
                />
              ) : null}
            </div>
            <fieldset
              aria-labelledby={promptId}
              className="flex flex-col gap-2"
              disabled={formDisabled || correction?.correct === true}
            >
              {q.choices.map((choice, ci) => {
                const selected = chosen === choice.id
                // Pós-submit: destaca a escolha do aluno (certa/errada) e o gabarito.
                const isCorrectChoice = correction?.correctChoiceIds.includes(choice.id) ?? false
                const showCorrection = correction !== undefined
                return (
                  <label
                    key={choice.id}
                    // Visual da referência (LessonExperience): opção elevada sobre o card
                    // (bg-background + shadow-sm) e radio na cor do tema (accent-primary).
                    className={cn(
                      'flex items-center gap-3 rounded-lg border bg-background px-4 py-3 text-sm shadow-sm transition-colors',
                      formDisabled ? 'cursor-default' : 'cursor-pointer',
                      selected ? 'border-ring' : 'border-border',
                      !formDisabled && !selected && 'hover:bg-muted/40',
                      showCorrection && isCorrectChoice && 'border-accent dark:border-primary',
                      showCorrection && selected && !isCorrectChoice && 'border-destructive',
                    )}
                  >
                    <input
                      type="radio"
                      name={`${blockId}-${q.id}`}
                      value={choice.id}
                      checked={selected}
                      disabled={formDisabled || correction?.correct === true}
                      onChange={() => choose(q.id, choice.id)}
                      className="size-4 shrink-0 accent-primary"
                    />
                    {/* A letra é a mesma que a voz do Zappy diz ("Letra A: …"). Fica fora do
                        nome acessível: o leitor de tela já lê a opção, e o nome dela não muda. */}
                    <span aria-hidden="true" className="sz-display shrink-0 text-muted-foreground">
                      {letraDaAlternativa(ci)}
                    </span>
                    {/* Texto da opção em markdown (formatação rica + imagens). */}
                    <div className="lesson-prose flex-1 text-foreground">
                      {renderMarkdown(choice.label)}
                    </div>
                    {showCorrection && isCorrectChoice ? (
                      <CheckCircle2 className="size-4 text-accent dark:text-primary" />
                    ) : null}
                    {showCorrection && selected && !isCorrectChoice ? (
                      <XCircle className="size-4 text-destructive" />
                    ) : null}
                  </label>
                )
              })}
            </fieldset>
            {correction?.explanation ? (
              <div className="rounded-lg bg-muted/60 px-3 py-2 text-xs">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <p
                    className={cn(
                      'font-semibold',
                      correction.correct ? 'text-accent dark:text-primary' : 'text-foreground',
                    )}
                  >
                    {correction.correct ? 'Isso! Por quê:' : 'Por quê:'}
                  </p>
                  <ZappyOuvirButton
                    textos={[falaDaExplicacaoDoQuiz(correction.explanation)]}
                    audioUrl={correction.explanationAudioUrl}
                    rotulo={`Ouvir a explicação da pergunta ${qi + 1}`}
                    className="shrink-0"
                  />
                </div>
                <div className="lesson-prose text-muted-foreground">
                  {renderMarkdown(correction.explanation)}
                </div>
              </div>
            ) : null}
          </div>
        )
      })}

      {explica && !passed ? (
        <div className="flex flex-col gap-2">
          <label htmlFor={`${blockId}-explica`} className="font-semibold text-sm">
            Explique em uma frase (por escrito ou falando)
          </label>
          <textarea
            id={`${blockId}-explica`}
            value={explicacao}
            maxLength={600}
            rows={2}
            disabled={formDisabled}
            onChange={(event) => setExplicacao(event.target.value)}
            className="rounded-lg border bg-background px-3 py-2 text-sm"
          />
          <VoiceInputButton
            viewerId={player?.viewerId ?? null}
            context="Explicar a escolha no quiz da aula"
            value={explicacao}
            maxLength={600}
            textareaId={`${blockId}-explica`}
            disabled={formDisabled}
            onChange={setExplicacao}
            onSpoken={() => undefined}
          />
        </div>
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {result && !result.passed && result.questions.some((q) => q.correct) && (
        <p className="text-sm text-muted-foreground">
          Suas respostas certas estão guardadas. Reveja somente as que faltam.
        </p>
      )}

      {passed ? (
        <p className="inline-flex items-center gap-2 text-sm text-accent dark:text-primary">
          <Trophy className="size-4" />
          Quiz concluído{lastScore !== null ? ` com ${lastScore}%` : ''}!
        </p>
      ) : cooldownLeft !== null ? (
        <div className="flex flex-col gap-2">
          {lastScore !== null ? (
            <p className="text-sm">
              Você fez <span className="sz-display-grad">{lastScore}%</span>. Para concluir, alcance{' '}
              {passingScore}%.
            </p>
          ) : null}
          <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <Timer className="size-4" />
            Você poderá refazer o quiz em {cooldownLeft}.
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={submit} disabled={!allAnswered || submitting} className="self-start">
            {submitting ? <Spinner /> : null}
            {submitting ? 'Enviando respostas...' : 'Responder'}
          </Button>
          {lastScore !== null && result === null ? (
            <p className="text-sm text-muted-foreground">
              Última tentativa: <span className="sz-display">{lastScore}%</span>
            </p>
          ) : null}
          {result && !result.passed ? (
            <p className="text-sm">
              Você fez <span className="sz-display-grad">{result.score}%</span>. Para concluir,
              alcance {passingScore}%.
            </p>
          ) : null}
        </div>
      )}
    </Card>
  )
}

/**
 * Countdown MM:SS até `retryAvailableAt` (tick de 1s). `null` = sem cooldown.
 * O primeiro cálculo roda dentro do effect (não no render) — evita divergência
 * de hidratação SSR/client com `Date.now()`.
 */
function useCooldown(retryAvailableAt: string | null): string | null {
  const [left, setLeft] = useState<string | null>(null)

  useEffect(() => {
    if (!retryAvailableAt) {
      setLeft(null)
      return
    }
    const target = new Date(retryAvailableAt).getTime()
    const tick = () => {
      const ms = target - Date.now()
      setLeft(ms > 0 ? formatCountdown(ms) : null)
    }
    tick()
    const interval = setInterval(tick, 1_000)
    return () => clearInterval(interval)
  }, [retryAvailableAt])

  return left
}

function formatCountdown(ms: number): string {
  const total = Math.ceil(ms / 1_000)
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}
