'use client'

import { AGE_BAND_DEFINITIONS, AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import {
  LEARNING_DIFFICULTIES,
  LEARNING_DIFFICULTY_LABELS,
  type LearningDifficulty,
  learningDifficultyLabel,
  type PedagogicalClassification,
  PedagogicalClassificationSchema,
} from '@sistemazero/core/learning-difficulty'
import type { GuidePlanning } from '@sistemazero/core/pedagogical-planning'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { PedagogicalPlanningEditor } from '@sistemazero/ui/pedagogical-planning'
import { Select } from '@sistemazero/ui/select'
import { Textarea } from '@sistemazero/ui/textarea'
import { useId, useState } from 'react'

type ClassificationForm = {
  ageBand: AgeBand | ''
  topic: string
  from: LearningDifficulty | ''
  to: LearningDifficulty | ''
  status: PedagogicalClassification['status']
  objective: string
  rationale: string
  prerequisites: string
  supports: string
  guidePlanning?: GuidePlanning
}

const lines = (value: string) =>
  value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

function formOf(value?: PedagogicalClassification): ClassificationForm {
  return {
    ageBand: value?.ageBand ?? '',
    topic: value?.topic ?? '',
    from: value?.difficulty.from ?? '',
    to: value?.difficulty.to ?? '',
    status: value?.status ?? 'proposed',
    objective: value?.objective ?? '',
    rationale: value?.rationale ?? '',
    prerequisites: value?.prerequisites.join('\n') ?? '',
    supports: value?.supports.join('\n') ?? '',
    ...(value?.guidePlanning ? { guidePlanning: value.guidePlanning } : {}),
  }
}

/** A classificação é uma revisão do recurso; nunca uma nota ou uma autorização do estudante. */
export function PedagogicalClassificationsEditor({
  value = [],
  onChange,
  disabled,
  allowRange = false,
  allowedBands = AGE_BANDS,
}: {
  value?: readonly PedagogicalClassification[]
  onChange: (next: PedagogicalClassification[]) => void
  disabled: boolean
  allowRange?: boolean
  allowedBands?: readonly AgeBand[]
}) {
  const id = useId()
  const [editing, setEditing] = useState<{
    index: number
    form: ClassificationForm
    range: boolean
  } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const set = (patch: Partial<ClassificationForm>) => {
    setError(null)
    setEditing((current) => (current ? { ...current, form: { ...current.form, ...patch } } : null))
  }
  const open = (index: number) => {
    setError(null)
    const previous = value[index]
    setEditing({
      index,
      form: formOf(previous),
      range:
        allowRange ||
        (previous !== undefined && previous.difficulty.from !== previous.difficulty.to),
    })
  }

  function apply() {
    if (!editing || disabled) return
    const form = editing.form
    const parsed = PedagogicalClassificationSchema.safeParse({
      ageBand: form.ageBand,
      topic: form.topic,
      difficulty: { from: form.from, to: editing.range ? form.to : form.from },
      status: form.status,
      objective: form.objective,
      rationale: form.rationale,
      prerequisites: lines(form.prerequisites),
      supports: lines(form.supports),
      rubricVersion: 1,
      ...(form.guidePlanning ? { guidePlanning: form.guidePlanning } : {}),
    })
    if (!parsed.success) {
      setError(
        parsed.error.issues.find((issue) => issue.code === 'custom')?.message ??
          'Escolha a faixa e a dificuldade, escreva o tema e complete o objetivo e a justificativa com pelo menos 10 caracteres. Confira também os limites dos campos e a ordem do intervalo.',
      )
      return
    }
    if (parsed.data.guidePlanning && parsed.data.guidePlanning.ageBand !== parsed.data.ageBand) {
      setError('Reveja os vínculos do guia para a faixa escolhida.')
      return
    }
    const classification = parsed.data
    if (
      value.some(
        (item, index) =>
          index !== editing.index &&
          item.ageBand === classification.ageBand &&
          item.topic.trim().toLocaleLowerCase('pt-BR') ===
            classification.topic.toLocaleLowerCase('pt-BR'),
      )
    ) {
      setError('Esse tema já tem classificação nesta faixa. Edite a classificação existente.')
      return
    }
    const next = [...value]
    if (editing.index < 0) next.push(classification)
    else next[editing.index] = classification
    onChange(next)
    setEditing(null)
    setError(null)
  }

  return (
    <section className="grid gap-4" aria-labelledby={`${id}-title`}>
      <div className="grid gap-2">
        <h3 id={`${id}-title`} className="font-semibold">
          Dificuldade dentro da faixa
        </h3>
        <p className="text-sm text-muted-foreground">
          Básico, intermediário e avançado descrevem o desafio neste tema e nesta faixa. Idade, ano
          escolar, tempo de atividade e quantidade de ajuda são informações separadas. Os apoios
          continuam disponíveis em qualquer dificuldade.
        </p>
      </div>
      {value.length === 0 ? (
        <p role="status" className="rounded-xl border border-border p-3 text-sm">
          A revisar: este conteúdo ainda não tem classificação de dificuldade por faixa.
        </p>
      ) : (
        <ul className="grid gap-3">
          {value.map((item, index) => (
            <li
              key={`${item.ageBand}:${item.topic}`}
              className="grid gap-2 rounded-xl border border-border p-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <strong>{item.topic}</strong>
                <Badge variant="outline">{AGE_BAND_DEFINITIONS[item.ageBand].defaultName}</Badge>
                <Badge variant="outline">{learningDifficultyLabel(item.difficulty)}</Badge>
                <Badge variant="outline">
                  {item.status === 'reviewed' ? 'Revisada editorialmente' : 'Proposta · a revisar'}
                </Badge>
              </div>
              <p className="text-sm">{item.objective}</p>
              <p className="text-sm text-muted-foreground">
                {item.guidePlanning?.status === 'reviewed'
                  ? `Planejamento pelo guia revisado · edição ${item.guidePlanning.guideEdition}`
                  : 'Planejamento pelo guia · a revisar'}
              </p>
              <p className="text-sm text-muted-foreground">{item.rationale}</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={disabled || editing !== null}
                  onClick={() => open(index)}
                >
                  Editar classificação
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={disabled || editing !== null}
                  onClick={() => onChange(value.filter((_, position) => position !== index))}
                >
                  Remover classificação
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing ? (
        <div className="grid gap-4 rounded-xl border border-border p-4">
          <h4 className="font-semibold">
            {editing.index < 0 ? 'Nova classificação' : 'Editar classificação'}
          </h4>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Faixa de referência" htmlFor={`${id}-band`}>
              <Select
                id={`${id}-band`}
                disabled={disabled}
                value={editing.form.ageBand}
                onChange={(event) => set({ ageBand: event.target.value as AgeBand | '' })}
              >
                <option value="">Escolha a faixa</option>
                {allowedBands.map((band) => (
                  <option key={band} value={band}>
                    {AGE_BAND_DEFINITIONS[band].defaultName} · {AGE_BAND_DEFINITIONS[band].ageLabel}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Tema desta classificação" htmlFor={`${id}-topic`}>
              <Input
                id={`${id}-topic`}
                disabled={disabled}
                maxLength={120}
                value={editing.form.topic}
                onChange={(event) => set({ topic: event.target.value })}
              />
            </Field>
            <Field
              label={editing.range ? 'Dificuldade de entrada' : 'Dificuldade'}
              htmlFor={`${id}-from`}
            >
              <Select
                id={`${id}-from`}
                disabled={disabled}
                value={editing.form.from}
                onChange={(event) => set({ from: event.target.value as LearningDifficulty | '' })}
              >
                <option value="">Escolha a dificuldade</option>
                {LEARNING_DIFFICULTIES.map((difficulty) => (
                  <option key={difficulty} value={difficulty}>
                    {LEARNING_DIFFICULTY_LABELS[difficulty]}
                  </option>
                ))}
              </Select>
            </Field>
            {editing.range ? (
              <Field label="Dificuldade alcançada no percurso principal" htmlFor={`${id}-to`}>
                <Select
                  id={`${id}-to`}
                  disabled={disabled}
                  value={editing.form.to}
                  onChange={(event) => set({ to: event.target.value as LearningDifficulty | '' })}
                >
                  <option value="">Escolha a dificuldade</option>
                  {LEARNING_DIFFICULTIES.map((difficulty) => (
                    <option key={difficulty} value={difficulty}>
                      {LEARNING_DIFFICULTY_LABELS[difficulty]}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : null}
          </div>
          {allowRange ? (
            <p className="text-sm text-muted-foreground">
              Considere o percurso principal. Um desafio opcional avançado não transforma todo o
              curso em avançado.
            </p>
          ) : null}
          <Field label="Objetivo de aprendizagem" htmlFor={`${id}-objective`}>
            <Textarea
              id={`${id}-objective`}
              disabled={disabled}
              rows={3}
              maxLength={1000}
              value={editing.form.objective}
              onChange={(event) => set({ objective: event.target.value })}
            />
          </Field>
          <Field
            label="Conhecimentos necessários (um por linha)"
            htmlFor={`${id}-prerequisites`}
            hint="Até 12 itens, com até 300 caracteres cada. Deixe em branco se não houver pré-requisito específico."
          >
            <Textarea
              id={`${id}-prerequisites`}
              disabled={disabled}
              rows={3}
              value={editing.form.prerequisites}
              onChange={(event) => set({ prerequisites: event.target.value })}
            />
          </Field>
          <Field
            label="Apoios disponíveis (um por linha)"
            htmlFor={`${id}-supports`}
            hint="Até 12 itens, com até 300 caracteres cada. Registre os apoios que o conteúdo realmente oferece."
          >
            <Textarea
              id={`${id}-supports`}
              disabled={disabled}
              rows={3}
              value={editing.form.supports}
              onChange={(event) => set({ supports: event.target.value })}
            />
          </Field>
          <Field
            label="Por que esta dificuldade nesta faixa?"
            htmlFor={`${id}-rationale`}
            hint="Descreva as relações, decisões, variações ou restrições que a tarefa exige."
          >
            <Textarea
              id={`${id}-rationale`}
              disabled={disabled}
              rows={3}
              maxLength={2000}
              value={editing.form.rationale}
              onChange={(event) => set({ rationale: event.target.value })}
            />
          </Field>
          <Field label="Estado da revisão" htmlFor={`${id}-status`}>
            <Select
              id={`${id}-status`}
              disabled={disabled}
              value={editing.form.status}
              onChange={(event) =>
                set({ status: event.target.value as PedagogicalClassification['status'] })
              }
            >
              <option value="proposed">Proposta · a revisar</option>
              <option value="reviewed">Revisada editorialmente</option>
            </Select>
          </Field>
          {editing.form.ageBand ? (
            <PedagogicalPlanningEditor
              band={editing.form.ageBand}
              value={editing.form.guidePlanning}
              disabled={disabled}
              onChange={(guidePlanning) => set({ guidePlanning })}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              Escolha a faixa para planejar com o guia.
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            A revisão editorial confirma a classificação do conteúdo. Ela não declara validação com
            estudantes nem domínio de quem fez a atividade.
          </p>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button type="button" disabled={disabled} onClick={apply}>
              {editing.index < 0 ? 'Acrescentar ao formulário' : 'Aplicar ao formulário'}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={disabled}
              onClick={() => {
                setEditing(null)
                setError(null)
              }}
            >
              Cancelar edição
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">Depois, salve as alterações do conteúdo.</p>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          className="w-fit"
          disabled={disabled || value.length >= 35}
          onClick={() => open(-1)}
        >
          Acrescentar classificação
        </Button>
      )}
    </section>
  )
}
