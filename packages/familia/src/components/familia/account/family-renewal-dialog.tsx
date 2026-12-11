'use client'

import {
  type FamilyRenewalCancelRequest,
  type FamilyRenewalReceipt,
  FamilyRenewalReceiptSchema,
  sameFamilyRenewalTarget,
} from '@sistemazero/core/commerce/family-renewal'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { useEffect, useRef, useState } from 'react'
import { ConfirmIdentityForm } from '@/app/(app)/minha-familia/confirmar/confirm-form'
import { apiSend } from '@/lib/api'
import {
  type CaptureRenewalInstance,
  type RenewalContract,
  renewalDate,
  renewalSessionEnded,
} from '@/lib/family-renewal'

export function FamilyRenewalDialog({
  viewerId,
  contract,
  command,
  capture,
  onSessionEnd,
  onClose,
  onReceipt,
  onAttempt,
}: {
  viewerId: string
  contract: RenewalContract
  command: FamilyRenewalCancelRequest
  capture: CaptureRenewalInstance
  onSessionEnd: () => void
  onClose: () => void
  onReceipt: (receipt: FamilyRenewalReceipt) => void
  onAttempt: () => void
}) {
  const [confirmed, setConfirmed] = useState(false)
  const [sending, setSending] = useState(false)
  const [reauth, setReauth] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])

  async function submit() {
    if (!confirmed || reauth || pending.current) return
    const controller = new AbortController()
    pending.current = controller
    const current = capture()
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)])
    setSending(true)
    setError('')
    onAttempt()
    try {
      const receipt = FamilyRenewalReceiptSchema.parse(
        await apiSend<unknown>(
          '/api/familia/conta/renovacao/cancelar',
          'POST',
          command,
          { 'x-sz-viewer': viewerId },
          { signal },
        ),
      )
      signal.throwIfAborted()
      if (!current()) return
      if (
        receipt.familyId !== command.familyId ||
        !sameFamilyRenewalTarget(receipt.target, command.target) ||
        (receipt.reminderDays ?? null) !== (command.reminderDays ?? null)
      )
        throw new Error('Recibo de outro contrato')
      onReceipt(receipt)
    } catch (cause) {
      if (controller.signal.aborted || !current()) return
      if (
        typeof cause === 'object' &&
        cause !== null &&
        'code' in cause &&
        cause.code === 'PARENT_REAUTH_REQUIRED'
      ) {
        setConfirmed(false)
        setReauth(true)
      } else if (renewalSessionEnded(cause)) onSessionEnd()
      else
        setError(
          'Não conseguimos conferir a resposta. O pedido pode ter sido registrado. Tente de novo aqui para conferir o mesmo pedido.',
        )
    } finally {
      if (pending.current === controller) pending.current = null
      if (current() && !controller.signal.aborted) setSending(false)
    }
  }
  return (
    <Dialog
      open
      title="Interromper a renovação?"
      onClose={() => {
        if (!pending.current) onClose()
      }}
      footer={
        <div className="flex w-full flex-wrap justify-end gap-3">
          <Button variant="outline" disabled={sending} className="max-sm:w-full" onClick={onClose}>
            Voltar
          </Button>
          <Button
            disabled={!confirmed || sending || reauth}
            className="max-sm:w-full whitespace-normal"
            onClick={() => void submit()}
          >
            {sending ? 'Registrando…' : 'Confirmar interrupção'}
          </Button>
        </div>
      }
    >
      <div className="flex min-w-0 flex-col gap-4 [overflow-wrap:anywhere]">
        <p className="font-bold">{contract.label}</p>
        <p>
          {contract.paidUntil
            ? `O acesso já pago continua até ${renewalDate(contract.paidUntil)}.`
            : 'Se houver período já pago, ele será preservado.'}{' '}
          Este pedido interrompe as próximas renovações e não solicita estorno.
        </p>
        <p>
          Os adultos que administram a cobrança da família receberão um aviso. Acompanhe a
          confirmação nesta página.
        </p>
        {command.reminderDays ? (
          <p>
            Lembrete de retorno solicitado para o titular da assinatura em {command.reminderDays}{' '}
            dias após o período pago. Nada volta a cobrar sem uma nova contratação.
          </p>
        ) : null}
        {error ? <p role="alert">{error}</p> : null}
        {reauth ? (
          <div className="flex flex-col gap-3">
            <p>Confirme que é você para continuar.</p>
            <ConfirmIdentityForm
              next="/conta/compras"
              onConfirmed={() => {
                setReauth(false)
                setConfirmed(false)
              }}
            />
          </div>
        ) : (
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              className="mt-1 size-5 shrink-0 accent-primary"
              checked={confirmed}
              disabled={sending}
              onChange={(event) => setConfirmed(event.target.checked)}
            />
            <span>Entendi e quero interromper a renovação deste pacote.</span>
          </label>
        )}
      </div>
    </Dialog>
  )
}
