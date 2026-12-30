'use client'

import { Cartao } from '@sistemazero/ui/kids'
import type { ReactNode } from 'react'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'

/** O áudio é irmão da resposta. Ouvir uma possibilidade não a seleciona. */
export function CartasDaHistoria({
  cartas,
  disabled,
  onEscolher,
}: Readonly<{
  cartas: readonly {
    id: string
    fala: string
    desenho: ReactNode
    escolhida: boolean
    rever?: boolean
  }[]
  disabled: boolean
  onEscolher: (index: number) => void
}>) {
  return (
    <div className="kz-cartas-historia" role="group" aria-label="Cartas">
      {cartas.map(({ id, fala, desenho, escolhida, rever }, i) => (
        <div key={id} className="kz-carta-historia">
          <Cartao
            como="button"
            solto
            type="button"
            aria-pressed={escolhida}
            aria-label={fala}
            disabled={disabled}
            onClick={() => onEscolher(i)}
            className={rever && escolhida ? 'fg-card kz-escolha fg-wrong' : 'fg-card kz-escolha'}
          >
            <span className="kz-desenho-historia">{desenho}</span>
            <span className="kz-legenda-historia">{fala}</span>
          </Cartao>
          <span>
            <ZappyOuvirButton textos={[fala]} rotulo={`Ouvir a carta: ${fala}`} compacto />
          </span>
        </div>
      ))}
    </div>
  )
}
