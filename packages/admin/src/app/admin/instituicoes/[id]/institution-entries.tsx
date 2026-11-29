'use client'

import {
  type InstitutionStaffEntryView,
  normalizeStaffEntryReason,
} from '@sistemazero/core/institutions'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent } from '@sistemazero/ui/card'
import { Field } from '@sistemazero/ui/label'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import { useState } from 'react'
import { apiSend } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { institutionErrorMessage } from '@/lib/institutions'

const MAX_REASON = 500

/**
 * As entradas da equipe do Sistema Zero no espaço da instituição: toda entrada fica registrada,
 * sempre com o motivo (10 a 500 caracteres). A área das instituições chega num lote seguinte; por
 * ora, "Entrar no espaço" registra a entrada e diz que ela ficou registrada.
 */
export function InstitutionEntries({
  institutionId,
  entries,
  onChanged,
}: {
  institutionId: string
  entries: InstitutionStaffEntryView[]
  onChanged: () => void
}) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [recorded, setRecorded] = useState(false)

  async function enter(event: React.FormEvent) {
    event.preventDefault()
    setRecorded(false)
    const normalized = normalizeStaffEntryReason(reason)
    if (!normalized) {
      setError('Escreva o motivo da entrada, com 10 a 500 caracteres.')
      return
    }
    setError(null)
    setSaving(true)
    try {
      await apiSend(`/api/admin/institutions/${institutionId}/entries`, 'POST', {
        reason: normalized,
      })
      setReason('')
      setRecorded(true)
      onChanged()
    } catch (err) {
      setError(institutionErrorMessage(err, 'Não foi possível registrar a entrada.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section aria-labelledby="inst-entradas" className="space-y-3">
      <div className="space-y-1">
        <h2 id="inst-entradas" className="font-semibold text-lg">
          Entradas da equipe
        </h2>
        <p className="text-muted-foreground text-sm">
          Toda entrada de alguém da equipe do Sistema Zero no espaço da instituição fica registrada,
          com o motivo.
        </p>
      </div>
      <Card>
        <CardContent className="space-y-4 p-4">
          <form noValidate onSubmit={enter} aria-label="Entrar no espaço" className="space-y-3">
            <Field
              label="Motivo da entrada"
              htmlFor="inst-motivo"
              error={error ?? undefined}
              hint={`De 10 a ${MAX_REASON} caracteres. Ex.: a gestora pediu ajuda para montar as turmas.`}
            >
              <Textarea
                id="inst-motivo"
                value={reason}
                maxLength={MAX_REASON}
                rows={3}
                onChange={(e) => {
                  setReason(e.target.value)
                  setRecorded(false)
                }}
              />
            </Field>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={saving} aria-busy={saving || undefined}>
                {saving ? <Spinner /> : null}
                Entrar no espaço
              </Button>
              <span className="text-muted-foreground text-xs tabular-nums">
                {reason.length} de {MAX_REASON}
              </span>
            </div>
          </form>
          <div role="status" aria-live="polite">
            {recorded ? (
              <p className="rounded-xl bg-success/15 px-4 py-3 text-sm text-success-foreground">
                <b>Entrada registrada.</b> A área das instituições ainda está sendo preparada:
                quando ela abrir, este botão leva direto ao espaço.
              </p>
            ) : null}
          </div>
          <div className="space-y-2 border-t pt-4">
            <h3 className="font-medium text-sm">Últimas entradas</h3>
            {entries.length === 0 ? (
              <p className="text-muted-foreground text-sm">Ninguém da equipe entrou ainda.</p>
            ) : (
              <ul className="space-y-3">
                {entries.map((entry) => (
                  <li key={entry.id} className="text-sm">
                    <p>
                      <span className="font-medium">{entry.actorName ?? 'Alguém da equipe'}</span>{' '}
                      <span className="text-muted-foreground">· {formatDate(entry.createdAt)}</span>
                    </p>
                    <p className="text-muted-foreground">{entry.reason}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </CardContent>
      </Card>
    </section>
  )
}
