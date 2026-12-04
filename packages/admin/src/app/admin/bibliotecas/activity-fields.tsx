'use client'

import type {
  ActivityMaterialAudience,
  ActivityMaterialRecord,
  ActivityPublicationIssue,
} from '@sistemazero/core/activity-library'
import { Select } from '@sistemazero/ui/select'
import { Textarea } from '@sistemazero/ui/textarea'
import { useId, useState } from 'react'
import {
  formatIssuePath,
  ISSUE_CODE_LABELS,
  linesToList,
  listToLines,
  TOOL_LABELS,
} from '@/lib/activity-library'

/** Peças pequenas do editor de bibliotecas: listas por linha, materiais e o recado de recusa. */

type MaterialKind = 'learner_document' | 'asset' | 'home_guide' | 'professional_guide'
type MaterialRef<K extends MaterialKind> = { kind: K; materialId: string; sha256: string }
export type ProjectRef = {
  kind: 'project'
  materialId: string
  sha256: string
  tool: keyof typeof TOOL_LABELS
  formatVersion: string
}

export const checkboxClass = 'size-4 rounded border-input accent-primary'

/** Uma linha por item. Guarda o texto digitado (a linha em branco não some no meio da digitação). */
export function LinesField({
  id,
  value,
  onChange,
  disabled,
  rows = 3,
}: {
  id: string
  value: readonly string[]
  onChange: (next: string[]) => void
  disabled?: boolean
  rows?: number
}) {
  const [text, setText] = useState(() => listToLines(value))
  return (
    <Textarea
      id={id}
      rows={rows}
      value={text}
      disabled={disabled}
      onChange={(event) => {
        setText(event.target.value)
        onChange(linesToList(event.target.value))
      }}
    />
  )
}

function materialLabel(material: ActivityMaterialRecord): string {
  return `${material.title} (${material.mime})`
}

/** Materiais confirmados e do público certo; o que já estava escolhido e sumiu aparece como tal. */
function MaterialOptions({
  materials,
  audience,
  selectedId,
}: {
  materials: readonly ActivityMaterialRecord[]
  audience: ActivityMaterialAudience
  selectedId: string | null
}) {
  const options = materials.filter(
    (material) => material.state === 'confirmed' && material.audience === audience,
  )
  const missing = selectedId !== null && !options.some((material) => material.id === selectedId)
  return (
    <>
      <option value="">Nenhum</option>
      {missing ? (
        <option value={selectedId}>
          Material selecionado fora das opções carregadas ({selectedId})
        </option>
      ) : null}
      {options.map((material) => (
        <option key={material.id} value={material.id}>
          {materialLabel(material)}
        </option>
      ))}
    </>
  )
}

export function MaterialRefSelect<K extends MaterialKind>({
  id,
  kind,
  audience,
  value,
  materials,
  onChange,
  disabled,
}: {
  id: string
  kind: K
  audience: ActivityMaterialAudience
  value: MaterialRef<K> | null
  materials: readonly ActivityMaterialRecord[]
  onChange: (next: MaterialRef<K> | null) => void
  disabled?: boolean
}) {
  return (
    <Select
      id={id}
      value={value?.materialId ?? ''}
      disabled={disabled}
      onChange={(event) => {
        const material = materials.find((item) => item.id === event.target.value)
        onChange(material ? { kind, materialId: material.id, sha256: material.sha256 } : null)
      }}
    >
      <MaterialOptions
        materials={materials}
        audience={audience}
        selectedId={value?.materialId ?? null}
      />
    </Select>
  )
}

/** Projeto: o arquivo enviado, a ferramenta que o abre e a versão do formato. */
export function ProjectRefField({
  label,
  audience,
  value,
  materials,
  onChange,
  disabled,
}: {
  label: string
  audience: ActivityMaterialAudience
  value: ProjectRef | null
  materials: readonly ActivityMaterialRecord[]
  onChange: (next: ProjectRef | null) => void
  disabled?: boolean
}) {
  const id = useId()
  return (
    <fieldset className="min-w-0 grid gap-2 rounded-xl border border-border p-3 sm:grid-cols-3">
      <legend className="px-1 text-sm font-medium">{label}</legend>
      <label className="flex min-w-0 flex-col gap-1 text-sm" htmlFor={`${id}-material`}>
        Arquivo
        <Select
          id={`${id}-material`}
          value={value?.materialId ?? ''}
          disabled={disabled}
          onChange={(event) => {
            const material = materials.find((item) => item.id === event.target.value)
            onChange(
              material
                ? {
                    kind: 'project',
                    materialId: material.id,
                    sha256: material.sha256,
                    tool: value?.tool ?? 'studio',
                    formatVersion: value?.formatVersion ?? '1',
                  }
                : null,
            )
          }}
        >
          <MaterialOptions
            materials={materials}
            audience={audience}
            selectedId={value?.materialId ?? null}
          />
        </Select>
      </label>
      <label className="flex min-w-0 flex-col gap-1 text-sm" htmlFor={`${id}-tool`}>
        Ferramenta
        <Select
          id={`${id}-tool`}
          value={value?.tool ?? 'studio'}
          disabled={disabled || value === null}
          onChange={(event) =>
            value && onChange({ ...value, tool: event.target.value as ProjectRef['tool'] })
          }
        >
          {Object.entries(TOOL_LABELS).map(([tool, toolLabel]) => (
            <option key={tool} value={tool}>
              {toolLabel}
            </option>
          ))}
        </Select>
      </label>
      <label className="flex min-w-0 flex-col gap-1 text-sm" htmlFor={`${id}-format`}>
        Versão do formato
        <input
          id={`${id}-format`}
          className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
          value={value?.formatVersion ?? ''}
          disabled={disabled || value === null}
          onChange={(event) => value && onChange({ ...value, formatVersion: event.target.value })}
        />
      </label>
    </fieldset>
  )
}

/** Caixas de marcar sobre uma lista de opções. */
export function CheckboxList({
  legend,
  options,
  selected,
  onChange,
  disabled,
  empty,
}: {
  legend: string
  options: readonly { value: string; label: string }[]
  selected: readonly string[]
  onChange: (next: string[]) => void
  disabled?: boolean
  empty?: string
}) {
  return (
    <fieldset className="min-w-0 flex flex-col gap-1.5">
      <legend className="mb-1 text-sm font-medium">{legend}</legend>
      {options.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty ?? 'Nada para escolher ainda.'}</p>
      ) : (
        options.map((option) => (
          <label key={option.value} className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className={`${checkboxClass} mt-0.5`}
              checked={selected.includes(option.value)}
              disabled={disabled}
              onChange={(event) =>
                onChange(
                  event.target.checked
                    ? [...selected, option.value]
                    : selected.filter((value) => value !== option.value),
                )
              }
            />
            <span>{option.label}</span>
          </label>
        ))
      )}
    </fieldset>
  )
}

/** A recusa com as faltas apontadas: o código vira frase e o caminho vira "variante 1 › etapa 2". */
export function IssueList({ issues }: { issues: readonly ActivityPublicationIssue[] }) {
  if (issues.length === 0) return null
  return (
    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
      {issues.map((issue, index) => {
        const where = formatIssuePath(issue.path)
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: as faltas não têm id e a lista é fixa.
          <li key={index}>
            <b>{ISSUE_CODE_LABELS[issue.code] ?? issue.message}</b>
            {where ? <span className="text-muted-foreground"> · {where}</span> : null}
            {ISSUE_CODE_LABELS[issue.code] && issue.message ? (
              <span className="block text-muted-foreground">{issue.message}</span>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}

export function ErrorNote({
  message,
  issues = [],
}: {
  message: string | null
  issues?: readonly ActivityPublicationIssue[]
}) {
  if (!message) return null
  return (
    <div role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
      <p>{message}</p>
      <IssueList issues={issues} />
    </div>
  )
}
