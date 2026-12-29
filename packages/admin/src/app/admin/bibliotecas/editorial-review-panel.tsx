'use client'

import type {
  ActivityDraftContent,
  ActivityPreviewView,
  CriterionObservation,
  EditorialCriterionObservation,
  EditorialReviewView,
} from '@sistemazero/core/activity-library'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import { useRef, useState } from 'react'
import {
  activityErrorIssues,
  activityErrorMessage,
  activityRequest,
  defaultObservations,
  formatDateTime,
  OBSERVATION_LABELS,
  pendingRequestIds,
} from '@/lib/activity-library'
import { ErrorNote } from './activity-fields'

const DECISION_LABELS = {
  approved: 'Aprovada',
  changes_requested: 'Pede mudanças',
} as const

/**
 * Revisão editorial da prévia: para cada variante e critério, se o projeto base e a solução
 * cumprem. O servidor recusa quem salvou o rascunho e confere a lacuna autoral.
 */
export function EditorialReviewPanel({
  preview,
  content,
  reviews,
  canWrite,
  userId,
  onRecorded,
}: {
  preview: ActivityPreviewView
  content: ActivityDraftContent
  reviews: readonly EditorialReviewView[]
  canWrite: boolean
  userId: string
  onRecorded: (review: EditorialReviewView) => void
}) {
  const [decision, setDecision] = useState<keyof typeof DECISION_LABELS>('approved')
  const [summary, setSummary] = useState('')
  const [observations, setObservations] = useState<EditorialCriterionObservation[]>(() =>
    defaultObservations(content),
  )
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<{
    message: string
    issues: ReturnType<typeof activityErrorIssues>
  } | null>(null)
  const ids = useRef(pendingRequestIds())
  const interactiveVariants = new Set(
    content.variants
      .filter((variant) => variant.modality === 'interactive')
      .map((variant) => variant.id),
  )

  const criterionText = new Map(
    content.criteria.map((criterion, index) => [
      criterion.id,
      `Critério ${index + 1}${criterion.statement ? `: ${criterion.statement}` : ''}`,
    ]),
  )
  const variantText = new Map(
    content.variants.map((variant, index) => [
      variant.id,
      `Variante ${index + 1}${variant.title ? `: ${variant.title}` : ''}`,
    ]),
  )

  function update(index: number, change: Partial<EditorialCriterionObservation>) {
    setObservations((items) =>
      items.map((item, itemIndex) => (itemIndex === index ? { ...item, ...change } : item)),
    )
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const body = {
      previewId: preview.id,
      contentSha256: preview.contentSha256,
      decision,
      summary: summary.trim(),
      criteria: observations,
    }
    const requestId = ids.current.idFor(JSON.stringify(body))
    setBusy(true)
    setFailure(null)
    try {
      const review = await activityRequest<EditorialReviewView>(
        `/previews/${preview.id}/reviews`,
        'POST',
        { requestId, ...body },
      )
      ids.current.settle()
      onRecorded(review)
      setSummary('')
    } catch (error) {
      setFailure({ message: activityErrorMessage(error), issues: activityErrorIssues(error) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Revisão editorial</CardTitle>
        <CardDescription>
          {interactiveVariants.size
            ? 'Outra pessoa da equipe, que não salvou este rascunho, confere enunciados, exemplos, regras e respostas válidas. Registre o que uma tentativa incompleta e uma solução válida mostram em cada critério.'
            : 'Outra pessoa da equipe, que não salvou este rascunho, abre o projeto base e a solução e diz o que cada um cumpre.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 text-sm">
        {reviews.length === 0 ? (
          <p className="text-muted-foreground">Nenhuma revisão desta prévia ainda.</p>
        ) : (
          <ul className="space-y-2">
            {reviews.map((review) => (
              <li key={review.id} className="rounded-xl border border-border p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={review.decision === 'approved' ? 'success' : 'warning'}>
                    {DECISION_LABELS[review.decision]}
                  </Badge>
                  <span className="text-muted-foreground">
                    {review.reviewerId === userId ? 'Você' : 'Outra pessoa da equipe'} ·{' '}
                    {formatDateTime(review.createdAt)}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-line">{review.summary}</p>
              </li>
            ))}
          </ul>
        )}

        {canWrite ? (
          <form className="space-y-4" onSubmit={submit}>
            <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
              <Field label="Decisão" htmlFor="review-decision">
                <Select
                  id="review-decision"
                  value={decision}
                  disabled={busy}
                  onChange={(event) =>
                    setDecision(event.target.value as keyof typeof DECISION_LABELS)
                  }
                >
                  {Object.entries(DECISION_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Resumo da revisão" htmlFor="review-summary">
                <Textarea
                  id="review-summary"
                  rows={2}
                  maxLength={4000}
                  value={summary}
                  disabled={busy}
                  onChange={(event) => setSummary(event.target.value)}
                />
              </Field>
            </div>
            <div className="space-y-3">
              {observations.map((observation, index) => (
                <fieldset
                  key={`${observation.variantId}:${observation.criterionId}`}
                  className="grid min-w-0 gap-2 rounded-xl border border-border p-3 sm:grid-cols-[1fr_9rem_9rem]"
                >
                  <legend className="px-1 font-medium">
                    {variantText.get(observation.variantId)} ›{' '}
                    {criterionText.get(observation.criterionId)}
                  </legend>
                  <ObservationSelect
                    label={
                      interactiveVariants.has(observation.variantId)
                        ? 'Tentativa incompleta'
                        : 'Projeto base'
                    }
                    id={`review-${index}-baseline`}
                    value={observation.baseline}
                    disabled={busy}
                    onChange={(baseline) => update(index, { baseline })}
                  />
                  <ObservationSelect
                    label={
                      interactiveVariants.has(observation.variantId) ? 'Resposta válida' : 'Solução'
                    }
                    id={`review-${index}-solution`}
                    value={observation.solution}
                    disabled={busy}
                    onChange={(solution) => update(index, { solution })}
                  />
                  <Input
                    aria-label="Observação"
                    placeholder="Observação (opcional)"
                    className="sm:col-span-3"
                    maxLength={2000}
                    value={observation.note}
                    disabled={busy}
                    onChange={(event) => update(index, { note: event.target.value })}
                  />
                </fieldset>
              ))}
            </div>
            <ErrorNote message={failure?.message ?? null} issues={failure?.issues} />
            <Button
              type="submit"
              disabled={busy || summary.trim().length === 0 || observations.length === 0}
            >
              {busy ? <Spinner /> : null} Registrar a revisão
            </Button>
          </form>
        ) : null}
      </CardContent>
    </Card>
  )
}

function ObservationSelect({
  label,
  id,
  value,
  disabled,
  onChange,
}: {
  label: string
  id: string
  value: CriterionObservation
  disabled: boolean
  onChange: (value: CriterionObservation) => void
}) {
  return (
    <label className="flex flex-col gap-1 sm:col-start-auto" htmlFor={id}>
      <span className="text-muted-foreground">{label}</span>
      <Select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as CriterionObservation)}
      >
        {Object.entries(OBSERVATION_LABELS).map(([option, text]) => (
          <option key={option} value={option}>
            {text}
          </option>
        ))}
      </Select>
    </label>
  )
}
