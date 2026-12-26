'use client'

import { Ladrilho } from '@sistemazero/member-shell/components/kids'
import { Users } from 'lucide-react'
import { CartaoDaPorta, PeDaPorta, TopoDaPorta } from './porta'

/** Sem o endereço do Sistema Zero Família configurado, a página explica onde ficou a conta do adulto. */
export function ContaNoFamilia({ titulo, frase }: { titulo: string; frase: string }) {
  return (
    <>
      <CartaoDaPorta titulo="familia-title">
        <TopoDaPorta
          id="familia-title"
          figura={<Ladrilho icone={Users} cor="noite" />}
          titulo={titulo}
          texto={frase}
          ouvir={[`${titulo}.`, frase]}
        />
      </CartaoDaPorta>
      <PeDaPorta />
    </>
  )
}
