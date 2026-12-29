'use client'

import {
  ACTIVITY_GRID_COMMANDS,
  type ActivityInteractionDefinition,
  ActivityInteractionDefinitionSchema,
} from '@sistemazero/core/activity-interactions'
import { activityPatternTerm } from '@sistemazero/core/activity-interactions/evaluate'
import { MISSAO_SABER_PILOT_ACTIVITIES } from '@sistemazero/core/activity-interactions/pilot'
import { Button } from '@sistemazero/ui/button'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Textarea } from '@sistemazero/ui/textarea'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import {
  ActivityFaiscaGameEditor,
  createDefaultFaiscaGameInteraction,
} from './activity-faisca-game-editor'
import { checkboxClass } from './activity-fields'
import { ActivityFigureEditor } from './activity-figure-editor'
import { ActivityLabEditor, createDefaultActivityLabInteraction } from './activity-lab-editor'
import {
  ActivityPiecesEditor,
  createDefaultActivityPiecesInteraction,
} from './activity-pieces-editor'
import { ChoiceFields, JustificationFields, NumericFields } from './activity-question-fields'
import { ACTIVITY_QUESTION_TEMPLATES } from './activity-question-templates'

type DefinitionOf<K extends ActivityInteractionDefinition['kind']> = Extract<
  ActivityInteractionDefinition,
  { kind: K }
>
type EditorProps<T = ActivityInteractionDefinition> = {
  id: string
  value: T
  disabled: boolean
  onChange: (value: T) => void
}

const kindLabels = {
  ordering: 'Organizar passos',
  grid_path: 'Construir caminhos',
  pattern: 'Investigar padrões',
  choice: 'Escolher uma resposta',
  numeric: 'Responder com um número',
  justification: 'Explicar o raciocínio',
  lab: 'Investigar em um laboratório',
  pieces: 'Montar figuras e sólidos',
  faisca_game: 'Jogo (Faísca e Explorador)',
}
const bandLabels = { explorador: 'Explorador', construtor: 'Construtor', inventor: 'Inventor' }
const commandLabels = { N: '↑ Cima', E: '→ Direita', S: '↓ Baixo', W: '← Esquerda' }

function move<T>(items: readonly T[], index: number, delta: -1 | 1): T[] {
  const next = [...items]
  const removed = next.splice(index, 1)[0]
  if (removed !== undefined) next.splice(index + delta, 0, removed)
  return next
}

function MoveButtons({
  name,
  index,
  count,
  disabled,
  onMove,
}: {
  name: string
  index: number
  count: number
  disabled: boolean
  onMove: (delta: -1 | 1) => void
}) {
  return (
    <div className="flex shrink-0 gap-1">
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Subir ${name}`}
        disabled={disabled || index === 0}
        onClick={() => onMove(-1)}
      >
        <ArrowUp />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Descer ${name}`}
        disabled={disabled || index === count - 1}
        onClick={() => onMove(1)}
      >
        <ArrowDown />
      </Button>
    </div>
  )
}

function NumberField({
  id,
  label,
  value,
  min,
  max,
  onChange,
}: {
  id: string
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}) {
  return (
    <Field label={label} htmlFor={id}>
      <Input
        id={id}
        type="number"
        step={1}
        min={min}
        max={max}
        value={value}
        onChange={(event) =>
          onChange(Number.isFinite(event.target.valueAsNumber) ? event.target.valueAsNumber : min)
        }
      />
    </Field>
  )
}

/** A edição permanece no rascunho; toda configuração passa novamente pelo Core ao salvar. */
export function ActivityInteractionEditor({ id, value, disabled, onChange }: EditorProps) {
  const [hintsText, setHintsText] = useState({
    source: value.hints.join('\n'),
    text: value.hints.join('\n'),
  })
  const canonicalHints = value.hints.join('\n')
  const visibleHints = hintsText.source === canonicalHints ? hintsText.text : canonicalHints
  const validation = ActivityInteractionDefinitionSchema.safeParse(value)
  const firstIssue = validation.success ? null : validation.error.issues[0]
  return (
    <fieldset
      disabled={disabled}
      className="min-w-0 space-y-5 rounded-xl border border-border bg-background p-4"
    >
      <legend className="px-2 text-sm font-semibold">Desafio interativo</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Tipo de desafio"
          htmlFor={`${id}-kind`}
          hint="Trocar o tipo preenche esta etapa com um novo ponto de partida."
        >
          <Select
            id={`${id}-kind`}
            value={value.kind}
            onChange={(event) => {
              const kind = event.target.value
              const template =
                kind === 'faisca_game'
                  ? createDefaultFaiscaGameInteraction()
                  : kind === 'pieces'
                    ? createDefaultActivityPiecesInteraction()
                    : kind === 'lab'
                      ? createDefaultActivityLabInteraction()
                      : kind === 'choice' || kind === 'numeric' || kind === 'justification'
                        ? ACTIVITY_QUESTION_TEMPLATES[kind]
                        : MISSAO_SABER_PILOT_ACTIVITIES.find(
                            (item) => item.interaction.kind === kind,
                          )?.interaction
              if (!template) return
              const next = structuredClone(template)
              setHintsText({ source: next.hints.join('\n'), text: next.hints.join('\n') })
              onChange(next)
            }}
          >
            {Object.entries(kindLabels).map(([kind, label]) => (
              <option key={kind} value={kind}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Usar um modelo"
          htmlFor={`${id}-template`}
          hint="O modelo preenche esta etapa. Revise também os objetivos e a ficha da atividade."
        >
          <Select
            id={`${id}-template`}
            value=""
            onChange={(event) => {
              const template = MISSAO_SABER_PILOT_ACTIVITIES.find(
                (item) => item.id === event.target.value,
              )
              if (template) {
                const next = structuredClone(template.interaction)
                setHintsText({ source: next.hints.join('\n'), text: next.hints.join('\n') })
                onChange(next)
              }
            }}
          >
            <option value="">Escolha um ponto de partida</option>
            {Object.entries(bandLabels).map(([band, label]) => (
              <optgroup key={band} label={label}>
                {MISSAO_SABER_PILOT_ACTIVITIES.filter(
                  (item) => item.recommendedAgeBand === band,
                ).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </optgroup>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Enunciado para a criança" htmlFor={`${id}-prompt`}>
        <Textarea
          id={`${id}-prompt`}
          rows={3}
          maxLength={1600}
          value={value.prompt}
          onChange={(event) =>
            onChange(
              value.kind === 'lab'
                ? {
                    ...value,
                    prompt: event.target.value,
                    config: {
                      ...value.config,
                      activity: { ...value.config.activity, prompt: event.target.value },
                    },
                  }
                : { ...value, prompt: event.target.value },
            )
          }
        />
      </Field>
      <Field
        label="Dicas, uma por linha"
        htmlFor={`${id}-hints`}
        hint="Até quatro dicas curtas, começando com a ajuda mais leve."
      >
        <Textarea
          id={`${id}-hints`}
          rows={3}
          maxLength={2004}
          value={visibleHints}
          onChange={(event) => {
            const text = event.target.value
            const hints = text
              .split('\n')
              .map((line) => line.trim())
              .filter(Boolean)
            setHintsText({ source: hints.join('\n'), text })
            onChange({ ...value, hints })
          }}
        />
      </Field>
      {value.kind === 'ordering' ? (
        <OrderingFields id={id} value={value} disabled={disabled} onChange={onChange} />
      ) : null}
      {value.kind === 'grid_path' ? (
        <GridFields id={id} value={value} disabled={disabled} onChange={onChange} />
      ) : null}
      {value.kind === 'pattern' ? (
        <PatternFields id={id} value={value} disabled={disabled} onChange={onChange} />
      ) : null}
      {value.kind === 'choice' ? (
        <ChoiceFields id={id} value={value} disabled={disabled} onChange={onChange} />
      ) : null}
      {value.kind === 'numeric' ? (
        <NumericFields id={id} value={value} disabled={disabled} onChange={onChange} />
      ) : null}
      {value.kind === 'justification' ? (
        <JustificationFields id={id} value={value} disabled={disabled} onChange={onChange} />
      ) : null}
      {value.kind === 'lab' ? (
        <ActivityLabEditor id={id} value={value} disabled={disabled} onChange={onChange} />
      ) : null}
      {value.kind === 'pieces' ? (
        <ActivityPiecesEditor id={id} value={value} disabled={disabled} onChange={onChange} />
      ) : null}
      {value.kind === 'faisca_game' ? (
        <ActivityFaiscaGameEditor id={id} value={value} disabled={disabled} onChange={onChange} />
      ) : null}
      <ActivityFigureEditor
        id={`${id}-figure`}
        value={value.figure}
        disabled={disabled}
        onChange={(figure) => {
          const next = { ...value }
          if (figure) next.figure = figure
          else delete next.figure
          onChange(next)
        }}
      />
      <Field
        label="Devolutiva depois de resolver"
        htmlFor={`${id}-explanation`}
        hint="Explique a estratégia ou a regra que a criança acabou de usar."
      >
        <Textarea
          id={`${id}-explanation`}
          rows={2}
          maxLength={
            value.kind === 'choice' ||
            value.kind === 'numeric' ||
            value.kind === 'justification' ||
            value.kind === 'lab' ||
            value.kind === 'pieces'
              ? 4000
              : 800
          }
          value={value.solution.explanation}
          onChange={(event) => {
            const next = structuredClone(value)
            onChange({
              ...next,
              solution: { ...next.solution, explanation: event.target.value },
            } as ActivityInteractionDefinition)
          }}
        />
      </Field>
      {firstIssue ? (
        <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          {firstIssue.code === 'custom'
            ? firstIssue.message
            : 'Revise os campos: preencha os textos e respeite os limites indicados antes de salvar.'}
        </p>
      ) : null}
      {value.provenance ? (
        <p className="text-xs text-muted-foreground">
          Adaptada do Missão Saber · fonte versão {value.provenance.sourceVersion} · adaptação{' '}
          {value.provenance.adaptationVersion}. A publicação segue a revisão da biblioteca.
        </p>
      ) : null}
    </fieldset>
  )
}

function OrderingFields({ id, value, disabled, onChange }: EditorProps<DefinitionOf<'ordering'>>) {
  const { config, solution } = value
  const label = (stepId: string) => config.steps.find((step) => step.id === stepId)?.label ?? stepId
  function remove(stepId: string) {
    const steps = config.steps.filter((step) => step.id !== stepId)
    onChange({
      ...value,
      config: { steps },
      solution:
        solution.mode === 'exact'
          ? { ...solution, order: solution.order.filter((key) => key !== stepId) }
          : {
              ...solution,
              constraints: solution.constraints.filter(
                ([before, after]) => before !== stepId && after !== stepId,
              ),
            },
    })
  }
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-sm font-medium">Cartões na ordem em que aparecem</p>
        {config.steps.map((step, index) => (
          <div key={step.id} className="flex items-end gap-2 rounded-lg border border-border p-3">
            <Field
              label={`Cartão ${index + 1}`}
              htmlFor={`${id}-card-${step.id}`}
              className="min-w-0 flex-1"
            >
              <Input
                id={`${id}-card-${step.id}`}
                maxLength={160}
                value={step.label}
                onChange={(event) =>
                  onChange({
                    ...value,
                    config: {
                      steps: config.steps.map((item) =>
                        item.id === step.id ? { ...item, label: event.target.value } : item,
                      ),
                    },
                  })
                }
              />
            </Field>
            <MoveButtons
              name={`cartão ${index + 1}`}
              index={index}
              count={config.steps.length}
              disabled={disabled}
              onMove={(delta) =>
                onChange({ ...value, config: { steps: move(config.steps, index, delta) } })
              }
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Tirar cartão ${index + 1}`}
              disabled={disabled || config.steps.length <= 2}
              onClick={() => remove(step.id)}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
        <Button
          variant="outline"
          disabled={disabled || config.steps.length >= 8}
          onClick={() => {
            let next = 1
            while (config.steps.some((step) => step.id === `passo-${next}`)) next++
            const step = { id: `passo-${next}`, label: 'Novo passo' }
            onChange({
              ...value,
              config: { steps: [...config.steps, step] },
              solution:
                solution.mode === 'exact'
                  ? { ...solution, order: [...solution.order, step.id] }
                  : solution,
            })
          }}
        >
          <Plus /> Acrescentar cartão
        </Button>
      </div>
      <Field label="Como conferir a ordem" htmlFor={`${id}-ordering-mode`}>
        <Select
          id={`${id}-ordering-mode`}
          value={solution.mode}
          onChange={(event) => {
            const order =
              solution.mode === 'exact' ? solution.order : config.steps.map((step) => step.id)
            onChange({
              ...value,
              solution:
                event.target.value === 'exact'
                  ? { mode: 'exact', order, explanation: solution.explanation }
                  : {
                      mode: 'precedence',
                      constraints: order
                        .slice(1)
                        .map((stepId, index) => [order[index] ?? stepId, stepId]),
                      explanation: solution.explanation,
                    },
            })
          }}
        >
          <option value="exact">Uma ordem definida</option>
          <option value="precedence">Dependências entre passos</option>
        </Select>
      </Field>
      {solution.mode === 'exact' ? (
        <div className="space-y-2 rounded-lg bg-muted/50 p-3">
          <p className="text-sm font-medium">Ordem esperada</p>
          {solution.order.map((stepId, index) => (
            <div key={stepId} className="flex items-center justify-between gap-2">
              <p className="min-w-0 text-sm">
                {index + 1}. {label(stepId)}
              </p>
              <MoveButtons
                name={`resposta ${index + 1}`}
                index={index}
                count={solution.order.length}
                disabled={disabled}
                onMove={(delta) =>
                  onChange({
                    ...value,
                    solution: { ...solution, order: move(solution.order, index, delta) },
                  })
                }
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3 rounded-lg bg-muted/50 p-3">
          <p className="text-sm text-muted-foreground">
            Uma resposta vale quando respeita todas as dependências. Os outros passos podem mudar de
            lugar.
          </p>
          {solution.constraints.map(([before, after], index) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: a dependência não tem id; os dois campos são controlados pela regra.
              key={`${id}-dependency-${index}`}
              className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_auto]"
            >
              {(
                [
                  ['before', before, 'Este passo'],
                  ['after', after, 'Precisa vir antes de'],
                ] as const
              ).map(([side, selected, title]) => (
                <Field key={side} label={title} htmlFor={`${id}-dependency-${index}-${side}`}>
                  <Select
                    id={`${id}-dependency-${index}-${side}`}
                    value={selected}
                    onChange={(event) =>
                      onChange({
                        ...value,
                        solution: {
                          ...solution,
                          constraints: solution.constraints.map((pair, position) =>
                            position === index
                              ? side === 'before'
                                ? [event.target.value, pair[1]]
                                : [pair[0], event.target.value]
                              : pair,
                          ),
                        },
                      })
                    }
                  >
                    {config.steps.map((step) => (
                      <option key={step.id} value={step.id}>
                        {step.label}
                      </option>
                    ))}
                  </Select>
                </Field>
              ))}
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Tirar dependência ${index + 1}`}
                disabled={disabled || solution.constraints.length <= 1}
                onClick={() =>
                  onChange({
                    ...value,
                    solution: {
                      ...solution,
                      constraints: solution.constraints.filter((_, position) => position !== index),
                    },
                  })
                }
              >
                <Trash2 />
              </Button>
            </div>
          ))}
          <Button
            variant="outline"
            disabled={disabled || solution.constraints.length >= 28}
            onClick={() => {
              for (const before of config.steps)
                for (const after of config.steps) {
                  if (
                    before.id === after.id ||
                    solution.constraints.some(
                      (pair) => pair[0] === before.id && pair[1] === after.id,
                    )
                  )
                    continue
                  const candidate = {
                    ...value,
                    solution: {
                      ...solution,
                      constraints: [...solution.constraints, [before.id, after.id] as const],
                    },
                  }
                  if (ActivityInteractionDefinitionSchema.safeParse(candidate).success) {
                    onChange(candidate)
                    return
                  }
                }
            }}
          >
            <Plus /> Acrescentar dependência
          </Button>
        </div>
      )}
    </div>
  )
}

function GridFields({ id, value, onChange }: EditorProps<DefinitionOf<'grid_path'>>) {
  const { config, solution } = value
  const columns = config.bounds.maxX - config.bounds.minX + 1
  const rows = config.bounds.maxY - config.bounds.minY + 1
  const canShowMap = columns >= 2 && columns <= 11 && rows >= 2 && rows <= 11
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        A é o início, B é o destino. Clique em uma casa livre para colocar ou retirar um bloqueio.
      </p>
      <div className="grid gap-3 sm:grid-cols-4">
        {(['minX', 'maxX', 'minY', 'maxY'] as const).map((key) => (
          <NumberField
            key={key}
            id={`${id}-${key}`}
            label={
              {
                minX: 'Coluna inicial',
                maxX: 'Coluna final',
                minY: 'Linha inicial',
                maxY: 'Linha final',
              }[key]
            }
            value={config.bounds[key]}
            min={-10}
            max={10}
            onChange={(number) =>
              onChange({
                ...value,
                config: { ...config, bounds: { ...config.bounds, [key]: number } },
              })
            }
          />
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        {(['start', 'target'] as const).flatMap((point) =>
          (['x', 'y'] as const).map((axis) => (
            <NumberField
              key={`${point}-${axis}`}
              id={`${id}-${point}-${axis}`}
              label={`${point === 'start' ? 'A' : 'B'} · ${axis === 'x' ? 'coluna' : 'linha'}`}
              value={config[point][axis]}
              min={-10}
              max={10}
              onChange={(number) =>
                onChange({
                  ...value,
                  config: { ...config, [point]: { ...config[point], [axis]: number } },
                })
              }
            />
          )),
        )}
      </div>
      {canShowMap ? (
        <div className="overflow-x-auto rounded-lg border border-border bg-muted/30 p-3">
          <fieldset
            className="grid w-max gap-1"
            style={{ gridTemplateColumns: `repeat(${columns}, 2.25rem)` }}
            aria-label="Mapa e bloqueios"
          >
            {Array.from({ length: rows }, (_, row) => config.bounds.maxY - row).flatMap((y) =>
              Array.from({ length: columns }, (_, column) => {
                const x = config.bounds.minX + column
                const start = config.start.x === x && config.start.y === y
                const target = config.target.x === x && config.target.y === y
                const blocked = config.obstacles.some((point) => point.x === x && point.y === y)
                return (
                  <Button
                    key={`${x}:${y}`}
                    variant={start || target ? 'secondary' : blocked ? 'destructive' : 'outline'}
                    className="size-9 p-0"
                    aria-label={`Coluna ${x}, linha ${y}${start ? ', início A' : target ? ', destino B' : blocked ? ', bloqueada' : ', livre'}`}
                    aria-pressed={blocked}
                    disabled={start || target || (!blocked && config.obstacles.length >= 40)}
                    onClick={() =>
                      onChange({
                        ...value,
                        config: {
                          ...config,
                          obstacles: blocked
                            ? config.obstacles.filter((point) => point.x !== x || point.y !== y)
                            : [...config.obstacles, { x, y }],
                        },
                      })
                    }
                  >
                    {start ? 'A' : target ? 'B' : blocked ? '×' : '·'}
                  </Button>
                )
              }),
            )}
          </fieldset>
          <p className="mt-2 text-xs text-muted-foreground">
            As linhas crescem de baixo para cima. Até 11 × 11 casas e 40 bloqueios.
          </p>
        </div>
      ) : null}
      {config.obstacles.length ? (
        <Button
          variant="outline"
          onClick={() => onChange({ ...value, config: { ...config, obstacles: [] } })}
        >
          Limpar bloqueios
        </Button>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField
          id={`${id}-max-commands`}
          label="Limite de comandos"
          value={config.maxCommands}
          min={1}
          max={60}
          onChange={(maxCommands) => onChange({ ...value, config: { ...config, maxCommands } })}
        />
        <Field label="Objetivo do percurso" htmlFor={`${id}-goal`}>
          <Select
            id={`${id}-goal`}
            value={solution.goal}
            onChange={(event) =>
              onChange({
                ...value,
                solution: {
                  ...solution,
                  goal: event.target.value === 'shortest' ? 'shortest' : 'reach',
                },
              })
            }
          >
            <option value="reach">Chegar ao destino</option>
            <option value="shortest">Chegar com o menor caminho</option>
          </Select>
        </Field>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Comandos disponíveis</p>
        <div className="flex flex-wrap gap-4">
          {ACTIVITY_GRID_COMMANDS.map((command) => (
            <label key={command} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className={checkboxClass}
                checked={config.allowedCommands.includes(command)}
                onChange={(event) =>
                  onChange({
                    ...value,
                    config: {
                      ...config,
                      allowedCommands: event.target.checked
                        ? [...config.allowedCommands, command]
                        : config.allowedCommands.filter((item) => item !== command),
                    },
                  })
                }
              />
              {commandLabels[command]}
            </label>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Os exemplos são reconstruídos pela mesma regra numérica usada na conferência. */
function withPatternExamples(value: DefinitionOf<'pattern'>): DefinitionOf<'pattern'> {
  try {
    return {
      ...value,
      config: {
        ...value.config,
        terms: value.config.terms.map((term) => ({
          ...term,
          value: String(activityPatternTerm(value.solution, term.input)),
        })),
      },
    }
  } catch {
    return value
  }
}

function PatternFields({ id, value, disabled, onChange }: EditorProps<DefinitionOf<'pattern'>>) {
  const { config, solution } = value
  const change = (next: DefinitionOf<'pattern'>) => onChange(withPatternExamples(next))
  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
        Os exemplos acompanham a regra configurada. Ao mudar números ou figuras, revise o enunciado,
        a regra mostrada e a devolutiva.
      </div>
      <Field label="Regra mostrada à criança" htmlFor={`${id}-rule`}>
        <Textarea
          id={`${id}-rule`}
          rows={2}
          maxLength={400}
          value={config.ruleDescription}
          onChange={(event) =>
            onChange({ ...value, config: { ...config, ruleDescription: event.target.value } })
          }
        />
      </Field>
      {solution.mode === 'machine' ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <NumberField
            id={`${id}-multiplier`}
            label="Multiplicar por"
            min={1}
            max={10}
            value={solution.multiplier}
            onChange={(multiplier) => change({ ...value, solution: { ...solution, multiplier } })}
          />
          <NumberField
            id={`${id}-addition`}
            label="Somar"
            min={-20}
            max={20}
            value={solution.addition}
            onChange={(addition) => change({ ...value, solution: { ...solution, addition } })}
          />
          <Field label="Ordem das operações" htmlFor={`${id}-multiply-first`}>
            <Select
              id={`${id}-multiply-first`}
              value={solution.multiplyFirst ? 'multiply' : 'add'}
              onChange={(event) =>
                change({
                  ...value,
                  solution: { ...solution, multiplyFirst: event.target.value === 'multiply' },
                })
              }
            >
              <option value="add">Somar, depois multiplicar</option>
              <option value="multiply">Multiplicar, depois somar</option>
            </Select>
          </Field>
        </div>
      ) : null}
      {solution.mode === 'squares' ? (
        <NumberField
          id={`${id}-fixed-pieces`}
          label="Peças extras além da grade n × n"
          min={0}
          max={20}
          value={solution.fixedPieces}
          onChange={(fixedPieces) => change({ ...value, solution: { ...solution, fixedPieces } })}
        />
      ) : null}
      {solution.mode === 'cycle' ? (
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-medium">Figuras disponíveis</p>
            {config.choices.map((choice, index) => (
              <div key={choice.id} className="grid gap-2 sm:grid-cols-[6rem_1fr]">
                <Field label={`Símbolo ${index + 1}`} htmlFor={`${id}-symbol-${choice.id}`}>
                  <Input
                    id={`${id}-symbol-${choice.id}`}
                    maxLength={8}
                    value={choice.symbol ?? ''}
                    onChange={(event) =>
                      onChange({
                        ...value,
                        config: {
                          ...config,
                          choices: config.choices.map((item) =>
                            item.id === choice.id
                              ? {
                                  id: item.id,
                                  label: item.label,
                                  ...(event.target.value ? { symbol: event.target.value } : {}),
                                }
                              : item,
                          ),
                        },
                      })
                    }
                  />
                </Field>
                <Field label={`Nome da figura ${index + 1}`} htmlFor={`${id}-choice-${choice.id}`}>
                  <Input
                    id={`${id}-choice-${choice.id}`}
                    maxLength={80}
                    value={choice.label}
                    onChange={(event) =>
                      onChange({
                        ...value,
                        config: {
                          ...config,
                          choices: config.choices.map((item) =>
                            item.id === choice.id ? { ...item, label: event.target.value } : item,
                          ),
                        },
                      })
                    }
                  />
                </Field>
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">Bloco que se repete</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {solution.symbolIds.map((symbolId, index) => (
                <Field
                  // biome-ignore lint/suspicious/noArrayIndexKey: o índice identifica a posição do bloco; só se acrescenta ou tira a última posição.
                  key={`${id}-block-${index}`}
                  label={`Posição ${index + 1}`}
                  htmlFor={`${id}-block-${index}`}
                >
                  <Select
                    id={`${id}-block-${index}`}
                    value={symbolId}
                    onChange={(event) =>
                      change({
                        ...value,
                        solution: {
                          ...solution,
                          symbolIds: solution.symbolIds.map((item, position) =>
                            position === index ? event.target.value : item,
                          ),
                        },
                      })
                    }
                  >
                    {config.choices.map((choice) => (
                      <option key={choice.id} value={choice.id}>
                        {choice.symbol} {choice.label}
                      </option>
                    ))}
                  </Select>
                </Field>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                disabled={disabled || solution.symbolIds.length >= 6}
                onClick={() => {
                  const first = config.choices[0]
                  if (first)
                    change({
                      ...value,
                      solution: { ...solution, symbolIds: [...solution.symbolIds, first.id] },
                    })
                }}
              >
                <Plus /> Aumentar o bloco
              </Button>
              <Button
                variant="outline"
                disabled={disabled || solution.symbolIds.length <= 2}
                onClick={() =>
                  change({
                    ...value,
                    solution: { ...solution, symbolIds: solution.symbolIds.slice(0, -1) },
                  })
                }
              >
                Diminuir o bloco
              </Button>
            </div>
          </div>
        </div>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <NumberField
          id={`${id}-target-input`}
          label={solution.mode === 'machine' ? 'Entrada a investigar' : 'Posição a investigar'}
          min={solution.mode === 'machine' ? -20 : 1}
          max={30}
          value={config.targetInput}
          onChange={(targetInput) => change({ ...value, config: { ...config, targetInput } })}
        />
        <Field label="Nome do campo de resposta" htmlFor={`${id}-answer-label`}>
          <Input
            id={`${id}-answer-label`}
            maxLength={160}
            value={config.answerLabel}
            onChange={(event) =>
              onChange({ ...value, config: { ...config, answerLabel: event.target.value } })
            }
          />
        </Field>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Exemplos apresentados</p>
        {config.terms.map((term, index) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: o exemplo não tem id; seus campos são totalmente controlados e a entrada é editável.
            key={`${id}-example-${index}`}
            className="flex items-end gap-3 rounded-lg border border-border p-3"
          >
            <div className="w-28">
              <NumberField
                id={`${id}-example-${index}`}
                label={solution.mode === 'machine' ? 'Entrada' : 'Posição'}
                min={solution.mode === 'machine' ? -20 : 1}
                max={30}
                value={term.input}
                onChange={(input) =>
                  change({
                    ...value,
                    config: {
                      ...config,
                      terms: config.terms.map((item, position) =>
                        position === index ? { ...item, input } : item,
                      ),
                    },
                  })
                }
              />
            </div>
            <p className="min-w-0 flex-1 pb-1 text-sm">
              Resultado:{' '}
              {solution.mode === 'cycle'
                ? (config.choices.find((choice) => choice.id === term.value)?.label ?? term.value)
                : term.value}
            </p>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Tirar exemplo ${index + 1}`}
              disabled={disabled || config.terms.length <= 1}
              onClick={() =>
                change({
                  ...value,
                  config: {
                    ...config,
                    terms: config.terms.filter((_, position) => position !== index),
                  },
                })
              }
            >
              <Trash2 />
            </Button>
          </div>
        ))}
        <Button
          variant="outline"
          disabled={disabled || config.terms.length >= 8}
          onClick={() => {
            const input = Array.from({ length: 30 }, (_, index) => index + 1).find(
              (number) =>
                number !== config.targetInput &&
                !config.terms.some((term) => term.input === number),
            )
            if (input !== undefined)
              change({
                ...value,
                config: { ...config, terms: [...config.terms, { input, value: '0' }] },
              })
          }}
        >
          <Plus /> Acrescentar exemplo
        </Button>
      </div>
    </div>
  )
}
