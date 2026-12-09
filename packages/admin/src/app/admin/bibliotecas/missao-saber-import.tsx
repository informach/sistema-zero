'use client'

import {
  createMissaoSaberDraft,
  MISSAO_SABER_PILOT_ACTIVITIES,
} from '@sistemazero/core/activity-interactions/pilot'
import type { ActivityDraftContent, ActivityDraftView } from '@sistemazero/core/activity-library'
import { AGE_BAND_DEFINITIONS } from '@sistemazero/core/age-bands'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@sistemazero/ui/card'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { BookOpen, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { activityErrorMessage, activityRequest, newRequestId } from '@/lib/activity-library'

const BANDS = ['explorador', 'construtor', 'inventor'] as const
type ImportJob = {
  templateId: string
  content: ActivityDraftContent
  createId: string
  saveId: string
  draft?: ActivityDraftView
}

/** Importa para o fluxo normal de autoria, sem publicar nem produzir uma revisão aprovada. */
export function MissaoSaberImport({
  libraryId,
  curriculumFramework,
  onOpenDraft,
}: {
  libraryId: string
  curriculumFramework: string | null
  onOpenDraft: (draftId: string, activityId: string) => void
}) {
  const [band, setBand] = useState<(typeof BANDS)[number]>('explorador')
  const [selectedId, setSelectedId] = useState(MISSAO_SABER_PILOT_ACTIVITIES[0]?.id ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const job = useRef<ImportJob | null>(null)
  const running = useRef(false)
  const selected = MISSAO_SABER_PILOT_ACTIVITIES.find((item) => item.id === selectedId)
  const options = MISSAO_SABER_PILOT_ACTIVITIES.filter((item) => item.recommendedAgeBand === band)

  async function prepare() {
    if (!selected || running.current) return
    running.current = true
    setBusy(true)
    setError(null)
    try {
      if (!job.current)
        job.current = {
          templateId: selected.id,
          content: createMissaoSaberDraft(selected.id, newRequestId),
          createId: newRequestId(),
          saveId: newRequestId(),
        }
      const task = job.current
      if (!task.draft)
        task.draft = await activityRequest<ActivityDraftView>('/drafts', 'POST', {
          requestId: task.createId,
          libraryId,
          title: task.content.title,
        })
      const saved = await activityRequest<ActivityDraftView>(`/drafts/${task.draft.id}`, 'PUT', {
        requestId: task.saveId,
        draftId: task.draft.id,
        expectedVersion: task.draft.version,
        content: task.content,
      })
      job.current = null
      onOpenDraft(saved.id, saved.activityId)
    } catch (failure) {
      setError(
        `${activityErrorMessage(failure)} Você pode tentar novamente para continuar a mesma preparação.`,
      )
    } finally {
      running.current = false
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BookOpen className="size-5" /> Atividades do Missão Saber
        </CardTitle>
        <CardDescription>
          Modelos adaptados para o Sistema Zero. Escolha uma faixa para preparar uma atividade nesta
          biblioteca.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
          <Field label="Faixa sugerida" htmlFor="missao-band">
            <Select
              id="missao-band"
              value={band}
              disabled={busy || job.current !== null}
              onChange={(event) => {
                const next = event.target.value as typeof band
                setBand(next)
                setSelectedId(
                  MISSAO_SABER_PILOT_ACTIVITIES.find((item) => item.recommendedAgeBand === next)
                    ?.id ?? '',
                )
              }}
            >
              {BANDS.map((value) => (
                <option key={value} value={value}>
                  {AGE_BAND_DEFINITIONS[value].defaultName}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Atividade" htmlFor="missao-template">
            <Select
              id="missao-template"
              value={selectedId}
              disabled={busy || job.current !== null}
              onChange={(event) => setSelectedId(event.target.value)}
            >
              {options.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        {selected ? (
          <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">{AGE_BAND_DEFINITIONS[band].ageLabel}</Badge>
              <Badge variant="outline">{selected.estimatedMinutes} minutos</Badge>
              <Badge variant="outline">
                {selected.interaction.kind === 'ordering'
                  ? 'Ordenar passos'
                  : selected.interaction.kind === 'grid_path'
                    ? 'Montar caminhos'
                    : 'Descobrir padrões'}
              </Badge>
            </div>
            <p className="font-medium">{selected.summary}</p>
            <p className="text-sm text-muted-foreground">{selected.objective}</p>
          </div>
        ) : null}
        <p className="text-sm text-muted-foreground">
          O rascunho inclui desafio, conferência, orientações para a família e uma proposta de
          criação. A dificuldade dentro da faixa e as referências da BNCC já estão preenchidas pela
          curadoria. Confira a adequação à turma e cada variante antes de publicar.
        </p>
        {curriculumFramework ? (
          <p className="text-sm">
            Esta biblioteca usa {curriculumFramework}.{' '}
            {curriculumFramework === 'BNCC'
              ? 'Confira os vínculos já preenchidos antes de publicar.'
              : 'Complete as referências desse currículo antes de publicar.'}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="rounded-xl border border-destructive/30 p-3 text-sm">
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy || !selected} onClick={prepare}>
            {busy ? <Spinner /> : <Plus className="size-4" />}
            {job.current ? 'Continuar preparação' : 'Preparar rascunho'}
          </Button>
          {job.current?.draft ? (
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => {
                const draft = job.current?.draft
                if (draft) onOpenDraft(draft.id, draft.activityId)
              }}
            >
              Abrir rascunho iniciado
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
