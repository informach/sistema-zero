'use client'

import type { ActivityInteractionDefinition } from '@sistemazero/core/activity-interactions'
import { ACTIVITY_LAB_CATALOG } from '@sistemazero/core/activity-labs'
import { createActivityLabInteraction } from '@sistemazero/core/activity-labs/editorial'
import type { ToolLaunch, ToolState } from '@sistemazero/core/activity-labs/types'
import { ToolFrame } from '@sistemazero/member-shell/components/activity-library/labs/tool-frame'
import { Button } from '@sistemazero/ui/button'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Textarea } from '@sistemazero/ui/textarea'
import { useState } from 'react'
import { LinesField } from './activity-fields'

type LabDefinition = Extract<ActivityInteractionDefinition, { kind: 'lab' }>
type TextField =
  | 'title'
  | 'prompt'
  | 'prediction'
  | 'observation'
  | 'explanationPrompt'
  | 'answerLabel'
  | 'answerHint'

const fields: readonly { key: TextField; label: string; limit: number }[] = [
  { key: 'title', label: 'Título da montagem', limit: 240 },
  { key: 'prediction', label: 'Convite para prever', limit: 1000 },
  { key: 'observation', label: 'Pergunta para observar', limit: 1000 },
  { key: 'explanationPrompt', label: 'Convite para explicar', limit: 2000 },
  { key: 'answerLabel', label: 'Nome do campo de resposta', limit: 300 },
  { key: 'answerHint', label: 'Orientação da resposta (opcional)', limit: 1000 },
]

export function createDefaultActivityLabInteraction(): LabDefinition {
  const family = ACTIVITY_LAB_CATALOG[0]
  const mode = family?.modes[0]
  const grade = mode?.grades[0]
  if (!family || !mode || grade === undefined)
    throw new Error('O catálogo de laboratórios está indisponível.')
  return createActivityLabInteraction({ family: family.family, mode: mode.id, grade, variant: 0 })
}

export function ActivityLabEditor({
  id,
  value,
  disabled,
  onChange,
}: {
  id: string
  value: LabDefinition
  disabled: boolean
  onChange: (value: LabDefinition) => void
}) {
  const [transfer, setTransfer] = useState(false)
  const [preview, setPreview] = useState(false)
  const launch = value.config.launch
  const family = ACTIVITY_LAB_CATALOG.find((item) => item.family === launch.family)
  const mode = family?.modes.find((item) => item.id === launch.mode)
  const selected = transfer ? value.config.transfer : value.config
  const activity = selected.activity

  function choose(next: ToolLaunch) {
    if (disabled) return
    setPreview(false)
    setTransfer(false)
    onChange(createActivityLabInteraction(next))
  }
  function changeText(field: TextField, text: string) {
    const next = { ...activity, [field]: text }
    if (field === 'answerHint' && !text) delete next.answerHint
    onChange({
      ...value,
      config: transfer
        ? { ...value.config, transfer: { ...value.config.transfer, activity: next } }
        : { ...value.config, activity: next },
    })
  }
  function changeInitial(initialState: ToolState) {
    onChange({
      ...value,
      config: transfer
        ? { ...value.config, transfer: { ...value.config.transfer, initialState } }
        : { ...value.config, initialState },
    })
  }
  const visibleFields = transfer
    ? [{ key: 'prompt' as const, label: 'Enunciado do novo caso', limit: 2000 }, ...fields]
    : fields
  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-5">
      <legend className="sr-only">Configuração do laboratório</legend>
      <p className="rounded-xl bg-muted/50 p-3 text-sm text-muted-foreground">
        Cada laboratório inclui a investigação e um novo caso. Trocar a família, o modo ou o ano
        recria os dois casos; revise os textos e as montagens antes de salvar.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Família do laboratório" htmlFor={`${id}-lab-family`}>
          <Select
            id={`${id}-lab-family`}
            value={launch.family}
            onChange={(event) => {
              const nextFamily = ACTIVITY_LAB_CATALOG.find(
                (item) => item.family === event.target.value,
              )
              const nextMode = nextFamily?.modes[0]
              if (!nextFamily || !nextMode) return
              const grade = nextMode.grades.includes(launch.grade)
                ? launch.grade
                : nextMode.grades[0]
              if (grade !== undefined)
                choose({ ...launch, family: nextFamily.family, mode: nextMode.id, grade })
            }}
          >
            {ACTIVITY_LAB_CATALOG.map((item) => (
              <option key={item.family} value={item.family}>
                {item.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Modo de investigação" htmlFor={`${id}-lab-mode`}>
          <Select
            id={`${id}-lab-mode`}
            value={launch.mode}
            onChange={(event) => {
              const nextMode = family?.modes.find((item) => item.id === event.target.value)
              if (!nextMode) return
              const grade = nextMode.grades.includes(launch.grade)
                ? launch.grade
                : nextMode.grades[0]
              if (grade !== undefined) choose({ ...launch, mode: nextMode.id, grade })
            }}
          >
            {family?.modes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Ano escolar de referência"
          htmlFor={`${id}-lab-grade`}
          hint="É uma referência do desafio, separada da faixa etária da biblioteca."
        >
          <Select
            id={`${id}-lab-grade`}
            value={launch.grade}
            onChange={(event) => choose({ ...launch, grade: Number(event.target.value) })}
          >
            {mode?.grades.map((grade) => (
              <option key={grade} value={grade}>
                {grade <= 9 ? `${grade}º ano` : `${grade - 9}º ano do Ensino Médio`}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Caso inicial" htmlFor={`${id}-lab-variant`}>
          <Select
            id={`${id}-lab-variant`}
            value={launch.variant}
            onChange={(event) => choose({ ...launch, variant: event.target.value === '1' ? 1 : 0 })}
          >
            <option value={0}>Caso A, depois B</option>
            <option value={1}>Caso B, depois A</option>
          </Select>
        </Field>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Caso em edição">
        <Button
          type="button"
          variant={transfer ? 'outline' : 'default'}
          aria-pressed={!transfer}
          onClick={() => setTransfer(false)}
        >
          Investigação inicial
        </Button>
        <Button
          type="button"
          variant={transfer ? 'default' : 'outline'}
          aria-pressed={transfer}
          onClick={() => setTransfer(true)}
        >
          Novo caso
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {visibleFields.map((field) => (
          <Field
            key={`${transfer}-${field.key}`}
            label={field.label}
            htmlFor={`${id}-lab-${field.key}`}
          >
            <Textarea
              id={`${id}-lab-${field.key}`}
              rows={field.key === 'prompt' ? 4 : 2}
              maxLength={field.limit}
              value={activity[field.key] ?? ''}
              onChange={(event) => changeText(field.key, event.target.value)}
            />
          </Field>
        ))}
      </div>
      {activity.choices?.length ? (
        <div className="rounded-xl border border-border p-3 text-sm">
          <p className="mb-2 font-semibold">Respostas deste modo</p>
          <ul className="list-disc space-y-1 pl-5">
            {activity.choices.map((choice) => (
              <li key={choice}>{choice}</li>
            ))}
          </ul>
          <p className="mt-2 text-muted-foreground">
            As opções acompanham a regra matemática do modo escolhido.
          </p>
        </div>
      ) : null}
      <Field
        label={
          transfer
            ? 'Pontos de revisão do novo caso, um por linha'
            : 'Pontos de revisão da investigação, um por linha'
        }
        htmlFor={`${id}-lab-rubric`}
      >
        <LinesField
          key={`${launch.family}-${launch.mode}-${launch.grade}-${launch.variant}-${transfer}`}
          id={`${id}-lab-rubric`}
          value={transfer ? value.solution.transferRubric : value.solution.rubric}
          disabled={disabled}
          onChange={(rubric) =>
            onChange({
              ...value,
              solution: transfer
                ? { ...value.solution, transferRubric: rubric }
                : { ...value.solution, rubric },
            })
          }
        />
      </Field>
      <details
        className="rounded-xl border border-border p-4"
        open={preview}
        onToggle={(event) => setPreview(event.currentTarget.open)}
      >
        <summary className="min-h-11 cursor-pointer content-center text-sm font-semibold">
          Editar a montagem inicial deste caso
        </summary>
        <p className="my-3 text-sm text-muted-foreground">
          Use os mesmos controles da criança. A montagem será guardada junto com o manifesto.
        </p>
        {preview ? (
          <ToolFrame
            key={`${launch.family}-${launch.mode}-${launch.grade}-${selected.launch.variant}`}
            launch={selected.launch}
            state={selected.initialState}
            disabled={disabled}
            onChange={changeInitial}
          />
        ) : null}
      </details>
    </fieldset>
  )
}
