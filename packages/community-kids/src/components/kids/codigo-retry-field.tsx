'use client'

import { normalizeInstitutionCode } from '@sistemazero/core/institutions'
import { Button } from '@sistemazero/ui/button'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { useRouter } from 'next/navigation'
import { useId, useState } from 'react'
import { CODE_EXAMPLE } from '@/lib/codigo-inscricao'

/**
 * O campo para tentar outro código (lote 14, "Não encontramos este código"). Um campo só, como o
 * `/codigo` do funil; vai para `<base>/<CÓDIGO>` (a página pública ou a da área dos pais).
 */
export function CodigoRetryField({ basePath }: { basePath: '/codigo' | '/pais/codigo' }) {
  const router = useRouter()
  const id = useId()
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  return (
    <form
      noValidate
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        const code = normalizeInstitutionCode(value)
        if (!code) {
          setError(`Confira o código: ele tem letras, números e hífen, como ${CODE_EXAMPLE}.`)
          return
        }
        setError('')
        router.push(`${basePath}/${encodeURIComponent(code)}`)
      }}
    >
      <Field label="Código que você recebeu" htmlFor={id} error={error || undefined}>
        <Input
          id={id}
          autoComplete="off"
          autoCapitalize="characters"
          placeholder={CODE_EXAMPLE}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          aria-invalid={Boolean(error)}
        />
      </Field>
      <Button type="submit" className="h-11">
        Continuar
      </Button>
    </form>
  )
}
