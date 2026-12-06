'use client'

import {
  ACTIVITY_AREA_SUBJECT_LABELS,
  ACTIVITY_AREA_SUBJECTS,
  ACTIVITY_AREAS,
  ACTIVITY_LEVELS,
  ACTIVITY_SECONDARY_AREAS_MAX,
  ACTIVITY_SUGGESTED_AGE_MAX,
  ACTIVITY_SUGGESTED_AGE_MIN,
  type ActivityAreaId,
} from '@sistemazero/core/activity-library'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@sistemazero/ui/card'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { type EditableDraft, type EditableRecord, newActivityRecord } from '@/lib/activity-library'
import { CheckboxList, checkboxClass } from './activity-fields'

const AGES = Array.from(
  { length: ACTIVITY_SUGGESTED_AGE_MAX - ACTIVITY_SUGGESTED_AGE_MIN + 1 },
  (_, index) => ACTIVITY_SUGGESTED_AGE_MIN + index,
)

function AreaOptions() {
  return ACTIVITY_AREA_SUBJECTS.map((subject) => (
    <optgroup key={subject} label={ACTIVITY_AREA_SUBJECT_LABELS[subject]}>
      {ACTIVITY_AREAS.filter((area) => area.subject === subject).map((area) => (
        <option key={area.id} value={area.id}>
          {area.label}
        </option>
      ))}
    </optgroup>
  ))
}

/**
 * Ficha da atividade (estudo "Jogos que a criança constrói", seção 6): nível preso à BNCC, idade
 * SUGERIDA e áreas. A criança vê só o número do nível; o guia dos adultos mostra o resto. Nada
 * aqui trava a criança: a ficha orienta a escolha.
 */
export function ActivityRecordEditor({
  record,
  onChange,
  disabled,
}: {
  record: EditableDraft['record']
  onChange: (next: EditableRecord | undefined) => void
  disabled: boolean
}) {
  const change = (edit: (next: EditableRecord) => void) => {
    if (!record) return
    const next = structuredClone(record)
    edit(next)
    onChange(next)
  }
  const secondaryOptions = ACTIVITY_AREAS.filter((area) => area.id !== record?.primaryArea).map(
    (area) => ({
      value: area.id,
      label: `${area.label} (${ACTIVITY_AREA_SUBJECT_LABELS[area.subject]})`,
    }),
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ficha</CardTitle>
        <CardDescription>
          Nível pela BNCC (0 é a Educação Infantil; 1 a 9, os anos do Fundamental), idade sugerida e
          áreas. A criança vê só o número do nível. Nenhum nível trava e a idade é sugestão.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className={checkboxClass}
            checked={record !== undefined}
            disabled={disabled}
            onChange={(event) => onChange(event.target.checked ? newActivityRecord() : undefined)}
          />
          <span>Esta atividade tem ficha</span>
        </label>
        {record ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nível inicial" htmlFor="record-level-from">
                <Select
                  id="record-level-from"
                  value={String(record.levels.from)}
                  disabled={disabled}
                  onChange={(event) =>
                    change((next) => {
                      const from = Number(event.target.value)
                      next.levels.from = from
                      if (next.levels.to < from) next.levels.to = from
                    })
                  }
                >
                  {ACTIVITY_LEVELS.map((item) => (
                    <option key={item.level} value={item.level}>
                      {item.level} · {item.bnccReference}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Nível final" htmlFor="record-level-to">
                <Select
                  id="record-level-to"
                  value={String(record.levels.to)}
                  disabled={disabled}
                  onChange={(event) =>
                    change((next) => {
                      next.levels.to = Number(event.target.value)
                    })
                  }
                >
                  {ACTIVITY_LEVELS.filter((item) => item.level >= record.levels.from).map(
                    (item) => (
                      <option key={item.level} value={item.level}>
                        {item.level} · {item.bnccReference}
                      </option>
                    ),
                  )}
                </Select>
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className={checkboxClass}
                checked={record.suggestedAges !== null}
                disabled={disabled}
                onChange={(event) =>
                  change((next) => {
                    next.suggestedAges = event.target.checked ? { from: 6, to: 8 } : null
                  })
                }
              />
              <span>Indicar idade sugerida</span>
            </label>
            {record.suggestedAges ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Idade sugerida: de" htmlFor="record-age-from">
                  <Select
                    id="record-age-from"
                    value={String(record.suggestedAges.from)}
                    disabled={disabled}
                    onChange={(event) =>
                      change((next) => {
                        if (!next.suggestedAges) return
                        const from = Number(event.target.value)
                        next.suggestedAges.from = from
                        if (next.suggestedAges.to < from) next.suggestedAges.to = from
                      })
                    }
                  >
                    {AGES.map((age) => (
                      <option key={age} value={age}>
                        {age} anos
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Idade sugerida: até" htmlFor="record-age-to">
                  <Select
                    id="record-age-to"
                    value={String(record.suggestedAges.to)}
                    disabled={disabled}
                    onChange={(event) =>
                      change((next) => {
                        if (next.suggestedAges) next.suggestedAges.to = Number(event.target.value)
                      })
                    }
                  >
                    {AGES.filter((age) => age >= (record.suggestedAges?.from ?? 0)).map((age) => (
                      <option key={age} value={age}>
                        {age} anos
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            ) : null}
            <Field label="Área principal" htmlFor="record-primary-area">
              <Select
                id="record-primary-area"
                value={record.primaryArea ?? ''}
                disabled={disabled}
                onChange={(event) =>
                  change((next) => {
                    const primary = (event.target.value || null) as ActivityAreaId | null
                    next.primaryArea = primary
                    next.secondaryAreas = next.secondaryAreas.filter((area) => area !== primary)
                  })
                }
              >
                <option value="">Escolha a área</option>
                <AreaOptions />
              </Select>
            </Field>
            <CheckboxList
              legend={`Áreas secundárias (até ${ACTIVITY_SECONDARY_AREAS_MAX}, de qualquer disciplina)`}
              options={secondaryOptions}
              selected={record.secondaryAreas}
              disabled={disabled}
              onChange={(selected) =>
                change((next) => {
                  next.secondaryAreas = (selected as ActivityAreaId[]).slice(
                    0,
                    ACTIVITY_SECONDARY_AREAS_MAX,
                  )
                })
              }
            />
          </>
        ) : null}
      </CardContent>
    </Card>
  )
}
