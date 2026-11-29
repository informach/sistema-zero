'use client'

import {
  type InstitutionDetailView,
  type InstitutionMuralView,
  MURAL_PENDING_SYNC_MESSAGE,
  muralAdminTexts,
  normalizeStaffEntryReason,
} from '@sistemazero/core/institutions'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent } from '@sistemazero/ui/card'
import { Field } from '@sistemazero/ui/label'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { LoadError } from '@/components/admin/empty-state'
import { apiGet, apiSend } from '@/lib/api'
import { institutionErrorMessage } from '@/lib/institutions'

const MAX_REASON = 500
const REASON_ISSUE = `Escreva o motivo, de 10 a ${MAX_REASON} caracteres.`

/**
 * O mural da instituição (Famílias e Escolas, lote 17; contrato
 * `docs/familias-e-escolas/contratos/lote-17-mural.md`, seções 12.4 e 13.5). A E6 ("Mural da
 * clínica") mora aqui até o Lote 19 (regra adotada 42): a equipe liga e desliga o mural da clínica
 * a pedido, sempre com o motivo (o mesmo do "Entrar no espaço", de 10 a 500), que o serviço grava
 * como entrada da equipe. Escola e projeto ficam sempre com o mural ligado, sem botão. As frases
 * saem do core (`muralAdminTexts`, `MURAL_PENDING_SYNC_MESSAGE`). A leitura é da equipe; mudar é
 * de Admin.
 */
export function InstitutionMural({
  institution,
  canWrite,
  onChanged,
}: {
  institution: Pick<InstitutionDetailView, 'id' | 'name'>
  canWrite: boolean
  /** Ligar ou desligar grava uma entrada da equipe: a página relê as entradas. */
  onChanged: () => void
}) {
  const [view, setView] = useState<InstitutionMuralView | null>(null)
  const [failed, setFailed] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const base = `/api/admin/institutions/${institution.id}/mural`

  const load = useCallback(async () => {
    setFailed(false)
    try {
      setView(await apiGet<InstitutionMuralView>(base))
    } catch {
      setFailed(true)
    }
  }, [base])

  useEffect(() => {
    void load()
  }, [load])

  function closeForm() {
    setFormOpen(false)
    setReason('')
    setReasonError(null)
    setFormError(null)
  }

  async function toggle(event: React.FormEvent) {
    event.preventDefault()
    if (!view) return
    setFormError(null)
    const why = normalizeStaffEntryReason(reason)
    if (!why) {
      setReasonError(REASON_ISSUE)
      return
    }
    setReasonError(null)
    const on = !view.on
    setSaving(true)
    try {
      setView(await apiSend<InstitutionMuralView>(base, 'POST', { on, reason: why }))
      toast.success(on ? 'Mural ligado.' : 'Mural desligado.')
      closeForm()
      onChanged()
    } catch (err) {
      setFormError(institutionErrorMessage(err, 'Não foi possível mudar o mural agora.'))
      // O estado pode ter mudado por outra pessoa (ou a escola não liga): a tela lê de novo.
      void load()
    } finally {
      setSaving(false)
    }
  }

  const texts = view
    ? muralAdminTexts({
        kind: view.kind,
        name: institution.name,
        on: view.on,
        consents: view.consents,
      })
    : null
  // Só a clínica liga e desliga (o servidor diz em `toggleable`), e só Admin muda.
  const action = view?.toggleable && canWrite ? texts?.action : null

  return (
    <section aria-labelledby="inst-mural" className="space-y-3">
      <div className="space-y-1">
        <h2 id="inst-mural" className="font-semibold text-lg">
          Mural
        </h2>
        <p className="text-muted-foreground text-sm">
          O mural de jogos das crianças com vínculo com a instituição.
        </p>
      </div>
      <Card>
        <CardContent className="space-y-4 p-4">
          {failed ? (
            <LoadError what="o mural" onRetry={() => void load()} />
          ) : view === null || texts === null ? (
            <div className="flex justify-center p-4">
              <Spinner />
            </div>
          ) : (
            <>
              <p className="text-sm" data-testid="mural-estado">
                {texts.status}
              </p>
              {view.pendingSync ? (
                <p className="text-muted-foreground text-sm" data-testid="mural-preparando">
                  {MURAL_PENDING_SYNC_MESSAGE}
                </p>
              ) : null}

              {action && !formOpen ? (
                <Button
                  type="button"
                  size="sm"
                  variant={view.on ? 'outline' : 'default'}
                  onClick={() => {
                    setFormOpen(true)
                    setFormError(null)
                  }}
                >
                  {action}
                </Button>
              ) : null}

              {action && formOpen ? (
                <form
                  noValidate
                  onSubmit={toggle}
                  aria-label={action}
                  className="space-y-3 rounded-xl border p-4"
                >
                  <Field
                    label="Por que a equipe está mudando o mural"
                    htmlFor="inst-mural-motivo"
                    error={reasonError ?? undefined}
                    hint={`Fica registrado. De 10 a ${MAX_REASON} caracteres. Ex.: a coordenação da clínica pediu por e-mail.`}
                  >
                    <Textarea
                      id="inst-mural-motivo"
                      value={reason}
                      maxLength={MAX_REASON}
                      rows={3}
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </Field>
                  {formError ? (
                    <p
                      role="alert"
                      className="rounded-xl bg-destructive/10 px-4 py-3 text-destructive text-sm"
                    >
                      {formError}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-3">
                    <Button type="submit" disabled={saving} aria-busy={saving || undefined}>
                      {saving ? <Spinner /> : null}
                      {action}
                    </Button>
                    <Button type="button" variant="ghost" disabled={saving} onClick={closeForm}>
                      Voltar
                    </Button>
                    <span className="text-muted-foreground text-xs tabular-nums">
                      {reason.length} de {MAX_REASON}
                    </span>
                  </div>
                </form>
              ) : null}

              {/* A recusa sem o formulário à vista (ex.: a releitura mostrou que não é clínica). */}
              {formError && !(action && formOpen) ? (
                <p
                  role="alert"
                  className="rounded-xl bg-destructive/10 px-4 py-3 text-destructive text-sm"
                >
                  {formError}
                </p>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
