'use client'

import type { ActivityInteractionDefinition } from '@sistemazero/core/activity-interactions'
import { Button } from '@sistemazero/ui/button'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Textarea } from '@sistemazero/ui/textarea'
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { checkboxClass } from './activity-fields'

type QuestionProps<K extends ActivityInteractionDefinition['kind']> = {
  id: string
  value: Extract<ActivityInteractionDefinition, { kind: K }>
  disabled: boolean
  onChange: (value: Extract<ActivityInteractionDefinition, { kind: K }>) => void
}

/** Preserva linhas em edição e também acompanha a troca de modelo/importação. */
function ListText({
  id,
  value,
  maxLength,
  onChange,
}: {
  id: string
  value: readonly string[]
  maxLength: number
  onChange: (lines: string[]) => void
}) {
  const canonical = value.join('\n')
  const [draft, setDraft] = useState({ source: canonical, text: canonical })
  return (
    <Textarea
      id={id}
      rows={3}
      maxLength={maxLength}
      value={draft.source === canonical ? draft.text : canonical}
      onChange={(event) => {
        const text = event.target.value
        const lines = text
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
        setDraft({ source: lines.join('\n'), text })
        onChange(lines)
      }}
    />
  )
}

export function ChoiceFields({ id, value, disabled, onChange }: QuestionProps<'choice'>) {
  const { config, solution } = value
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        De duas a seis alternativas. Cada opção incorreta pode ajudar a criança a perceber o que
        ainda precisa investigar.
      </p>
      <Field label="Resposta correta" htmlFor={`${id}-correct-choice`}>
        <Select
          id={`${id}-correct-choice`}
          value={solution.answerId}
          onChange={(event) => {
            const answerId = event.target.value
            const feedbackByChoiceId = { ...solution.feedbackByChoiceId }
            delete feedbackByChoiceId[answerId]
            if (solution.answerId !== answerId)
              feedbackByChoiceId[solution.answerId] ??=
                'Confira os dados do enunciado e tente outra estratégia.'
            onChange({ ...value, solution: { ...solution, answerId, feedbackByChoiceId } })
          }}
        >
          {config.choices.map((choice, index) => (
            <option key={choice.id} value={choice.id}>
              {String.fromCharCode(65 + index)} · {choice.label}
            </option>
          ))}
        </Select>
      </Field>
      {config.choices.map((choice, index) => (
        <div key={choice.id} className="space-y-3 rounded-xl border border-border p-4">
          <div className="flex items-start gap-3">
            <Field
              label={`Alternativa ${String.fromCharCode(65 + index)}`}
              htmlFor={`${id}-option-${choice.id}`}
              className="min-w-0 flex-1"
            >
              <Textarea
                id={`${id}-option-${choice.id}`}
                rows={2}
                maxLength={1600}
                value={choice.label}
                onChange={(event) =>
                  onChange({
                    ...value,
                    config: {
                      choices: config.choices.map((item) =>
                        item.id === choice.id ? { ...item, label: event.target.value } : item,
                      ),
                    },
                  })
                }
              />
            </Field>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="mt-6"
              aria-label={`Tirar alternativa ${String.fromCharCode(65 + index)}`}
              disabled={disabled || config.choices.length <= 2 || choice.id === solution.answerId}
              onClick={() => {
                const feedbackByChoiceId = { ...solution.feedbackByChoiceId }
                delete feedbackByChoiceId[choice.id]
                onChange({
                  ...value,
                  config: { choices: config.choices.filter((item) => item.id !== choice.id) },
                  solution: { ...solution, feedbackByChoiceId },
                })
              }}
            >
              <Trash2 />
            </Button>
          </div>
          {choice.id !== solution.answerId ? (
            <Field
              label={`Ajuda após escolher ${String.fromCharCode(65 + index)}`}
              htmlFor={`${id}-feedback-${choice.id}`}
            >
              <Textarea
                id={`${id}-feedback-${choice.id}`}
                rows={2}
                maxLength={4000}
                value={solution.feedbackByChoiceId[choice.id] ?? ''}
                onChange={(event) =>
                  onChange({
                    ...value,
                    solution: {
                      ...solution,
                      feedbackByChoiceId: {
                        ...solution.feedbackByChoiceId,
                        [choice.id]: event.target.value,
                      },
                    },
                  })
                }
              />
            </Field>
          ) : (
            <p className="text-xs text-muted-foreground">
              Esta é a resposta correta. A explicação aparece no campo de devolutiva abaixo.
            </p>
          )}
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        disabled={disabled || config.choices.length >= 6}
        onClick={() => {
          let index = 1
          while (config.choices.some((item) => item.id === `opcao-${index}`)) index++
          const key = `opcao-${index}`
          onChange({
            ...value,
            config: { choices: [...config.choices, { id: key, label: 'Nova alternativa' }] },
            solution: {
              ...solution,
              feedbackByChoiceId: {
                ...solution.feedbackByChoiceId,
                [key]: 'Confira os dados do enunciado e tente outra estratégia.',
              },
            },
          })
        }}
      >
        <Plus /> Acrescentar alternativa
      </Button>
    </div>
  )
}

export function NumericFields({ id, value, disabled, onChange }: QuestionProps<'numeric'>) {
  const { config, solution } = value
  const forms = { integer: 'Número inteiro', decimal: 'Decimal', fraction: 'Fração' } as const
  return (
    <div className="space-y-4">
      <Field label="Nome do campo de resposta" htmlFor={`${id}-answer-label`}>
        <Input
          id={`${id}-answer-label`}
          value={config.answerLabel}
          maxLength={160}
          onChange={(event) =>
            onChange({ ...value, config: { ...config, answerLabel: event.target.value } })
          }
        />
      </Field>
      <fieldset className="flex flex-wrap gap-4">
        <legend className="mb-2 text-sm font-medium">Formas aceitas</legend>
        {Object.entries(forms).map(([form, label]) => (
          <label key={form} className="flex min-h-10 items-center gap-2 text-sm">
            <input
              type="checkbox"
              className={checkboxClass}
              checked={config.acceptedForms.some((item) => item === form)}
              onChange={(event) => {
                const selected = form as keyof typeof forms
                onChange({
                  ...value,
                  config: {
                    ...config,
                    acceptedForms: event.target.checked
                      ? [...config.acceptedForms, selected]
                      : config.acceptedForms.filter((item) => item !== selected),
                  },
                })
              }}
            />
            {label}
          </label>
        ))}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Valor correto"
          htmlFor={`${id}-numeric-value`}
          hint="Para frações, informe o valor decimal equivalente."
        >
          <Input
            id={`${id}-numeric-value`}
            type="number"
            step="any"
            value={Number.isNaN(solution.value) ? '' : solution.value}
            onChange={(event) =>
              onChange({ ...value, solution: { ...solution, value: event.target.valueAsNumber } })
            }
          />
        </Field>
        <Field
          label="Tolerância absoluta"
          htmlFor={`${id}-numeric-tolerance`}
          hint="Zero exige equivalência numérica. Uma tolerância maior precisa estar de acordo com o enunciado."
        >
          <Input
            id={`${id}-numeric-tolerance`}
            type="number"
            min={0}
            step="any"
            value={Number.isNaN(solution.tolerance) ? '' : solution.tolerance}
            onChange={(event) =>
              onChange({
                ...value,
                solution: { ...solution, tolerance: event.target.valueAsNumber },
              })
            }
          />
        </Field>
        <Field
          label="Unidade (opcional)"
          htmlFor={`${id}-numeric-unit`}
          hint="Exemplos: cm, minutos, R$."
        >
          <Input
            id={`${id}-numeric-unit`}
            maxLength={40}
            value={config.unit?.symbol ?? ''}
            onChange={(event) => {
              const next = { ...config }
              if (event.target.value) next.unit = { symbol: event.target.value }
              else delete next.unit
              onChange({ ...value, config: next })
            }}
          />
        </Field>
        <Field
          label="Outras escritas da unidade"
          htmlFor={`${id}-unit-aliases`}
          hint="Uma por linha; até vinte. Exemplo: centímetros."
        >
          <ListText
            id={`${id}-unit-aliases`}
            value={solution.unitAliases ?? []}
            maxLength={821}
            onChange={(unitAliases) =>
              onChange({ ...value, solution: { ...solution, unitAliases } })
            }
          />
        </Field>
      </div>
      <div className="space-y-3">
        <h4 className="text-sm font-medium">Respostas que merecem uma ajuda específica</h4>
        {(solution.misreads ?? []).map((misread, index) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade editorial do feedback controlado.
            key={`${id}-misread-${index}`}
            className="grid gap-3 rounded-xl border border-border p-3 sm:grid-cols-[8rem_1fr_auto]"
          >
            <Field label="Valor" htmlFor={`${id}-misread-${index}-value`}>
              <Input
                id={`${id}-misread-${index}-value`}
                type="number"
                step="any"
                value={Number.isNaN(misread.value) ? '' : misread.value}
                onChange={(event) =>
                  onChange({
                    ...value,
                    solution: {
                      ...solution,
                      misreads: (solution.misreads ?? []).map((item, position) =>
                        position === index ? { ...item, value: event.target.valueAsNumber } : item,
                      ),
                    },
                  })
                }
              />
            </Field>
            <Field label="Ajuda" htmlFor={`${id}-misread-${index}-feedback`}>
              <Textarea
                id={`${id}-misread-${index}-feedback`}
                rows={2}
                maxLength={4000}
                value={misread.feedback}
                onChange={(event) =>
                  onChange({
                    ...value,
                    solution: {
                      ...solution,
                      misreads: (solution.misreads ?? []).map((item, position) =>
                        position === index ? { ...item, feedback: event.target.value } : item,
                      ),
                    },
                  })
                }
              />
            </Field>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="mt-6"
              aria-label={`Tirar ajuda numérica ${index + 1}`}
              onClick={() =>
                onChange({
                  ...value,
                  solution: {
                    ...solution,
                    misreads: (solution.misreads ?? []).filter((_, position) => position !== index),
                  },
                })
              }
            >
              <Trash2 />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          disabled={disabled || (solution.misreads?.length ?? 0) >= 6}
          onClick={() =>
            onChange({
              ...value,
              solution: {
                ...solution,
                misreads: [
                  ...(solution.misreads ?? []),
                  { value: 0, feedback: 'Revise os dados e a operação escolhida.' },
                ],
              },
            })
          }
        >
          <Plus /> Acrescentar ajuda
        </Button>
      </div>
    </div>
  )
}

export function JustificationFields({ id, value, onChange }: QuestionProps<'justification'>) {
  const { config, solution } = value
  return (
    <div className="space-y-4">
      <p className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
        A explicação é registrada para revisão. O tamanho do texto não indica acerto ou domínio do
        conteúdo.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome do campo de explicação" htmlFor={`${id}-answer-label`}>
          <Input
            id={`${id}-answer-label`}
            maxLength={160}
            value={config.answerLabel}
            onChange={(event) =>
              onChange({ ...value, config: { ...config, answerLabel: event.target.value } })
            }
          />
        </Field>
        <Field label="Limite de caracteres" htmlFor={`${id}-answer-max`}>
          <Input
            id={`${id}-answer-max`}
            type="number"
            min={1}
            max={4000}
            step={1}
            value={Number.isNaN(config.maxLength) ? '' : config.maxLength}
            onChange={(event) =>
              onChange({ ...value, config: { ...config, maxLength: event.target.valueAsNumber } })
            }
          />
        </Field>
      </div>
      <Field
        label="Exemplo de explicação"
        htmlFor={`${id}-sample-response`}
        hint="Uma referência para comparar raciocínios depois do envio, sem exigir estas mesmas palavras."
      >
        <Textarea
          id={`${id}-sample-response`}
          rows={4}
          maxLength={4000}
          value={solution.sampleResponse ?? ''}
          onChange={(event) => {
            const next = { ...solution }
            if (event.target.value) next.sampleResponse = event.target.value
            else delete next.sampleResponse
            onChange({ ...value, solution: next })
          }}
        />
      </Field>
      <Field
        label="Pontos para observar, um por linha"
        htmlFor={`${id}-rubric`}
        hint="De um a seis pontos. Descreva evidências do raciocínio, não uma nota automática."
      >
        <ListText
          id={`${id}-rubric`}
          value={solution.rubric}
          maxLength={9606}
          onChange={(rubric) => onChange({ ...value, solution: { ...solution, rubric } })}
        />
      </Field>
    </div>
  )
}
