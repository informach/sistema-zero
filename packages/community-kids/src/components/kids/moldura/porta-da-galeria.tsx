'use client'

import { Placa, Voltar } from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  ASSUNTO,
  type FerramentaDeCriar,
  frasesDaGaleria,
} from '@sistemazero/ui/kids/galeria/assunto'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { voltarPara } from '../nav'
import { AltoDaPagina } from './alto-da-pagina'
import { ApoiosDaPagina } from './apoios-da-pagina'
import { useFaixa } from './faixa'

/** Usa os mesmos nomes, cores e desenhos da galeria antes de carregar o editor. */
export function PortaDaGaleria({
  ferramenta,
  children,
}: {
  ferramenta: FerramentaDeCriar
  children: ReactNode
}) {
  const faixa = useFaixa()
  const { nome, cor, icone } = ASSUNTO[ferramenta]
  const { titulo } = frasesDaGaleria(ferramenta)
  const volta = voltarPara('/criar')
  return (
    <div className="kz-galeria kz-porta-galeria" data-ferramenta={ferramenta} data-band={faixa}>
      {faixa === 'faisca' ? (
        <AltoDaPagina titulo="Criar" fala={['Criar']} voltar={volta} />
      ) : (
        <header className="kz-galeria__alto">
          <div className="kz-linha">
            <Voltar como={Link} href={volta.href} rotulo={volta.label} prefetch={false} />
            <Placa nome={titulo} lugar={`no ${nome}`} cor={cor} icone={icone} />
            <ZappyOuvirButton textos={[titulo]} compacto />
          </div>
          <ApoiosDaPagina />
        </header>
      )}
      {children}
    </div>
  )
}
