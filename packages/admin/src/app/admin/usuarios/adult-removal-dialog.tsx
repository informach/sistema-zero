'use client'

import {
  AdultRemovalAdminPreflightSchema,
  AdultRemovalAdminStatusSchema,
  type AdultRemovalExecutionState,
  type AdultRemovalRecoveryCase,
} from '@sistemazero/core/account-removal/admin'
import { AdultRemovalCaseReceiptSchema } from '@sistemazero/core/account-removal/case'
import { AdultRemovalOperationReceiptSchema } from '@sistemazero/core/account-removal/confirmation'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Textarea } from '@sistemazero/ui/textarea'
import { useCallback, useEffect, useRef, useState } from 'react'
import { apiGet, apiSend } from '@/lib/api'
import { collectAdultRemovalRecovery } from './adult-removal-recovery'

type Preflight = {
  facts: {
    account: { version: number; createdAt: string } | null
    profiles: { total: number }
    guardianships: { total: number }
    financialFamilies: { total: number }
    memberships: { total: number }
    adultInstitutionLinks: { total: number }
  }
}
type Mutation =
  | {
      action: 'capture'
      caseId: string
      expectedAccountVersion: number
      expectedAccountCreatedAt: string
      reason: string
    }
  | {
      action: 'confirm'
      operationId: string
      caseId: string
      expectedCaptureHash: string
      expectedScopeHash: string
      reason: string
    }
  | { action: 'cancel'; caseId: string; expectedScopeHash: string; reason: string }
type Step =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'uncertain'; message: string }
  | { kind: 'review'; preflight: Preflight; executionState: AdultRemovalExecutionState }
  | {
      kind: 'choose'
      cases: AdultRemovalRecoveryCase[]
      executionState: AdultRemovalExecutionState
    }
  | { kind: 'case'; item: AdultRemovalRecoveryCase; executionState: AdultRemovalExecutionState }
  | {
      kind: 'running'
      operationId: string
      finalizedAt: string | null
      executionState: AdultRemovalExecutionState | null
    }

const COUNT_LABELS = [
  ['profiles', 'Perfis de criança preservados'],
  ['guardianships', 'Guardas desta pessoa que terminam'],
  ['financialFamilies', 'Famílias em que esta pessoa é a principal'],
  ['memberships', 'Participações em famílias que terminam'],
  ['adultInstitutionLinks', 'Vínculos com instituições que terminam'],
] as const
const MIN_REASON = 20
const newIds = () => ({ caseId: crypto.randomUUID(), operationId: crypto.randomUUID() })
const date = (value: string) =>
  new Date(value).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })
function message(cause: unknown) {
  if (cause instanceof Error && cause.name === 'ZodError')
    return 'A resposta não corresponde ao pedido. Confira novamente.'
  if (
    typeof cause === 'object' &&
    cause !== null &&
    'message' in cause &&
    typeof cause.message === 'string'
  )
    return cause.message
  return 'Não foi possível conferir o pedido. Consulte novamente.'
}

/** Recupera a fonte canônica antes de oferecer uma nova análise. Motivos ficam só em memória. */
export function AdultRemovalDialog({
  account,
  operatorId,
  onClose,
}: {
  account: { id: string; name?: string; email?: string } | null
  operatorId: string
  onClose: () => void
}) {
  const [step, setStep] = useState<Step>({ kind: 'loading' })
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const locked = useRef(false)
  const active = useRef<AbortController | null>(null)
  const pending = useRef<Mutation | null>(null)
  const ids = useRef(newIds())
  const targetId = account?.id ?? ''
  const path = `/api/admin/users/${targetId}/adult-removal`

  const selectCase = useCallback(
    (item: AdultRemovalRecoveryCase, executionState: AdultRemovalExecutionState) => {
      if (ids.current.caseId !== item.receipt.id)
        ids.current = { caseId: item.receipt.id, operationId: crypto.randomUUID() }
      setReason(item.reason ?? '')
      setStep({ kind: 'case', item, executionState })
    },
    [],
  )

  const status = useCallback(
    async (operationId: string, signal: AbortSignal) => {
      const view = AdultRemovalAdminStatusSchema.parse(
        await apiGet<unknown>(`${path}?operationId=${operationId}`, { signal }),
      )
      signal.throwIfAborted()
      if (
        view.operation.operationId !== operationId ||
        view.operation.target.accountId !== targetId
      )
        throw new Error('O acompanhamento não corresponde a esta conta.')
      setStep({
        kind: 'running',
        operationId,
        finalizedAt: view.finalization?.finalizedAt ?? null,
        executionState: view.executionState,
      })
    },
    [path, targetId],
  )

  const recover = useCallback(
    async (signal: AbortSignal, preferredCaseId?: string) => {
      const readInventory = () =>
        collectAdultRemovalRecovery({
          targetId,
          operatorId,
          signal,
          read: (cursor) =>
            apiGet<unknown>(`${path}?recovery=1${cursor ? `&cursor=${cursor}` : ''}`, { signal }),
        })
      let recovered = await readInventory()
      signal.throwIfAborted()
      const frozen = pending.current
      if (frozen?.action === 'cancel' && recovered.state !== 'operation') {
        const receipt = AdultRemovalCaseReceiptSchema.parse(
          await apiGet<unknown>(`${path}?caseId=${frozen.caseId}`, { signal }),
        )
        signal.throwIfAborted()
        if (receipt.id !== frozen.caseId || receipt.target.accountId !== targetId)
          throw new Error('A análise não corresponde a esta conta.')
        if (receipt.state === 'cancelled') {
          pending.current = null
          ids.current = newIds()
          setReason('')
          // The inventory may predate the cancellation receipt. Read it again.
          recovered = await readInventory()
          signal.throwIfAborted()
        }
      }
      if (recovered.state === 'operation') {
        pending.current = null
        setStep({
          kind: 'running',
          operationId: recovered.operation.operationId,
          finalizedAt: null,
          executionState: recovered.executionState,
        })
        try {
          await status(recovered.operation.operationId, signal)
        } catch (cause) {
          if (!signal.aborted) setNotice(`Pedido confirmado. ${message(cause)}`)
        }
        return
      }
      const unresolved = pending.current
      if (unresolved) {
        if (unresolved.action === 'capture') {
          const found = recovered.cases.find((item) => item.receipt.id === unresolved.caseId)
          if (found) {
            pending.current = null
            selectCase(found, recovered.executionState)
            return
          }
        }
        setStep({
          kind: 'uncertain',
          message:
            'O resultado deste envio ainda não foi confirmado. Consulte novamente ou repita exatamente o mesmo pedido.',
        })
        return
      }
      const preferred = recovered.cases.find((item) => item.receipt.id === preferredCaseId)
      if (preferred) {
        selectCase(preferred, recovered.executionState)
        return
      }
      const only = recovered.cases.length === 1 ? recovered.cases[0] : undefined
      if (only) {
        selectCase(only, recovered.executionState)
        return
      }
      if (recovered.cases.length > 1) {
        setStep({
          kind: 'choose',
          cases: recovered.cases,
          executionState: recovered.executionState,
        })
        return
      }
      const view = AdultRemovalAdminPreflightSchema.parse(
        await apiSend<unknown>(path, 'POST', { action: 'preflight' }, { signal }),
      )
      signal.throwIfAborted()
      if (
        view.preflight.request.target.accountId !== targetId ||
        view.preflight.facts.operator.userId !== operatorId
      )
        throw new Error('A conta ou a sessão mudou. Reabra a tela para continuar.')
      setStep({ kind: 'review', preflight: view.preflight, executionState: view.executionState })
    },
    [targetId, operatorId, path, selectCase, status],
  )

  const run = useCallback(async (work: (signal: AbortSignal) => Promise<void>) => {
    if (locked.current) return
    locked.current = true
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    setBusy(true)
    setNotice('')
    try {
      await work(controller.signal)
    } catch (cause) {
      if (!controller.signal.aborted) setStep({ kind: 'error', message: message(cause) })
    } finally {
      if (active.current === controller) {
        locked.current = false
        setBusy(false)
      }
    }
  }, [])

  useEffect(() => {
    pending.current = null
    ids.current = newIds()
    setReason('')
    setStep({ kind: 'loading' })
    if (targetId) void run((signal) => recover(signal))
    return () => {
      active.current?.abort()
      locked.current = false
    }
  }, [targetId, recover, run])

  async function mutate(input: Mutation) {
    await run(async (signal) => {
      const command = structuredClone(input)
      pending.current = command
      setStep({ kind: 'loading' })
      try {
        const result = await apiSend<unknown>(path, 'POST', command, { signal })
        signal.throwIfAborted()
        if (command.action === 'confirm') {
          const receipt = AdultRemovalOperationReceiptSchema.parse(result)
          if (
            receipt.operationId !== command.operationId ||
            receipt.caseId !== command.caseId ||
            receipt.target.accountId !== targetId
          )
            throw new Error('O recibo não corresponde ao pedido.')
          pending.current = null
          setStep({
            kind: 'running',
            operationId: receipt.operationId,
            finalizedAt: null,
            executionState: null,
          })
          try {
            await status(receipt.operationId, signal)
          } catch (cause) {
            if (!signal.aborted) setNotice(`Pedido confirmado. ${message(cause)}`)
          }
        } else {
          const receipt = AdultRemovalCaseReceiptSchema.parse(result)
          if (
            receipt.id !== command.caseId ||
            receipt.target.accountId !== targetId ||
            (command.action === 'cancel' && receipt.state !== 'cancelled')
          )
            throw new Error('O recibo não corresponde à análise.')
          pending.current = null
          if (command.action === 'cancel') {
            ids.current = newIds()
            setReason('')
          }
          await recover(signal, command.action === 'capture' ? command.caseId : undefined)
        }
      } catch (cause) {
        if (signal.aborted) return
        // Auth rolls this conflict back atomically. Unlike a transport error,
        // it permits rereading the case (including expiry) and cancelling it.
        if (
          typeof cause === 'object' &&
          cause !== null &&
          'status' in cause &&
          cause.status === 409 &&
          'code' in cause &&
          cause.code === 'ADULT_REMOVAL_CASE_CONFLICT'
        ) {
          pending.current = null
          setNotice('O caso ou o escopo mudou. Revise o estado atual antes de continuar.')
          try {
            await recover(signal, command.caseId)
          } catch (readError) {
            if (!signal.aborted) setStep({ kind: 'error', message: message(readError) })
          }
          return
        }
        setStep(
          pending.current
            ? {
                kind: 'uncertain',
                message: `Não foi possível confirmar o resultado do envio. ${message(cause)}`,
              }
            : { kind: 'error', message: message(cause) },
        )
      }
    })
  }

  const reasonOk = reason.trim().length >= MIN_REASON
  const query = () => run((signal) => recover(signal))
  return (
    <Dialog
      open={account !== null}
      onClose={onClose}
      title="Remover conta com família"
      description={
        account
          ? account.name && account.email
            ? `${account.name} (${account.email})`
            : `Referência da conta: ${account.id}`
          : undefined
      }
    >
      <div className="space-y-4 text-sm" aria-busy={busy}>
        {notice && <p role="status">{notice}</p>}
        {step.kind === 'loading' && <p role="status">Conferindo o pedido…</p>}
        {(step.kind === 'error' || step.kind === 'uncertain') && (
          <>
            <p role="alert">{step.message}</p>
            <Button variant="outline" onClick={query} disabled={busy}>
              Consultar pedido existente
            </Button>
            {pending.current && (
              <Button
                onClick={() => {
                  const command = pending.current
                  if (command) void mutate(command)
                }}
                disabled={busy}
              >
                Repetir o mesmo pedido
              </Button>
            )}
          </>
        )}
        {step.kind === 'choose' && (
          <>
            <p>
              Há mais de uma análise sua para esta conta. Escolha qual deseja revisar; nenhuma foi
              confirmada por esta consulta.
            </p>
            <ul className="space-y-3">
              {step.cases.map((item) => (
                <li key={item.receipt.id} className="rounded-lg border border-border p-3">
                  <p>Análise de {date(item.receipt.capturedAt)}</p>
                  <p className="break-words whitespace-pre-wrap">
                    {item.reason ?? 'Motivo indisponível: análise expirada ou dados eliminados.'}
                  </p>
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => selectCase(item, step.executionState)}
                  >
                    Revisar análise {item.receipt.id.slice(-8)}
                  </Button>
                </li>
              ))}
            </ul>
          </>
        )}
        {step.kind === 'review' && (
          <>
            <p>
              Não há análise ou operação registrada nesta consulta. Isso não cancela um envio em
              andamento em outra aba. Registrar abaixo cria uma nova análise, sem bloquear a conta.
            </p>
            <p>
              A remoção preserva as crianças. Guardas e vínculos desta pessoa terminam; famílias sem
              principal seguem as regras de recuperação.
            </p>
            <ul className="space-y-1">
              {COUNT_LABELS.map(([key, label]) => (
                <li key={key}>
                  {label}: <strong>{step.preflight.facts[key].total}</strong>
                </li>
              ))}
            </ul>
            {step.preflight.facts.account === null ? (
              <p role="alert">Esta conta não está mais ativa para análise.</p>
            ) : (
              <ReasonField value={reason} onChange={setReason} />
            )}
            <Button
              disabled={busy || !reasonOk || step.preflight.facts.account === null}
              onClick={() => {
                const facts = step.preflight.facts.account
                if (facts)
                  void mutate({
                    action: 'capture',
                    caseId: ids.current.caseId,
                    expectedAccountVersion: facts.version,
                    expectedAccountCreatedAt: facts.createdAt,
                    reason: reason.trim(),
                  })
              }}
            >
              Registrar a análise
            </Button>
            <Button variant="outline" onClick={query} disabled={busy}>
              Conferir novamente
            </Button>
          </>
        )}
        {step.kind === 'case' && (
          <>
            <p>
              Análise registrada em {date(step.item.receipt.capturedAt)}. Validade:{' '}
              {date(step.item.receipt.expiresAt)}.
            </p>
            <ul className="space-y-1">
              {COUNT_LABELS.map(([key, label]) => (
                <li key={key}>
                  {label}: <strong>{step.item.receipt.counts[key]}</strong>
                </li>
              ))}
            </ul>
            {step.item.canConfirm && step.executionState === 'paused' ? (
              <p role="alert">
                A remoção de contas está desligada neste ambiente. A confirmação fica disponível
                quando ela for ligada; até lá, nada é bloqueado.
              </p>
            ) : step.item.canConfirm ? (
              <p>
                Ao confirmar, a conta é bloqueada imediatamente. A remoção depende da confirmação
                dos serviços.{' '}
                <strong>O bloqueio confirmado não pode ser desfeito por esta tela.</strong>
              </p>
            ) : (
              <p role="alert">
                Esta análise expirou ou seus dados foram eliminados. Ela não pode ser confirmada.
                Cancele-a explicitamente para registrar outra análise.
              </p>
            )}
            <ReasonField value={reason} onChange={setReason} />
            <div className="flex flex-wrap gap-2">
              <Button
                variant="destructive"
                disabled={
                  busy || !reasonOk || !step.item.canConfirm || step.executionState === 'paused'
                }
                onClick={() =>
                  mutate({
                    action: 'confirm',
                    operationId: ids.current.operationId,
                    caseId: step.item.receipt.id,
                    expectedCaptureHash: step.item.receipt.captureHash,
                    expectedScopeHash: step.item.receipt.scopeHash,
                    reason: reason.trim(),
                  })
                }
              >
                Confirmar e bloquear a conta
              </Button>
              <Button
                variant="outline"
                disabled={busy || !reasonOk}
                onClick={() =>
                  mutate({
                    action: 'cancel',
                    caseId: step.item.receipt.id,
                    expectedScopeHash: step.item.receipt.scopeHash,
                    reason: reason.trim(),
                  })
                }
              >
                Cancelar esta análise
              </Button>
              <Button variant="outline" onClick={query} disabled={busy}>
                Consultar pedido existente
              </Button>
            </div>
          </>
        )}
        {step.kind === 'running' && (
          <>
            {step.finalizedAt ? (
              <p>
                Remoção concluída em {date(step.finalizedAt)}. Os perfis de criança foram
                preservados.
              </p>
            ) : (
              <p>
                Pedido confirmado. A conta está bloqueada.{' '}
                {step.executionState === 'paused'
                  ? 'A execução automática está pausada; a remoção permanece pendente.'
                  : step.executionState === 'enabled'
                    ? 'A execução automática está habilitada; aguardamos a confirmação dos serviços.'
                    : 'Não foi possível conferir o estado da execução. Consulte novamente.'}
              </p>
            )}
            <Button variant="outline" onClick={query} disabled={busy}>
              Conferir agora
            </Button>
          </>
        )}
      </div>
    </Dialog>
  )
}

function ReasonField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor="adult-removal-reason" className="font-medium text-foreground text-xs">
        Motivo da remoção (pelo menos {MIN_REASON} caracteres)
      </label>
      <Textarea
        id="adult-removal-reason"
        value={value}
        maxLength={2000}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}
