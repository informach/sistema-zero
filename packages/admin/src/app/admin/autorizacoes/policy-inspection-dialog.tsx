'use client'

import {
  CONSENT_POLICY_WITHDRAW_REASONS,
  type ConsentPolicyDocument,
  type ConsentPolicyInspection,
  ConsentPolicyInspectionSchema,
  ConsentPolicyPublicationReceiptSchema,
  ConsentPolicyWithdrawalReceiptSchema,
  type PublishConsentPolicyCommand,
  type WithdrawConsentPolicyCommand,
  WithdrawConsentPolicyCommandSchema,
} from '@sistemazero/core/consents'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useCommunityRequests } from '@/components/admin/community-page'
import { isCanceledCommunityRequest } from '@/lib/community-query'
import {
  CONSENT_CONTEXT_LABELS,
  CONSENT_PURPOSE_LABELS,
  consentPolicyError,
  POLICY_STATE_LABELS,
  policyConflict,
  WITHDRAW_REASON_LABELS,
} from '@/lib/consent-policies'
import { formatDate } from '@/lib/format'
import type { Platform } from '@/lib/platform'

export function PolicyInspectionDialog({
  policyId,
  audience,
  operatorId,
  onClose,
  onChanged,
  onClone,
  canCreateVersion,
}: {
  policyId: string
  audience: Platform
  operatorId: string
  onClose: () => void
  onChanged: (message: string) => void
  onClone: (document: ConsentPolicyDocument) => void
  canCreateVersion: boolean
}) {
  const { get, send } = useCommunityRequests(audience)
  const id = useId()
  const [inspection, setInspection] = useState<ConsentPolicyInspection | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reviewed, setReviewed] = useState(false)
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const loadVersion = useRef(0)
  const writing = useRef(false)
  const publication = useRef<PublishConsentPolicyCommand | null>(null)
  const withdrawal = useRef<WithdrawConsentPolicyCommand | null>(null)
  const load = useCallback(async () => {
    const version = ++loadVersion.current
    setLoading(true)
    setReviewed(false)
    try {
      const result = ConsentPolicyInspectionSchema.parse(
        await get<unknown>(`/api/consent-policies/${policyId}`),
      )
      if (result.document.policy.id !== policyId) throw new Error('Versão divergente.')
      if (version === loadVersion.current) setInspection(result)
    } catch (cause) {
      if (!isCanceledCommunityRequest(cause) && version === loadVersion.current) {
        setInspection(null)
        setError(consentPolicyError(cause))
      }
    } finally {
      if (version === loadVersion.current) setLoading(false)
    }
  }, [get, policyId])
  useEffect(() => {
    void load()
  }, [load])

  async function publish() {
    if (!inspection || !reviewed || loading || writing.current) return
    const { document, currentPolicyId } = inspection
    if (document.policy.state !== 'draft') return
    if (
      publication.current?.policyId !== policyId ||
      publication.current.expectedCurrentPolicyId !== currentPolicyId ||
      publication.current.textSha256 !== document.policy.textSha256
    )
      publication.current = {
        requestId: crypto.randomUUID(),
        policyId,
        expectedCurrentPolicyId: currentPolicyId,
        textSha256: document.policy.textSha256,
        reviewed: true,
      }
    const command = publication.current
    writing.current = true
    setSaving(true)
    setError(null)
    try {
      const receipt = ConsentPolicyPublicationReceiptSchema.parse(
        await send<unknown>(`/api/consent-policies/${policyId}/publish`, 'POST', command),
      )
      if (
        receipt.policyId !== policyId ||
        receipt.requestId !== command.requestId ||
        receipt.textSha256 !== command.textSha256 ||
        receipt.reviewedBy !== operatorId ||
        receipt.previousPolicyId !== command.expectedCurrentPolicyId
      )
        throw new Error('Publicação fora da revisão solicitada.')
      publication.current = null
      onChanged('Versão publicada. O texto anterior foi preservado no histórico.')
      await load()
    } catch (cause) {
      if (!isCanceledCommunityRequest(cause)) {
        setError(consentPolicyError(cause))
        if (policyConflict(cause)) await load()
      }
    } finally {
      writing.current = false
      setSaving(false)
    }
  }

  async function withdraw() {
    if (
      !inspection ||
      loading ||
      writing.current ||
      inspection.document.policy.state !== 'published'
    )
      return
    const parsed = WithdrawConsentPolicyCommandSchema.safeParse({
      requestId: withdrawal.current?.requestId ?? crypto.randomUUID(),
      policyId,
      textSha256: inspection.document.policy.textSha256,
      reason,
    })
    if (!parsed.success) {
      setError('Escolha o motivo da retirada.')
      return
    }
    if (
      withdrawal.current?.reason !== parsed.data.reason ||
      withdrawal.current.policyId !== policyId ||
      withdrawal.current.textSha256 !== parsed.data.textSha256
    )
      withdrawal.current = { ...parsed.data, requestId: crypto.randomUUID() }
    const command = withdrawal.current
    writing.current = true
    setSaving(true)
    setError(null)
    try {
      const receipt = ConsentPolicyWithdrawalReceiptSchema.parse(
        await send<unknown>(`/api/consent-policies/${policyId}/withdraw`, 'POST', command),
      )
      if (
        receipt.policyId !== policyId ||
        receipt.requestId !== command.requestId ||
        receipt.textSha256 !== command.textSha256 ||
        receipt.withdrawnBy !== operatorId ||
        receipt.reason !== command.reason
      )
        throw new Error('Retirada fora da solicitação.')
      withdrawal.current = null
      onChanged('Versão retirada. O histórico e as decisões das famílias foram preservados.')
      await load()
    } catch (cause) {
      if (!isCanceledCommunityRequest(cause)) {
        setError(consentPolicyError(cause))
        if (policyConflict(cause)) await load()
      }
    } finally {
      writing.current = false
      setSaving(false)
    }
  }
  const document = inspection?.document
  return (
    <Dialog
      open
      onClose={onClose}
      title="Revisar autorização"
      description="Confira o texto completo antes de disponibilizá-lo às famílias."
      className="max-w-3xl"
      footer={
        <div className="flex w-full flex-wrap justify-between gap-2">
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
          <div className="flex flex-wrap gap-2">
            {document ? (
              <Button
                variant="outline"
                disabled={saving || loading || !canCreateVersion}
                onClick={() => onClone(document)}
              >
                Criar outra versão
              </Button>
            ) : null}
            {document?.policy.state === 'draft' ? (
              <Button disabled={!reviewed || loading || saving} onClick={() => void publish()}>
                {saving ? <Spinner /> : null}Publicar versão revisada
              </Button>
            ) : null}
            {document?.policy.state === 'published' ? (
              <Button
                variant="destructive"
                disabled={!reason || loading || saving}
                onClick={() => void withdraw()}
              >
                {saving ? <Spinner /> : null}Retirar publicação
              </Button>
            ) : null}
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        {error ? (
          <div
            role="alert"
            className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm"
          >
            <p>{error}</p>
            <Button
              variant="outline"
              size="sm"
              disabled={saving || loading}
              onClick={() => {
                setError(null)
                void load()
              }}
            >
              Conferir estado atual
            </Button>
          </div>
        ) : null}
        {loading ? (
          <div role="status" className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
            <Spinner />
            Carregando a versão…
          </div>
        ) : null}
        {!loading && document && inspection ? (
          <>
            <div className="rounded-lg border bg-muted/30 p-4">
              <p className="font-semibold">{CONSENT_PURPOSE_LABELS[document.policy.purpose]}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {CONSENT_CONTEXT_LABELS[document.policy.contextKind]} ·{' '}
                {POLICY_STATE_LABELS[document.policy.state]}
              </p>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Versão das regras</dt>
                  <dd className="break-all font-medium">{document.policy.policyVersion}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Versão do texto</dt>
                  <dd className="break-all font-medium">{document.policy.textVersion}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Criada em</dt>
                  <dd>{formatDate(document.createdAt)}</dd>
                </div>
                {document.publication ? (
                  <div>
                    <dt className="text-muted-foreground">Publicada em</dt>
                    <dd>{formatDate(document.publication.publishedAt)}</dd>
                  </div>
                ) : null}
              </dl>
            </div>
            <section aria-label="Texto apresentado à família" className="space-y-3">
              <h3 className="text-sm font-semibold">Texto apresentado à família</h3>
              <div className="whitespace-pre-wrap break-words rounded-lg border p-4 text-sm leading-relaxed [overflow-wrap:anywhere]">
                {document.textBody}
              </div>
            </section>
            {document.policy.state === 'draft' ? (
              <div className="space-y-3 rounded-lg border p-4 text-sm">
                <p className="text-muted-foreground">
                  {inspection.currentPolicyId
                    ? 'A publicação substituirá a versão atual desta finalidade e aplicação. Os aceites anteriores deixarão de autorizar novas operações: as famílias precisarão aceitar esta nova versão. As negativas e o histórico serão preservados.'
                    : 'Esta será a versão disponível para novas decisões desta finalidade e aplicação.'}
                </p>
                <label htmlFor={`${id}-review`} className="flex cursor-pointer items-start gap-3">
                  <input
                    id={`${id}-review`}
                    type="checkbox"
                    checked={reviewed}
                    disabled={saving}
                    onChange={(event) => setReviewed(event.target.checked)}
                    className="mt-1 size-4 shrink-0 accent-primary"
                  />
                  <span>Li o texto completo e confirmo esta versão para publicação.</span>
                </label>
              </div>
            ) : null}
            {document.policy.state === 'published' ? (
              <div className="space-y-3 rounded-lg border p-4 text-sm">
                <p className="text-muted-foreground">
                  Retirar a publicação suspende as autorizações positivas que dependem desta versão
                  e impede novos aceites. As negativas continuam válidas. O texto e as decisões
                  registradas permanecem no histórico. Para disponibilizar um texto corrigido, crie
                  outra versão e solicite os novos aceites necessários.
                </p>
                <div className="space-y-2 font-medium">
                  <label htmlFor={`${id}-reason`}>Motivo da retirada</label>
                  <Select
                    id={`${id}-reason`}
                    value={reason}
                    disabled={saving}
                    onChange={(event) => setReason(event.target.value)}
                  >
                    <option value="">Selecione um motivo</option>
                    {CONSENT_POLICY_WITHDRAW_REASONS.map((value) => (
                      <option key={value} value={value}>
                        {WITHDRAW_REASON_LABELS[value]}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
            ) : null}
            {document.policy.state === 'withdrawn' ? (
              <p className="rounded-lg bg-muted/40 p-4 text-sm text-muted-foreground">
                {inspection.withdrawal
                  ? `Retirada em ${formatDate(inspection.withdrawal.withdrawnAt)}. Motivo: ${WITHDRAW_REASON_LABELS[inspection.withdrawal.reason]}.`
                  : 'Esta versão foi substituída por outra publicação.'}{' '}
                Para reutilizar o conteúdo, crie outra versão.
              </p>
            ) : null}
          </>
        ) : null}
      </div>
    </Dialog>
  )
}
