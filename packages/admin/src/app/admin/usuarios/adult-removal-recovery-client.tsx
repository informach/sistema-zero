'use client'

import { Button } from '@sistemazero/ui/button'
import { useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { AdultRemovalDialog } from './adult-removal-dialog'

/** The canonical target outlives the user row. Closing never loses this route's reference. */
export function AdultRemovalRecoveryClient({
  targetId,
  operatorId,
}: {
  targetId: string
  operatorId: string
}) {
  const [open, setOpen] = useState(true)
  return (
    <div className="space-y-5">
      <AdminHeader
        title="Acompanhamento da remoção"
        description="Consulte a análise e o pedido existentes, inclusive depois da remoção do login."
        community={false}
      />
      <p className="break-all font-mono text-muted-foreground text-xs">
        Referência da conta: {targetId}
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <Button variant="outline" onClick={() => setOpen(true)}>
          Consultar pedido existente
        </Button>
        <a className="text-primary text-sm underline underline-offset-4" href="/admin/usuarios">
          Voltar aos usuários
        </a>
      </div>
      <AdultRemovalDialog
        account={open ? { id: targetId } : null}
        operatorId={operatorId}
        onClose={() => setOpen(false)}
      />
    </div>
  )
}
