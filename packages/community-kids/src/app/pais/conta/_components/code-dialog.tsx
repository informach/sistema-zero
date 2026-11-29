'use client'

import { INVALID_CODE_MESSAGE } from '@sistemazero/member-shell/lib/family-plans'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { useRouter } from 'next/navigation'
import { type FormEvent, useId, useState } from 'react'
import { type ApiError, apiSend } from '@/lib/api'
import { CODE_EXAMPLE } from '@/lib/codigo-inscricao'
import { SECONDARY_ACTION } from '../../_components/parent-actions'

/**
 * "Tenho um código" (Conta, lote 15; regra adotada 36: o bilhete do lote 28 entra depois). Um campo
 * só: o BFF normaliza o código e devolve o endereço da inscrição (`/pais/codigo/<CÓDIGO>`), que
 * confere o resto. `linkStyle`: na tela Planos, o botão vira um link no cartão do plano pelo código.
 */
export function CodeButton({ linkStyle = false }: { linkStyle?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className={
          linkStyle ? 'self-start font-bold text-sm underline underline-offset-4' : SECONDARY_ACTION
        }
        onClick={() => setOpen(true)}
      >
        Tenho um código
      </button>
      {open ? <CodeDialog onClose={() => setOpen(false)} /> : null}
    </>
  )
}

function CodeDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const id = useId()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const result = await apiSend<{ next: string }>('/api/parents/codigo', 'POST', { code })
      router.push(result.next)
    } catch (failure) {
      const known = failure as Partial<ApiError>
      setError(
        known.code === 'INVALID_CODE'
          ? INVALID_CODE_MESSAGE
          : (known.message ?? INVALID_CODE_MESSAGE),
      )
      setBusy(false)
    }
  }

  return (
    <Dialog open onClose={onClose} title="Digite o código que você recebeu">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <p className="m-0 text-muted-foreground text-sm">
          A escola, a clínica ou o projeto educativo passa um código para as famílias.
        </p>
        <Field label="Código que você recebeu" htmlFor={`${id}-codigo`}>
          <Input
            id={`${id}-codigo`}
            value={code}
            placeholder={CODE_EXAMPLE}
            autoComplete="off"
            className="uppercase"
            maxLength={64}
            aria-describedby={error ? `${id}-erro` : undefined}
            onChange={(event) => {
              setCode(event.target.value)
              setError('')
            }}
          />
        </Field>
        {error ? (
          <p id={`${id}-erro`} role="alert" className="m-0 text-destructive text-sm">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={busy || !code.trim()} className="h-11 rounded-full">
          Continuar
        </Button>
      </form>
    </Dialog>
  )
}
