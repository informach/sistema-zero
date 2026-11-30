'use client'

import {
  ASSURANCE_WITHDRAW_REASONS,
  type AssurancePolicyDocument,
  AssurancePolicyDocumentSchema,
  type AssurancePolicyInspection,
  AssurancePolicyInspectionSchema,
  AssurancePolicyPublicationReceiptSchema,
  type PublishAssurancePolicyCommand,
  type WithdrawAssurancePolicyCommand,
  WithdrawAssurancePolicyCommandSchema,
} from '@sistemazero/core/assurance'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useCommunityRequests } from '@/components/admin/community-page'
import {
  ASSURANCE_BAND_LABELS,
  ASSURANCE_METHOD_LABELS,
  ASSURANCE_PURPOSE_LABELS,
  ASSURANCE_STATE_LABELS,
  ASSURANCE_SUBJECT_LABELS,
  ASSURANCE_WITHDRAW_LABELS,
  assuranceError,
  assuranceTerminalError,
  assuranceValidity,
} from '@/lib/assurance-policies'
import { isCanceledCommunityRequest } from '@/lib/community-query'
import { formatDate } from '@/lib/format'
import type { Platform } from '@/lib/platform'

type Operation =
  | { kind: 'publish'; command: PublishAssurancePolicyCommand }
  | { kind: 'withdraw'; command: WithdrawAssurancePolicyCommand }

export function AssuranceInspectionDialog({
  policyId,
  open,
  audience,
  operatorId,
  canMutate,
  onClose,
  onChanged,
  onClone,
  onPendingChange,
}: {
  policyId: string
  open: boolean
  audience: Platform
  operatorId: string
  canMutate: boolean
  onClose: () => void
  onChanged: (message: string) => void
  onClone: (document: AssurancePolicyDocument) => void
  onPendingChange: (pending: boolean) => void
}) {
  const { get, send } = useCommunityRequests(audience),
    id = useId()
  const [inspection, setInspection] = useState<AssurancePolicyInspection | null>(null)
  const [loading, setLoading] = useState(true),
    [saving, setSaving] = useState(false),
    [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null),
    [reviewed, setReviewed] = useState(false),
    [reason, setReason] = useState('')
  const operation = useRef<Operation | null>(null),
    generation = useRef(0),
    writing = useRef(false)
  // Parent callbacks change during list refreshes; they must not restart the review or create a read loop.
  const callbacks = useRef({ onChanged, onPendingChange })
  useEffect(() => {
    callbacks.current = { onChanged, onPendingChange }
  }, [onChanged, onPendingChange])
  const load = useCallback(
    async (clearError = true) => {
      const current = ++generation.current
      setLoading(true)
      setReviewed(false)
      if (clearError) setError(null)
      try {
        const result = AssurancePolicyInspectionSchema.parse(
          await get<unknown>(`/api/assurance-policies/${policyId}`),
        )
        if (
          result.document.id !== policyId ||
          (result.document.state === 'published'
            ? result.currentPolicyId !== policyId
            : result.currentPolicyId === policyId)
        )
          throw new Error('Estado de revisão inconsistente.')
        if (current !== generation.current) return
        setInspection(result)
        const attempt = operation.current
        if (
          attempt &&
          ((attempt.kind === 'publish' && result.document.state !== 'draft') ||
            (attempt.kind === 'withdraw' && result.document.state === 'withdrawn'))
        ) {
          operation.current = null
          setPending(false)
          callbacks.current.onPendingChange(false)
          callbacks.current.onChanged(
            result.document.state === 'published'
              ? 'A publicação desta versão está confirmada. Confira a revisão registrada.'
              : 'Esta versão não está mais em uso. O histórico foi preservado.',
          )
        }
      } catch (cause) {
        if (!isCanceledCommunityRequest(cause) && current === generation.current) {
          setInspection(null)
          setError(assuranceError(cause))
        }
      } finally {
        if (current === generation.current) setLoading(false)
      }
    },
    [get, policyId],
  )
  useEffect(() => {
    if (open) void load()
  }, [open, load])

  async function act(kind: Operation['kind']) {
    if (!inspection || loading || writing.current || !canMutate) return
    if (operation.current && operation.current.kind !== kind) return
    if (!operation.current) {
      const document = inspection.document
      if (kind === 'publish') {
        if (!reviewed || document.state !== 'draft') return
        operation.current = {
          kind,
          command: {
            requestId: crypto.randomUUID(),
            policyId,
            reviewedBodySha256: document.bodySha256,
            expectedPublishedPolicyId: inspection.currentPolicyId,
            confirmation: 'reviewed_policy_rules',
          },
        }
      } else {
        if (document.state !== 'published') return
        const command = WithdrawAssurancePolicyCommandSchema.safeParse({
          requestId: crypto.randomUUID(),
          policyId,
          expectedBodySha256: document.bodySha256,
          reason,
        })
        if (!command.success) {
          setError('Escolha o motivo da retirada.')
          return
        }
        operation.current = { kind, command: command.data }
      }
    }
    const attempt = operation.current
    writing.current = true
    setSaving(true)
    setPending(true)
    onPendingChange(true)
    setError(null)
    try {
      const body = await send<unknown>(
        `/api/assurance-policies/${policyId}/${attempt.kind}`,
        'POST',
        attempt.command,
      )
      if (attempt.kind === 'publish') {
        const receipt = AssurancePolicyPublicationReceiptSchema.parse(body),
          command = attempt.command
        if (
          receipt.policyId !== policyId ||
          receipt.requestId !== command.requestId ||
          receipt.reviewedBy !== operatorId ||
          receipt.bodySha256 !== command.reviewedBodySha256 ||
          receipt.previousPolicyId !== command.expectedPublishedPolicyId
        )
          throw new Error('Revisão diferente da solicitada.')
      } else {
        const document = AssurancePolicyDocumentSchema.parse(body)
        if (
          document.id !== policyId ||
          document.state !== 'withdrawn' ||
          document.bodySha256 !== attempt.command.expectedBodySha256
        )
          throw new Error('Retirada diferente da solicitada.')
      }
      operation.current = null
      setPending(false)
      onPendingChange(false)
      onChanged(
        attempt.kind === 'publish'
          ? 'Versão publicada. A regra anterior foi preservada no histórico.'
          : 'Versão retirada. As avaliações vinculadas precisam de regularização.',
      )
      await load(false)
    } catch (cause) {
      if (!isCanceledCommunityRequest(cause)) {
        setError(assuranceError(cause))
        if (assuranceTerminalError(cause)) {
          operation.current = null
          setPending(false)
          onPendingChange(false)
          setReviewed(false)
          await load(false)
        }
      }
    } finally {
      writing.current = false
      setSaving(false)
    }
  }
  const document = inspection?.document
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Revisar regra de verificação"
      description="Confira a regra completa antes de mudar sua aplicação."
      className="max-w-3xl"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={loading || saving} onClick={() => void load()}>
              Atualizar revisão
            </Button>
            {document && !pending ? (
              <Button
                variant="outline"
                disabled={!canMutate || saving}
                onClick={() => onClone(document)}
              >
                Criar outra versão
              </Button>
            ) : null}
            {document?.state === 'draft' ? (
              <Button
                disabled={!canMutate || loading || saving || (!reviewed && !pending)}
                onClick={() => void act('publish')}
              >
                {saving ? <Spinner /> : null}
                {pending ? 'Conferir publicação' : 'Publicar regra revisada'}
              </Button>
            ) : null}
            {document?.state === 'published' ? (
              <Button
                variant="destructive"
                disabled={!canMutate || loading || saving || (!reason && !pending)}
                onClick={() => void act('withdraw')}
              >
                {saving ? <Spinner /> : null}
                {pending ? 'Conferir retirada' : 'Retirar regra'}
              </Button>
            ) : null}
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm"
          >
            {error}
          </p>
        ) : null}
        {loading ? (
          <p role="status" className="flex items-center gap-2 text-sm">
            <Spinner />
            Carregando as regras…
          </p>
        ) : null}
        {document && !loading ? (
          <>
            <div className="grid gap-4 rounded-lg bg-muted/50 p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-muted-foreground">Finalidade</p>
                <p className="font-semibold">{ASSURANCE_PURPOSE_LABELS[document.purpose]}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Quem será avaliado</p>
                <p className="font-semibold">{ASSURANCE_SUBJECT_LABELS[document.subjectKind]}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Versão</p>
                <p className="break-words font-semibold">{document.policyVersion}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Situação</p>
                <p className="font-semibold">{ASSURANCE_STATE_LABELS[document.state]}</p>
              </div>
            </div>
            <section className="space-y-2 text-sm">
              <h3 className="font-semibold">Como a avaliação será feita</h3>
              <ul className="list-disc space-y-1 pl-5">
                {document.rules.methods.map((method) => (
                  <li key={method}>{ASSURANCE_METHOD_LABELS[method]}</li>
                ))}
              </ul>
              {document.rules.methods.includes('declared_age') ? (
                <p className="text-muted-foreground">
                  Declaração de idade permanece insuficiente para uma verificação confirmada.
                </p>
              ) : null}
            </section>
            <section className="space-y-2 text-sm">
              <h3 className="font-semibold">Faixas e validade</h3>
              <p>
                {document.rules.allowedAgeBands
                  .map((band) => ASSURANCE_BAND_LABELS[band])
                  .join(' · ')}
              </p>
              <p>
                Validade máxima:{' '}
                <strong>{assuranceValidity(document.rules.maxValiditySeconds)}</strong>.
              </p>
              <p>
                Resultado inconclusivo:{' '}
                <strong>
                  {document.rules.onInconclusive === 'deny'
                    ? 'solicitar regularização'
                    : 'permitir apenas aprendizagem restrita'}
                </strong>
                .
              </p>
            </section>
            <section className="space-y-2 text-sm">
              <h3 className="font-semibold">Justificativa e orientação de aplicação</h3>
              <p className="whitespace-pre-wrap break-words leading-relaxed">
                {document.rules.rationale}
              </p>
            </section>
            {document.publication ? (
              <p className="rounded-lg border border-border p-3 text-sm text-muted-foreground">
                Revisão registrada em {formatDate(document.publication.reviewedAt)}
                {document.publication.reviewedBy === operatorId
                  ? ', por você'
                  : ', pela administração'}
                .
              </p>
            ) : null}
            {document.state === 'draft' && inspection?.currentPolicyId ? (
              <p className="rounded-lg border border-border bg-muted/50 p-4 text-sm leading-relaxed">
                Publicar esta versão substituirá a regra em uso nesta finalidade e para esta pessoa.
                As avaliações feitas pela regra anterior precisarão de regularização. Prepare o
                atendimento e a comunicação antes de confirmar. O histórico será preservado.
              </p>
            ) : null}
            {document.state === 'published' ? (
              <p className="rounded-lg border border-border bg-muted/50 p-4 text-sm leading-relaxed">
                As avaliações vinculadas a esta regra deixarão de qualificar novas ações. As pessoas
                afetadas precisarão de regularização; o histórico será preservado. Prepare o
                atendimento e a comunicação antes de confirmar a retirada.
              </p>
            ) : null}
            {document.state === 'draft' ? (
              <label className="flex min-h-11 items-start gap-3 rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 shrink-0 accent-primary"
                  checked={reviewed}
                  disabled={pending || saving || !canMutate}
                  onChange={(event) => setReviewed(event.target.checked)}
                />
                Revisei os métodos, faixas, prazo e justificativa desta versão e tenho autorização
                para publicá-la.
              </label>
            ) : null}
            {document.state === 'published' ? (
              <div className="block space-y-2 text-sm font-medium">
                <label className="block" htmlFor={`${id}-reason`}>
                  Motivo da retirada
                </label>
                <Select
                  id={`${id}-reason`}
                  value={reason}
                  disabled={pending || saving || !canMutate}
                  onChange={(event) => setReason(event.target.value)}
                >
                  <option value="">Selecione o motivo</option>
                  {ASSURANCE_WITHDRAW_REASONS.map((value) => (
                    <option key={value} value={value}>
                      {ASSURANCE_WITHDRAW_LABELS[value]}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}
            <p className="text-sm text-muted-foreground">
              Verificar idade não concede responsabilidade sobre uma criança, consentimento ou
              acesso pago.
            </p>
          </>
        ) : null}
      </div>
    </Dialog>
  )
}
