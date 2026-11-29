'use client'

import { CommercePanel } from '@sistemazero/member-shell/components/commerce/commerce-panel'
import { Dialog } from '@sistemazero/ui/dialog'
import { useRouter } from 'next/navigation'
import { useRef } from 'react'
import { enrollmentHref } from '@/lib/codigo-inscricao'

export interface EnrollmentCheckoutTarget {
  enrollmentId: string
  childName: string
}

/**
 * O mini checkout da inscrição pelo código (lote 14), numa janela: a origem é a inscrição, o lugar
 * é `pais-codigo` (o BFF decide de novo) e o "Pronto" leva aos próximos passos (`/pais/inscricao/<id>`).
 * Abrir de novo uma inscrição que espera o pagamento recupera a compra em andamento (o `recover`
 * do funil, pela chave da inscrição). Fechar depois de pagar atualiza a página.
 */
export function EnrollmentCheckout({
  target,
  onClose,
}: {
  target: EnrollmentCheckoutTarget | null
  onClose: () => void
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
      title="Pagamento do plano da família"
      className="max-w-[900px] rounded-[28px]"
      bodyClassName="p-0"
    >
      {target ? (
        <CommercePanel
          origin={{ kind: 'institution-enrollment', enrollmentId: target.enrollmentId }}
          place="pais-codigo"
          onClose={close}
          onUpdated={() => {
            paid.current = true
          }}
          next={{
            // Lote 19: depois do pagamento, a página da inscrição abre com os três passos.
            href: enrollmentHref(target.enrollmentId, { pronto: true }),
            label: 'Ver os próximos passos',
            text: `O plano da família está ativo. Veja como ficou a inscrição de ${target.childName}.`,
          }}
        />
      ) : null}
    </Dialog>
  )
}
