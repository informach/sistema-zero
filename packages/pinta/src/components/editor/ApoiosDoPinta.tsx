import { CreatorPresentationControls } from '@sistemazero/ui/creator-presentation-controls'
import { Interruptor, Lista } from '@sistemazero/ui/kids'
import type { JSX } from 'react'

export interface ApoioDoPinta {
  id: string
  nome: string
  frase: string
  ligado: boolean
  trocar: () => void
}

/** O que liga e desliga no painel "Apoios": o que vale na plataforma inteira e o que é só do Pinta. */
export function ApoiosDoPinta({ apoios }: { apoios: readonly ApoioDoPinta[] }): JSX.Element {
  return (
    <>
      <CreatorPresentationControls so="apoios" />
      <Lista>
        {apoios.map(({ id, nome, frase, ligado, trocar }) => (
          <Interruptor key={id} nome={nome} frase={frase} ligado={ligado} onMudar={trocar} />
        ))}
      </Lista>
    </>
  )
}
