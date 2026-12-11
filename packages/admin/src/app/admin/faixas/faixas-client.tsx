'use client'

import {
  AGE_BAND_DEFINITIONS,
  AGE_BANDS,
  type AgeBand,
  compareAgeBands,
  isAgeBand,
} from '@sistemazero/core/age-bands'
import type {
  AgeBandSettingsView,
  LearningAreaAudience,
  LearningAreaView,
} from '@sistemazero/core/band-authoring'
import type { BandTrackMatrixView } from '@sistemazero/core/band-tracks'
import {
  INSTITUTION_GRADE_LABELS,
  INSTITUTION_GRADES,
  type InstitutionGrade,
} from '@sistemazero/core/institutions'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Textarea } from '@sistemazero/ui/textarea'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { LoadError } from '@/components/admin/empty-state'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { apiGet, apiSend } from '@/lib/api'
import {
  areaSpanLabel,
  BAND_COLOR_OPTIONS,
  bandName,
  bandSettingsDraft,
  bandSettingsPatch,
  liveTracksByBand,
  schoolReference,
  sortAreas,
} from '@/lib/band-tracks-admin'
import { loadAllPages } from '@/lib/load-all-pages'
import { slugify } from '@/lib/slug'
import type { CourseView } from '@/lib/types'
import { canWriteRole } from '@/lib/types'
import {
  BandBadge,
  errorMessage,
  FaixasHeader,
  type Load,
  Loading,
  Panel,
  useRead,
} from './faixas-shared'

type Catalog = { bands: AgeBandSettingsView[]; areas: LearningAreaView[] }
type GuideOption = { id: string; title: string; status: string }

/** Os cursos para pais (o guia da faixa é um deles: o Família mostra o guia de cada filho). */
async function guideOptions(signal: AbortSignal): Promise<GuideOption[]> {
  const courses = await loadAllPages<CourseView>((offset, limit) =>
    apiGet<{ items: CourseView[]; total: number }>(
      `/api/members/courses?${new URLSearchParams({
        audience: 'kids',
        learner: 'parents',
        limit: String(limit),
        offset: String(offset),
      })}`,
      { signal },
    ),
  )
  return courses
    .filter((course) => course.status !== 'archived')
    .map((course) => ({ id: course.id, title: course.title, status: course.status }))
    .sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'))
}

/**
 * Faixas e trilhas › Faixas (prancha Adm-Faixas): as sete faixas com idade, referência escolar e
 * trilhas no ar, o editor da faixa (nome que a criança vê, cor, frase, anos escolares sugeridos e
 * o guia para pais e professores) e as áreas. As idades são fixas; a equipe lê e a administração
 * muda.
 */
export function FaixasClient({ currentRole }: { currentRole: string }) {
  const canWrite = canWriteRole(currentRole)
  const catalog = useRead<Catalog>('/api/members/faixas')
  const matrix = useRead<BandTrackMatrixView>('/api/members/faixas/trilhas')
  const [guides, setGuides] = useState<Load<GuideOption[]>>({ state: 'loading' })
  const [selected, setSelected] = useState<AgeBand>(AGE_BANDS[0])

  useEffect(() => {
    const controller = new AbortController()
    guideOptions(controller.signal)
      .then((data) => setGuides({ state: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted) setGuides({ state: 'error' })
      })
    return () => controller.abort()
  }, [])

  const data = catalog.load.state === 'ready' ? catalog.load.data : null
  const live = matrix.load.state === 'ready' ? liveTracksByBand(matrix.load.data.tracks) : null
  const view = data?.bands.find((band) => band.band === selected) ?? null

  return (
    <div className="space-y-6">
      <FaixasHeader />
      {canWrite ? null : <ReadOnlyNotice />}
      {catalog.load.state === 'loading' ? (
        <Loading what="as faixas" />
      ) : catalog.load.state === 'error' || !data ? (
        <LoadError what="as faixas" onRetry={catalog.reload} />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-6">
            <Panel title="Faixas" titleId="faixas-tabela">
              <p className="mb-3 text-sm text-muted-foreground">
                Idade orienta a oferta; observação orienta o apoio. A faixa da turma, a dificuldade
                da tarefa e os apoios utilizados são informações diferentes.
              </p>
              <Link
                href={`/admin/faixas/guia?faixa=${selected}`}
                className="mb-4 inline-block text-sm font-semibold underline"
              >
                Consultar o referencial de {AGE_BAND_DEFINITIONS[selected].defaultName}
              </Link>
              <div className="overflow-x-auto">
                <table className="w-full text-[15px]">
                  <thead>
                    <tr className="border-b border-border text-left text-[13px] font-bold">
                      <th className="px-3 py-2">Faixa</th>
                      <th className="px-3 py-2">Idade</th>
                      <th className="px-3 py-2">Referência escolar</th>
                      <th className="px-3 py-2">Trilhas no ar</th>
                      <th className="px-3 py-2">
                        <span className="sr-only">Ações</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.bands.map((band) => (
                      <tr
                        key={band.band}
                        className="border-b border-border last:border-0"
                        aria-current={band.band === selected ? 'true' : undefined}
                      >
                        <td className="px-3 py-3">
                          <BandBadge band={band.band} bands={data.bands} />
                        </td>
                        <td className="px-3 py-3">{band.ageLabel}</td>
                        <td className="px-3 py-3">{schoolReference(band.band)}</td>
                        <td className="px-3 py-3">
                          {live ? (
                            (live.get(band.band) ?? 0)
                          ) : matrix.load.state === 'error' ? (
                            <span className="text-sm text-muted-foreground">Não carregou</span>
                          ) : (
                            <span className="text-sm text-muted-foreground">…</span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <Button
                            variant="link"
                            size="sm"
                            onClick={() => setSelected(band.band)}
                            aria-label={`${canWrite ? 'Editar' : 'Ver'} faixa ${band.displayName}`}
                          >
                            {canWrite ? 'Editar' : 'Ver'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {matrix.load.state === 'error' ? (
                <p className="text-sm text-muted-foreground">
                  As trilhas no ar não carregaram.{' '}
                  <button type="button" className="font-bold underline" onClick={matrix.reload}>
                    Tentar de novo
                  </button>
                </p>
              ) : null}
              <p className="text-xs text-muted-foreground">
                As idades são fixas e não se sobrepõem. O que pode mudar: o nome que a criança vê, a
                cor, a frase de cada faixa e o guia dos pais.
              </p>
            </Panel>
            <Panel title={`Oferta de ${AGE_BAND_DEFINITIONS[selected].defaultName}`}>
              {matrix.load.state === 'ready' ? (
                (() => {
                  const tracks = matrix.load.data.tracks.filter(
                    (track) => track.ageBand === selected && !track.archived,
                  )
                  const relevant = data.areas.filter(
                    (area) =>
                      !area.archived &&
                      area.audience === 'learners' &&
                      compareAgeBands(area.fromBand, selected) <= 0 &&
                      compareAgeBands(selected, area.toBand) <= 0,
                  )
                  const gaps = relevant.filter(
                    (area) =>
                      !tracks.some(
                        (track) => track.areaSlug === area.slug && track.status === 'published',
                      ),
                  )
                  return (
                    <div className="space-y-3 text-sm">
                      <p>
                        Publicadas: {tracks.filter((track) => track.status === 'published').length}{' '}
                        · Em preparação:{' '}
                        {tracks.filter((track) => track.status !== 'published').length}.
                      </p>
                      <p className="text-muted-foreground">
                        Esta leitura mostra a organização da oferta. A presença de uma trilha não
                        comprova cobertura de todos os objetivos nem aprendizagem dos alunos.
                      </p>
                      {!relevant.length ? (
                        <p>Nenhuma área de aprendizagem configurada para esta faixa.</p>
                      ) : gaps.length ? (
                        <p>
                          Áreas sem trilha publicada nesta faixa:{' '}
                          {gaps.map((area) => area.name).join(', ')}.
                        </p>
                      ) : (
                        <p>As áreas previstas para esta faixa têm trilha publicada.</p>
                      )}
                      {tracks.length ? (
                        <ul className="space-y-2">
                          {tracks.map((track) => (
                            <li key={track.id}>
                              <Link
                                className="font-semibold underline"
                                href={`/admin/faixas/trilhas/${track.id}`}
                              >
                                {track.name}
                              </Link>
                              {' · '}
                              {track.status === 'published' ? 'Publicada' : 'Em preparação'}
                              {' · '}
                              {track.items} itens
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p>Nenhuma trilha cadastrada nesta faixa.</p>
                      )}
                      {matrix.load.data.itemsWithoutTrack.some(
                        (item) => item.ageBand === selected,
                      ) ? (
                        <Link
                          className="inline-block font-semibold underline"
                          href="/admin/faixas/matriz"
                        >
                          Revisar conteúdos publicados sem trilha na matriz
                        </Link>
                      ) : null}
                    </div>
                  )
                })()
              ) : matrix.load.state === 'error' ? (
                <LoadError what="a oferta desta faixa" onRetry={matrix.reload} />
              ) : (
                <Loading what="a oferta desta faixa" />
              )}
            </Panel>
            <AreasPanel
              areas={data.areas}
              bands={data.bands}
              canWrite={canWrite}
              onChanged={(areas) => catalog.replace({ ...data, areas })}
            />
          </div>
          {view ? (
            <BandEditor
              key={`${view.band}:${JSON.stringify(view)}`}
              view={view}
              canWrite={canWrite}
              guides={guides}
              onSaved={(saved) =>
                catalog.replace({
                  ...data,
                  bands: data.bands.map((band) => (band.band === saved.band ? saved : band)),
                })
              }
            />
          ) : null}
        </div>
      )}
    </div>
  )
}

const SHORT_GRADE: Record<InstitutionGrade, string> = {
  ...INSTITUTION_GRADE_LABELS,
  em1: '1ª série EM',
  em2: '2ª série EM',
  em3: '3ª série EM',
}

function BandEditor({
  view,
  canWrite,
  guides,
  onSaved,
}: {
  view: AgeBandSettingsView
  canWrite: boolean
  guides: Load<GuideOption[]>
  onSaved: (view: AgeBandSettingsView) => void
}) {
  const [draft, setDraft] = useState(() => bandSettingsDraft(view))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { patch, issue } = bandSettingsPatch(view, draft)
  const id = (field: string) => `faixa-${view.band}-${field}`
  const colorKnown = BAND_COLOR_OPTIONS.some((option) => option.value === draft.color)
  const guideKnown =
    draft.guideCourseId === null ||
    (guides.state === 'ready' && guides.data.some((course) => course.id === draft.guideCourseId))

  const save = async () => {
    if (!patch) return
    setBusy(true)
    setError(null)
    try {
      const saved = await apiSend<AgeBandSettingsView>(
        `/api/members/faixas/${view.band}`,
        'PATCH',
        patch,
      )
      toast.success(`Faixa ${saved.displayName} salva.`)
      onSaved(saved)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const toggleGrade = (grade: InstitutionGrade, on: boolean) =>
    setDraft({
      ...draft,
      suggestedGrades: on
        ? [...draft.suggestedGrades, grade]
        : draft.suggestedGrades.filter((item) => item !== grade),
    })

  return (
    <Panel
      title={`${canWrite ? 'Editar' : 'Ver'} faixa ${view.displayName}`}
      titleId={id('titulo')}
      className="lg:sticky lg:top-6"
    >
      <Field label="Nome que a criança vê" htmlFor={id('nome')}>
        <Input
          id={id('nome')}
          value={draft.displayName}
          maxLength={30}
          disabled={!canWrite}
          onChange={(event) => setDraft({ ...draft, displayName: event.target.value })}
        />
      </Field>
      <Field label="Idade" htmlFor={id('idade')} hint="As idades são fixas.">
        <Input id={id('idade')} value={view.ageLabel} disabled readOnly />
      </Field>
      <Field label="Cor" htmlFor={id('cor')}>
        <Select
          id={id('cor')}
          value={draft.color}
          disabled={!canWrite}
          onChange={(event) => setDraft({ ...draft, color: event.target.value })}
        >
          {colorKnown ? null : <option value={draft.color}>Cor atual ({draft.color})</option>}
          {BAND_COLOR_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
              {option.value === AGE_BAND_DEFINITIONS[view.band].defaultColor ? ' (padrão)' : ''}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Frase da faixa" htmlFor={id('frase')}>
        <Textarea
          id={id('frase')}
          value={draft.phrase}
          maxLength={200}
          disabled={!canWrite}
          onChange={(event) => setDraft({ ...draft, phrase: event.target.value })}
        />
      </Field>
      <fieldset className="min-w-0 space-y-2">
        <legend className="text-sm font-medium">Sugerida para os anos escolares</legend>
        <div className="flex flex-wrap gap-2">
          {INSTITUTION_GRADES.map((grade) => (
            <label
              key={grade}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-[13px]"
            >
              <input
                type="checkbox"
                checked={draft.suggestedGrades.includes(grade)}
                disabled={!canWrite}
                onChange={(event) => toggleGrade(grade, event.target.checked)}
              />
              {SHORT_GRADE[grade]}
            </label>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          A faixa aparece como sugestão quando uma escola cria uma turma destes anos.
        </p>
      </fieldset>
      <Field
        label="Guia da faixa para pais e professores"
        htmlFor={id('guia')}
        hint="Um curso para pais. O Família mostra o guia da faixa de cada filho."
      >
        <Select
          id={id('guia')}
          value={draft.guideCourseId ?? ''}
          disabled={!canWrite || guides.state === 'loading'}
          onChange={(event) => setDraft({ ...draft, guideCourseId: event.target.value || null })}
        >
          <option value="">Sem guia</option>
          {guideKnown || draft.guideCourseId === null ? null : (
            <option value={draft.guideCourseId}>O curso marcado hoje</option>
          )}
          {guides.state === 'ready'
            ? guides.data.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                  {course.status === 'published' ? '' : ' (rascunho)'}
                </option>
              ))
            : null}
        </Select>
      </Field>
      {guides.state === 'error' ? (
        <p role="alert" className="text-sm text-destructive">
          Não conseguimos carregar os cursos para pais.
        </p>
      ) : null}
      {canWrite && issue ? (
        <p role="alert" className="text-sm text-destructive">
          {issue}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button className="w-full" onClick={save} disabled={!canWrite || busy || !patch}>
        Salvar
      </Button>
    </Panel>
  )
}

const AUDIENCE_LABELS: Record<LearningAreaAudience, string> = {
  learners: 'Para quem aprende (crianças e adultos)',
  parents: 'Para pais',
}

function AreasPanel({
  areas,
  bands,
  canWrite,
  onChanged,
}: {
  areas: readonly LearningAreaView[]
  bands: readonly AgeBandSettingsView[]
  canWrite: boolean
  onChanged: (areas: LearningAreaView[]) => void
}) {
  const [editing, setEditing] = useState<LearningAreaView | 'new' | null>(null)
  const [showArchived, setShowArchived] = useState(false)
  const sorted = sortAreas(areas)
  const active = sorted.filter((area) => !area.archived)
  const archived = sorted.filter((area) => area.archived)
  const saved = (area: LearningAreaView) => {
    onChanged(
      areas.some((item) => item.slug === area.slug)
        ? areas.map((item) => (item.slug === area.slug ? area : item))
        : [...areas, area],
    )
    setEditing(null)
  }
  return (
    <Panel
      title="Áreas"
      titleId="faixas-areas"
      action={
        <Button variant="outline" onClick={() => setEditing('new')} disabled={!canWrite}>
          Nova área
        </Button>
      }
    >
      {active.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma área em uso.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {active.map((area) => (
            <li key={area.slug}>
              <button
                type="button"
                onClick={() => setEditing(area)}
                className="w-full rounded-xl bg-muted/60 p-4 text-left transition-colors hover:bg-muted"
              >
                <span className="block font-bold">{area.name}</span>
                <span className="mt-1 block text-[13px] text-muted-foreground">
                  {areaSpanLabel(area, bands)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {archived.length > 0 ? (
        <div className="space-y-2">
          <Button variant="outline" size="sm" onClick={() => setShowArchived((value) => !value)}>
            {showArchived ? 'Esconder' : 'Mostrar'} as arquivadas ({archived.length})
          </Button>
          {showArchived ? (
            <ul className="space-y-1 text-sm">
              {archived.map((area) => (
                <li key={area.slug} className="flex items-center gap-2">
                  <span className="flex-1">
                    {area.name}{' '}
                    <span className="text-muted-foreground">({areaSpanLabel(area, bands)})</span>
                  </span>
                  <Button size="sm" variant="outline" onClick={() => setEditing(area)}>
                    Abrir
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      <p className="text-xs text-muted-foreground">
        A trilha é área × faixa. O código da área nunca muda: uma área sai de uso sendo arquivada.
      </p>
      {editing ? (
        <AreaDialog
          area={editing === 'new' ? null : editing}
          bands={bands}
          canWrite={canWrite}
          onClose={() => setEditing(null)}
          onSaved={saved}
        />
      ) : null}
    </Panel>
  )
}

function AreaDialog({
  area,
  bands,
  canWrite,
  onClose,
  onSaved,
}: {
  area: LearningAreaView | null
  bands: readonly AgeBandSettingsView[]
  canWrite: boolean
  onClose: () => void
  onSaved: (area: LearningAreaView) => void
}) {
  const [name, setName] = useState(area?.name ?? '')
  const [slug, setSlug] = useState(area?.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(false)
  const [audience, setAudience] = useState<LearningAreaAudience>(area?.audience ?? 'learners')
  const [fromBand, setFromBand] = useState<AgeBand>(area?.fromBand ?? 'faisca')
  const [toBand, setToBand] = useState<AgeBand>(area?.toBand ?? 'visionario')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const effectiveSlug = area ? area.slug : slugTouched ? slug : slugify(name, 40)
  const order = (band: AgeBand) => AGE_BANDS.indexOf(band)
  const problem =
    name.trim().length < 2 || name.trim().length > 60
      ? 'Dê um nome de 2 a 60 letras.'
      : !area && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(effectiveSlug)
        ? 'O código usa letras minúsculas, números e hífens.'
        : order(fromBand) > order(toBand)
          ? 'A última faixa não pode vir antes da primeira.'
          : audience === 'parents' && fromBand !== 'realizador'
            ? 'As trilhas para pais ficam só na faixa Realizador.'
            : null

  const send = async (body: Record<string, unknown>, success: string) => {
    setBusy(true)
    setError(null)
    try {
      const saved = area
        ? await apiSend<LearningAreaView>(`/api/members/faixas/areas/${area.slug}`, 'PATCH', body)
        : await apiSend<LearningAreaView>('/api/members/faixas/areas', 'POST', body)
      toast.success(success)
      onSaved(saved)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  const save = () => {
    if (!area) {
      void send(
        { slug: effectiveSlug, name: name.trim(), fromBand, toBand, audience },
        'Área criada.',
      )
      return
    }
    const body: Record<string, unknown> = {}
    if (name.trim() !== area.name) body.name = name.trim()
    if (fromBand !== area.fromBand) body.fromBand = fromBand
    if (toBand !== area.toBand) body.toBand = toBand
    if (Object.keys(body).length === 0) {
      onClose()
      return
    }
    void send(body, 'Área salva.')
  }
  // As trilhas para pais ficam só no Realizador.
  const bandList: readonly AgeBand[] = audience === 'parents' ? ['realizador'] : AGE_BANDS
  const bandOptions = bandList.map((band) => (
    <option key={band} value={band}>
      {bandName(bands, band)}
    </option>
  ))

  return (
    <Dialog
      open
      onClose={onClose}
      title={area ? area.name : 'Nova área'}
      description={
        area
          ? `Código ${area.slug} · ${AUDIENCE_LABELS[area.audience]}`
          : 'A área ganha uma trilha em cada faixa entre a primeira e a última.'
      }
      footer={
        <>
          {area && canWrite ? (
            <Button
              variant="outline"
              disabled={busy}
              onClick={() =>
                void send(
                  { archived: !area.archived },
                  area.archived ? 'Área de volta.' : 'Área arquivada.',
                )
              }
            >
              {area.archived ? 'Trazer de volta' : 'Arquivar'}
            </Button>
          ) : null}
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {canWrite ? 'Cancelar' : 'Fechar'}
          </Button>
          {canWrite ? (
            <Button onClick={save} disabled={busy || problem !== null}>
              {area ? 'Salvar' : 'Criar área'}
            </Button>
          ) : null}
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Nome" htmlFor="area-nome">
          <Input
            id="area-nome"
            value={name}
            maxLength={60}
            disabled={!canWrite}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        {area ? null : (
          <>
            <Field
              label="Código"
              htmlFor="area-codigo"
              hint="Escolhido uma vez: as atividades publicadas guardam este código."
            >
              <Input
                id="area-codigo"
                value={effectiveSlug}
                maxLength={40}
                disabled={!canWrite}
                onChange={(event) => {
                  setSlugTouched(true)
                  setSlug(event.target.value)
                }}
              />
            </Field>
            <Field label="Para quem" htmlFor="area-publico">
              <Select
                id="area-publico"
                value={audience}
                disabled={!canWrite}
                onChange={(event) => {
                  const next: LearningAreaAudience =
                    event.target.value === 'parents' ? 'parents' : 'learners'
                  setAudience(next)
                  if (next === 'parents') {
                    setFromBand('realizador')
                    setToBand('realizador')
                  }
                }}
              >
                {(['learners', 'parents'] as const).map((value) => (
                  <option key={value} value={value}>
                    {AUDIENCE_LABELS[value]}
                  </option>
                ))}
              </Select>
            </Field>
          </>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Primeira faixa" htmlFor="area-de">
            <Select
              id="area-de"
              value={fromBand}
              disabled={!canWrite}
              onChange={(event) => {
                if (isAgeBand(event.target.value)) setFromBand(event.target.value)
              }}
            >
              {bandOptions}
            </Select>
          </Field>
          <Field label="Última faixa" htmlFor="area-ate">
            <Select
              id="area-ate"
              value={toBand}
              disabled={!canWrite}
              onChange={(event) => {
                if (isAgeBand(event.target.value)) setToBand(event.target.value)
              }}
            >
              {bandOptions}
            </Select>
          </Field>
        </div>
        {canWrite && problem ? <p className="text-sm text-destructive">{problem}</p> : null}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  )
}
