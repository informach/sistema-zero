import { LugarDaFerramenta, LugarDoFim, LugarDoPainel } from '@sistemazero/ui/kids'
import { VozDaFerramenta } from '@sistemazero/ui/kids/galeria'
import type { CSSProperties, JSX, ReactNode } from 'react'
import { usePintaApp } from '../appContext'
import type { FaixaDoEditor } from './faisca/faiscaEditor'

// Cada faixa soma ao que a anterior já tem.
const EXPLORADOR = 'pin-faisca--explorador'
const CONSTRUTOR = `${EXPLORADOR} pin-faisca--construtor`
const INVENTOR = `${CONSTRUTOR} pin-faisca--inventor`
const FAIXA: Record<FaixaDoEditor, { vetor: string; pixel: string }> = {
  faisca: { vetor: '', pixel: '' },
  explorador: { vetor: EXPLORADOR, pixel: EXPLORADOR },
  construtor: { vetor: CONSTRUTOR, pixel: CONSTRUTOR },
  inventor: { vetor: INVENTOR, pixel: INVENTOR },
  arquiteto: {
    vetor: `${INVENTOR} pin-faisca--arquiteto`,
    pixel: `${INVENTOR} pin-pixel--arquiteto`,
  },
  visionario: {
    vetor: `${INVENTOR} pin-faisca--arquiteto pin-faisca--visionario`,
    pixel: `${INVENTOR} pin-pixel--arquiteto pin-pixel--visionario`,
  },
}

/**
 * O Pinta com um desenho aberto, da Faísca ao Visionário: a barra, a linha do trabalho (instrumentos,
 * folha e a coluna da direita) e o rodapé, de ponta a ponta. O painel aberto fica no lugar da coluna
 * da direita, e é nesse mesmo lugar que a ajuda da plataforma abre.
 */
export function TelaDoPinta({
  faixa,
  pixel = false,
  style,
  barra,
  rodape,
  parada = false,
  janelas,
  children,
}: {
  faixa: FaixaDoEditor
  pixel?: boolean
  style?: CSSProperties
  barra: ReactNode
  rodape?: ReactNode
  /** O desenho está indo para outro lugar: nada muda aqui. */
  parada?: boolean
  janelas?: ReactNode
  children: ReactNode
}): JSX.Element {
  const { adapter } = usePintaApp()
  return (
    <VozDaFerramenta daAula={adapter.renderPlatformListen}>
      <LugarDaFerramenta>
        <div
          className={`pin-faisca ${FAIXA[faixa][pixel ? 'pixel' : 'vetor']}${pixel ? ' pin-pixel' : ''} flex min-h-0 flex-1 flex-col`}
          data-pin-faisca=""
          data-pin-pixel={pixel ? '' : undefined}
          data-pin-faixa={faixa}
          style={style}
        >
          {barra}
          <div className="pin-faisca-linha" inert={parada}>
            {children}
            <LugarDoFim />
            <LugarDoPainel />
          </div>
          {rodape}
          {janelas}
        </div>
      </LugarDaFerramenta>
    </VozDaFerramenta>
  )
}

/** O que mais se faz no teclado, à vista no rodapé do Inventor ao Visionário. */
export const TECLAS_DO_PINTA = [
  ['B', 'lápis'],
  ['V', 'escolher'],
  ['Ctrl+Z', 'desfazer'],
] as const
