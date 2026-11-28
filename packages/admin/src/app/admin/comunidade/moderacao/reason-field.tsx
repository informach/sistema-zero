'use client'

import { Textarea } from '@sistemazero/ui/textarea'
import { useId, useState } from 'react'

/**
 * O motivo que a pessoa vai ler (Famílias e Escolas, lote 7): opcional, até 1000 caracteres. Mora
 * dentro da confirmação e entrega o texto a cada mudança (quem confirma lê o último).
 */
export function ReasonField({
  label,
  hint,
  onChange,
}: {
  label: string
  hint: string
  onChange: (value: string) => void
}) {
  const id = useId()
  const [value, setValue] = useState('')
  return (
    <span className="mt-3 flex flex-col gap-1 text-left">
      <label htmlFor={id} className="font-medium text-sm">
        {label}
      </label>
      <Textarea
        id={id}
        value={value}
        maxLength={1000}
        rows={3}
        onChange={(event) => {
          setValue(event.target.value)
          onChange(event.target.value)
        }}
      />
      <span className="text-muted-foreground text-xs">{hint}</span>
    </span>
  )
}
