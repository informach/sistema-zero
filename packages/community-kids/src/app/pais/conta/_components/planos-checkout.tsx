'use client'

import type { CommerceOrigin } from '@sistemazero/core/commerce'
import {
  type CommerceNextStep,
  CommercePanel,
} from '@sistemazero/member-shell/components/commerce/commerce-panel'
import type { ApiError } from '@sistemazero/member-shell/lib/api'
import { Dialog } from '@sistemazero/ui/dialog'
import { useRouter } from 'next/navigation'
import { useRef } from 'react'

/** O que abre o mini checkout da tela Planos: a origem, o título da janela e o "Pronto". */
export interface PlanosCheckoutTarget {
  origin: Extract<CommerceOrigin, { kind: 'family-plan' } | { kind: 'extra-profile' }>
  title: string
  next?: CommerceNextStep
}

/**
 * O mini checkout da tela Planos (lote 15), numa janela: a origem `family-plan` (comprar, trocar,
 * voltar a assinar, renovar ou a compra do pedido guardado, com o `changeId`) ou `extra-profile`
 * (a vaga numerada), sempre no lugar `pais-planos` (o BFF decide de novo). Quem cota e recusa é o
 * funil. Fechar depois de pagar atualiza a página. Molde: `_components/enrollment-checkout.tsx`.
 */
export function PlanosCheckout({
  target,
  onClose,
  onRefused,
}: {
  target: PlanosCheckoutTarget | null
  onClose: () => void
  /** A recusa do funil com código (a vaga do perfil extra que já foi comprada, por exemplo). */
  onRefused?: (error: ApiError) => void
}) {
  const router = useRouter()
  const paid = useRef(false)
  function close() {
    onClose()
    if (paid.current) {
      paid.current = false
      router.refresh()
    }
  }
  return (
    <Dialog
      open={target !== null}
      onClose={close}
      title={target?.title ?? 'Pagamento do plano da família'}
      className="max-w-[900px] rounded-[28px]"
      bodyClassName="p-0"
    >
      {target ? (
        <CommercePanel
          origin={target.origin}
          place="pais-planos"
          onClose={close}
          onUpdated={() => {
            paid.current = true
          }}
          next={target.next}
          onRefused={onRefused}
        />
      ) : null}
    </Dialog>
  )
}
