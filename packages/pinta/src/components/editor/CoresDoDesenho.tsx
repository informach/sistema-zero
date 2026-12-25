import type { JSX } from 'react'
import { COPY } from '../../core/copy'
import { FAISCA_COLORS } from './faisca/faiscaEditor'

/** As cores da coluna da direita. `rotulo` escreve "Cores" em cima delas (a Faísca não tem). */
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
    <fieldset aria-label={nome} className="pin-faisca-cores">
      {rotulo ? <legend className="pin-faisca-rotulo">{rotulo}</legend> : null}
      {cores.map((item) => (
        <button
          key={item.hex}
          type="button"
          className="pin-faisca-cor"
          aria-label={item.name}
          aria-pressed={cor.toLowerCase() === item.hex.toLowerCase()}
          style={{ background: item.hex }}
          onClick={() => onCor(item.hex)}
        />
      ))}
    </fieldset>
  )
}
