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
import { AGE_BAND_DEFINITIONS, AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import type { AgeBandSettingsView, LearningAreaView } from '@sistemazero/core/band-authoring'
import {
  SOCIOEMOTIONAL_SKILL_DEFINITIONS,
  SOCIOEMOTIONAL_SKILLS,
  type SocioemotionalSkill,
} from '@sistemazero/core/socioemotional'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@sistemazero/ui/card'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { useEffect, useState } from 'react'
import { PedagogicalClassificationsEditor } from '@/components/admin/pedagogical-classifications-editor'
import { type EditableDraft, type EditableRecord, newActivityRecord } from '@/lib/activity-library'
import { apiGet } from '@/lib/api'
import { cn } from '@/lib/cn'
import { CheckboxList, checkboxClass } from './activity-fields'

const AGES = Array.from(
  { length: ACTIVITY_SUGGESTED_AGE_MAX - ACTIVITY_SUGGESTED_AGE_MIN + 1 },
  (_, index) => ACTIVITY_SUGGESTED_AGE_MIN + index,
)

/** As faixas das crianças (a atividade da biblioteca é do Kids: a Realizador fica de fora). */
const ACTIVITY_BANDS = AGE_BANDS.filter((band) => band !== 'realizador')

/**
 * As faixas e as áreas das trilhas como a autoria editou. Sem a leitura, o seletor de área some (a
 * área já gravada continua: nada é apagado por falta de leitura) e as faixas usam os nomes do core.
 */
function useBandAuthoring(): {
  areas: LearningAreaView[] | null
  bandName: (band: AgeBand) => string
} {
  const [catalog, setCatalog] = useState<{
    areas: LearningAreaView[]
    bands: AgeBandSettingsView[]
  } | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    apiGet<{ areas: LearningAreaView[]; bands: AgeBandSettingsView[] }>('/api/members/faixas', {
      signal: controller.signal,
    })
      .then((data) =>
        setCatalog({
          areas: data.areas.filter((area) => area.audience !== 'parents'),
          bands: data.bands ?? [],
        }),
      )
      .catch(() => {
        if (!controller.signal.aborted) setCatalog(null)
      })
    return () => controller.abort()
  }, [])
  return {
    areas: catalog?.areas ?? null,
    bandName: (band) =>
      catalog?.bands.find((item) => item.band === band)?.displayName ??
      AGE_BAND_DEFINITIONS[band].defaultName,
  }
}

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
 * Ficha da atividade: referência curricular, idade sugerida, faixa e dificuldade são dimensões
 * independentes. A classificação editorial orienta a escolha; não concede acesso nem mede o aluno.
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
  const { areas: trackAreas, bandName } = useBandAuthoring()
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
          Referência curricular (0 é a Educação Infantil; 1 a 9, os anos do Fundamental; 10 a 12, os
          anos do Ensino Médio), idade sugerida e áreas. A dificuldade é revisada separadamente
          dentro de cada faixa.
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
              <Field label="Referência curricular inicial" htmlFor="record-level-from">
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
              <Field label="Referência curricular final" htmlFor="record-level-to">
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
            {/* Trilhas por faixa (U4, T5): a faixa, a área da trilha e as competências. */}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Faixa" htmlFor="record-band">
                <Select
                  id="record-band"
                  value={record.ageBand ?? ''}
                  disabled={disabled}
                  onChange={(event) =>
                    change((next) => {
                      const band = event.target.value as AgeBand | ''
                      if (band) next.ageBand = band
                      else delete next.ageBand
                    })
                  }
                >
                  <option value="">Sem faixa (entra em trilha quando ganhar uma)</option>
                  {ACTIVITY_BANDS.map((band) => (
                    <option key={band} value={band}>
                      {`${bandName(band)} · ${AGE_BAND_DEFINITIONS[band].ageLabel}`}
                    </option>
                  ))}
                </Select>
              </Field>
              {trackAreas ? (
                <Field label="Área da trilha" htmlFor="record-track-area">
                  <Select
                    id="record-track-area"
                    value={record.learningArea ?? ''}
                    disabled={disabled}
                    onChange={(event) =>
                      change((next) => {
                        if (event.target.value) next.learningArea = event.target.value
                        else delete next.learningArea
                      })
                    }
                  >
                    <option value="">Sem área</option>
                    {trackAreas
                      .filter((area) => !area.archived || area.slug === record.learningArea)
                      .map((area) => (
                        <option key={area.slug} value={area.slug}>
                          {area.name}
                        </option>
                      ))}
                  </Select>
                </Field>
              ) : null}
            </div>
            <PedagogicalClassificationsEditor
              value={record.pedagogicalClassifications}
              allowedBands={ACTIVITY_BANDS}
              disabled={disabled}
              onChange={(classifications) =>
                change((next) => {
                  next.pedagogicalClassifications = classifications.map((entry) => ({
                    ...entry,
                    difficulty: { ...entry.difficulty },
                    prerequisites: [...entry.prerequisites],
                    supports: [...entry.supports],
                  }))
                })
              }
            />
            <fieldset className="grid gap-2">
              <legend className="mb-1 font-medium text-sm">Competências socioemocionais</legend>
              <div className="flex flex-wrap gap-2">
                {SOCIOEMOTIONAL_SKILLS.map((skill) => {
                  const on = record.socioSkills?.includes(skill) ?? false
                  return (
                    <button
                      key={skill}
                      type="button"
                      aria-pressed={on}
                      disabled={disabled}
                      onClick={() =>
                        change((next) => {
                          const current: SocioemotionalSkill[] = [...(next.socioSkills ?? [])]
                          const updated = on
                            ? current.filter((item) => item !== skill)
                            : [...current, skill]
                          if (updated.length) next.socioSkills = updated
                          else delete next.socioSkills
                        })
                      }
                      className={cn(
                        'rounded-full border px-3 py-1 font-semibold text-sm',
                        on
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border bg-card text-foreground',
                      )}
                    >
                      {SOCIOEMOTIONAL_SKILL_DEFINITIONS[skill].label}
                    </button>
                  )
                })}
              </div>
              <p className="text-muted-foreground text-xs">
                Marque só o que a atividade pede de verdade. Aparecem como prática, nunca como nota.
              </p>
            </fieldset>
          </>
        ) : null}
      </CardContent>
    </Card>
  )
}
