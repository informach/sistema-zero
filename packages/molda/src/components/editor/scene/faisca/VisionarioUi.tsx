/** A chave liga/desliga que as partes do Visionário (18/12/2026) repetem. */
import { Interruptor, Lista } from '@sistemazero/ui/kids'
import type { JSX } from 'react'

export function VisionarioChave({
  nome,
  texto,
  on,
  onToggle,
}: {
  nome: string
  texto?: string
  on: boolean
  onToggle(): void
}): JSX.Element {
  return (
    <Lista>
      <Interruptor nome={nome} frase={texto} ligado={on} onMudar={onToggle} />
    </Lista>
  )
}
