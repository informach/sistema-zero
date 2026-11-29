'use client'

import type { FamilyPlanOptionsView } from '@sistemazero/core/family-plan'
import type { FamilyPlanCancelResult } from '@sistemazero/member-shell/lib/family-plans'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { type ApiError, apiSend } from '@/lib/api'
import {
  cancelPlanText,
  cancelResultMessage,
  extraProfilesWord,
  isPrepaid,
  prepaidCancelTexts,
  priceLine,
} from '@/lib/planos'
import { PARENT_SUPPORT_HREF } from '../../parent-routes'

const DIALOG_ACTIONS =
  'flex flex-wrap justify-end gap-2 [&_button]:min-h-11 [&_button]:rounded-full [&_button]:px-4'

/**
 * A janela "Cancelar o plano?" (9.2), a mesma na Conta e na tela Planos. Na assinatura: o plano vale
 * até o fim do período pago, a caixa para cancelar também os perfis extras (sem marcar, eles
 * continuam: regra adotada 34) e o aviso de que a troca guardada é desfeita. No plano pago
 * adiantado: não há nada a cancelar (e a garantia, nos primeiros dias). Quem cancela é o BFF
 * (`/api/parents/planos/cancelar`), com os ids lidos no servidor.
 */
export function CancelPlanDialog({
  view,
  childNames,
  onClose,
  onDone,
}: {
  view: FamilyPlanOptionsView
  childNames: readonly string[]
  onClose: () => void
  onDone: (message: { ok: boolean; text: string }) => void
}) {
  const router = useRouter()
  const [extras, setExtras] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const { current } = view
  if (current.state !== 'active') return null
  const now = new Date()

  if (isPrepaid(current))
    return (
      <Dialog
        open
        onClose={onClose}
        title="Cancelar o plano?"
        footer={
          <div className={DIALOG_ACTIONS}>
            <Button variant="outline" onClick={onClose}>
              Voltar
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-3 text-sm">
          {prepaidCancelTexts(current, view.offers, now).map((text, index) => (
            <p key={text} className="m-0">
              {text}
              {index === 1 ? (
                <>
                  {' '}
                  <Link href={PARENT_SUPPORT_HREF} className="font-bold underline">
                    Falar com o Atendimento
                  </Link>
                </>
              ) : null}
            </p>
          ))}
        </div>
      </Dialog>
    )

  const renewingExtras = view.extraProfiles.subscriptions.filter((item) => item.renewing).length
  const extraPrice = view.offers.extraProfile ? priceLine(view.offers.extraProfile) : null
  const scheduled = view.openChange?.status === 'scheduled'

  async function confirm() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const result = await apiSend<FamilyPlanCancelResult>('/api/parents/planos/cancelar', 'POST', {
        extraProfiles: extras,
      })
      onDone(cancelResultMessage(result))
    } catch (failure) {
      const known = failure as Partial<ApiError>
      setError(known.message ?? 'Não foi possível concluir agora. Tente de novo em instantes.')
      setBusy(false)
      // Uma troca em andamento (paga na hora ou sendo guardada): a frase fica e a tela relê.
      if (known.code === 'PLAN_CHANGE_BUSY') router.refresh()
    }
  }

  return (
    <Dialog
      open
      onClose={busy ? () => {} : onClose}
      title="Cancelar o plano?"
      footer={
        <div className={DIALOG_ACTIONS}>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Manter o plano
          </Button>
          <Button variant="destructive" onClick={() => void confirm()} disabled={busy}>
            {busy ? 'Cancelando…' : 'Cancelar o plano'}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3 text-sm">
        <p className="m-0">{cancelPlanText({ current, childNames, now })}</p>
        {renewingExtras > 0 ? (
          <>
            <label className="flex items-start gap-2.5 font-bold">
              <input
                type="checkbox"
                className="mt-0.5 size-5 shrink-0"
                checked={extras}
                onChange={(event) => setExtras(event.target.checked)}
              />
              <span>
                Cancelar também {extraProfilesWord(renewingExtras)}
                {extraPrice ? ` (${extraPrice}${renewingExtras > 1 ? ' cada' : ''})` : ''}.
              </span>
            </label>
            {!extras ? (
              <p className="m-0 text-muted-foreground">
                Os perfis extras continuam sendo cobrados até você cancelar cada um.
              </p>
            ) : null}
          </>
        ) : null}
        {scheduled ? <p className="m-0">A troca guardada também é desfeita.</p> : null}
        {error ? (
          <p role="alert" className="m-0 text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  )
}
