'use client'

import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import Link from 'next/link'
import { PaginaNaoExisteDoExplorador } from '@/components/kids/explorador/estados'
import { useFaixaDasEsperas } from '@/components/kids/faixa/estados-da-faixa-kids'
import { KidsRecado } from '@/components/kids/kids-recado'
import { KidsMascot } from '@/components/kids/mascot'

/**
 * O que não existe DENTRO da área da criança (um curso, um jogo ou um recado que saiu do ar): o menu
 * continua ao lado. O Explorador tem a tela dele (24/12/2026); as outras faixas, a frase de sempre.
 */
export default function PaginaNaoExiste() {
  if (useFaixaDasEsperas() === 'explorador') return <PaginaNaoExisteDoExplorador />
  return (
    <KidsRecado
      art={<KidsMascot expression="thinking" className="size-28" />}
      title="Esta página não existe"
      actions={
        <>
          <Link href="/" className="sz-btn-gradient min-h-14 px-8 text-lg">
            Ir para o Início
          </Link>
          <ZappyOuvirButton textos={['Esta página não existe. Toque em Ir para o Início.']} />
        </>
      }
    >
      <p>O endereço pode estar errado ou a página mudou de lugar.</p>
    </KidsRecado>
  )
}
