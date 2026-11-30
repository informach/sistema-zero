'use client'

import {
  type StudioHostingBenefits,
  StudioHostingBenefitsSchema,
} from '@sistemazero/core/multiplayer'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'

const choices = [
  { value: 'none', label: 'Não inclui hospedagem', singlePlayer: false, multiplayer: false },
  {
    value: 'individual',
    label: 'Apenas jogos individuais',
    singlePlayer: true,
    multiplayer: false,
  },
  {
    value: 'multiplayer',
    label: 'Apenas jogos multiplayer',
    singlePlayer: false,
    multiplayer: true,
  },
  {
    value: 'both',
    label: 'Jogos individuais e multiplayer',
    singlePlayer: true,
    multiplayer: true,
  },
] as const

/** Undefined is inheritance/absence. An explicit pair of false values must survive editing. */
export function StudioHostingField({
  id,
  value,
  onChange,
  offer = false,
}: {
  id: string
  value: StudioHostingBenefits | undefined
  onChange: (value: StudioHostingBenefits | undefined) => void
  offer?: boolean
}) {
  const parsed = StudioHostingBenefitsSchema.safeParse(value)
  const selected =
    value === undefined
      ? 'inherit'
      : parsed.success
        ? choices.find(
            (choice) =>
              choice.singlePlayer === parsed.data.singlePlayer &&
              choice.multiplayer === parsed.data.multiplayer,
          )?.value
        : 'unknown'
  return (
    <Field label="Hospedagem dos jogos do Estúdio" htmlFor={id}>
      <div className="flex flex-col gap-2">
        <Select
          className="min-h-11"
          id={id}
          value={selected}
          aria-describedby={`${id}-help`}
          onChange={(event) => {
            if (event.target.value === 'inherit') {
              onChange(undefined)
              return
            }
            const choice = choices.find((option) => option.value === event.target.value)
            if (choice)
              onChange({
                version: 1,
                singlePlayer: choice.singlePlayer,
                multiplayer: choice.multiplayer,
              })
          }}
        >
          <option value="inherit">
            {offer ? 'Usar o benefício do produto' : 'Não definir no produto'}
          </option>
          {selected === 'unknown' ? (
            <option value="unknown" disabled>
              Configuração não reconhecida
            </option>
          ) : null}
          {choices.map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.label}
            </option>
          ))}
        </Select>
        <p id={`${id}-help`} className="text-muted-foreground text-sm">
          {offer
            ? 'Esta escolha vale para a oferta e substitui o benefício do produto principal.'
            : 'A oferta pode substituir este benefício.'}{' '}
          Alterações valem para compras novas. As compras anteriores mantêm os benefícios
          adquiridos.
        </p>
      </div>
    </Field>
  )
}
