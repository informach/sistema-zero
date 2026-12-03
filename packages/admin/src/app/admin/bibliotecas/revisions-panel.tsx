'use client'

import type {
  ActivityRevisionView,
  ActivityWithdrawalReason,
} from '@sistemazero/core/activity-library'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@sistemazero/ui/card'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Textarea } from '@sistemazero/ui/textarea'
import { useRef, useState } from 'react'
import { useConfirm } from '@/components/admin/use-confirm'
import {
  activityErrorIssues,
  activityErrorMessage,
  activityRequest,
  formatDateTime,
  pendingRequestIds,
  WITHDRAWAL_REASON_LABELS,
} from '@/lib/activity-library'
import { ErrorNote } from './activity-fields'

/** As revisões publicadas da atividade e a retirada com motivo, impacto e substituta. */
export function RevisionsPanel({
  revisions,
  canWrite,
  onWithdrawn,
}: {
  revisions: readonly ActivityRevisionView[]
  canWrite: boolean
  onWithdrawn: () => void
}) {
  const [withdrawing, setWithdrawing] = useState<string | null>(null)
  const sorted = [...revisions].sort((a, b) => b.number - a.number)
  const currentRevisionId = revisions.find((revision) => revision.current)?.id ?? null

  return (
    <Card>
      <CardHeader>
        <CardTitle>Revisões publicadas</CardTitle>
        <CardDescription>
          Cada publicação é uma revisão que não muda mais. Retirar por segurança bloqueia quem está
          no meio da atividade; os outros motivos deixam terminar.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {sorted.length === 0 ? (
          <p className="text-muted-foreground">Nada publicado ainda.</p>
        ) : (
          sorted.map((revision) => (
            <div key={revision.id} className="rounded-xl border border-border p-3">
              <div className="flex flex-wrap items-center gap-2">
                <b>Revisão {revision.number}</b>
                {revision.current ? <Badge variant="success">Vigente</Badge> : null}
                {revision.withdrawal ? (
                  <Badge variant="destructive">
                    Retirada: {WITHDRAWAL_REASON_LABELS[revision.withdrawal.reason]}
                  </Badge>
                ) : null}
                <span className="text-muted-foreground">
                  {revision.title} · publicada em {formatDateTime(revision.publishedAt)}
                </span>
              </div>
              {revision.withdrawal ? (
                <p className="mt-2 whitespace-pre-line text-muted-foreground">
                  {revision.withdrawal.impact}
                </p>
              ) : canWrite && withdrawing !== revision.id ? (
                <Button
                  className="mt-2"
                  variant="outline"
                  size="sm"
                  onClick={() => setWithdrawing(revision.id)}
                >
                  Retirar esta revisão
                </Button>
              ) : null}
              {withdrawing === revision.id ? (
                <WithdrawForm
                  revision={revision}
                  replacements={sorted.filter(
                    // O Members só aceita substituta POSTERIOR da mesma atividade.
                    (other) => other.number > revision.number && other.withdrawal === null,
                  )}
                  expectedCurrentRevisionId={currentRevisionId}
                  onCancel={() => setWithdrawing(null)}
                  onDone={() => {
                    setWithdrawing(null)
                    onWithdrawn()
                  }}
                />
              ) : null}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}

function WithdrawForm({
  revision,
  replacements,
  expectedCurrentRevisionId,
  onCancel,
  onDone,
}: {
  revision: ActivityRevisionView
  replacements: readonly ActivityRevisionView[]
  expectedCurrentRevisionId: string | null
  onCancel: () => void
  onDone: () => void
}) {
  const [reason, setReason] = useState<ActivityWithdrawalReason>('correction')
  const [impact, setImpact] = useState('')
  const [replacementRevisionId, setReplacement] = useState('')
  const [failure, setFailure] = useState<{
    message: string
    issues: ReturnType<typeof activityErrorIssues>
  } | null>(null)
  const ids = useRef(pendingRequestIds())
  const { confirm, confirmDialog } = useConfirm()
  const trimmed = impact.trim()

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const body = {
      revisionId: revision.id,
      expectedCurrentRevisionId,
      reason,
      impact: trimmed,
      replacementRevisionId: replacementRevisionId || null,
    }
    confirm({
      title: `Retirar a revisão ${revision.number}?`,
      message:
        reason === 'safety'
          ? 'Por segurança: quem está fazendo esta revisão deixa de conseguir abrir. A retirada não se desfaz.'
          : 'Quem já abriu esta revisão continua até o fim. A retirada não se desfaz.',
      confirmText: 'Retirar',
      confirmVariant: 'destructive',
      onConfirm: async () => {
        setFailure(null)
        try {
          await activityRequest(`/revisions/${revision.id}/withdraw`, 'POST', {
            requestId: ids.current.idFor(JSON.stringify(body)),
            ...body,
          })
          ids.current.settle()
          onDone()
        } catch (error) {
          setFailure({ message: activityErrorMessage(error), issues: activityErrorIssues(error) })
        }
      },
    })
  }

  return (
    <>
      {confirmDialog}
      <form className="mt-3 space-y-3" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Motivo" htmlFor={`withdraw-${revision.id}-reason`}>
            <Select
              id={`withdraw-${revision.id}-reason`}
              value={reason}
              onChange={(event) => setReason(event.target.value as ActivityWithdrawalReason)}
            >
              {Object.entries(WITHDRAWAL_REASON_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Substituta" htmlFor={`withdraw-${revision.id}-replacement`}>
            <Select
              id={`withdraw-${revision.id}-replacement`}
              value={replacementRevisionId}
              onChange={(event) => setReplacement(event.target.value)}
            >
              <option value="">Nenhuma</option>
              {replacements.map((other) => (
                <option key={other.id} value={other.id}>
                  Revisão {other.number}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field
          label="Impacto"
          htmlFor={`withdraw-${revision.id}-impact`}
          hint="De 20 a 2000 caracteres: o que muda para quem usa a atividade."
        >
          <Textarea
            id={`withdraw-${revision.id}-impact`}
            rows={3}
            maxLength={2000}
            value={impact}
            onChange={(event) => setImpact(event.target.value)}
          />
        </Field>
        <ErrorNote message={failure?.message ?? null} issues={failure?.issues} />
        <div className="flex gap-2">
          <Button type="submit" variant="destructive" disabled={trimmed.length < 20}>
            Retirar
          </Button>
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
        </div>
      </form>
    </>
  )
}
