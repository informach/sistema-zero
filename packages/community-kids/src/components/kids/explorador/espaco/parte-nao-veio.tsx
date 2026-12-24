'use client'

import { BotaoDoExplorador } from '@sistemazero/member-shell/components/cosmetics/explorador/pecas'
import { RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { ExploradorRecado } from '../pagina'
import { EspacoTopo } from './pecas'

/** A tela que não veio do servidor: diz o que faltou, que nada se perdeu e deixa tentar de novo. */
export function ParteNaoVeio({
  titulo,
  frase,
  voltar,
  direita,
  children,
}: {
  titulo: string
  frase: string
  voltar?: { href: string; rotulo: string }
  direita?: ReactNode
  children?: ReactNode
}) {
  return (
    <>
      <EspacoTopo
        titulo={titulo}
        fala={[titulo]}
        direita={direita}
        {...(voltar ? { voltar } : {})}
      />
      <ExploradorRecado
        id="nao-veio"
        pose="thinking"
        titulo={frase}
        texto="Está tudo guardado. Tente de novo."
      >
        <BotaoDoExplorador cor="amarelo" icone={RefreshCw} onClick={() => window.location.reload()}>
          Tentar de novo
        </BotaoDoExplorador>
        {children}
      </ExploradorRecado>
    </>
  )
}
