'use client'

import { Button } from '@sistemazero/ui/button'
import { useState } from 'react'
import { toast } from 'sonner'
import { GrantAccessDialog } from '@/components/admin/grant-access-dialog'

/**
 * Conta sem família (anterior às famílias): a concessão manual de acesso continua possível aqui,
 * já que a ficha da família não existe para ela.
 */
export function GrantWithoutFamily({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="space-y-2">
      <p className="text-[15px] text-muted-foreground">
        Sem família, a concessão de acesso fica aqui, na conta.
      </p>
      <Button onClick={() => setOpen(true)}>Conceder acesso</Button>
      <GrantAccessDialog
        open={open}
        userId={userId}
        onClose={() => setOpen(false)}
        onGranted={() => {
          setOpen(false)
          toast.success('Acesso concedido.')
        }}
      />
    </div>
  )
}
