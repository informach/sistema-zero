import { CoresDaFerramenta } from '@sistemazero/ui/kids'
import type { JSX } from 'react'
import { COPY } from '../../core/copy'
import { FAISCA_COLORS } from './faisca/faiscaEditor'

/** As cores do Pinta na coluna da direita. `rotulo` escreve "Cores" em cima delas. */
export function CoresDoDesenho({
  nome = COPY.faisca.colors,
  cores = FAISCA_COLORS,
  cor,
  onCor,
  rotulo,
}: {
  nome?: string
  cores?: readonly { hex: string; name: string }[]
  cor: string
  onCor: (hex: string) => void
  rotulo?: string
}): JSX.Element {
  return (
    <CoresDaFerramenta
      nome={nome}
      escrito={rotulo}
      cores={cores.map((item) => ({ id: item.hex, nome: item.name, hex: item.hex }))}
      escolhida={cores.find((item) => item.hex.toLowerCase() === cor.toLowerCase())?.hex ?? null}
      onCor={onCor}
    />
  )
}
