'use client'

import type {
  FamilyAccountRidersView,
  FamilyRecurringRiderView,
} from '@sistemazero/core/commerce/family-order'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { apiGet, apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import {
  familyExtraLine,
  leaveConfirmation,
  leaveErrorMessage,
  visibleExtras,
} from '@/lib/family-extras'

const CONFIRM_PATH = '/minha-familia/confirmar?next=%2Fconta%2Fcompras'

const TONE: Record<'ok' | 'aviso' | 'neutro', string> = {
  ok: 'sz-chip sz-chip-ok',
  aviso: 'sz-chip sz-chip-aviso',
  neutro: 'sz-chip',
}

type Loaded =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; view: FamilyAccountRidersView }

/**
 * "Crianças extras na mensalidade" (Conta › Compras): cada extra que acompanha a assinatura
 * mensal da família, com o estado e o "Retirar da mensalidade" (proposta Família: interrompe a
 * renovação e mantém o período pago). Some quando a conta não cuida da cobrança ou não há extra.
 * Retirar mexe na cobrança: o servidor pede login recente e a tela leva ao "Confirme que é você".
 */
export function FamilyExtrasSection({ viewerId }: { viewerId: string }) {
  const [state, setState] = useState<Loaded>({ kind: 'loading' })
  const [confirming, setConfirming] = useState<FamilyRecurringRiderView | null>(null)
  const [sending, setSending] = useState(false)

  const load = useCallback(async () => {
    try {
      const view = await apiGet<FamilyAccountRidersView>('/api/familia/conta/extras')
      setState({ kind: 'ready', view })
    } catch {
      setState({ kind: 'error' })
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function leave(rider: FamilyRecurringRiderView) {
    setSending(true)
    try {
      const result = await apiSend<FamilyRecurringRiderView>(
        '/api/familia/conta/extras/retirar',
        'POST',
        { orderId: rider.orderId, componentId: rider.componentId },
        { 'x-sz-viewer': viewerId },
      )
      toast.success(
        result.state === 'ended'
          ? 'Pronto. Esta criança extra não renova mais; o período já pago continua.'
          : 'Pedido registrado. Estamos confirmando a retirada da mensalidade; o período já pago continua.',
      )
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : null
      const message =
        error && typeof error === 'object' && 'message' in error ? String(error.message) : null
      if (code === 'PARENT_REAUTH_REQUIRED')
        toast.error(leaveErrorMessage(code, message), {
          action: { label: 'Confirmar', onClick: () => window.location.assign(CONFIRM_PATH) },
        })
      else toast.error(leaveErrorMessage(code, message))
    } finally {
      setConfirming(null)
      setSending(false)
      await load()
    }
  }

  if (state.kind === 'loading') return null
  if (state.kind === 'error')
    return (
      <section aria-labelledby="extras-titulo" className="sz-card flex flex-col gap-3 p-6">
        <h2 id="extras-titulo" className="sz-h3">
          Crianças extras na mensalidade
        </h2>
        <p role="alert">Não conseguimos conferir a mensalidade agora.</p>
        <Button variant="outline" className="self-start" onClick={() => void load()}>
          Tentar de novo
        </Button>
      </section>
    )
  if (!state.view.managesBilling) return null
  const riders = visibleExtras(state.view.riders, new Date())
  if (riders.length === 0) return null

  return (
    <section aria-labelledby="extras-titulo" className="sz-card flex flex-col gap-4 p-6 md:p-8">
      <div className="flex flex-col gap-1.5">
        <h2 id="extras-titulo" className="sz-h3">
          Crianças extras na mensalidade
        </h2>
        <p className="text-muted-foreground">
          Cada criança extra renova junto com a assinatura mensal da família. Retirar uma delas
          interrompe a renovação e mantém o período já pago.
        </p>
      </div>
      <ul className="flex flex-col divide-y divide-border">
        {riders.map((rider, index) => {
          const line = familyExtraLine(rider)
          return (
            <li
              key={`${rider.orderId}:${rider.componentId}`}
              className="flex flex-wrap items-center gap-3 py-4 first:pt-0 last:pb-0"
            >
              <div className="flex min-w-0 flex-1 basis-[16rem] flex-col gap-1">
                <p className="font-bold">Criança extra {index + 1}</p>
                <p className="text-muted-foreground">{line.note}</p>
              </div>
              <span className={cn(TONE[line.tone], 'h-auto whitespace-normal')}>{line.status}</span>
              {line.canLeave ? (
                <Button variant="outline" onClick={() => setConfirming(rider)}>
                  Retirar da mensalidade
                </Button>
              ) : null}
            </li>
          )
        })}
      </ul>
      {confirming ? (
        <Dialog
          open
          onClose={() => (sending ? null : setConfirming(null))}
          title="Retirar da mensalidade?"
          footer={
            <div className="flex w-full flex-wrap justify-end gap-3">
              <Button
                variant="outline"
                disabled={sending}
                onClick={() => setConfirming(null)}
                className="max-sm:w-full"
              >
                Manter na mensalidade
              </Button>
              <Button
                disabled={sending}
                onClick={() => void leave(confirming)}
                className="max-sm:w-full"
              >
                {sending ? 'Retirando…' : 'Retirar'}
              </Button>
            </div>
          }
        >
          <p className="text-muted-foreground">{leaveConfirmation(confirming)}</p>
        </Dialog>
      ) : null}
    </section>
  )
}
