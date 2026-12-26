import { Botao, Janela } from '@sistemazero/ui/kids'
import type { JSX } from 'react'
import type { PintaWorkshopAsset } from '../../core/assetMemory'
import { drawingTitle } from '../../core/freeName'
import { usePintaApp } from '../appContext'
import { FotoDoDesenho } from '../gallery/miniatura'

/** "Ver desenho": o desenho aberto, grande e sem as ferramentas. */
export default function VerODesenho({
  asset,
  onFechar,
}: {
  asset: PintaWorkshopAsset
  onFechar: () => void
}): JSX.Element {
  const { gallery } = usePintaApp()
  return (
    <Janela
      titulo={drawingTitle(asset)}
      largura="larga"
      onFechar={onFechar}
      acoes={
        <Botao papel="seguir" onClick={onFechar}>
          Continuar o desenho
        </Botao>
      }
    >
      <div className="pin-ver-o-desenho">
        <FotoDoDesenho
          asset={asset}
          findAsset={(id) => gallery.getState().assets.find((item) => item.id === id) ?? null}
        />
      </div>
    </Janela>
  )
}
