'use client'

import {
  type InstitutionKind,
  type InstitutionStaffEntryView,
  isInstitutionAreaKind,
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
 * O endereço do espaço na comunidade adulta (lote 19): `<COMMUNITY_URL>/instituicao/<id>`, só numa
 * clínica ou num projeto (a escola ainda não tem área) e com a URL da comunidade. Senão, `null`.
 */
export function institutionSpaceHref(input: {
  communityUrl: string | null | undefined
  kind: InstitutionKind | undefined
  institutionId: string
}): string | null {
  const base = input.communityUrl?.trim().replace(/\/+$/, '')
  if (!base || !isInstitutionAreaKind(input.kind)) return null
  return `${base}/instituicao/${encodeURIComponent(input.institutionId)}`
}

/**
 * As entradas da equipe do Sistema Zero no espaço da instituição: toda entrada fica registrada,
 * sempre com o motivo (10 a 500 caracteres). Lote 19 (regra adotada 109): a entrada abre o espaço
 * na comunidade. Depois de registrar, numa clínica ou num projeto e com o `COMMUNITY_URL`, o recado
 * traz "Abrir o espaço na comunidade" (nova aba): a pessoa entra com a própria conta da equipe, só
 * para olhar, por 2 horas (quem confere a visita é o serviço). Escola, ou sem a URL, só "Entrada
 * registrada.".
 */
export function InstitutionEntries({
  institutionId,
  kind,
  communityUrl = null,
  entries,
  onChanged,
}: {
  institutionId: string
  /** O tipo da instituição (só clínica e projeto têm área no lote 19). */
  kind?: InstitutionKind
  /** A base da comunidade adulta (`COMMUNITY_URL`); sem ela, o link não aparece. */
  communityUrl?: string | null
  entries: InstitutionStaffEntryView[]
  onChanged: () => void
}) {
  const spaceHref = institutionSpaceHref({ communityUrl, kind, institutionId })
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
              <div className="space-y-1 rounded-xl bg-success/15 px-4 py-3 text-sm text-success-foreground">
                <p>
                  <b>Entrada registrada.</b>
                  {spaceHref ? (
                    <>
                      {' '}
                      <a
                        href={spaceHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold underline underline-offset-4"
                      >
                        Abrir o espaço na comunidade
                      </a>
                    </>
                  ) : null}
                </p>
                {spaceHref ? (
                  <p>Abre na comunidade com a sua conta da equipe, só para olhar, por 2 horas.</p>
                ) : null}
              </div>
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
