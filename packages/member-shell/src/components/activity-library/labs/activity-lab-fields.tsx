'use client'

import type { ActivityLabConfig, ActivityLabState } from '@sistemazero/core/activity-labs'
import type { ToolState } from '@sistemazero/core/activity-labs/types'
import { usePecasDoKids } from '@sistemazero/ui/kids'
import { ArrowLeft, ArrowRight, RotateCcw, Undo2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import { BotaoDaBancada } from './botao-da-bancada'
import { MathAnswer } from './math-answer'
import { ToolFrame } from './tool-frame'

const STAGES = [
  { id: 'prediction', label: 'Prever' },
  { id: 'investigate', label: 'Experimentar' },
  { id: 'observe', label: 'Observar' },
  { id: 'explain', label: 'Explicar' },
  { id: 'transfer', label: 'Novo caso' },
] as const

const writing =
  'min-h-28 w-full resize-y rounded-2xl border-2 border-border bg-card p-4 text-base leading-relaxed outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring'

type ActivityLabFieldsProps = Readonly<{
  id: string
  config: ActivityLabConfig
  state: ActivityLabState
  disabled: boolean
  hideResults?: boolean
  onChange: (state: ActivityLabState) => void
}>

/** Os cinco momentos compartilham o salvamento, a revisão fixada e a avaliação do player. */
export function ActivityLabFields(props: ActivityLabFieldsProps) {
  const { family, mode, grade, variant } = props.config.launch
  return <ActivityLabSession key={`${props.id}:${family}:${mode}:${grade}:${variant}`} {...props} />
}

function ActivityLabSession({
  id,
  config,
  state,
  disabled,
  hideResults = false,
  onChange,
}: ActivityLabFieldsProps) {
  const kids = usePecasDoKids()
  const passos = useRef<HTMLElement>(null)
  const [history, setHistory] = useState<ToolState[]>([])
  const transfer = state.stage === 'transfer'
  const activity = transfer ? config.transfer.activity : config.activity
  const launch = transfer ? config.transfer.launch : config.launch
  const toolState = transfer ? state.transferState : state.toolState
  const answer = transfer ? state.transferAnswer : state.answer
  const position = STAGES.findIndex((stage) => stage.id === state.stage)
  const missing = [
    !state.prediction.trim() ? 'sua previsão' : null,
    !state.observation.trim() ? 'o que observou' : null,
    !state.explanation.trim() ? 'sua explicação' : null,
    !state.answer.trim() ? 'a resposta do primeiro caso' : null,
    !state.transferAnswer.trim() ? 'a resposta do novo caso' : null,
  ].filter(Boolean)

  const edit = (patch: Partial<ActivityLabState>) => {
    if (!disabled) onChange({ ...state, ...patch })
  }
  function changeTool(next: ToolState) {
    setHistory((past) => [...past.slice(-29), structuredClone(toolState)])
    edit(transfer ? { transferState: next } : { toolState: next })
  }
  function go(stage: ActivityLabState['stage']) {
    if (kids && stage === state.stage) return
    setHistory([])
    edit({ stage })
    if (kids) {
      // Na bancada comprida, o próximo momento começa fora do campo de visão.
      requestAnimationFrame(() => {
        const atual = passos.current?.querySelector<HTMLButtonElement>('[aria-current="step"]')
        atual?.focus({ preventScroll: true })
        passos.current?.scrollIntoView({ block: 'nearest' })
      })
    }
  }
  return (
    <fieldset disabled={disabled} className={kids ? 'kz-laboratorio min-w-0' : 'min-w-0 space-y-5'}>
      <legend className="sr-only">Laboratório: prever, experimentar e explicar</legend>
      <nav ref={passos} aria-label="Momentos da investigação">
        {kids && (
          <p className="kz-lab-atual">
            Etapa {position + 1} de {STAGES.length} · {STAGES[position]?.label}
          </p>
        )}
        <ol className="flex flex-wrap gap-2">
          {STAGES.map((stage, index) => (
            <li key={stage.id}>
              <BotaoDaBancada
                type="button"
                variant={state.stage === stage.id ? 'default' : 'outline'}
                className="min-h-11 rounded-full px-4"
                aria-current={state.stage === stage.id ? 'step' : undefined}
                onClick={() => go(stage.id)}
              >
                <span className="text-xs" aria-hidden="true">
                  {index + 1}
                </span>{' '}
                <span className="sz-lab-etapa">{stage.label}</span>
              </BotaoDaBancada>
            </li>
          ))}
        </ol>
      </nav>
      {transfer ? (
        <div className="space-y-2 rounded-2xl border-2 border-primary/30 bg-primary/10 p-4">
          <h3 className="sz-display text-xl font-semibold">E se os dados mudarem?</h3>
          <p className="whitespace-pre-line text-sm leading-relaxed">{activity.prompt}</p>
          <ZappyOuvirButton textos={[activity.prompt]} rotulo="Ouvir o novo caso" />
        </div>
      ) : null}
      {state.stage === 'prediction' ? (
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <label htmlFor={`${id}-prediction`} className="sz-display text-xl font-semibold">
            {activity.prediction}
          </label>
          <p className="text-sm text-muted-foreground">
            Antes de experimentar, escreva o que você acha que vai acontecer. Depois, compare com o
            que você observou.
          </p>
          <ZappyOuvirButton textos={[activity.prediction]} rotulo="Ouvir a pergunta de previsão" />
          <textarea
            id={`${id}-prediction`}
            className={writing}
            rows={3}
            maxLength={1000}
            value={state.prediction}
            onChange={(event) => edit({ prediction: event.target.value })}
          />
        </div>
      ) : (
        <>
          <section
            className="min-w-0 space-y-4 rounded-3xl border-2 border-border bg-card p-4 sm:p-5"
            aria-label="Montagem do laboratório"
          >
            <div className="sz-lab-topo flex flex-wrap items-center justify-between gap-3">
              <h3 className="sz-display text-xl font-semibold">{activity.title}</h3>
              <div className="flex flex-wrap gap-2">
                <BotaoDaBancada
                  type="button"
                  variant="outline"
                  className="min-h-11 rounded-full"
                  disabled={disabled || history.length === 0}
                  onClick={() => {
                    const previous = history.at(-1)
                    if (!previous) return
                    setHistory((past) => past.slice(0, -1))
                    edit(transfer ? { transferState: previous } : { toolState: previous })
                  }}
                >
                  <Undo2 className="size-4" aria-hidden="true" /> Desfazer mudança
                </BotaoDaBancada>
                <BotaoDaBancada
                  type="button"
                  variant="ghost"
                  className="min-h-11 rounded-full"
                  onClick={() =>
                    changeTool(
                      structuredClone(
                        transfer ? config.transfer.initialState : config.initialState,
                      ),
                    )
                  }
                >
                  <RotateCcw className="size-4" aria-hidden="true" /> Recomeçar montagem
                </BotaoDaBancada>
              </div>
            </div>
            <ToolFrame
              key={`${id}-${launch.family}-${launch.mode}-${launch.variant}`}
              launch={launch}
              state={toolState}
              onChange={changeTool}
              disabled={disabled}
              hideResults={hideResults}
            />
          </section>
          {state.stage === 'observe' ? (
            <div className="space-y-2">
              <label htmlFor={`${id}-observation`} className="sz-display text-xl font-semibold">
                {activity.observation}
              </label>
              <ZappyOuvirButton
                textos={[activity.observation]}
                rotulo="Ouvir a pergunta de observação"
              />
              <textarea
                id={`${id}-observation`}
                className={writing}
                rows={3}
                maxLength={1000}
                value={state.observation}
                onChange={(event) => edit({ observation: event.target.value })}
              />
            </div>
          ) : null}
          {state.stage === 'explain' ? (
            <div className="space-y-2">
              <label htmlFor={`${id}-explanation`} className="sz-display text-xl font-semibold">
                {activity.explanationPrompt}
              </label>
              <ZappyOuvirButton
                textos={[activity.explanationPrompt]}
                rotulo="Ouvir a pergunta para explicar"
              />
              <textarea
                id={`${id}-explanation`}
                className={writing}
                rows={4}
                maxLength={2000}
                value={state.explanation}
                onChange={(event) => edit({ explanation: event.target.value })}
              />
            </div>
          ) : null}
          {state.stage === 'explain' || transfer ? (
            <fieldset className="min-w-0 space-y-3 rounded-2xl bg-muted/40 p-4">
              <legend className="px-2 font-semibold">{activity.answerLabel}</legend>
              <ZappyOuvirButton
                textos={[activity.answerLabel, ...(activity.choices ?? [])]}
                rotulo="Ouvir as opções de resposta"
              />
              {activity.choices?.length ? (
                <div className="flex flex-col gap-2">
                  {activity.choices.map((choice) => (
                    <label
                      key={choice}
                      className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-2 p-3 ${answer === choice ? 'border-primary bg-primary/10' : 'border-border bg-card'}`}
                    >
                      <input
                        type="radio"
                        className="size-5 shrink-0 accent-primary"
                        name={`${id}-${transfer ? 'transfer' : 'initial'}-answer`}
                        checked={answer === choice}
                        onChange={() =>
                          edit(transfer ? { transferAnswer: choice } : { answer: choice })
                        }
                      />
                      <span className="min-w-0 text-sm font-semibold">{choice}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <>
                  <label
                    className="sr-only"
                    htmlFor={`${id}-${transfer ? 'transfer' : 'initial'}-answer`}
                  >
                    {activity.answerLabel}
                  </label>
                  <MathAnswer
                    id={`${id}-${transfer ? 'transfer' : 'initial'}-answer`}
                    value={answer}
                    onChange={(value) =>
                      edit(transfer ? { transferAnswer: value } : { answer: value })
                    }
                    keys={[...(activity.inputSymbols ?? [])]}
                    hintId={`${id}-answer-hint`}
                    className="min-h-14 w-full rounded-2xl border-2 border-border bg-card p-3 text-lg font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </>
              )}
              <p id={`${id}-answer-hint`} className="text-sm text-muted-foreground">
                {activity.answerHint ?? 'Registre a resposta que você encontrou com esta montagem.'}
              </p>
            </fieldset>
          ) : null}
          {transfer ? (
            <details className="rounded-2xl border border-border p-4 text-sm">
              <summary className="min-h-11 cursor-pointer content-center font-semibold">
                Comparar com o primeiro caso
              </summary>
              <dl className="space-y-3 leading-relaxed">
                <div>
                  <dt className="font-semibold">Sua previsão</dt>
                  <dd>{state.prediction || 'Ainda não registrada.'}</dd>
                </div>
                <div>
                  <dt className="font-semibold">O que observou</dt>
                  <dd>{state.observation || 'Ainda não registrado.'}</dd>
                </div>
                <div>
                  <dt className="font-semibold">Como explicou</dt>
                  <dd>{state.explanation || 'Ainda não registrado.'}</dd>
                </div>
                <div>
                  <dt className="font-semibold">Sua primeira resposta</dt>
                  <dd>{state.answer || 'Ainda não registrada.'}</dd>
                </div>
              </dl>
            </details>
          ) : null}
        </>
      )}
      <div className="sz-lab-rodape flex flex-wrap justify-between gap-3">
        <BotaoDaBancada
          type="button"
          variant="outline"
          className="min-h-11 rounded-full"
          disabled={disabled || position === 0}
          onClick={() => {
            const previous = STAGES[position - 1]
            if (previous) go(previous.id)
          }}
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> Voltar um momento
        </BotaoDaBancada>
        {position < STAGES.length - 1 ? (
          <BotaoDaBancada
            type="button"
            className="min-h-11 rounded-full"
            onClick={() => {
              const next = STAGES[position + 1]
              if (next) go(next.id)
            }}
          >
            Continuar a investigação <ArrowRight className="size-4" aria-hidden="true" />
          </BotaoDaBancada>
        ) : null}
      </div>
      {transfer ? (
        <p role="status" className="text-sm leading-relaxed text-muted-foreground">
          {missing.length
            ? `Para registrar a investigação completa, ainda faltam: ${missing.join(', ')}.`
            : 'A investigação está preenchida. Use o botão abaixo para registrar os dois casos.'}
        </p>
      ) : null}
    </fieldset>
  )
}
