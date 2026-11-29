'use client'

import {
  CHILD_NAME_ISSUE,
  COURTESY_COUNT_FOOTNOTE,
  COURTESY_PAYERS_PER_SLOT,
  courtesyCountSentence,
  courtesyItemSentence,
  type IndicateCourtesyResult,
  type InstitutionCourtesyAdminView,
  type InstitutionDetailView,
  normalizeChildName,
  normalizeInvitationEmail,
  normalizeStaffEntryReason,
} from '@sistemazero/core/institutions'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { LoadError } from '@/components/admin/empty-state'
import { useConfirm } from '@/components/admin/use-confirm'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import {
  type AdminCourtesyItem,
  courtesyBlockedText,
  courtesyFormNote,
  courtesyFreeSlots,
  courtesyFreeSlotsText,
  courtesyGrantIssue,
  courtesyGrantsText,
  courtesyIndicatedByText,
  courtesyIndicatedMessage,
  courtesyStopDialog,
  institutionErrorMessage,
  oldestActiveCode,
} from '@/lib/institutions'

const MAX_REASON = 500
const EMAIL_ISSUE = 'Confira o e-mail do responsável.'
const REASON_ISSUE = `Escreva o motivo, de 10 a ${MAX_REASON} caracteres.`

/** Os erros que dizem que a lista ficou para trás: a tela lê de novo. */
const STALE_CODES = new Set([
  'COURTESY_STATE',
  'COURTESY_NOT_FOUND',
  'COURTESY_NO_SLOT',
  'COURTESY_UNAVAILABLE',
])

type FieldErrors = { email?: string; childName?: string; reason?: string }

/**
 * O plano de cortesia da instituição (Famílias e Escolas, lote 16; contrato
 * `docs/familias-e-escolas/contratos/lote-16-cortesia.md`, seção 10.2). A tela E6 da instituição
 * mora aqui até o Lote 19 (regra adotada 42): a contagem do dia (o NÚMERO de famílias que pagam
 * pelo código, nunca quem paga), as vagas, "Contar de novo agora", indicar o bolsista a pedido da
 * instituição (com o motivo, que vira entrada da equipe), cancelar a indicação, parar a renovação e
 * a situação de cada cortesia. A leitura é da equipe; as ações são de Admin. As frases da contagem
 * e da situação saem do core, as mesmas da E6.
 */
export function InstitutionCourtesy({
  institution,
  canWrite,
  onChanged,
}: {
  institution: InstitutionDetailView
  canWrite: boolean
  /** A indicação da equipe grava uma entrada da equipe: a página relê as entradas. */
  onChanged: () => void
}) {
  const [view, setView] = useState<InstitutionCourtesyAdminView | null>(null)
  const [failed, setFailed] = useState(false)
  const [counting, setCounting] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [childName, setChildName] = useState('')
  const [reason, setReason] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [indicating, setIndicating] = useState(false)
  const [indicated, setIndicated] = useState<{ text: string; emailSent: boolean } | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const { confirm, confirmDialog } = useConfirm()
  const base = `/api/admin/institutions/${institution.id}`

  const load = useCallback(async () => {
    setFailed(false)
    try {
      setView(await apiGet<InstitutionCourtesyAdminView>(`${base}/courtesy`))
    } catch {
      setFailed(true)
    }
  }, [base])

  useEffect(() => {
    void load()
  }, [load])

  async function recount() {
    setCounting(true)
    try {
      setView(await apiSend<InstitutionCourtesyAdminView>(`${base}/courtesy/recount`, 'POST', {}))
      toast.success('Contagem feita agora.')
    } catch (error) {
      toast.error(institutionErrorMessage(error, 'Não foi possível contar agora.'))
    } finally {
      setCounting(false)
    }
  }

  async function indicate(event: React.FormEvent) {
    event.preventDefault()
    setFormError(null)
    setIndicated(null)
    const target = normalizeInvitationEmail(email)
    const name = normalizeChildName(childName)
    const why = normalizeStaffEntryReason(reason)
    const errors: FieldErrors = {
      ...(target ? {} : { email: EMAIL_ISSUE }),
      ...(name ? {} : { childName: CHILD_NAME_ISSUE }),
      ...(why ? {} : { reason: REASON_ISSUE }),
    }
    setFieldErrors(errors)
    if (!target || !name || !why) return
    setIndicating(true)
    try {
      const body = await apiSend<IndicateCourtesyResult>(`${base}/courtesies`, 'POST', {
        email: target,
        childName: name,
        reason: why,
      })
      setIndicated({
        emailSent: body.emailSent,
        text: courtesyIndicatedMessage({
          emailSent: body.emailSent,
          email: target,
          code: oldestActiveCode(institution.codes),
        }),
      })
      setEmail('')
      setChildName('')
      setReason('')
      setFormOpen(false)
      void load()
      onChanged()
    } catch (err) {
      const error = err as Partial<ApiError>
      setFormError(institutionErrorMessage(error, 'Não foi possível indicar agora.'))
      if (error.code && STALE_CODES.has(error.code)) void load()
    } finally {
      setIndicating(false)
    }
  }

  async function act(item: AdminCourtesyItem, action: 'cancel' | 'stop') {
    setBusy(item.id)
    try {
      await apiSend(`${base}/courtesies/${item.id}/${action}`, 'POST', {})
      toast.success(
        action === 'cancel'
          ? `Indicação de ${item.childName} cancelada.`
          : `A renovação do plano de cortesia de ${item.childName} foi parada.`,
      )
      void load()
    } catch (err) {
      const error = err as Partial<ApiError>
      toast.error(
        institutionErrorMessage(
          error,
          action === 'cancel'
            ? 'Não foi possível cancelar a indicação.'
            : 'Não foi possível parar a renovação.',
        ),
      )
      if (error.code && STALE_CODES.has(error.code)) void load()
    } finally {
      setBusy(null)
    }
  }

  function askStop(item: AdminCourtesyItem) {
    const dialog = courtesyStopDialog(item)
    confirm({
      title: dialog.title,
      message: dialog.message,
      confirmText: 'Parar a renovação',
      cancelText: 'Voltar',
      confirmVariant: 'destructive',
      onConfirm: () => act(item, 'stop'),
    })
  }

  const name = view?.institution.name ?? institution.name
  const free = view ? courtesyFreeSlots(view) : 0
  const freeText = courtesyFreeSlotsText(free)
  const blockedText = view ? courtesyBlockedText(view.indicateBlocked, name) : null

  return (
    <section aria-labelledby="inst-cortesia" className="space-y-3">
      <div className="space-y-1">
        <h2 id="inst-cortesia" className="font-semibold text-lg">
          Plano de cortesia
        </h2>
        <p className="text-muted-foreground text-sm">
          A cada {COURTESY_PAYERS_PER_SLOT} famílias pagantes pelo código, a instituição ganha um
          plano de cortesia para o bolsista. A equipe indica aqui, a pedido da instituição.
        </p>
      </div>
      <Card>
        <CardContent className="space-y-4 p-4">
          {failed ? (
            <LoadError what="o plano de cortesia" onRetry={() => void load()} />
          ) : view === null ? (
            <div className="flex justify-center p-4">
              <Spinner />
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm" data-testid="cortesia-contagem">
                    {courtesyCountSentence({
                      payingFamilies: view.payingFamilies,
                      countedOn: view.countedOn,
                      institutionName: name,
                    })}
                  </p>
                  <p className="text-muted-foreground text-xs">{COURTESY_COUNT_FOOTNOTE}</p>
                </div>
                {canWrite ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={counting}
                    aria-busy={counting || undefined}
                    onClick={() => void recount()}
                  >
                    {counting ? <Spinner /> : null}
                    Contar de novo agora
                  </Button>
                ) : null}
              </div>

              {freeText || blockedText ? (
                <div className="space-y-2">
                  {freeText ? <p className="font-medium text-sm">{freeText}</p> : null}
                  {blockedText ? (
                    <p className="text-muted-foreground text-sm">{blockedText}</p>
                  ) : null}
                  {canWrite && view.canIndicate && !formOpen ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setFormOpen(true)
                        setIndicated(null)
                      }}
                    >
                      Indicar o bolsista
                    </Button>
                  ) : null}
                </div>
              ) : null}

              {canWrite && formOpen ? (
                <form
                  noValidate
                  onSubmit={indicate}
                  aria-label="Indicar o bolsista"
                  className="space-y-3 rounded-xl border p-4"
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field
                      label="E-mail do responsável"
                      htmlFor="inst-cortesia-email"
                      error={fieldErrors.email}
                    >
                      <Input
                        id="inst-cortesia-email"
                        type="email"
                        value={email}
                        autoComplete="off"
                        placeholder="nome@exemplo.com.br"
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </Field>
                    <Field
                      label="Como a criança é chamada"
                      htmlFor="inst-cortesia-crianca"
                      error={fieldErrors.childName}
                    >
                      <Input
                        id="inst-cortesia-crianca"
                        value={childName}
                        autoComplete="off"
                        onChange={(e) => setChildName(e.target.value)}
                      />
                    </Field>
                  </div>
                  <Field
                    label="Por que a equipe está indicando"
                    htmlFor="inst-cortesia-motivo"
                    error={fieldErrors.reason}
                    hint={`Fica registrado. De 10 a ${MAX_REASON} caracteres.`}
                  >
                    <Textarea
                      id="inst-cortesia-motivo"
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
                    <Button type="submit" disabled={indicating} aria-busy={indicating || undefined}>
                      {indicating ? <Spinner /> : null}
                      Indicar e mandar o e-mail
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={indicating}
                      onClick={() => {
                        setFormOpen(false)
                        setFormError(null)
                        setFieldErrors({})
                      }}
                    >
                      Voltar
                    </Button>
                  </div>
                  <p className="text-muted-foreground text-sm">{courtesyFormNote(name)}</p>
                </form>
              ) : null}

              <div role="status" aria-live="polite">
                {indicated ? (
                  <p
                    className={
                      indicated.emailSent
                        ? 'rounded-xl bg-success/15 px-4 py-3 text-sm text-success-foreground'
                        : 'rounded-xl bg-warning-tint px-4 py-3 text-sm text-warning'
                    }
                  >
                    {indicated.text}
                  </p>
                ) : null}
              </div>

              {view.courtesies.length > 0 ? (
                <ul className="space-y-3 border-t pt-4" aria-label="Cortesias">
                  {view.courtesies.map((item) => {
                    const grants = courtesyGrantsText(item.grants)
                    const issue = courtesyGrantIssue(item.grants)
                    return (
                      <li key={item.id} className="space-y-1 text-sm">
                        <p>{courtesyItemSentence(item, COURTESY_PAYERS_PER_SLOT)}</p>
                        <p className="text-muted-foreground text-xs">
                          {courtesyIndicatedByText(item)}
                          {grants ? ` ${grants}` : ''}
                        </p>
                        {issue ? <p className="text-destructive text-xs">{issue}</p> : null}
                        {canWrite && item.status === 'indicada' ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            disabled={busy === item.id}
                            aria-label={`Cancelar a indicação: ${item.childName}`}
                            onClick={() => void act(item, 'cancel')}
                          >
                            Cancelar a indicação
                          </Button>
                        ) : null}
                        {canWrite && item.status === 'ativa' && !item.renewalStopped ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy === item.id}
                            aria-label={`Parar a renovação: ${item.childName}`}
                            onClick={() => askStop(item)}
                          >
                            Parar a renovação
                          </Button>
                        ) : null}
                      </li>
                    )
                  })}
                </ul>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>
      {confirmDialog}
    </section>
  )
}
