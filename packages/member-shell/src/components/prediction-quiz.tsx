'use client'
import { creatorBandVisual } from '@sistemazero/core/creator-tools/band-visual'
import {
  CENA_VIVA_PREDICTION_SCENE,
  gradeLearningQuiz,
  isManifestQuiz,
} from '@sistemazero/core/learning'
import { falaDaExplicacaoDoQuiz, falaDaQuestaoDoQuiz } from '@sistemazero/core/learning/scene'
import { ArrowRight, Check, CheckCircle2, Hand, Play, RotateCcw, Sparkles, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { type ApiError, apiSend } from '../lib/api'
import { figuraDaAlternativa, resultadoEmMovimento } from '../lib/figura-da-alternativa'
import { renderInline, renderMarkdown } from '../lib/markdown'
import { PendingLearningOperation } from '../lib/pending-learning-operation'
import type {
  QuizAttemptResultView,
  QuizBlock,
  QuizQuestionResultView,
  QuizStateView,
} from '../lib/types'
import { DialogueBlockView } from './dialogue-block'
import { SceneButton } from './exploration-stage'
import { useLessonPlayer } from './lesson-player-context'
import { useLessonPreview } from './lesson-preview-context'
import { ArmaQuizScene } from './quiz-arma-scene'
import { CabanaQuizScene } from './quiz-cabana-scene'
import { CenaVivaQuizScene } from './quiz-cena-viva-scene'
import { ChefaoQuizScene } from './quiz-chefao-scene'
import { EscudoQuizScene } from './quiz-escudo-scene'
import { GardenQuizScene } from './quiz-garden-scene'
import { InimigoQuizScene } from './quiz-inimigo-scene'
import { IslandQuizScene } from './quiz-island-scene'
import { JeitoQuizScene } from './quiz-jeito-scene'
import { LighthouseQuizScene } from './quiz-lighthouse-scene'
import { MoedasQuizScene } from './quiz-moedas-scene'
import { PonteQuizScene } from './quiz-ponte-scene'
import { SimbolosQuizScene } from './quiz-simbolos-scene'
import { TriploQuizScene } from './quiz-triplo-scene'
import { ZappyOuvirButton } from './zappy-ouvir-button'
/** Same radio-card recipe as KidsQuiz; the approved prediction flow needs immediate feedback. */
export function PredictionQuiz(props: {
  blockId: string
  blockRevision?: string
  content: QuizBlock
  quizState: QuizStateView | null
}) {
  const player = useLessonPlayer()
  return (
    <PredictionQuizSession
      key={`${player?.viewerId ?? 'preview'}:${player?.lessonId ?? ''}:${props.blockId}:${JSON.stringify(props.content)}`}
      {...props}
    />
  )
}
function PredictionQuizSession({
  blockId,
  blockRevision,
  content,
  quizState,
}: {
  blockId: string
  blockRevision?: string
  content: QuizBlock
  quizState: QuizStateView | null
}) {
  const player = useLessonPlayer()
  const rehearsal = useLessonPreview()
  // ⭐ A previsão no jeito do Explorador (7–8 anos, proposta visual de 11/12/2026, pranchas P5 e
  // P6): a pergunta com o "Ouvir" da voz do Zappy, as alternativas em cartões grandes (com a figura,
  // quando a alternativa traz uma) e o retorno "Você achou… / Aconteceu…". Só muda o desenho: a
  // correção, o rascunho e o que vai ao servidor são os mesmos das outras faixas.
  const explorador = creatorBandVisual(player?.creatorBand) === 'explorador'
  const operation = useRef(new PendingLearningOperation())
  const questions = content.questions
  const [answers, setAnswers] = useState<Record<string, string[]>>({})
  const [feedback, setFeedback] = useState<QuizQuestionResultView | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const checked = feedback !== null
  const [scenePlaying, setScenePlaying] = useState(false)
  async function requestGrade(body: Record<string, string[]>, questionId?: string) {
    if (rehearsal) {
      const authored = { ...content, passingScore: content.passingScore || 100 }
      if (!isManifestQuiz(authored)) throw Error('Complete o gabarito na autoria.')
      const definition = questionId
        ? { ...authored, questions: authored.questions.filter((q) => q.id === questionId) }
        : authored
      return gradeLearningQuiz(
        { ...definition, passingScore: content.passingScore ?? undefined },
        body,
      )
    }
    if (!player) throw Error('Abra esta revisão pela aula.')
    const command = operation.current.capture(`${player.viewerId}:${player.lessonId}:${blockId}`, {
      revision: blockRevision,
      answers: body,
      ...(questionId ? { questionId } : {}),
    })
    const result = await apiSend<QuizAttemptResultView>(
      `/api/members/lessons/${encodeURIComponent(player.lessonId)}/blocks/${encodeURIComponent(blockId)}/quiz-attempts`,
      'POST',
      command,
      { 'x-sz-viewer': player.viewerId ?? '' },
    )
    operation.current.confirmed(command.operationId)
    return result
  }
  async function reveal() {
    if (!selected || busy || !question) return
    setBusy(true)
    setError('')
    try {
      const result = await requestGrade({ [question.id]: [selected] }, question.id)
      const correction = result.questions.find((q) => q.questionId === question.id)
      if (!correction) throw Error('Correção ausente')
      const nextAnswers = { ...answers, [question.id]: [selected] }
      setAnswers(nextAnswers)
      saveDraft(nextAnswers, index, selected)
      setFeedback(correction)
      player?.onPredictionResult?.({ questionId: question.id, correct: correction.correct })
    } catch (error) {
      setError(
        (error as ApiError)?.code === 'LEARNING_CONFLICT'
          ? 'Esta revisão mudou. Atualize a página e inicie uma nova tentativa com as perguntas atuais.'
          : 'Não foi possível conferir a resposta. Tente de novo.',
      )
    } finally {
      setBusy(false)
    }
  }
  async function advance() {
    if (!correct) {
      move(true)
      return
    }
    if (index < questions.length - 1) {
      move(false)
      return
    }
    setBusy(true)
    setError('')
    try {
      const result = await requestGrade(answers)
      if (!result.passed) throw Error('A revisão precisa ser conferida novamente')
      if (rehearsal) await rehearsal.onQuiz(blockId, result)
      else player?.refreshAfterQuiz?.()
      setIndex(questions.length)
      setFocusRevision((v) => v + 1)
    } catch (error) {
      setError(
        (error as ApiError)?.code === 'LEARNING_CONFLICT'
          ? 'Esta revisão mudou. Atualize a página e inicie uma nova tentativa com as perguntas atuais.'
          : 'Não foi possível concluir a revisão. Tente de novo.',
      )
    } finally {
      setBusy(false)
    }
  }
  const [index, setIndex] = useState(quizState?.passed ? questions.length : 0)
  const [selected, setSelected] = useState<string | null>(null)
  const signature = JSON.stringify(content)
  const draftKey =
    player && !rehearsal
      ? `sz:prediction-draft:${player.viewerId}:${player.lessonId}:${blockId}`
      : null
  const initialPreviewDraft = useRef(rehearsal?.answers[blockId]?.predictionQuizDraft)
  useEffect(() => {
    if (quizState?.passed) return
    try {
      const raw = draftKey ? localStorage.getItem(draftKey) : initialPreviewDraft.current
      if (typeof raw !== 'string') return
      const draft = JSON.parse(raw)
      if (
        draft?.signature !== signature ||
        !Number.isInteger(draft.index) ||
        draft.index < 0 ||
        draft.index >= questions.length
      )
        return
      const restored: Record<string, string[]> = {}
      for (const q of questions) {
        const answer = draft.answers?.[q.id]
        if (
          Array.isArray(answer) &&
          answer.length === 1 &&
          q.choices.some((c) => c.id === answer[0])
        )
          restored[q.id] = answer
      }
      setAnswers(restored)
      setIndex(draft.index)
      setSelected(
        questions[draft.index]?.choices.some((c) => c.id === draft.selected)
          ? draft.selected
          : null,
      )
      // Feedback is deliberately rechecked; a local draft never grants approval.
    } catch {
      /* A blocked storage must not prevent answering. */
    }
  }, [draftKey, signature, questions, quizState?.passed])
  function saveDraft(
    nextAnswers: Record<string, string[]>,
    nextIndex: number,
    nextSelected: string | null,
  ) {
    const raw = JSON.stringify({
      signature,
      answers: nextAnswers,
      index: nextIndex,
      selected: nextSelected,
    })
    if (rehearsal) rehearsal.onChange(blockId, { predictionQuizDraft: raw }, 0)
    if (draftKey)
      try {
        localStorage.setItem(draftKey, raw)
      } catch {
        /* Submission remains available. */
      }
  }
  function choose(choice: string) {
    setSelected(choice)
    saveDraft(answers, index, choice)
  }
  const [focusRevision, setFocusRevision] = useState(0)
  // A figura em movimento que não veio não deixa um buraco: o palco parado continua.
  const [semFigura, setSemFigura] = useState<string | null>(null)
  const group = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const sceneHeading = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    if (focusRevision > 0) heading.current?.focus()
  }, [focusRevision])
  useLayoutEffect(() => {
    if (checked && matchMedia('(max-width: 799px)').matches) {
      sceneHeading.current?.focus({ preventScroll: true })
      sceneHeading.current?.scrollIntoView({ block: 'start' })
    }
  }, [checked])
  const question = questions[index]
  const sceneIndex = ['garden-touch', 'garden-count', 'garden-repeat'].indexOf(
    question?.predictionScene ?? '',
  )
  const questionSpeech = question ? falaDaQuestaoDoQuiz(question) : undefined
  const captions = [
    'As pedras vão receber o toque. Os outros esconderijos também estão visíveis.',
    'Um personagem já foi encontrado. A sequência será: jardim vazio → flores.',
    'O arbusto já ficou invisível, e o coelho está à vista.',
  ]
  const move = (retry: boolean) => {
    setSelected(null)
    setFeedback(null)
    setScenePlaying(false)
    if (!retry) setIndex((i) => i + 1)
    saveDraft(answers, retry ? index : index + 1, null)
    setFocusRevision((revision) => revision + 1)
  }
  if (!question)
    return (
      <div className="sz-garden-quiz-finish rounded-[1.25rem] bg-background p-5 md:p-6">
        <div className="sz-garden-finish-mark">
          <Sparkles size={30} aria-hidden />
        </div>
        <p className="sz-garden-eyebrow">
          {questions.length} de {questions.length}
        </p>
        <h3 className="sz-display text-2xl" ref={heading} tabIndex={-1}>
          Você relembrou as regras.
        </h3>
        {questions.every((q) => q.predictionScene?.startsWith('garden-')) && (
          <>
            <div className="sz-garden-remember">
              <span>01</span>
              <p>
                O toque executa a reação no <strong>esconderijo escolhido</strong>.
              </p>
            </div>
            <div className="sz-garden-remember">
              <span>02</span>
              <p>
                <strong>Achados guarda um valor.</strong> Cada novo personagem soma 1.
              </p>
            </div>
            <p className="text-sm">
              O toque vazio e o repetido não somam. Uma nova busca começa em 0.
            </p>
          </>
        )}
        <p className="text-sm">Revisão concluída. Use o botão da aula para continuar.</p>
        <SceneButton
          onClick={() => {
            setIndex(0)
            setSelected(null)
            setFeedback(null)
            setAnswers({})
            saveDraft({}, 0, null)
          }}
        >
          <RotateCcw size={16} aria-hidden />
          Refazer revisão
        </SceneButton>
      </div>
    )
  const correct = feedback?.correct === true
  const selectedIndex = question.choices.findIndex((c) => c.id === selected)
  const rovingIndex = Math.max(selectedIndex, 0)
  // A Cena Viva mostra o palco parado ANTES de rodar. Na correção, a figura da resposta certa roda
  // no lugar dele, quando ela é uma figura nossa.
  const cenaViva = question.predictionScene === CENA_VIVA_PREDICTION_SCENE
  const letraDe = (choiceId: string) => {
    const i = question.choices.findIndex((c) => c.id === choiceId)
    const choice = question.choices[i]
    return choice ? { letra: String.fromCharCode(65 + i), label: choice.label } : null
  }
  const escolhida = selected ? letraDe(selected) : null
  const aconteceu = (feedback?.correctChoiceIds ?? []).flatMap((id) => letraDe(id) ?? [])
  const certa = question.choices.find((c) => feedback?.correctChoiceIds?.includes(c.id))
  const movimento = checked && cenaViva && certa ? resultadoEmMovimento(certa.label) : null
  const depois = movimento && movimento.src !== semFigura ? movimento : null
  return (
    <div
      className="sz-garden-quiz rounded-[1.25rem] bg-background p-5 md:p-6"
      data-sz-previsao={explorador ? 'explorador' : undefined}
    >
      <div className="flex gap-1.5" aria-hidden>
        {questions.map((q, i) => (
          <span
            key={q.id}
            className={
              'h-2 flex-1 rounded-full ' +
              (i < index ? 'bg-success' : i === index ? 'bg-primary' : 'bg-muted')
            }
          />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Pergunta {index + 1} de {questions.length} ·{' '}
        {question.predictionScene ? 'Escolha, teste e compare' : 'Escolha uma resposta'}
      </p>
      {explorador ? (
        <div className="sz-previsao-pergunta flex items-start gap-3" key={question.id}>
          {player?.videoGateMascot ?? null}
          <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
            <h3
              ref={heading}
              tabIndex={-1}
              id="prediction-prompt"
              className="sz-display text-2xl leading-snug md:text-[1.75rem]"
            >
              {renderMarkdown(question.prompt)}
            </h3>
            {/* O "Ouvir" da plataforma: o MP3 do dicionário, a voz do Zappy pela rota da
                plataforma e, sem as duas, a voz do aparelho (`ZappyOuvirButton`). */}
            <ZappyOuvirButton
              textos={[questionSpeech?.visibleText ?? question.prompt]}
              roteiros={questionSpeech ? [questionSpeech.speechText] : undefined}
              vozes={content.vozes}
              rotulo={`Ouvir a pergunta ${index + 1}`}
            />
          </div>
        </div>
      ) : (
        <DialogueBlockView
          key={question.id}
          content={{ kind: 'dialogue', text: question.prompt }}
          speech={{
            texts: [questionSpeech?.visibleText ?? question.prompt],
            roteiros: questionSpeech ? [questionSpeech.speechText] : undefined,
            vozes: content.vozes,
            fallbackToBrowser: true,
          }}
          mascot={player?.videoGateMascot}
        >
          <h3
            ref={heading}
            tabIndex={-1}
            id="prediction-prompt"
            className="sz-display text-lg md:text-xl"
          >
            {renderMarkdown(question.prompt)}
          </h3>
        </DialogueBlockView>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className={explorador ? 'flex flex-col gap-5' : 'sz-garden-quiz-layout'}>
        <div className="sz-garden-quiz-world">
          <span
            ref={sceneHeading}
            tabIndex={-1}
            className="sz-garden-state-label"
            data-result={checked}
          >
            {checked ? <CheckCircle2 size={16} aria-hidden /> : <Hand size={16} aria-hidden />}
            {cenaViva
              ? depois
                ? 'Depois de rodar'
                : 'Antes de rodar'
              : question.predictionScene
                ? checked
                  ? 'Resultado da experiência'
                  : 'Antes do teste'
                : 'Pense no seu jogo'}
          </span>
          {!question.predictionScene ? (
            <p className="p-5 text-base">
              Leia a pergunta e escolha uma resposta. Depois, veja a explicação.
            </p>
          ) : cenaViva ? (
            // ⭐ A Cena Viva (Explorador, 11/12/2026): o palco que o autor montou.
            <CenaVivaQuizScene
              key={question.id}
              stage={question.predictionStage}
              result={checked}
              depois={depois}
              onSemFigura={() => setSemFigura(movimento?.src ?? null)}
            />
          ) : question.predictionScene.startsWith('simbolos-') ? (
            <SimbolosQuizScene
              key={question.id}
              scene={question.predictionScene}
              result={checked}
            />
          ) : question.predictionScene.startsWith('ponte-') ? (
            <PonteQuizScene key={question.id} scene={question.predictionScene} result={checked} />
          ) : question.predictionScene.startsWith('cabana-') ? (
            <CabanaQuizScene key={question.id} scene={question.predictionScene} result={checked} />
          ) : question.predictionScene.startsWith('moedas-') ? (
            <MoedasQuizScene key={question.id} scene={question.predictionScene} result={checked} />
          ) : question.predictionScene.startsWith('escudo-') ? (
            <EscudoQuizScene key={question.id} scene={question.predictionScene} result={checked} />
          ) : question.predictionScene.startsWith('triplo-') ? (
            <TriploQuizScene key={question.id} scene={question.predictionScene} result={checked} />
          ) : question.predictionScene.startsWith('inimigo-') ? (
            <InimigoQuizScene key={question.id} scene={question.predictionScene} result={checked} />
          ) : question.predictionScene.startsWith('chefao-') ? (
            <ChefaoQuizScene key={question.id} scene={question.predictionScene} result={checked} />
          ) : question.predictionScene.startsWith('arma-') ? (
            <ArmaQuizScene key={question.id} scene={question.predictionScene} result={checked} />
          ) : question.predictionScene.startsWith('jeito-') ? (
            // ⭐ O Jogo do Meu Jeito reescrito (29/11/2026): o registro de `quiz-jeito-scene.tsx`.
            <JeitoQuizScene key={question.id} scene={question.predictionScene} result={checked} />
          ) : question.predictionScene.startsWith('island-') ? (
            <IslandQuizScene
              key={question.id}
              scene={question.predictionScene}
              result={checked}
              onAnimating={setScenePlaying}
            />
          ) : question.predictionScene?.startsWith('lighthouse-') ? (
            <LighthouseQuizScene
              key={question.id}
              scene={question.predictionScene}
              result={checked}
              onAnimating={setScenePlaying}
            />
          ) : (
            <GardenQuizScene
              scene={question.predictionScene as 'garden-touch' | 'garden-count' | 'garden-repeat'}
              result={checked}
            />
          )}
          <p className="sz-garden-caption">
            {checked
              ? cenaViva
                ? 'Compare a sua previsão com o que acontece.'
                : question.predictionScene
                  ? 'Observe o resultado antes de continuar.'
                  : 'Leia a explicação antes de continuar.'
              : cenaViva
                ? 'Olhe o palco parado. O que vai acontecer quando rodar?'
                : (captions[sceneIndex] ?? 'Observe a situação antes de escolher a resposta.')}
          </p>
          {checked && sceneIndex === 1 && (
            <ol className="sz-garden-sequence">
              <li>
                <span>1</span>
                <p>
                  Jardim vazio<strong>Achados continua em 1.</strong>
                </p>
              </li>
              <li>
                <span>2</span>
                <p>
                  Novo personagem nas flores<strong>1 + 1 → Achados passa para 2.</strong>
                </p>
              </li>
            </ol>
          )}
        </div>
        <div className="sz-garden-quiz-answer">
          {explorador && !checked ? (
            <div className="sz-previsao-instrucao flex flex-col gap-1">
              <p className="font-black text-(--sz-ink-muted,var(--color-muted-foreground)) text-sm uppercase tracking-[0.08em]">
                Sua previsão
              </p>
              <p className="font-extrabold text-lg">
                Toque no que você acha que vai acontecer. Errar a previsão também ensina.
              </p>
            </div>
          ) : null}
          <div
            ref={group}
            role="radiogroup"
            aria-labelledby="prediction-prompt"
            aria-disabled={checked || busy}
            className={
              explorador
                ? 'sz-previsao-opcoes grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'
                : 'flex flex-col gap-3'
            }
            onKeyDown={(e) => {
              if (checked || busy) return
              let next: number
              if (e.key === 'ArrowDown' || e.key === 'ArrowRight')
                next = (rovingIndex + 1) % question.choices.length
              else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft')
                next = (rovingIndex + question.choices.length - 1) % question.choices.length
              else if (e.key === 'Home') next = 0
              else if (e.key === 'End') next = question.choices.length - 1
              else return
              e.preventDefault()
              const nextChoice = question.choices[next]
              if (!nextChoice) return
              choose(nextChoice.id)
              group.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus()
            }}
          >
            {question.choices.map((choice, i) => {
              const chosen = selected === choice.id
              const right = (feedback?.correctChoiceIds ?? []).includes(choice.id)
              // No Explorador a primeira imagem da alternativa vira a figura do cartão.
              const partes = explorador ? figuraDaAlternativa(choice.label) : null
              const linha = (
                <>
                  <span
                    className={
                      'grid size-8 shrink-0 place-items-center rounded-xl border-2 font-bold text-sm [font-family:var(--font-display)] ' +
                      (chosen
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border text-muted-foreground')
                    }
                  >
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span className="flex-1 min-w-0">
                    {renderInline(
                      partes ? partes.texto || partes.figura?.alt || '' : choice.label,
                      { plainLinks: true },
                    )}
                    {checked && right && (
                      <small className="sz-garden-answer-label">
                        {question.predictionScene ? 'É o que acontece na cena' : 'Resposta correta'}
                      </small>
                    )}
                    {checked && chosen && !right && (
                      <small className="sz-garden-answer-label">
                        {question.predictionScene
                          ? 'Sua previsão · compare com a cena'
                          : 'Sua resposta'}
                      </small>
                    )}
                  </span>
                  {checked && (chosen || right) ? (
                    right ? (
                      <Check size={20} className="shrink-0" aria-hidden />
                    ) : (
                      <X size={20} className="shrink-0" aria-hidden />
                    )
                  ) : chosen ? (
                    <Check size={20} className="shrink-0" aria-hidden />
                  ) : null}
                </>
              )
              return (
                <button
                  key={choice.id}
                  type="button"
                  role="radio"
                  aria-checked={chosen}
                  aria-disabled={checked || busy}
                  tabIndex={i === rovingIndex ? 0 : -1}
                  onClick={() => {
                    if (!checked && !busy) choose(choice.id)
                  }}
                  className={
                    'sz-garden-choice kids-3d flex rounded-2xl border-2 text-left ' +
                    (explorador
                      ? 'sz-previsao-opcao flex-col items-stretch gap-3 p-3 font-extrabold text-lg '
                      : 'items-center gap-3 px-4 py-3.5 font-semibold text-base ') +
                    (chosen
                      ? 'kids-3d--acao border-primary bg-(--kids-cyan-tint) text-primary'
                      : 'border-border bg-card hover:border-ring/60')
                  }
                  data-answer={
                    checked && (chosen || right) ? (right ? 'correct' : 'wrong') : undefined
                  }
                  data-figura={partes?.figura ? true : undefined}
                >
                  {partes ? (
                    <>
                      {partes.figura ? (
                        <img
                          src={partes.figura.src}
                          alt={partes.figura.alt}
                          className="sz-previsao-figura block aspect-video w-full rounded-xl bg-muted object-cover"
                          draggable={false}
                        />
                      ) : null}
                      <span className="flex items-center gap-3">{linha}</span>
                    </>
                  ) : (
                    linha
                  )}
                </button>
              )
            })}
          </div>
          {!checked ? (
            <SceneButton
              tom="gesto"
              disabled={selected === null || busy || scenePlaying}
              onClick={() => void reveal()}
            >
              <Play size={16} aria-hidden />
              {question.predictionScene ? 'Ver o que acontece' : 'Responder'}
            </SceneButton>
          ) : (
            <>
              <div
                // No Explorador, a faixa verde (previu certo) ou amarela (aconteceu outra coisa) da
                // prancha P6, sem a régua do jardim (`.sz-garden-quiz-feedback` pintaria por cima).
                className={
                  explorador
                    ? 'sz-previsao-retorno flex flex-col gap-3 rounded-2xl p-4 text-base ' +
                      (correct ? 'bg-[#d7ffb8] text-[#2f5e00]' : 'bg-[#fff3c4] text-[#6b4700]')
                    : 'sz-garden-quiz-feedback'
                }
                data-correct={correct}
                data-sz-previsao-retorno={explorador ? (correct ? 'certo' : 'outro') : undefined}
                role="status"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {explorador ? (
                    <strong className="sz-display text-2xl">
                      {correct ? 'Isso! Você previu certo.' : 'Aconteceu outra coisa. Compare.'}
                    </strong>
                  ) : (
                    <strong>{correct ? 'Isso mesmo.' : 'Vamos comparar com o resultado.'}</strong>
                  )}
                  {feedback?.explanation && (
                    <ZappyOuvirButton
                      textos={[falaDaExplicacaoDoQuiz(feedback.explanation)]}
                      audioUrl={feedback.explanationAudioUrl}
                      rotulo={`Ouvir a explicação da pergunta ${index + 1}`}
                    />
                  )}
                </div>
                {explorador ? (
                  // "Você achou… / Aconteceu…" (prancha P6): a escolha ao lado do que a correção
                  // diz que acontece. Sem cena, é a resposta.
                  <dl className="m-0 grid gap-2 font-extrabold">
                    {escolhida ? (
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <dt className="font-black text-sm uppercase tracking-[0.06em]">
                          {question.predictionScene ? 'Você achou' : 'Você respondeu'}
                        </dt>
                        <dd className="m-0">
                          {escolhida.letra} ·{' '}
                          {renderInline(escolhida.label, { plainLinks: true, dropImages: true })}
                        </dd>
                      </div>
                    ) : null}
                    {aconteceu.length ? (
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <dt className="font-black text-sm uppercase tracking-[0.06em]">
                          {question.predictionScene ? 'Aconteceu' : 'A resposta'}
                        </dt>
                        {aconteceu.map((certa) => (
                          <dd key={certa.letra} className="m-0">
                            {certa.letra} ·{' '}
                            {renderInline(certa.label, { plainLinks: true, dropImages: true })}
                          </dd>
                        ))}
                      </div>
                    ) : null}
                  </dl>
                ) : null}
                {explorador && !correct ? (
                  <p className="m-0 font-bold text-sm">
                    Errar a previsão também ensina: você descobre o que o bloco faz.
                  </p>
                ) : null}
                {feedback?.explanation && (
                  <div className="lesson-prose">{renderMarkdown(feedback.explanation)}</div>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <SceneButton
                  tom="gesto"
                  disabled={busy || scenePlaying}
                  onClick={() => void advance()}
                >
                  {correct
                    ? index === questions.length - 1
                      ? 'Concluir revisão'
                      : 'Próxima pergunta'
                    : 'Tentar de novo'}
                  {correct && <ArrowRight size={16} aria-hidden />}
                </SceneButton>
                {correct && (
                  <SceneButton
                    disabled={busy || scenePlaying}
                    onClick={() => {
                      setFeedback(null)
                      setSelected(null)
                    }}
                  >
                    <RotateCcw size={16} aria-hidden />
                    {question.predictionScene ? 'Testar novamente' : 'Responder novamente'}
                  </SceneButton>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
