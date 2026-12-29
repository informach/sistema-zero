'use client'

import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import {
  ACTIVITY_STUDIO_LEVEL_LABELS,
  changeVariantStudio,
  type EditableVariantStudio,
} from '@/lib/activity-library'
import { checkboxClass, LinesField } from './activity-fields'

/**
 * O Estúdio que a criança recebe nesta variante (Jogo de Treino): degrau da paleta, blocos sempre
 * à vista, extensões liberadas e montador por cartões. Tudo opcional: sem nada marcado, a variante
 * abre o Estúdio de sempre e o campo `studio` some do conteúdo (`changeVariantStudio`).
 */
export function VariantStudioFields({
  variantId,
  value,
  disabled,
  onChange,
}: {
  variantId: string
  value: EditableVariantStudio | undefined
  disabled?: boolean
  onChange: (next: EditableVariantStudio | undefined) => void
}) {
  const id = `variant-${variantId}-studio`
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Estúdio desta variante</p>
      <p className="text-sm text-muted-foreground">
        Deixe em branco para abrir o Estúdio completo. Aqui você escolhe o que a criança encontra
        quando o projeto de partida abre.
      </p>
      <fieldset disabled={disabled} className="grid min-w-0 gap-4 sm:grid-cols-2">
        <Field label="Paleta" htmlFor={`${id}-level`}>
          <Select
            id={`${id}-level`}
            value={value?.level ?? ''}
            onChange={(event) =>
              onChange(
                changeVariantStudio(value, {
                  level: (event.target.value || undefined) as EditableVariantStudio['level'],
                }),
              )
            }
          >
            <option value="">Paleta inteira</option>
            {Object.entries(ACTIVITY_STUDIO_LEVEL_LABELS).map(([level, label]) => (
              <option key={level} value={level}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <label className="flex items-center gap-2 self-end text-sm" htmlFor={`${id}-assembler`}>
          <input
            id={`${id}-assembler`}
            type="checkbox"
            className={checkboxClass}
            checked={value?.assembler === true}
            onChange={(event) =>
              onChange(changeVariantStudio(value, { assembler: event.target.checked }))
            }
          />
          Montador por cartões
        </label>
        <Field
          label="Blocos sempre à vista (um por linha)"
          htmlFor={`${id}-allow-blocks`}
          hint="Identificação do bloco no Estúdio. Somam-se aos blocos da paleta escolhida."
        >
          <LinesField
            id={`${id}-allow-blocks`}
            value={value?.allowBlocks ?? []}
            onChange={(allowBlocks) => onChange(changeVariantStudio(value, { allowBlocks }))}
          />
        </Field>
        <Field
          label="Extensões que a criança pode usar (uma por linha)"
          htmlFor={`${id}-allow-extensions`}
          hint="Por exemplo, jogo-de-treino. Inclua todas as extensões que o projeto de partida já usa: o Estúdio não abre um projeto com extensão fora desta lista."
        >
          <LinesField
            id={`${id}-allow-extensions`}
            value={value?.allowExtensions ?? []}
            onChange={(allowExtensions) =>
              onChange(changeVariantStudio(value, { allowExtensions }))
            }
          />
        </Field>
      </fieldset>
    </div>
  )
}
