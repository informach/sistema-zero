'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  draftGuidePlanning,
  type GuidePlanning,
  type GuideReferenceCatalog,
  GuideReferenceCatalogSchema,
  PEDAGOGICAL_TASK_DEMAND_LABELS,
  PEDAGOGICAL_TASK_DEMANDS,
} from '@sistemazero/core/pedagogical-planning'
import { useEffect, useId, useState } from 'react'
import { Button } from './button'
import { Input } from './input'
import { Select } from './select'
import { Textarea } from './textarea'

/** A human author plans the task. These fields never evaluate or change a learner. */
export function PedagogicalPlanningEditor({
  band,
  value,
  onChange,
  disabled = false,
  appearance = 'console',
  endpoint = '/api/pedagogical-guide',
}: {
  band: AgeBand
  value?: GuidePlanning
  onChange(value: GuidePlanning): void
  disabled?: boolean
  appearance?: 'console' | 'school'
  endpoint?: string
}) {
  const id = useId()
  const school = appearance === 'school'
  const [filters, setFilters] = useState({ band, query: '', section: '' })
  const query = filters.band === band ? filters.query : ''
  const section = filters.band === band ? filters.section : ''
  const setQuery = (next: string) => setFilters({ band, query: next, section })
  const setSection = (next: string) => setFilters({ band, query, section: next })
  const [attempt, setAttempt] = useState(0)
  const [load, setLoad] = useState<
    { state: 'loading' } | { state: 'error' } | { state: 'ready'; data: GuideReferenceCatalog }
  >({ state: 'loading' })
  const selected = value?.objectiveRefs.join(',') ?? ''
  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt explicitly retries a failed read.
  useEffect(() => {
    const controller = new AbortController()
    setLoad({ state: 'loading' })
    const timer = setTimeout(() => {
      const params = new URLSearchParams({ band, q: query, selected })
      if (section) params.set('section', section)
      void fetch(`${endpoint}?${params}`, {
        signal: controller.signal,
        credentials: 'same-origin',
        cache: 'no-store',
      })
        .then(async (response) => {
          if (!response.ok) throw new Error('Guia indisponível')
          const result = GuideReferenceCatalogSchema.parse(await response.json())
          if (result.ageBand !== band) throw new Error('Faixa divergente')
          if (!controller.signal.aborted) setLoad({ state: 'ready', data: result })
        })
        .catch(() => {
          if (!controller.signal.aborted) setLoad({ state: 'error' })
        })
    }, 250)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [band, query, section, selected, endpoint, attempt])
  const catalog = load.state === 'ready' && load.data.ageBand === band ? load.data : null
  const controlClass = school ? 'escola-input' : undefined
  const fieldClass = school ? 'escola-field' : 'grid gap-1.5'
  const buttonClass = school ? 'escola-btn2' : undefined
  const mismatch = Boolean(
    value &&
      catalog &&
      (value.ageBand !== band ||
        value.guideEdition !== catalog.guideEdition ||
        value.sourceSha256 !== catalog.sourceSha256),
  )
  const update = (patch: Partial<GuidePlanning>) => {
    if (value && !disabled) onChange({ ...value, ...patch, status: 'draft' })
  }
  return (
    <section className="grid gap-4" aria-labelledby={`${id}-title`}>
      <h4 id={`${id}-title`} className="font-semibold">
        Planejamento pelo guia de perfis
      </h4>
      <p className="text-sm text-muted-foreground">
        Escolha uma referência e escreva o objetivo da tarefa com suas palavras. Separe compreensão,
        leitura, comunicação e operação do aparelho. A revisão deste planejamento não é uma
        avaliação do aluno.
      </p>
      {load.state === 'error' ? (
        <div role="alert">
          <p>Não foi possível consultar o guia agora. Seu planejamento continua no formulário.</p>
          <Button
            type="button"
            variant="outline"
            className={buttonClass}
            onClick={() => setAttempt((n) => n + 1)}
          >
            Tentar consultar o guia novamente
          </Button>
        </div>
      ) : null}
      {!value ? (
        <>
          <p className="text-sm text-muted-foreground">
            A revisar: este conteúdo ainda não tem planejamento vinculado ao guia.
          </p>
          <Button
            type="button"
            variant="outline"
            className={buttonClass}
            disabled={disabled || !catalog}
            onClick={() => {
              if (catalog) onChange(draftGuidePlanning(catalog))
            }}
          >
            Planejar com o guia
          </Button>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Edição {value.guideEdition} ·{' '}
            {value.status === 'reviewed'
              ? 'Planejamento revisado editorialmente'
              : 'Planejamento em preparação'}
          </p>
          {mismatch ? (
            <div role="alert" className="grid gap-2">
              <p>
                A faixa ou a edição mudou. Reveja os vínculos antes de confirmar este planejamento.
              </p>
              <Button
                type="button"
                variant="outline"
                className={buttonClass}
                disabled={disabled || !catalog}
                onClick={() => {
                  if (catalog)
                    onChange({
                      ...value,
                      ...draftGuidePlanning(catalog),
                      demands: value.demands,
                      objective: value.objective,
                      supports: value.supports,
                      teachFirst: value.teachFirst,
                      observableAction: value.observableAction,
                      deepenChallenge: value.deepenChallenge,
                    })
                }}
              >
                Rever vínculos nesta faixa e edição
              </Button>
            </div>
          ) : null}
          <div className={fieldClass}>
            <label htmlFor={`${id}-search`}>Buscar referências do guia</label>
            <Input
              id={`${id}-search`}
              className={controlClass}
              value={query}
              maxLength={200}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className={fieldClass}>
            <label htmlFor={`${id}-section`}>Área de consulta</label>
            <Select
              id={`${id}-section`}
              className={controlClass}
              value={section}
              onChange={(event) => setSection(event.target.value)}
            >
              <option value="">Todas as áreas do perfil</option>
              {catalog?.sections.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </Select>
          </div>
          {catalog ? (
            <>
              <p className="text-xs text-muted-foreground">
                {catalog.total} referências encontradas; até 20 exibidas. Refine a busca para
                localizar outra referência. Escolha até quatro.
              </p>
              <ul className="grid max-h-72 gap-2 overflow-y-auto">
                {catalog.items.map((item) => (
                  <li key={item.id}>
                    <label className="flex items-start gap-2 rounded-lg border border-border p-3 text-sm">
                      <input
                        type="checkbox"
                        disabled={
                          disabled ||
                          mismatch ||
                          (!value.objectiveRefs.includes(item.id) &&
                            value.objectiveRefs.length >= 4)
                        }
                        checked={value.objectiveRefs.includes(item.id)}
                        onChange={(event) =>
                          update({
                            objectiveRefs: event.target.checked
                              ? [...value.objectiveRefs, item.id]
                              : value.objectiveRefs.filter((ref) => ref !== item.id),
                          })
                        }
                      />
                      <span>
                        <strong className="block">{item.sectionTitle}</strong>
                        {item.text}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
              {value.objectiveRefs.length ? (
                <ul className="grid gap-2 text-sm" aria-label="Referências escolhidas">
                  {value.objectiveRefs.map((ref) => (
                    <li key={ref} className="rounded-lg border border-border p-3">
                      {catalog.selected.find((item) => item.id === ref)?.text ??
                        `Referência ${ref}: confira a faixa e a edição.`}
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className={buttonClass}
                        disabled={disabled}
                        onClick={() =>
                          update({
                            objectiveRefs: value.objectiveRefs.filter((item) => item !== ref),
                          })
                        }
                      >
                        Retirar referência
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </>
          ) : load.state === 'loading' ? (
            <p role="status" className="text-sm text-muted-foreground">
              Consultando as referências do guia…
            </p>
          ) : null}
          <p className="text-sm text-muted-foreground">
            Descreva o que a tarefa exige, inclusive quando uma demanda não existe ou pode ser
            compartilhada com outra pessoa.
          </p>
          {PEDAGOGICAL_TASK_DEMANDS.map((key) => (
            <div key={key} className={fieldClass}>
              <label htmlFor={`${id}-${key}`}>{PEDAGOGICAL_TASK_DEMAND_LABELS[key]}</label>
              <Textarea
                id={`${id}-${key}`}
                className={controlClass}
                rows={2}
                maxLength={2000}
                disabled={disabled}
                value={value.demands[key]}
                onChange={(event) =>
                  update({ demands: { ...value.demands, [key]: event.target.value } })
                }
              />
            </div>
          ))}
          {(
            [
              ['objective', 'Objetivo desta tarefa, com suas palavras'],
              ['supports', 'Apoios previstos, inclusive os de acessibilidade'],
              ['teachFirst', 'O que ensinar ou retomar antes de cobrar'],
              ['observableAction', 'Ação observável que mostrará a aprendizagem nesta tarefa'],
              ['deepenChallenge', 'Como aprofundar o desafio ou propor outra situação'],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className={fieldClass}>
              <label htmlFor={`${id}-${key}`}>{label}</label>
              <Textarea
                id={`${id}-${key}`}
                className={controlClass}
                rows={3}
                maxLength={2000}
                disabled={disabled}
                value={value[key]}
                onChange={(event) => update({ [key]: event.target.value })}
              />
            </div>
          ))}
          <div className={fieldClass}>
            <label htmlFor={`${id}-review`}>Revisão do planejamento</label>
            <Select
              id={`${id}-review`}
              className={controlClass}
              disabled={disabled || mismatch || !catalog}
              value={value.status}
              onChange={(event) =>
                onChange({
                  ...value,
                  status: event.target.value === 'reviewed' ? 'reviewed' : 'draft',
                })
              }
            >
              <option value="draft">Em preparação · a revisar</option>
              <option value="reviewed">Referências e demandas revisadas</option>
            </Select>
          </div>
        </>
      )}
    </section>
  )
}
