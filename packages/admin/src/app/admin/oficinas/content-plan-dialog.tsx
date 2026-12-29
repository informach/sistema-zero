'use client'
import {
  LIVE_CONTENT_PURPOSE_LABELS,
  type LiveContentPlanChoice,
  type LiveContentPurpose,
  type LivePublishedLessonParts,
  type LiveSessionContentPlan,
} from '@sistemazero/core/live'
import { liveRequest } from '@sistemazero/member-shell/lib/live/client'
import { Button, Dialog } from '@sistemazero/ui'
import { useEffect, useId, useState } from 'react'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'

/** O que o members devolve em `GET /members/admin/live/sessions/:id/content-plan`. */
export interface ContentPlanRead {
  sessionId: string
  lessonId: string
  plan: LiveSessionContentPlan | null
  published: LivePublishedLessonParts | null
  stale: boolean
}

type Choice = LiveContentPurpose | 'out'

const CHOICE_LABELS: Record<Choice, string> = {
  required: LIVE_CONTENT_PURPOSE_LABELS.required,
  enrichment: LIVE_CONTENT_PURPOSE_LABELS.enrichment,
  out: 'Fora deste encontro',
}

/** As escolhas da tela a partir do plano fixado (parte que saiu da aula não aparece). */
export function initialChoices(read: ContentPlanRead): Record<string, Choice> {
  const sections = read.published?.sections ?? []
  if (!read.plan)
    return Object.fromEntries(sections.map((section) => [section.id, 'required' as const]))
  const planned = new Map(read.plan.parts.map((part) => [part.sectionId, part.purpose]))
  return Object.fromEntries(
    sections.map((section) => [section.id, planned.get(section.id) ?? ('out' as const)]),
  )
}

/** O corpo do POST: as partes escolhidas, na ordem da publicação. */
export function choicesPayload(
  read: ContentPlanRead,
  choices: Record<string, Choice>,
): LiveContentPlanChoice[] {
  return (read.published?.sections ?? []).flatMap((section) => {
    const purpose = choices[section.id]
    return purpose && purpose !== 'out' ? [{ sectionId: section.id, purpose }] : []
  })
}

/**
 * O plano de conteúdo de um encontro (proposta Família, Etapa 4): quais partes da aula publicada
 * o encontro dá e se cada uma é obrigatória ou de enriquecimento. A turma nasce com todas as
 * partes obrigatórias; salvar aqui fixa a aula como está publicada agora (é também a revisão
 * depois que a aula muda). O conteúdo da aula se edita em Cursos, nunca aqui.
 */
export function ContentPlanDialog({
  sessionId,
  title,
  canWrite,
  onClose,
  onSaved,
}: {
  sessionId: string
  title: string
  canWrite: boolean
  onClose(): void
  onSaved(message: string): void
}) {
  const [read, setRead] = useState<ContentPlanRead | null>(null)
  const [choices, setChoices] = useState<Record<string, Choice>>({})
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const fieldId = useId()
  useEffect(() => {
    const controller = new AbortController()
    liveRequest<ContentPlanRead>(
      `/api/admin/live/sessions/${sessionId}/content-plan`,
      undefined,
      'GET',
      controller.signal,
    )
      .then((result) => {
        setRead(result)
        setChoices(initialChoices(result))
      })
      .catch((cause) => {
        if (!controller.signal.aborted)
          setError(cause instanceof Error ? cause.message : 'Não conseguimos abrir o plano.')
      })
    return () => controller.abort()
  }, [sessionId])

  const parts = read ? choicesPayload(read, choices) : []
  const hasRequired = parts.some((part) => part.purpose === 'required')

  async function save() {
    if (!read) return
    setBusy(true)
    setError(null)
    try {
      await liveRequest(`/api/admin/live/sessions/${sessionId}/content-plan`, { parts }, 'POST')
      onSaved(`Plano do encontro salvo: ${parts.length} parte(s) de ${title}.`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não deu para salvar. Tente de novo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Plano do encontro · ${title}`}
      description="As partes da aula publicada que este encontro dá. A ordem é a da aula."
      className="max-w-2xl"
    >
      <div className="space-y-4">
        {canWrite ? null : <ReadOnlyNotice />}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {!read && !error ? (
          <p role="status" className="text-sm text-muted-foreground">
            Carregando o plano…
          </p>
        ) : null}
        {read?.stale ? (
          <p role="status" className="rounded-lg bg-warning/15 p-3 text-sm">
            A aula foi publicada de novo depois deste plano. A sala continua com o plano salvo.
            Confira as partes e salve para o encontro passar a usar a aula como está agora.
          </p>
        ) : null}
        {read && !read.published ? (
          <p className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
            A aula deste encontro não está publicada agora. Publique em Cursos para mudar o plano.
          </p>
        ) : null}
        {read?.published ? (
          <ul className="space-y-2">
            {read.published.sections.map((section, index) => (
              <li
                key={section.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm"
              >
                <label className="min-w-0 font-medium" htmlFor={`${fieldId}-${section.id}`}>
                  {index + 1}. {section.title}
                </label>
                <select
                  id={`${fieldId}-${section.id}`}
                  className="min-h-10 rounded-md border bg-background px-3 text-sm"
                  disabled={busy || !canWrite}
                  value={choices[section.id] ?? 'out'}
                  onChange={(event) =>
                    setChoices((current) => ({
                      ...current,
                      [section.id]: event.target.value as Choice,
                    }))
                  }
                >
                  {(Object.keys(CHOICE_LABELS) as Choice[]).map((choice) => (
                    <option key={choice} value={choice}>
                      {CHOICE_LABELS[choice]}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        ) : null}
        {read?.published && !hasRequired ? (
          <p className="text-sm text-muted-foreground">
            Marque ao menos uma parte como obrigatória.
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Fechar
          </Button>
          <Button
            onClick={() => void save()}
            disabled={busy || !canWrite || !read?.published || !hasRequired}
          >
            Salvar plano
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
