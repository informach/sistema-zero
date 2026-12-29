'use client'

import {
  GUARDIANSHIP_POLICY_WITHDRAW_REASONS,
  type GuardianshipPolicyDocument,
  GuardianshipPolicyDocumentSchema,
  type GuardianshipPolicyInspection,
  GuardianshipPolicyInspectionSchema,
  GuardianshipPolicyPublicationSchema,
  type PublishGuardianshipPolicyCommand,
  type WithdrawGuardianshipPolicyCommand,
  WithdrawGuardianshipPolicyCommandSchema,
} from '@sistemazero/core/guardianship'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useCommunityRequests } from '@/components/admin/community-page'
import { isCanceledCommunityRequest } from '@/lib/community-query'
import { formatDate } from '@/lib/format'
import {
  GUARDIAN_PERMISSION_LABELS,
  GUARDIAN_POLICY_STATE_LABELS,
  GUARDIAN_WITHDRAW_LABELS,
  guardianPolicyError,
  guardianPolicyKnownRejection,
  guardianValidity,
} from '@/lib/guardianship-policies'
import type { Platform } from '@/lib/platform'

type Operation =
  | { kind: 'publish'; command: PublishGuardianshipPolicyCommand }
  | { kind: 'withdraw'; command: WithdrawGuardianshipPolicyCommand }
export function GuardianPolicyInspector({
  open,
  policyId,
  audience,
  operatorId,
  canMutate,
  onClose,
  onChanged,
  onClone,
  onPendingChange,
}: {
  open: boolean
  policyId: string
  audience: Platform
  operatorId: string
  canMutate: boolean
  onClose: () => void
  onChanged: (message: string) => void
  onClone: (value: GuardianshipPolicyDocument) => void
  onPendingChange: (value: boolean) => void
}) {
  const { get, send } = useCommunityRequests(audience),
    id = useId()
  const [inspection, setInspection] = useState<GuardianshipPolicyInspection | null>(null),
    [loading, setLoading] = useState(true),
    [saving, setSaving] = useState(false),
    [pending, setPending] = useState(false),
    [error, setError] = useState<string | null>(null),
    [reviewed, setReviewed] = useState(false),
    [reason, setReason] = useState('')
  const operation = useRef<Operation | null>(null),
    writing = useRef(false),
    generation = useRef(0),
    callbacks = useRef({ onChanged, onPendingChange })
  useEffect(() => {
    callbacks.current = { onChanged, onPendingChange }
  }, [onChanged, onPendingChange])
  const load = useCallback(
    async (clearError = true) => {
      const revision = ++generation.current
      setLoading(true)
      setInspection(null)
      setReviewed(false)
      if (clearError) setError(null)
      try {
        const result = GuardianshipPolicyInspectionSchema.parse(
          await get<unknown>(`/api/guardianship-policies/${policyId}`),
        )
        if (result.document.id !== policyId) throw new Error('Política divergente.')
        if (revision !== generation.current) return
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
            'A situação desta versão foi confirmada. Confira a revisão e o histórico.',
          )
        }
      } catch (cause) {
        if (!isCanceledCommunityRequest(cause) && revision === generation.current)
          setError(guardianPolicyError(cause))
      } finally {
        if (revision === generation.current) setLoading(false)
      }
    },
    [get, policyId],
  )
  useEffect(() => {
    if (open) void load()
  }, [open, load])
  async function act(kind: Operation['kind']) {
    if (
      writing.current ||
      loading ||
      !canMutate ||
      (operation.current && operation.current.kind !== kind)
    )
      return
    if (!operation.current) {
      const snapshot = inspection
      if (!snapshot) return
      const document = snapshot.document
      if (kind === 'publish') {
        if (!reviewed || document.state !== 'draft') return
        operation.current = {
          kind,
          command: {
            requestId: crypto.randomUUID(),
            policyId,
            reviewedBodySha256: document.bodySha256,
            expectedPublishedPolicyId: snapshot.currentPolicyId,
            confirmation: 'reviewed_guardianship_policy',
          },
        }
      } else {
        if (!['published', 'superseded'].includes(document.state)) return
        const command = WithdrawGuardianshipPolicyCommandSchema.safeParse({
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
        `/api/guardianship-policies/${policyId}/${attempt.kind}`,
        'POST',
        attempt.command,
      )
      if (attempt.kind === 'publish') {
        const receipt = GuardianshipPolicyPublicationSchema.parse(body),
          command = attempt.command
        if (
          receipt.policyId !== policyId ||
          receipt.requestId !== command.requestId ||
          receipt.bodySha256 !== command.reviewedBodySha256 ||
          receipt.previousPolicyId !== command.expectedPublishedPolicyId ||
          receipt.reviewedBy !== operatorId
        )
          throw new Error('Recibo divergente.')
      } else {
        const document = GuardianshipPolicyDocumentSchema.parse(body)
        if (
          document.id !== policyId ||
          document.state !== 'withdrawn' ||
          document.bodySha256 !== attempt.command.expectedBodySha256
        )
          throw new Error('Retirada divergente.')
      }
      operation.current = null
      setPending(false)
      onPendingChange(false)
      onChanged(
        'Operação registrada. Confira a situação atual desta versão e os efeitos sobre os aceites.',
      )
      await load(false)
    } catch (cause) {
      if (!isCanceledCommunityRequest(cause)) {
        setError(guardianPolicyError(cause))
        if (guardianPolicyKnownRejection(cause)) {
          operation.current = null
          setPending(false)
          onPendingChange(false)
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
      title="Revisar política de responsabilidade"
      description="Leia o texto completo e confira o tratamento, as permissões e a validade."
      className="max-w-3xl"
      footer={
        <div className="flex w-full flex-wrap justify-between gap-2">
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
          <Button variant="outline" disabled={loading || saving} onClick={() => void load()}>
            Atualizar revisão
          </Button>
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
        {pending && operation.current ? (
          <div
            role="status"
            className="space-y-3 rounded-lg border border-border bg-muted/50 p-4 text-sm"
          >
            <p>
              Confira o pedido original antes de alterar outra versão. A conferência continua
              disponível se a consulta ou a política mudar.
            </p>
            <Button
              disabled={saving || loading}
              onClick={() => {
                const attempt = operation.current
                if (attempt) void act(attempt.kind)
              }}
            >
              {saving ? <Spinner /> : null}
              {operation.current.kind === 'publish' ? 'Conferir publicação' : 'Conferir retirada'}
            </Button>
          </div>
        ) : null}
        {loading ? (
          <p role="status" className="flex items-center gap-2 text-sm">
            <Spinner />
            Carregando a política…
          </p>
        ) : null}
        {document && !loading ? (
          <>
            <div className="grid gap-4 rounded-lg bg-muted/50 p-4 text-sm sm:grid-cols-2">
              <p>
                Política <strong className="break-words">{document.policyVersion}</strong>
              </p>
              <p>
                Texto <strong className="break-words">{document.textVersion}</strong>
              </p>
              <p className="sm:col-span-2">{GUARDIAN_POLICY_STATE_LABELS[document.state]}</p>
            </div>
            <section className="space-y-2 text-sm">
              <h3 className="font-semibold">Texto completo para a família</h3>
              <p className="whitespace-pre-wrap break-words leading-relaxed">{document.textBody}</p>
            </section>
            <section className="space-y-2 text-sm">
              <h3 className="font-semibold">Tratamento e permissões</h3>
              <p>
                {document.rules.declarationResult === 'accept_scoped_declaration'
                  ? 'Aceitar a declaração para estas permissões:'
                  : 'Solicitar regularização, sem conceder permissões por esta declaração.'}
              </p>
              {document.rules.permissions.length ? (
                <ul className="list-disc space-y-1 pl-5">
                  {document.rules.permissions.map((value) => (
                    <li key={value}>{GUARDIAN_PERMISSION_LABELS[value]}</li>
                  ))}
                </ul>
              ) : null}
              <p>
                Validade: <strong>{guardianValidity(document.rules.validitySeconds)}</strong>.
              </p>
              <p className="text-muted-foreground">
                Idade, consentimentos opcionais e direitos de produto continuam sendo conferidos
                separadamente.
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
                Esta publicação substituirá a regra para novos aceites. Declarações anteriores
                conservarão a versão aceita até seu prazo ou retirada explícita.
              </p>
            ) : null}
            {document.state === 'draft' && !pending ? (
              <>
                <label className="flex items-start gap-3 rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 shrink-0 accent-primary"
                    checked={reviewed}
                    disabled={!canMutate || saving}
                    onChange={(event) => setReviewed(event.target.checked)}
                  />
                  Li o texto completo, conferi permissões e validade e tenho autorização para
                  publicar esta política.
                </label>
                <Button
                  disabled={!canMutate || !reviewed || saving}
                  onClick={() => void act('publish')}
                >
                  Publicar política revisada
                </Button>
              </>
            ) : null}
            {['published', 'superseded'].includes(document.state) && !pending ? (
              <div className="space-y-3 text-sm">
                <p className="rounded-lg border border-border bg-muted/50 p-4 leading-relaxed">
                  Retirar esta versão fará com que as provas vinculadas deixem de autorizar suas
                  permissões e precisem de regularização. Prepare o atendimento antes de confirmar.
                  O histórico será preservado.
                </p>
                <label className="block font-medium" htmlFor={`${id}-reason`}>
                  Motivo da retirada
                </label>
                <Select
                  id={`${id}-reason`}
                  value={reason}
                  disabled={!canMutate || saving}
                  onChange={(event) => setReason(event.target.value)}
                >
                  <option value="">Selecione o motivo</option>
                  {GUARDIANSHIP_POLICY_WITHDRAW_REASONS.map((value) => (
                    <option key={value} value={value}>
                      {GUARDIAN_WITHDRAW_LABELS[value]}
                    </option>
                  ))}
                </Select>
                <Button
                  variant="destructive"
                  disabled={!canMutate || !reason || saving}
                  onClick={() => void act('withdraw')}
                >
                  Retirar política
                </Button>
              </div>
            ) : null}
            {!pending ? (
              <Button
                variant="outline"
                disabled={!canMutate || saving}
                onClick={() => onClone(document)}
              >
                Preparar outra versão
              </Button>
            ) : null}
          </>
        ) : null}
      </div>
    </Dialog>
  )
}
