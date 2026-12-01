'use client'

import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Textarea } from '@sistemazero/ui/textarea'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { type ApiError, apiGet, apiSend } from '@/lib/api'

type Counts = {
  profiles: number
  guardianships: number
  financialFamilies: number
  memberships: number
  adultInstitutionLinks: number
}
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
type CaseReceipt = {
  id: string
  captureHash: string
  scopeHash: string
  expiresAt: string
  counts: Counts
}
type OperationStatus = {
  operation: { operationId: string; confirmedAt: string }
  finalization: { finalizedAt: string } | null
}
type Step =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'review'; preflight: Preflight }
  | { kind: 'case'; receipt: CaseReceipt }
  | { kind: 'running'; operationId: string; finalizedAt: string | null }

const COUNT_LABELS: [keyof Counts, string][] = [
  ['profiles', 'Perfis de criança que ficam (não são apagados)'],
  ['guardianships', 'Guardas desta pessoa que terminam'],
  ['financialFamilies', 'Famílias em que esta pessoa é a principal'],
  ['memberships', 'Participações em famílias que terminam'],
  ['adultInstitutionLinks', 'Vínculos com instituições que terminam'],
]
const MIN_REASON = 20

/**
 * Remoção adulta V2: para contas com família, guarda ou vínculo, a exclusão comum é recusada.
 * Aqui a equipe vê o que acontece, registra a análise com um motivo e confirma. A criança fica
 * com o outro responsável; quem apaga os dados é o Auth, depois de os serviços confirmarem.
 */
export function AdultRemovalDialog({
  account,
  onClose,
}: {
  account: { id: string; name: string; email: string } | null
  onClose: () => void
}) {
  const [step, setStep] = useState<Step>({ kind: 'loading' })
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  // IDs do pedido ficam fixos por abertura: repetir depois de uma falha não cria outro caso.
  const [ids] = useState(() => ({ caseId: crypto.randomUUID(), operationId: crypto.randomUUID() }))
  const path = account ? `/api/admin/users/${account.id}/adult-removal` : ''

  useEffect(() => {
    if (!account) return
    let alive = true
    setStep({ kind: 'loading' })
    apiSend<Preflight>(path, 'POST', { action: 'preflight' })
      .then((preflight) => alive && setStep({ kind: 'review', preflight }))
      .catch(
        (err: ApiError) =>
          alive &&
          setStep({ kind: 'error', message: err.message ?? 'Não foi possível analisar agora.' }),
      )
    return () => {
      alive = false
    }
  }, [account, path])

  async function capture(preflight: Preflight) {
    const accountFacts = preflight.facts.account
    if (!accountFacts) return
    setBusy(true)
    try {
      const receipt = await apiSend<CaseReceipt>(path, 'POST', {
        action: 'capture',
        caseId: ids.caseId,
        expectedAccountVersion: accountFacts.version,
        expectedAccountCreatedAt: accountFacts.createdAt,
        reason: reason.trim(),
      })
      setStep({ kind: 'case', receipt })
    } catch (err) {
      toast.error((err as ApiError).message ?? 'A análise não foi registrada.')
    } finally {
      setBusy(false)
    }
  }
  async function confirm(receipt: CaseReceipt) {
    setBusy(true)
    try {
      await apiSend(path, 'POST', {
        action: 'confirm',
        operationId: ids.operationId,
        caseId: receipt.id,
        expectedCaptureHash: receipt.captureHash,
        expectedScopeHash: receipt.scopeHash,
        reason: reason.trim(),
      })
      setStep({ kind: 'running', operationId: ids.operationId, finalizedAt: null })
    } catch (err) {
      toast.error((err as ApiError).message ?? 'A remoção não foi confirmada.')
    } finally {
      setBusy(false)
    }
  }
  async function refresh(operationId: string) {
    setBusy(true)
    try {
      const status = await apiGet<OperationStatus>(`${path}?operationId=${operationId}`)
      setStep({
        kind: 'running',
        operationId,
        finalizedAt: status.finalization?.finalizedAt ?? null,
      })
    } catch (err) {
      toast.error((err as ApiError).message ?? 'Não foi possível conferir agora.')
    } finally {
      setBusy(false)
    }
  }

  const reasonOk = reason.trim().length >= MIN_REASON
  return (
    <Dialog
      open={account !== null}
      onClose={onClose}
      title="Remover conta com família"
      description={account ? `${account.name} (${account.email})` : undefined}
    >
      <div className="space-y-4 text-sm">
        {step.kind === 'loading' && <p>Analisando a conta…</p>}
        {step.kind === 'error' && <p role="alert">{step.message}</p>}
        {step.kind === 'review' && (
          <>
            <p>
              Esta conta tem família, guarda ou vínculo. A remoção preserva as crianças: elas
              continuam com o outro responsável, e a família fica esperando um novo principal.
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
              onClick={() => capture(step.preflight)}
              disabled={busy || !reasonOk || step.preflight.facts.account === null}
            >
              Registrar a análise
            </Button>
          </>
        )}
        {step.kind === 'case' && (
          <>
            <p>
              Análise registrada. Ao confirmar, a conta é bloqueada na hora e os serviços apagam os
              dados desta pessoa. <strong>Não dá para desfazer.</strong>
            </p>
            <p>A análise vale até {new Date(step.receipt.expiresAt).toLocaleString('pt-BR')}.</p>
            <Button
              variant="destructive"
              onClick={() => confirm(step.receipt)}
              disabled={busy || !reasonOk}
            >
              Confirmar a remoção
            </Button>
          </>
        )}
        {step.kind === 'running' &&
          (step.finalizedAt ? (
            <p>
              Remoção concluída em {new Date(step.finalizedAt).toLocaleString('pt-BR')}. As crianças
              seguem com o outro responsável.
            </p>
          ) : (
            <>
              <p>
                Remoção confirmada. A conta está bloqueada e os serviços estão apagando os dados.
                Isso pode levar alguns minutos.
              </p>
              <Button variant="outline" onClick={() => refresh(step.operationId)} disabled={busy}>
                Conferir agora
              </Button>
            </>
          ))}
      </div>
    </Dialog>
  )
}

function ReasonField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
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
