'use client'

import {
  ACTIVITY_JUSTIFICATION_ANSWER_MAX,
  ACTIVITY_NUMERIC_ANSWER_MAX,
  type ActivityGridCommand,
  type ActivityInteractionState,
  type LearnerActivityInteraction,
  traceActivityGridPath,
} from '@sistemazero/core/activity-interactions'
import { Button } from '@sistemazero/ui/button'
import { ArrowDown, ArrowUp, CornerUpLeft, Eraser, Flag, MapPin, X } from 'lucide-react'
import { ActivityInteractionFigureView } from './activity-interaction-figure'
import { FaiscaGameFields } from './games/faisca-game-fields'
import { ActivityLabFields } from './labs/activity-lab-fields'
import { ActivityPiecesFields } from './pieces/activity-pieces-fields'

const DIRECTIONS: Record<ActivityGridCommand, { label: string; symbol: string }> = {
  N: { label: 'Para cima', symbol: '↑' },
  E: { label: 'Para a direita', symbol: '→' },
  S: { label: 'Para baixo', symbol: '↓' },
  W: { label: 'Para a esquerda', symbol: '←' },
}

/** Controles acessíveis da atividade. Não recebem a solução nem decidem a conclusão. */
type InteractionFieldsProps = Readonly<{
  id: string
  interaction: LearnerActivityInteraction
  state: ActivityInteractionState
  disabled: boolean
  hideResults?: boolean
  onChange: (state: ActivityInteractionState) => void
}>

export function ActivityInteractionFields(props: InteractionFieldsProps) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {props.interaction.figure ? (
        <ActivityInteractionFigureView figure={props.interaction.figure} />
      ) : null}
      <InteractionResponseFields {...props} />
    </div>
  )
}

function InteractionResponseFields({
  id,
  interaction,
  state,
  disabled,
  hideResults = false,
  onChange,
}: InteractionFieldsProps) {
  if (interaction.kind === 'faisca_game' && state.kind === 'faisca_game') {
    return (
      <FaiscaGameFields
        id={id}
        config={interaction.config}
        state={state}
        disabled={disabled}
        marks={new Set()}
        onChange={onChange}
        onSay={() => undefined}
      />
    )
  }
  if (interaction.kind === 'pieces' && state.kind === 'pieces') {
    return (
      <ActivityPiecesFields
        id={id}
        config={interaction.config}
        state={state}
        disabled={disabled}
        onChange={onChange}
      />
    )
  }
  if (interaction.kind === 'lab' && state.kind === 'lab') {
    return (
      <ActivityLabFields
        id={id}
        config={interaction.config}
        state={state}
        disabled={disabled}
        hideResults={hideResults}
        onChange={onChange}
      />
    )
  }
  if (interaction.kind === 'choice' && state.kind === 'choice') {
    return (
      <fieldset className="flex min-w-0 flex-col gap-3" disabled={disabled}>
        <legend className="mb-3 sz-display text-xl font-semibold">Escolha uma resposta</legend>
        {interaction.config.choices.map((choice, index) => (
          <label
            key={choice.id}
            className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border-2 p-4 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring ${state.choiceId === choice.id ? 'border-primary bg-primary/10' : 'border-border bg-card'} ${disabled ? 'cursor-default opacity-70' : 'hover:border-primary/60'}`}
          >
            <input
              type="radio"
              name={`${id}-choice`}
              className="size-5 shrink-0 accent-primary"
              value={choice.id}
              checked={state.choiceId === choice.id}
              onChange={() => onChange({ kind: 'choice', choiceId: choice.id })}
            />
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted sz-display text-xl font-bold"
            >
              {String.fromCharCode(65 + index)}
            </span>
            <span className="min-w-0 whitespace-pre-line text-base font-semibold leading-relaxed">
              {choice.label}
            </span>
          </label>
        ))}
      </fieldset>
    )
  }
  if (interaction.kind === 'numeric' && state.kind === 'numeric') {
    const forms = interaction.config.acceptedForms
    const guidance = [
      forms.includes('integer') ? 'número inteiro, como 12' : null,
      forms.includes('decimal') ? 'decimal, como 1,5' : null,
      forms.includes('fraction') ? 'fração, como 3/2' : null,
    ]
      .filter(Boolean)
      .join('; ')
    return (
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-answer`} className="sz-display text-xl font-semibold">
          {interaction.config.answerLabel}
        </label>
        <div className="flex max-w-lg items-center gap-3">
          <input
            id={`${id}-answer`}
            className="min-h-14 min-w-0 flex-1 rounded-2xl border-2 border-border bg-card p-3 text-lg font-semibold outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring"
            type="text"
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            aria-describedby={`${id}-answer-help`}
            maxLength={ACTIVITY_NUMERIC_ANSWER_MAX}
            value={state.answer}
            disabled={disabled}
            onChange={(event) => onChange({ kind: 'numeric', answer: event.target.value })}
          />
          {interaction.config.unit ? (
            <span className="text-lg font-semibold">{interaction.config.unit.symbol}</span>
          ) : null}
        </div>
        <p id={`${id}-answer-help`} className="text-sm leading-relaxed text-muted-foreground">
          Você pode escrever {guidance}.
        </p>
      </div>
    )
  }
  if (interaction.kind === 'justification' && state.kind === 'justification') {
    const maxLength = Math.min(interaction.config.maxLength, ACTIVITY_JUSTIFICATION_ANSWER_MAX)
    return (
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-answer`} className="sz-display text-xl font-semibold">
          {interaction.config.answerLabel}
        </label>
        <textarea
          id={`${id}-answer`}
          className="min-h-40 resize-y rounded-2xl border-2 border-border bg-card p-4 text-base leading-relaxed outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring"
          rows={6}
          maxLength={maxLength}
          aria-describedby={`${id}-answer-help ${id}-answer-count`}
          value={state.answer}
          disabled={disabled}
          onChange={(event) => onChange({ kind: 'justification', answer: event.target.value })}
        />
        <p id={`${id}-answer-help`} className="text-sm text-muted-foreground">
          Conte como você pensou. A sua explicação será guardada para você rever.
        </p>
        <p id={`${id}-answer-count`} className="text-right text-xs text-muted-foreground">
          {state.answer.length} de {maxLength} caracteres
        </p>
      </div>
    )
  }
  if (interaction.kind === 'ordering' && state.kind === 'ordering') {
    const move = (index: number, delta: -1 | 1) => {
      const order = [...state.order]
      const target = index + delta
      if (target < 0 || target >= order.length) return
      const item = order.splice(index, 1)[0]
      if (item === undefined) return
      order.splice(target, 0, item)
      onChange({ kind: 'ordering', order })
    }
    return (
      <ol className="flex flex-col gap-3" aria-label="Ordem dos passos">
        {state.order.map((stepId, index) => {
          const label = interaction.config.steps.find((step) => step.id === stepId)?.label ?? ''
          return (
            <li
              key={stepId}
              className="flex items-center gap-2 rounded-2xl border-2 border-border bg-card p-3 sm:gap-4 sm:p-4"
            >
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted sz-display text-xl font-bold sm:size-11"
              >
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 text-sm font-semibold sm:text-base">
                <span className="sr-only">{index + 1}. </span>
                {label}
              </span>
              <span className="flex shrink-0 flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  className="min-h-11 min-w-11 rounded-full"
                  variant="outline"
                  disabled={disabled || index === 0}
                  aria-label={`Subir: ${label}`}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp className="size-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  className="min-h-11 min-w-11 rounded-full"
                  variant="outline"
                  disabled={disabled || index === state.order.length - 1}
                  aria-label={`Descer: ${label}`}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown className="size-4" aria-hidden="true" />
                </Button>
              </span>
            </li>
          )
        })}
      </ol>
    )
  }
  if (interaction.kind === 'grid_path' && state.kind === 'grid_path') {
    const config = interaction.config
    const trace = traceActivityGridPath(config, state.commands)
    const width = config.bounds.maxX - config.bounds.minX + 1
    const rows = Array.from(
      { length: config.bounds.maxY - config.bounds.minY + 1 },
      (_, i) => config.bounds.maxY - i,
    )
    return (
      <div className="flex flex-col gap-3">
        <p className="sr-only">
          Começo A: ({config.start.x}, {config.start.y}). Destino B: ({config.target.x},{' '}
          {config.target.y}).
        </p>
        <div className="max-w-full overflow-x-auto rounded-3xl border border-border bg-muted/40 p-3 sm:p-5">
          <table
            className="mx-auto border-separate border-spacing-1.5"
            aria-label="Mapa do caminho"
          >
            <caption className="sr-only">
              Mapa com começo, destino, bloqueios e caminho percorrido. As linhas vão de cima para
              baixo.
            </caption>
            <tbody>
              {rows.map((y) => (
                <tr key={y}>
                  {Array.from({ length: width }, (_, i) => config.bounds.minX + i).map((x) => {
                    const obstacle = config.obstacles.some(
                      (point) => point.x === x && point.y === y,
                    )
                    const start = config.start.x === x && config.start.y === y
                    const target = config.target.x === x && config.target.y === y
                    const current = trace.point.x === x && trace.point.y === y
                    const visited = trace.points.some((point) => point.x === x && point.y === y)
                    const description = [
                      current ? 'Você está aqui' : null,
                      start ? 'começo' : null,
                      target ? 'destino' : null,
                      obstacle ? 'bloqueio' : visited ? 'caminho' : 'livre',
                    ]
                      .filter(Boolean)
                      .join(', ')
                    return (
                      <td
                        key={x}
                        className={`h-11 min-w-11 rounded-xl border-2 text-center sm:h-14 sm:min-w-14 ${obstacle ? 'border-border bg-muted text-muted-foreground' : current ? 'border-primary bg-primary text-primary-foreground' : target ? 'border-primary bg-card' : visited ? 'border-primary/30 bg-primary/10' : 'border-border bg-card'}`}
                        aria-label={`(${x}, ${y}): ${description}`}
                      >
                        <span
                          aria-hidden="true"
                          className="flex items-center justify-center gap-0.5 sz-display text-lg font-bold"
                        >
                          {obstacle ? (
                            <X className="size-5" />
                          ) : (
                            <>
                              {start ? 'A' : target ? 'B' : null}
                              {current ? (
                                <MapPin className="size-5" />
                              ) : target ? (
                                <Flag className="size-4" />
                              ) : visited ? (
                                '·'
                              ) : null}
                            </>
                          )}
                        </span>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul
          className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs font-semibold"
          aria-label="Legenda do mapa"
        >
          <li>A: começo</li>
          <li>B: destino</li>
          <li className="flex items-center gap-1">
            <MapPin className="size-4" aria-hidden="true" /> Você
          </li>
          <li className="flex items-center gap-1">
            <X className="size-4" aria-hidden="true" /> Bloqueio
          </li>
        </ul>
        <fieldset className="flex min-w-0 flex-wrap gap-2">
          <legend className="mb-3 sz-display text-lg font-semibold">Monte o seu caminho</legend>
          {config.allowedCommands.map((command) => (
            <Button
              key={command}
              type="button"
              className="min-h-11 rounded-full px-4"
              variant="outline"
              disabled={disabled || state.commands.length >= config.maxCommands}
              onClick={() =>
                onChange({ kind: 'grid_path', commands: [...state.commands, command] })
              }
            >
              <span aria-hidden="true">{DIRECTIONS[command].symbol}</span>{' '}
              {DIRECTIONS[command].label}
            </Button>
          ))}
        </fieldset>
        <div className="rounded-2xl border border-border bg-card p-4" aria-live="polite">
          <p className="mb-2 text-sm font-semibold">
            {state.commands.length} de {config.maxCommands} comandos
          </p>
          {state.commands.length ? (
            <ol className="flex flex-wrap gap-2" aria-label="Sua sequência de comandos">
              {state.commands.map((command, index) => (
                <li
                  // biome-ignore lint/suspicious/noArrayIndexKey: sequência acrescenta ou remove no final; posições representam comandos sem estado próprio.
                  key={`${index}-${command}`}
                  aria-label={`${index + 1}: ${DIRECTIONS[command].label}`}
                  className={`grid size-9 place-items-center rounded-lg text-xl ${trace.blockedAt === index ? 'border-2 border-destructive bg-destructive/10 font-bold' : 'bg-muted font-semibold'}`}
                >
                  <span aria-hidden="true">{DIRECTIONS[command].symbol}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm">Escolha a primeira seta.</p>
          )}
          {!trace.valid ? (
            <p className="text-sm">
              O comando {(trace.blockedAt ?? 0) + 1}{' '}
              {trace.blockedReason === 'obstacle' ? 'encontrou um bloqueio' : 'saiu do mapa'}. Você
              pode desfazer e tentar outro caminho.
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            className="min-h-11 rounded-full px-4"
            variant="outline"
            disabled={disabled || !state.commands.length}
            onClick={() => onChange({ kind: 'grid_path', commands: state.commands.slice(0, -1) })}
          >
            <CornerUpLeft className="size-4" aria-hidden="true" /> Desfazer a última seta
          </Button>
          <Button
            type="button"
            className="min-h-11 rounded-full px-4"
            variant="ghost"
            disabled={disabled || !state.commands.length}
            onClick={() => onChange({ kind: 'grid_path', commands: [] })}
          >
            <Eraser className="size-4" aria-hidden="true" /> Limpar caminho
          </Button>
        </div>
      </div>
    )
  }
  if (interaction.kind === 'pattern' && state.kind === 'pattern') {
    const config = interaction.config
    return (
      <div className="flex flex-col gap-3">
        <p className="rounded-2xl bg-muted/40 p-4 text-sm font-medium">{config.ruleDescription}</p>
        <ul className="flex flex-wrap gap-3" aria-label="Exemplos da regra">
          {config.terms.map((term) => {
            const choice = config.choices.find((item) => item.id === term.value)
            return (
              <li
                key={term.input}
                className="flex min-w-24 flex-1 flex-col items-center gap-3 rounded-2xl border-2 border-border bg-card p-4"
              >
                <span className="block text-xs font-semibold text-muted-foreground">
                  {config.representation === 'machine' ? 'Entrada' : 'Posição'} {term.input}
                </span>
                {choice ? (
                  <>
                    <span aria-hidden="true" className="text-4xl text-primary">
                      {choice.symbol ?? choice.label}
                    </span>
                    <span className="text-sm font-semibold">{choice.label}</span>
                  </>
                ) : (
                  <>
                    {config.representation === 'squares' &&
                    term.input > 0 &&
                    term.input <= 8 &&
                    Number(term.value) <= 64 ? (
                      <span
                        aria-hidden="true"
                        className="grid gap-1"
                        style={{ gridTemplateColumns: `repeat(${term.input}, minmax(0, 1fr))` }}
                      >
                        {Array.from({ length: Number(term.value) }, (_, cell) => (
                          <span
                            // biome-ignore lint/suspicious/noArrayIndexKey: quadradinhos decorativos fixos, sem interação nem estado.
                            key={`piece-${cell}`}
                            className="size-3 rounded-sm bg-primary sm:size-4"
                          />
                        ))}
                      </span>
                    ) : null}
                    <span className="sz-display text-2xl font-bold">{term.value}</span>
                  </>
                )}
              </li>
            )
          })}
        </ul>
        <p className="sz-display text-xl font-semibold">
          {config.representation === 'machine' ? 'Agora, entrada' : 'Agora, posição'}{' '}
          {config.targetInput}
        </p>
        {config.answerKind === 'choice' ? (
          <fieldset className="flex min-w-0 flex-wrap gap-2" disabled={disabled}>
            <legend className="mb-2">{config.answerLabel}</legend>
            {config.choices.map((choice) => (
              <Button
                key={choice.id}
                type="button"
                className="min-h-16 min-w-28 flex-1 gap-3 rounded-2xl px-4"
                variant={state.answer === choice.id ? 'default' : 'outline'}
                aria-pressed={state.answer === choice.id}
                onClick={() => onChange({ kind: 'pattern', answer: choice.id })}
              >
                {choice.symbol ? (
                  <span aria-hidden="true" className="text-2xl">
                    {choice.symbol}
                  </span>
                ) : null}
                {choice.label}
              </Button>
            ))}
          </fieldset>
        ) : (
          <label htmlFor={`${id}-answer`} className="flex max-w-sm flex-col gap-2">
            {config.answerLabel}
            <input
              id={`${id}-answer`}
              className="min-h-14 rounded-2xl border-2 border-border bg-card p-3 text-lg font-semibold outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring"
              inputMode="text"
              autoComplete="off"
              maxLength={80}
              value={state.answer}
              disabled={disabled}
              onChange={(event) => onChange({ kind: 'pattern', answer: event.target.value })}
            />
          </label>
        )}
      </div>
    )
  }
  return <p role="alert">Não deu para abrir esta resposta. Reabra a atividade para continuar.</p>
}
