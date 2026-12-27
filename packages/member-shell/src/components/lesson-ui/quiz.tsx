'use client'

import { validatePredictionQuiz } from '@sistemazero/core/learning'

import { falaDaQuestaoDoQuiz, letraDaAlternativa } from '@sistemazero/core/learning/scene'
import { DialogueBlockView } from '@sistemazero/member-shell/components/dialogue-block'
import { useLessonPlayer } from '@sistemazero/member-shell/components/lesson-player-context'
import { PredictionQuiz } from '@sistemazero/member-shell/components/prediction-quiz'
import { renderInline, renderMarkdown } from '@sistemazero/member-shell/lib/markdown'
import { AvisoDeFalha, Botao, usePecasDoKids } from '@sistemazero/ui/kids'
import { Spinner } from '@sistemazero/ui/spinner'
import { ArrowLeft, ArrowRight, Check, Sparkles, Timer, Trophy } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { type ApiError, apiSend } from '../../lib/api'
import { badgeInfo, isStreakBadge } from '../../lib/badge-info'
import { cn } from '../../lib/cn'
import { PendingLearningOperation } from '../../lib/pending-learning-operation'
import type { QuizAttemptResultView, QuizBlock, QuizQuestion, QuizStateView } from '../../lib/types'
import { ZappyStill } from './mascot'
import { ZappyAnimated } from './mascot-animated'
import {
  AberturaDoQuiz,
  AlternativasDoQuiz,
  ContagemDoQuiz,
  figurasDoQuiz,
  PausaDoQuiz,
  ResultadoDoQuiz,
} from './quiz-do-kids'
import { QuizReview, useQuizCooldown } from './quiz-review'

interface Props {
  blockId: string
  blockRevision?: string
  content: QuizBlock
  /** Estado das tentativas vindo do GET da aula (hidrata score/cooldown). */
  quizState: QuizStateView | null
}

/**
 * Quiz estilo Duolingo: intro com mascote → UMA pergunta por vez (segmentos
 * de progresso + cartas de resposta grandes) → correção verde/vermelho no
 * final. A SEMÂNTICA é a mesma do quiz compartilhado (member-shell): o GET da
 * aula não traz gabarito e a nota/correções só chegam na RESPOSTA do submit —
 * por isso o feedback é no fim, nunca por pergunta (grading é server-side).
 * Reprovou → cooldown curto (90s, valor do members) com countdown enquadrado como
 * "hora de revisar a correção"; `passingScore` segue bloqueando
 * o "Concluir aula" (gate do backend — aqui só refletimos o estado).
 * No Kids, a abertura, o resultado e a pausa são as telas de `quiz-do-kids.tsx`.
 */
export function LessonQuiz(props: Props) {
  const predictionError = validatePredictionQuiz(props.content.questions)
  if (predictionError)
    return <p role="alert">Esta revisão precisa de um ajuste na autoria: {predictionError}</p>
  return props.content.questions.length > 0 &&
    props.content.questions.every((q) => q.predictionScene) ? (
    <PredictionQuiz key={`${props.blockId}:${JSON.stringify(props.content)}`} {...props} />
  ) : (
    <ClassicLessonQuiz {...props} />
  )
}
function ClassicLessonQuiz(props: Props) {
  const player = useLessonPlayer()
  return (
    <LessonQuizSession
      key={`${player?.viewerId ?? 'preview'}:${player?.lessonId ?? ''}:${props.blockId}:${JSON.stringify(props.content)}`}
      {...props}
    />
  )
}
function LessonQuizSession({ blockId, blockRevision, content, quizState }: Props) {
  const operation = useRef(new PendingLearningOperation())
  const player = useLessonPlayer()
  const noKids = usePecasDoKids()
  // Nos cursos para pais (`helpLinks: false`) o "Como fazer" vira texto: sem caminho de volta.
  const helpLinks = player?.helpLinks !== false
  const helpReturnPath =
    player && helpLinks
      ? `/cursos/${encodeURIComponent(player.courseSlug)}/aulas/${encodeURIComponent(player.lessonId)}`
      : undefined
  const [phase, setPhase] = useState<'intro' | 'steps'>('intro')
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<QuizAttemptResultView | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Cooldown vindo do 429 de corrida (a pré-checagem passou, o save atômico perdeu).
  const [cooldownUntil, setCooldownUntil] = useState<string | null>(null)

  const questions = content.questions ?? []
  const passedBefore = quizState?.passed ?? false
  const passed = result?.passed ?? passedBefore
  const lastScore = result?.score ?? quizState?.lastScore ?? null
  // Nota mínima só é EXIBIDA nas telas de reprovação (servidor mandou `result.passingScore`)
  // e no chip gateado por `content.passingScore != null` — nunca há caminho real sem valor,
  // então o fallback é `null` (não um 100 hardcoded que assumia a régua do servidor).
  const passingScore = result?.passingScore ?? content.passingScore ?? null
  const retryAvailableAt =
    result?.retryAvailableAt ?? cooldownUntil ?? quizState?.retryAvailableAt ?? null
  const cooldownLeft = useQuizCooldown(passed ? null : retryAvailableAt)

  // Foco-roving do radiogroup (a11y): as setas movem foco+seleção dentro do grupo.
  const groupRef = useRef<HTMLDivElement>(null)

  // Markdown da pergunta ATIVA memoizado por `id` — selecionar uma resposta re-renderiza,
  // mas não re-parseia o enunciado/opções (só muda ao avançar de pergunta).
  const activeQuestion = questions[step]
  const promptNode = useMemo(
    () =>
      activeQuestion ? renderMarkdown(activeQuestion.prompt, { helpReturnPath, helpLinks }) : null,
    [activeQuestion, helpReturnPath, helpLinks],
  )
  const choiceNodes = useMemo(
    () =>
      activeQuestion
        ? activeQuestion.choices.map((c) => renderInline(c.label, { plainLinks: true }))
        : [],
    [activeQuestion],
  )

  if (questions.length === 0) return null

  async function submit() {
    setSubmitting(true)
    setError(null)
    try {
      const body = Object.fromEntries(questions.map((q) => [q.id, [answers[q.id] ?? '']]))
      const command = operation.current.capture(
        `${player?.viewerId}:${player?.lessonId}:${blockId}`,
        { revision: blockRevision, answers: body },
      )
      const res = await apiSend<QuizAttemptResultView>(
        `/api/members/lessons/${encodeURIComponent(player?.lessonId ?? '')}/blocks/${encodeURIComponent(blockId)}/quiz-attempts`,
        'POST',
        command,
        { 'x-sz-viewer': player?.viewerId ?? '' },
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
        setError('Não foi possível enviar as respostas. Tente de novo.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  function retry() {
    setResult(null)
    setAnswers({})
    setStep(0)
    setPhase('intro')
    setCooldownUntil(null)
    setError(null)
  }

  if (noKids && (passed || result))
    return (
      <ResultadoDoQuiz
        perguntas={questions}
        respostas={answers}
        resultado={result}
        nota={lastScore}
        passou={passed}
        meta={passingScore}
        espera={cooldownLeft}
        linkDaAjuda={{ helpReturnPath, helpLinks }}
        onDeNovo={retry}
      />
    )
  if (noKids && cooldownLeft !== null)
    return (
      <PausaDoQuiz
        total={questions.length}
        nota={lastScore}
        meta={passingScore}
        espera={cooldownLeft}
      />
    )
  if (noKids && phase === 'intro')
    return (
      <AberturaDoQuiz
        total={questions.length}
        meta={content.passingScore ?? null}
        ultima={lastScore}
        onComecar={() => setPhase('steps')}
      />
    )

  // ── Aprovado (nesta visita ou em tentativa anterior) ────────────────────────
  if (passed) {
    return (
      <div className="flex flex-col gap-4" role="status" aria-live="polite">
        {/* O azul chapado da marca (telas-modelo de 11/09/2026), sem o gradiente: o
            quiz já mora num cartão branco da aula, e este é o recado de vitória dele. */}
        <div className="kids-marca flex flex-col items-center gap-3 rounded-[1.25rem] p-6 text-center md:p-8">
          <span className="grid place-items-center rounded-full bg-card p-3">
            {/* ⚠️ Só festeja quem ACABOU de passar. Esta tela também é o que a
                criança vê ao reabrir uma aula aprovada semanas atrás (`result`
                nulo), e ali o Zappy animado com chime comemoraria de novo, do
                nada, uma conquista velha — o caso exato que a régua evento ×
                estado existe para evitar. */}
            {result ? (
              <ZappyAnimated
                expression="celebrating"
                className="size-16"
                stillClassName="kid-wiggle"
              />
            ) : (
              <ZappyStill expression="celebrating" className="size-16" />
            )}
          </span>
          <p className="sz-display inline-flex items-center gap-2 text-2xl">
            <Trophy className="size-6" />
            Quiz concluído{lastScore !== null ? ` com ${lastScore}%` : ''}!
          </p>
          {result ? <p className="text-sm">Mandou bem demais!</p> : null}
          {/* Recompensas REAIS do backend (vêm na resposta do submit aprovado). */}
          {result?.gamification ? (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {result.gamification.xpAwarded > 0 ? (
                <span className="kid-pop inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 font-bold text-foreground text-sm [font-family:var(--font-display)]">
                  <Sparkles className="size-4 text-primary" />+{result.gamification.xpAwarded} XP
                </span>
              ) : null}
              {result.gamification.badgesUnlocked.map((b) => {
                const info = badgeInfo(b.slug)
                if (!info || (player?.streakHidden && isStreakBadge(b.slug))) return null
                const Icon = info.icon
                return (
                  <span
                    key={b.slug}
                    className="inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 font-bold text-foreground text-sm [font-family:var(--font-display)]"
                  >
                    <Icon className="size-4 text-primary" />
                    {info.title}!
                  </span>
                )
              })}
            </div>
          ) : null}
        </div>
        {result ? (
          <QuizReview
            questions={questions}
            result={result}
            answers={answers}
            helpReturnPath={helpReturnPath}
            helpLinks={helpLinks}
          />
        ) : null}
      </div>
    )
  }

  // ── Reprovado NESTA visita: nota + correção + retry/cooldown ───────────────
  if (result) {
    return (
      <div
        className="flex flex-col gap-5 rounded-[1.25rem] bg-background p-5 md:p-6"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-center gap-4">
          <ZappyStill expression="thinking" className="size-16" />
          <div>
            <p className="sz-display text-xl">Quase lá!</p>
            <p className="mt-0.5 text-sm">
              Você acertou <span className="sz-display-grad">{result.score}%</span>, e a meta é{' '}
              {passingScore}% de acertos.
            </p>
          </div>
        </div>
        <QuizReview
          questions={questions}
          result={result}
          answers={answers}
          helpReturnPath={helpReturnPath}
          helpLinks={helpLinks}
        />
        {cooldownLeft !== null ? (
          <div className="flex flex-col gap-1">
            <p className="text-sm">
              Enquanto o relógio corre, olhe as respostas aqui em cima, que assim a próxima
              tentativa fica ainda melhor!
            </p>
            <p className="inline-flex items-center gap-2 text-muted-foreground text-sm">
              <Timer className="size-4" />
              Você pode tentar de novo em {cooldownLeft}.
            </p>
          </div>
        ) : (
          <button type="button" onClick={retry} className="sz-btn-gradient h-11 self-start px-6">
            Tentar de novo
          </button>
        )}
      </div>
    )
  }

  // ── Cooldown hidratado do GET (reprovou em visita anterior) ────────────────
  if (cooldownLeft !== null) {
    return (
      <div
        className="flex items-center gap-4 rounded-[1.25rem] bg-background p-5 md:p-6"
        role="status"
        aria-live="polite"
      >
        <ZappyStill expression="sleeping" className="size-16 shrink-0" />
        <div className="flex flex-col gap-1">
          <p className="sz-display text-lg">Pausa rápida!</p>
          {lastScore !== null ? (
            <p className="text-sm">
              Você acertou <span className="sz-display-grad">{lastScore}%</span>, e a meta é{' '}
              {passingScore}% de acertos.
            </p>
          ) : null}
          <p className="text-sm">Respire fundo e pense nas perguntas. Já já dá para tentar!</p>
          <p className="inline-flex items-center gap-2 text-muted-foreground text-sm">
            <Timer className="size-4" />
            Você pode tentar de novo em {cooldownLeft}.
          </p>
        </div>
      </div>
    )
  }

  // ── Intro: mascote + chips de info + COMEÇAR ───────────────────────────────
  if (phase === 'intro') {
    return (
      <div className="flex flex-col items-center gap-4 rounded-[1.25rem] bg-background p-6 text-center md:p-8">
        <ZappyStill expression="thinking" className="size-20" />
        <div>
          <h3 className="sz-display text-2xl">Hora do desafio!</h3>
          <p className="mt-1 text-muted-foreground text-sm">
            Mostre o que você aprendeu nesta aula.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="rounded-full border-2 border-border px-3 py-1 font-bold text-xs uppercase tracking-wide [font-family:var(--font-display)]">
            {questions.length} {questions.length === 1 ? 'pergunta' : 'perguntas'}
          </span>
          <span className="rounded-full border-2 border-border px-3 py-1 font-bold text-xs uppercase tracking-wide [font-family:var(--font-display)]">
            {content.passingScore != null ? `Meta: ${passingScore}% de acertos` : 'Só para treinar'}
          </span>
        </div>
        {lastScore !== null ? (
          <p className="text-muted-foreground text-xs">
            Última tentativa: <span className="sz-display">{lastScore}%</span>
          </p>
        ) : null}
        <button
          type="button"
          onClick={() => setPhase('steps')}
          className="sz-btn-gradient h-12 px-8 text-base"
        >
          Começar!
        </button>
      </div>
    )
  }

  // ── Wizard: uma pergunta por vez ───────────────────────────────────────────
  const question = activeQuestion as QuizQuestion
  const questionSpeech = falaDaQuestaoDoQuiz(question)
  const chosen = answers[question.id]
  const isLast = step === questions.length - 1
  // Foco-roving: a opção marcada é o único tab-stop (ou a 1ª, se nada marcado).
  const selectedIndex = question.choices.findIndex((c) => c.id === chosen)
  const rovingIndex = selectedIndex === -1 ? 0 : selectedIndex

  function moveChoice(delta: number) {
    const n = question.choices.length
    if (n === 0) return
    const from = selectedIndex === -1 ? 0 : selectedIndex
    const next = (from + delta + n) % n
    const choice = question.choices[next]
    if (!choice) return
    setAnswers((a) => ({ ...a, [question.id]: choice.id }))
    groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus()
  }

  function onRadioKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (submitting) return
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        e.preventDefault()
        moveChoice(1)
        break
      case 'ArrowUp':
      case 'ArrowLeft':
        e.preventDefault()
        moveChoice(-1)
        break
      case 'Home':
        e.preventDefault()
        moveChoice(-rovingIndex)
        break
      case 'End':
        e.preventDefault()
        moveChoice(question.choices.length - 1 - rovingIndex)
        break
    }
  }

  return (
    <div
      className={
        noKids
          ? 'flex flex-col gap-[calc(var(--fx-vao)*0.7)]'
          : 'flex flex-col gap-5 rounded-[1.25rem] bg-background p-5 md:p-6'
      }
    >
      {noKids ? (
        <ContagemDoQuiz passo={step} total={questions.length} />
      ) : (
        <>
          {/* Segmentos de progresso (um por pergunta, estilo Duolingo). */}
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {questions.map((q, i) => (
              <span
                key={q.id}
                className={cn(
                  'h-2 flex-1 rounded-full transition-colors',
                  i < step && 'bg-(--kids-lime)',
                  i === step && 'bg-primary',
                  i > step && 'bg-muted',
                )}
              />
            ))}
          </div>
          <p className="text-muted-foreground text-xs">
            Pergunta {step + 1} de {questions.length}
          </p>
        </>
      )}

      {/* ⭐ A pergunta é uma FALA do Zappy (07/10/2026): o balão tem o "Ouvir", que lê o
          enunciado e cada alternativa com a letra da carta ("Letra A: …"), para quem ainda não
          lê sozinho. A `key` por pergunta cala a fala ao avançar: sem ela, a voz da pergunta
          anterior seguiria por cima da nova. */}
      <DialogueBlockView
        key={question.id}
        content={{ kind: 'dialogue', text: questionSpeech?.visibleText ?? question.prompt }}
        speech={
          questionSpeech
            ? {
                texts: [questionSpeech.visibleText],
                roteiros: [questionSpeech.speechText],
                vozes: content.vozes,
                fallbackToBrowser: true,
              }
            : undefined
        }
        mascot={
          /* Mudo, como o balão de instrução: a fala é o "Ouvir", não um chime a cada pergunta. */
          <ZappyAnimated expression="speaking" className="size-16 sm:size-20" />
        }
      >
        {/* Enunciado em markdown (negrito/títulos/listas/imagens); sz-display dá a fonte da marca. */}
        <div className={cn('lesson-prose', !noKids && 'sz-display text-lg md:text-xl')}>
          {promptNode}
        </div>
      </DialogueBlockView>

      {noKids ? (
        <AlternativasDoQuiz
          rotulo={question.prompt}
          opcoes={
            (player?.creatorBand === 'faisca' ? figurasDoQuiz(question) : null) ??
            question.choices.map((choice, ci) => ({ id: choice.id, texto: choiceNodes[ci] }))
          }
          escolhida={chosen}
          desligadas={submitting}
          onEscolher={(id) => setAnswers((a) => ({ ...a, [question.id]: id }))}
        />
      ) : (
        <div
          ref={groupRef}
          role="radiogroup"
          aria-label={question.prompt}
          onKeyDown={onRadioKeyDown}
          className="flex flex-col gap-3"
        >
          {question.choices.map((choice, ci) => {
            const selected = chosen === choice.id
            return (
              <button
                key={choice.id}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={ci === rovingIndex ? 0 : -1}
                disabled={submitting}
                onClick={() => setAnswers((a) => ({ ...a, [question.id]: choice.id }))}
                // A carta de resposta tem o 3D do Brilliant (`.kids-3d`): a borda de baixo
                // cinza, e na cor de ação quando escolhida. O ✓ e o quadradinho cheio da letra
                // seguem sendo o sinal da escolha sem depender da cor (WCAG 1.4.1).
                className={cn(
                  'kids-3d flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left font-semibold text-base',
                  selected
                    ? 'kids-3d--acao border-primary bg-(--kids-cyan-tint) text-primary'
                    : 'border-border bg-card hover:border-ring/60',
                )}
              >
                <span
                  className={cn(
                    'grid size-8 shrink-0 place-items-center rounded-xl border-2 font-bold text-sm [font-family:var(--font-display)]',
                    selected
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border text-muted-foreground',
                  )}
                >
                  {letraDaAlternativa(ci)}
                </span>
                {/* Opção: markdown INLINE (negrito/itálico/código/imagens) — o <button>
                    só aceita conteúdo inline; `plainLinks` evita aninhar <a> num <button>.
                    Pré-renderizado e memoizado por pergunta (não re-parseia ao selecionar). */}
                <span className="flex-1 [&_img]:my-1 [&_img]:max-h-40 [&_img]:rounded-lg [&_img]:align-middle">
                  {choiceNodes[ci]}
                </span>
                {selected ? <Check className="size-5 shrink-0" strokeWidth={3} /> : null}
              </button>
            )
          })}
        </div>
      )}

      {noKids ? (
        <>
          {error ? <AvisoDeFalha>{error}</AvisoDeFalha> : null}
          <div className="kz-acoes justify-center">
            <Botao
              papel="terminar"
              grande
              icone={isLast ? Check : ArrowRight}
              iconeNoFim={!isLast}
              ocupado={submitting && 'Conferindo'}
              disabled={!chosen}
              onClick={() => (isLast ? void submit() : setStep((s) => s + 1))}
            >
              {isLast ? 'Responder' : 'Próxima pergunta'}
            </Botao>
            {step > 0 ? (
              <Botao
                papel="outro"
                icone={ArrowLeft}
                grande
                disabled={submitting}
                onClick={() => setStep((s) => s - 1)}
              >
                Voltar
              </Botao>
            ) : null}
          </div>
        </>
      ) : (
        <>
          {error ? (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-between gap-3">
            {step > 0 ? (
              <button
                type="button"
                disabled={submitting}
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex h-11 items-center gap-1.5 rounded-full border-2 border-border px-5 font-semibold text-muted-foreground text-sm transition-colors hover:text-foreground"
              >
                <ArrowLeft className="size-4" />
                Voltar
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              disabled={!chosen || submitting}
              onClick={() => (isLast ? void submit() : setStep((s) => s + 1))}
              className="sz-btn-gradient h-11 px-7 disabled:pointer-events-none disabled:opacity-50"
            >
              {submitting ? <Spinner /> : null}
              {isLast ? 'Responder' : 'Próxima pergunta'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
