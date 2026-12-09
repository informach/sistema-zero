'use client'

import { AGE_BAND_DEFINITIONS, AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import type {
  AgeBandSettingsView,
  CourseBandMarkings,
  CourseBandMarkingsView,
  LearningAreaView,
} from '@sistemazero/core/band-authoring'
import { findBnccSkill } from '@sistemazero/core/bncc'
import {
  SOCIOEMOTIONAL_SKILL_DEFINITIONS,
  SOCIOEMOTIONAL_SKILLS,
  type SocioemotionalSkill,
} from '@sistemazero/core/socioemotional'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { TriangleAlert, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { LoadError } from '@/components/admin/empty-state'
import { PedagogicalClassificationsEditor } from '@/components/admin/pedagogical-classifications-editor'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import { loadAllPages } from '@/lib/load-all-pages'
import type { CourseView, Paginated } from '@/lib/types'

/**
 * Editor do curso › Faixa e marcações (trilhas por faixa, U4: prancha Adm-Item): a faixa do curso,
 * a área principal, "Para todas as idades", o curso para retomar antes, as habilidades da BNCC do
 * curso todo (as das aulas entram sozinhas) e as competências socioemocionais. Ler é da equipe;
 * salvar é da administração (o servidor confere de novo).
 */
type Load =
  | { state: 'loading' }
  | { state: 'error' }
  | {
      state: 'ready'
      view: CourseBandMarkingsView
      bands: AgeBandSettingsView[]
      areas: LearningAreaView[]
      courses: CourseView[]
    }

/** O que o formulário guarda: o corpo do `PUT` (as habilidades só as do curso todo). */
export function markingsDraft(view: CourseBandMarkingsView): CourseBandMarkings {
  return {
    ageBand: view.ageBand,
    allAges: view.allAges,
    primaryArea: view.primaryArea,
    supportCourseId: view.supportCourse?.id ?? null,
    bnccCodes: view.bncc.filter((ref) => ref.from === 'course').map((ref) => ref.code),
    socioSkills: [...view.socioSkills],
    ...(view.pedagogicalClassifications === undefined
      ? {}
      : { pedagogicalClassifications: structuredClone(view.pedagogicalClassifications) }),
  }
}

/** "aulas 2 e 3", "aula 3" ou "curso todo". */
export function bnccOrigin(ref: { from: 'course' | 'lessons'; lessons: readonly number[] }) {
  if (ref.from === 'course' || ref.lessons.length === 0) return 'curso todo'
  const list = ref.lessons.map(String)
  const joined =
    list.length === 1 ? list[0] : `${list.slice(0, -1).join(', ')} e ${list.at(-1) ?? ''}`
  return `${ref.lessons.length === 1 ? 'aula' : 'aulas'} ${joined}`
}

export function CourseBandPanel({
  courseId,
  audience,
  canWrite,
}: {
  courseId: string
  audience: 'kids' | 'adult'
  canWrite: boolean
}) {
  const [load, setLoad] = useState<Load>({ state: 'loading' })
  const [draft, setDraft] = useState<CourseBandMarkings | null>(null)
  const [code, setCode] = useState('')
  const [saving, setSaving] = useState(false)
  const [tick, setTick] = useState(0)

  const reload = useCallback(() => setTick((value) => value + 1), [])

  // biome-ignore lint/correctness/useExhaustiveDependencies: tick recarrega
  useEffect(() => {
    const controller = new AbortController()
    setLoad({ state: 'loading' })
    Promise.all([
      apiGet<CourseBandMarkingsView>(`/api/members/courses/${courseId}/band-markings`, {
        signal: controller.signal,
      }),
      apiGet<{ bands: AgeBandSettingsView[]; areas: LearningAreaView[] }>('/api/members/faixas', {
        signal: controller.signal,
      }),
      // O curso de apoio é um curso gravado do mesmo público, lido inteiro (página por página); no
      // Kids, só os da criança (os cursos para pais não servem de apoio para ela).
      loadAllPages<CourseView>((offset, limit) =>
        apiGet<Paginated<CourseView>>(
          `/api/members/courses?${new URLSearchParams({
            audience,
            modality: 'recorded',
            ...(audience === 'kids' ? { learner: 'child' } : {}),
            limit: String(limit),
            offset: String(offset),
          })}`,
          { signal: controller.signal },
        ),
      ),
    ])
      .then(([view, catalog, list]) => {
        setLoad({
          state: 'ready',
          view,
          bands: catalog.bands,
          areas: catalog.areas,
          courses: list.filter((course) => course.id !== courseId),
        })
        setDraft(markingsDraft(view))
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ state: 'error' })
      })
    return () => controller.abort()
  }, [courseId, audience, tick])

  if (load.state === 'loading' || (load.state === 'ready' && !draft))
    return (
      <Card className="py-10 text-center text-muted-foreground">
        <Spinner className="mx-auto" />
      </Card>
    )
  if (load.state === 'error' || !draft)
    return (
      <Card>
        <LoadError what="a faixa e as marcações do curso" onRetry={reload} />
      </Card>
    )

  const { view, bands, areas, courses } = load
  const set = (patch: Partial<CourseBandMarkings>) =>
    setDraft((current) => (current ? { ...current, ...patch } : current))
  const nameOf = (band: AgeBand) =>
    bands.find((item) => item.band === band)?.displayName ?? AGE_BAND_DEFINITIONS[band].defaultName
  const usableAreas = areas.filter((area) => !area.archived || area.slug === draft.primaryArea)
  const fromLessons = view.bncc.filter((ref) => ref.from === 'lessons')
  const typed = code.trim().toUpperCase()
  const typedSkill = typed ? findBnccSkill(typed) : null

  function addCode() {
    if (!draft || !typedSkill || draft.bnccCodes.includes(typedSkill.code)) return
    set({ bnccCodes: [...draft.bnccCodes, typedSkill.code] })
    setCode('')
  }

  function toggleSkill(skill: SocioemotionalSkill) {
    if (!draft) return
    set({
      socioSkills: draft.socioSkills.includes(skill)
        ? draft.socioSkills.filter((item) => item !== skill)
        : [...draft.socioSkills, skill],
    })
  }

  async function save() {
    if (!draft) return
    setSaving(true)
    try {
      const saved = await apiSend<CourseBandMarkingsView>(
        `/api/members/courses/${courseId}/band-markings`,
        'PUT',
        draft,
      )
      setLoad((current) => (current.state === 'ready' ? { ...current, view: saved } : current))
      setDraft(markingsDraft(saved))
      toast.success('Faixa e marcações salvas.')
    } catch (error) {
      toast.error((error as ApiError).message || 'Não deu para salvar agora.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-6">
        {canWrite ? null : <ReadOnlyNotice />}
        <Card className="flex flex-col gap-4 p-6">
          <h2 className="font-display text-lg">Faixa e área</h2>
          <Field label="Faixa" htmlFor="curso-faixa">
            <Select
              id="curso-faixa"
              value={draft.ageBand ?? ''}
              disabled={!canWrite}
              onChange={(event) => set({ ageBand: (event.target.value || null) as AgeBand | null })}
            >
              <option value="">Sem faixa ainda</option>
              {AGE_BANDS.map((band) => (
                <option key={band} value={band}>
                  {`${nameOf(band)} · ${AGE_BAND_DEFINITIONS[band].ageLabel}`}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Área principal" htmlFor="curso-area">
            <Select
              id="curso-area"
              value={draft.primaryArea ?? ''}
              disabled={!canWrite}
              onChange={(event) => set({ primaryArea: event.target.value || null })}
            >
              <option value="">Sem área</option>
              {usableAreas.map((area) => (
                <option key={area.slug} value={area.slug}>
                  {area.name}
                </option>
              ))}
            </Select>
          </Field>
          <label className="flex items-start gap-3 rounded-xl bg-muted/60 p-4">
            <input
              type="checkbox"
              className="mt-1 size-4"
              checked={draft.allAges}
              disabled={!canWrite}
              onChange={(event) => set({ allAges: event.target.checked })}
            />
            <span className="flex flex-col">
              <strong>Para todas as idades</strong>
              <span className="text-muted-foreground text-sm">
                Aparece em Para todas as idades de qualquer faixa e pode entrar em qualquer trilha.
              </span>
            </span>
          </label>
          <Field
            label="Para retomar antes, se precisar"
            htmlFor="curso-apoio"
            hint="Aparece como apoio na aula para quem travar. Não bloqueia nada."
          >
            <Select
              id="curso-apoio"
              value={draft.supportCourseId ?? ''}
              disabled={!canWrite}
              onChange={(event) => set({ supportCourseId: event.target.value || null })}
            >
              <option value="">Nenhum</option>
              {view.supportCourse && !courses.some((c) => c.id === view.supportCourse?.id) ? (
                <option value={view.supportCourse.id}>{view.supportCourse.title}</option>
              ) : null}
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </Select>
          </Field>
        </Card>

        <Card className="p-6">
          <PedagogicalClassificationsEditor
            value={draft.pedagogicalClassifications}
            allowRange
            disabled={!canWrite || saving}
            onChange={(pedagogicalClassifications) => set({ pedagogicalClassifications })}
          />
        </Card>

        <Card className="flex flex-col gap-4 p-6">
          <h2 className="font-display text-lg">Habilidades da BNCC</h2>
          <p className="text-muted-foreground text-sm">
            As que vêm das aulas entram sozinhas. Acrescente aqui só o que o curso trabalha como um
            todo.
          </p>
          <ul className="flex flex-col">
            {draft.bnccCodes.map((item) => (
              <li
                key={item}
                className="flex items-start justify-between gap-4 border-border border-t py-3"
              >
                <span className="flex min-w-0 flex-col">
                  <strong>{item}</strong>
                  <span className="text-muted-foreground text-sm">
                    {`${findBnccSkill(item)?.text ?? item} · curso todo`}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="rounded-full bg-primary/10 px-3 py-1 font-bold text-primary text-xs">
                    do curso
                  </span>
                  {canWrite ? (
                    <button
                      type="button"
                      aria-label={`Tirar ${item}`}
                      className="rounded-full p-1 text-muted-foreground hover:text-foreground"
                      onClick={() => set({ bnccCodes: draft.bnccCodes.filter((c) => c !== item) })}
                    >
                      <X className="size-4" />
                    </button>
                  ) : null}
                </span>
              </li>
            ))}
            {fromLessons.map((ref) => (
              <li
                key={ref.code}
                className="flex items-start justify-between gap-4 border-border border-t py-3"
              >
                <span className="flex min-w-0 flex-col">
                  <strong>{ref.code}</strong>
                  <span className="text-muted-foreground text-sm">
                    {`${ref.text} · ${bnccOrigin(ref)}`}
                  </span>
                </span>
                <span className="shrink-0 rounded-full bg-muted px-3 py-1 font-bold text-muted-foreground text-xs">
                  das aulas
                </span>
              </li>
            ))}
            {draft.bnccCodes.length === 0 && fromLessons.length === 0 ? (
              <li className="text-muted-foreground text-sm">Nenhuma habilidade marcada ainda.</li>
            ) : null}
          </ul>
          {canWrite ? (
            <div className="flex flex-wrap items-end gap-2">
              <Field
                label="Acrescentar código"
                htmlFor="curso-bncc"
                hint={
                  typed
                    ? typedSkill
                      ? typedSkill.text
                      : 'Este código não está no catálogo da BNCC.'
                    : 'Ex.: EF03CO02'
                }
              >
                <Input
                  id="curso-bncc"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      addCode()
                    }
                  }}
                />
              </Field>
              <Button
                type="button"
                variant="outline"
                disabled={!typedSkill || draft.bnccCodes.includes(typedSkill.code)}
                onClick={addCode}
              >
                Acrescentar
              </Button>
            </div>
          ) : null}
        </Card>

        <Card className="flex flex-col gap-4 p-6">
          <h2 className="font-display text-lg">Competências socioemocionais</h2>
          <p className="text-muted-foreground text-sm">
            Marque só o que o curso pede de verdade. Elas aparecem como prática, nunca como nota.
          </p>
          <div className="flex flex-wrap gap-2">
            {SOCIOEMOTIONAL_SKILLS.map((skill) => {
              const on = draft.socioSkills.includes(skill)
              return (
                <button
                  key={skill}
                  type="button"
                  aria-pressed={on}
                  disabled={!canWrite}
                  onClick={() => toggleSkill(skill)}
                  className={cn(
                    'rounded-full border px-3.5 py-1.5 font-semibold text-sm',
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
        </Card>
        {canWrite ? (
          <div>
            <Button type="button" disabled={saving} onClick={() => void save()}>
              {saving ? 'Salvando…' : 'Salvar faixa e marcações'}
            </Button>
          </div>
        ) : null}
      </div>
      <aside className="flex flex-col gap-4">
        {draft.ageBand === null && !draft.allAges ? (
          <div className="flex items-start gap-3 rounded-2xl bg-amber-50 p-4 text-sm dark:bg-amber-950/40">
            <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
            <span>Sem faixa, o curso não aparece em nenhuma trilha para as crianças.</span>
          </div>
        ) : null}
        <Card className="flex flex-col gap-2 p-5 text-sm">
          <h3 className="font-bold">Um curso, um progresso</h3>
          <p className="text-muted-foreground">
            O curso entra em quantas trilhas a equipe quiser, em Faixas e trilhas. Quem conclui numa
            trilha vê concluído nas outras.
          </p>
        </Card>
      </aside>
    </div>
  )
}
