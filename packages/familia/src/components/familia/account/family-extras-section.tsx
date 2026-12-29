'use client'

import type {
  FamilyAccountRidersView,
  FamilyRecurringRiderView,
} from '@sistemazero/core/commerce/family-order'
import { FAMILY_PACKAGE_BOARD, familyPackagePrice } from '@sistemazero/core/family-commerce'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useConfirmarQueEVoce } from '@/components/familia/confirmar/confirmar-dialogo'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { apiGet, apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import { precoDaExtra } from '@/lib/compras'
import {
  familyExtraLine,
  leaveConfirmation,
  leaveErrorMessage,
  visibleExtras,
} from '@/lib/family-extras'
import { EMPTY_PAYER, type PayerForm } from '@/lib/family-subscribe'
import { IncluirCriancaExtra } from './compras/incluir-crianca-extra'

const TONE: Record<'ok' | 'aviso' | 'neutro', string> = {
  ok: 'sz-tag sz-tag-ok',
  aviso: 'sz-tag sz-tag-atencao',
  neutro: 'sz-tag',
}

const PRECO_DA_EXTRA = precoDaExtra({
  monthly: familyPackagePrice(FAMILY_PACKAGE_BOARD.extraChildren.monthlyCents),
  annual: familyPackagePrice(FAMILY_PACKAGE_BOARD.extraChildren.annualCents),
  max: FAMILY_PACKAGE_BOARD.extraChildren.max,
})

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
export function FamilyExtrasSection(props: SecaoDasExtrasProps) {
  // O diálogo fica fora da seção: ela some sem extra e enquanto relê.
  const confirmar = useConfirmarQueEVoce()
  return (
    <>
      <SecaoDasExtras {...props} pedirConfirmacao={confirmar.pedir} />
      {confirmar.dialogo}
    </>
  )
}

type SecaoDasExtrasProps = {
  viewerId: string
  /**
   * Mesa da família, lote 6: há assinatura da família vigente e esta conta paga. Com ele, a seção
   * aparece mesmo sem extra, com "Incluir uma criança extra" (o funil confere tudo de novo).
   */
  podeIncluir?: boolean
  initialPayer?: PayerForm
  /** `?pedido=` de uma criança extra já pedida: a seção abre no andamento. */
  pedidoInicial?: string | null
}

function SecaoDasExtras({
  viewerId,
  podeIncluir = false,
  initialPayer = EMPTY_PAYER,
  pedidoInicial = null,
  pedirConfirmacao,
}: SecaoDasExtrasProps & {
  pedirConfirmacao: ReturnType<typeof useConfirmarQueEVoce>['pedir']
}) {
  const [state, setState] = useState<Loaded>({ kind: 'loading' })
  const [incluindo, setIncluindo] = useState(pedidoInicial !== null)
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
          // Mesa da família, lote 7: o "Confirme que é você" abre aqui mesmo; depois, pede de novo.
          action: {
            label: 'Confirmar que é você',
            onClick: () => pedirConfirmacao({ tipo: 'retirar-extra' }),
          },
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
          Crianças extras
        </h2>
        <div role="alert">
          <NaoDeuParaLer onRetry={() => void load()}>
            As crianças extras da mensalidade continuam como estavam.
          </NaoDeuParaLer>
        </div>
      </section>
    )
  if (!state.view.managesBilling) return null
  const riders = visibleExtras(state.view.riders, new Date())
  if (riders.length === 0 && !podeIncluir && !incluindo) return null
  const ativas = riders.filter((rider) => rider.state !== 'ended').length
  const cabeMais = ativas < FAMILY_PACKAGE_BOARD.extraChildren.max

  return (
    <section
      aria-labelledby="extras-titulo"
      className="sz-card flex flex-col gap-3.5 p-6 max-md:p-5"
    >
      <h2 id="extras-titulo" className="sz-h3">
        Crianças extras
      </h2>
      {riders.length === 0 ? <p className="text-[0.9rem]">Nenhuma criança extra agora.</p> : null}
      <p className="text-[0.85rem] text-muted-foreground">
        {PRECO_DA_EXTRA} Na mensal, cada uma renova junto com a assinatura, e retirar interrompe a
        renovação e mantém o período já pago.
      </p>
      {riders.length === 0 ? null : (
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
                <span className={cn(TONE[line.tone], 'h-auto whitespace-normal')}>
                  {line.status}
                </span>
                {line.canLeave ? (
                  <button
                    type="button"
                    className="sz-btn-outline min-h-11"
                    onClick={() => setConfirming(rider)}
                  >
                    Retirar da mensalidade
                  </button>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
      {incluindo ? (
        <IncluirCriancaExtra
          viewerId={viewerId}
          initialPayer={initialPayer}
          initialOrderId={pedidoInicial}
          onClose={() => setIncluindo(false)}
        />
      ) : podeIncluir && cabeMais ? (
        <button
          type="button"
          className="sz-btn-outline min-h-11 self-start"
          onClick={() => setIncluindo(true)}
        >
          Incluir uma criança extra
        </button>
      ) : null}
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
