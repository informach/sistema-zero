'use client'

import type { ActivityInteractionDefinition } from '@sistemazero/core/activity-interactions'
import {
  ACTIVITY_PIECES_CATALOG,
  createActivityPiecesInteraction,
} from '@sistemazero/core/activity-pieces/editorial'
import { isActivityPiecesSolved } from '@sistemazero/core/activity-pieces/evaluate'
import { ActivityPiecesFields } from '@sistemazero/member-shell/components/activity-library/pieces/activity-pieces-fields'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Textarea } from '@sistemazero/ui/textarea'
import { useState } from 'react'

type PiecesDefinition = Extract<ActivityInteractionDefinition, { kind: 'pieces' }>
type Props = {
  id: string
  value: PiecesDefinition
  disabled: boolean
  onChange: (value: PiecesDefinition) => void
}

export function createDefaultActivityPiecesInteraction(): PiecesDefinition {
  return createActivityPiecesInteraction('katamino-5x3')
}

const geometryNames = {
  'malha-plano': 'Peças de quadradinhos',
  'malha-espaco': 'Peças de cubinhos',
  'livre-plano': 'Peças planas com giros',
  'livre-espaco': 'Montagem de sólidos',
}

/** Somente autoria da equipe: a referência nunca é passada ao player infantil. */
export function ActivityPiecesEditor({ id, value, disabled, onChange }: Props) {
  const [initialOpen, setInitialOpen] = useState(false)
  const [referenceOpen, setReferenceOpen] = useState(false)
  const source = ACTIVITY_PIECES_CATALOG.find((item) => item.id === value.config.challenge.id)
  const solvedInitial = isActivityPiecesSolved(value.config, value.config.initialArrangement)

  return (
    <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-4">
      <Field
        label="Desafio de peças"
        htmlFor={`${id}-pieces-challenge`}
        hint="Cada modelo conserva as peças e a regra de encaixe da fonte. A faixa da biblioteca é definida separadamente."
      >
        <Select
          id={`${id}-pieces-challenge`}
          value={value.config.challenge.id}
          onChange={(event) => {
            const next = createActivityPiecesInteraction(event.target.value)
            onChange({ ...next, hints: value.hints })
          }}
        >
          {!source ? (
            <option value={value.config.challenge.id}>
              {value.config.challenge.nome} (importado)
            </option>
          ) : null}
          {ACTIVITY_PIECES_CATALOG.map((item) => (
            <option key={item.id} value={item.id}>
              {item.nome} · {geometryNames[item.tipo]}
            </option>
          ))}
        </Select>
      </Field>
      <p className="text-sm text-muted-foreground">
        {value.config.challenge.pecas.length} peças · {value.config.challenge.conhecidoComo}.{' '}
        {value.config.challenge.objetivo}
      </p>
      {solvedInitial ? (
        <p
          role="alert"
          className="rounded-xl border border-destructive/40 p-3 text-sm text-destructive"
        >
          A montagem inicial já resolve o desafio. Abra a edição da posição inicial e espalhe as
          peças antes de gerar a prévia para publicação. Você pode guardar o rascunho enquanto
          edita.
        </p>
      ) : null}
      <Field
        label="Explicação após a conferência"
        htmlFor={`${id}-pieces-explanation`}
        hint="A estratégia fica na referência privada da atividade. A avaliação só mostra a devolutiva depois do encerramento."
      >
        <Textarea
          id={`${id}-pieces-explanation`}
          rows={4}
          maxLength={4000}
          value={value.solution.explanation}
          onChange={(event) =>
            onChange({ ...value, solution: { ...value.solution, explanation: event.target.value } })
          }
        />
      </Field>
      <details
        className="rounded-2xl border border-border p-4"
        open={initialOpen}
        onToggle={(event) => setInitialOpen(event.currentTarget.open)}
      >
        <summary className="min-h-11 cursor-pointer content-center text-sm font-semibold">
          Editar a posição inicial das peças
        </summary>
        <p className="my-3 text-sm text-muted-foreground">
          A criança começa nesta montagem. As respostas salvas continuam fixadas na revisão que ela
          abriu.
        </p>
        {initialOpen ? (
          <ActivityPiecesFields
            key={`${id}-${value.config.challenge.id}-initial`}
            id={`${id}-pieces-initial`}
            config={value.config}
            state={{ kind: 'pieces', arrangement: value.config.initialArrangement }}
            disabled={disabled}
            onChange={(state) =>
              onChange({
                ...value,
                config: { ...value.config, initialArrangement: state.arrangement },
              })
            }
          />
        ) : null}
      </details>
      <details
        className="rounded-2xl border border-border p-4"
        open={referenceOpen}
        onToggle={(event) => setReferenceOpen(event.currentTarget.open)}
      >
        <summary className="min-h-11 cursor-pointer content-center text-sm font-semibold">
          Conferir a montagem de referência da equipe
        </summary>
        <p className="my-3 text-sm text-muted-foreground">
          Esta montagem é privada. Outras montagens também podem passar se respeitarem as mesmas
          regras geométricas.
        </p>
        {referenceOpen ? (
          <ActivityPiecesFields
            key={`${id}-${value.config.challenge.id}-reference`}
            id={`${id}-pieces-reference`}
            config={value.config}
            state={{ kind: 'pieces', arrangement: value.solution.referenceArrangement }}
            disabled
            onChange={() => {}}
          />
        ) : null}
      </details>
    </fieldset>
  )
}
