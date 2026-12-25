'use client'

import { Botao, desde } from '@sistemazero/member-shell/components/kids'
import { Users } from 'lucide-react'
import { ChamarAdulto } from './chamar-adulto'
import { useFaixa } from './faixa'

const ROTULO = 'Ver com o meu responsável'

/**
 * A porta da assinatura numa parte que a conta não tem. Quem decide a assinatura é o adulto: até o
 * Inventor, antes vem a tela para mostrar a ele, e a mesma página abre em "Um adulto está aqui". Do
 * Arquiteto em diante (e sem faixa conhecida) o botão vai direto; o Realizador já é adulto.
 */
export function VerComAdulto({ href }: { href: string }) {
  const faixa = useFaixa()
  if (faixa && !desde(faixa, 'arquiteto'))
    return <ChamarAdulto rotulo={ROTULO} paraOAdulto={href} />
  return (
    <Botao
      como="a"
      papel="seguir"
      icone={Users}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {faixa === 'realizador' ? 'Conhecer a Comunidade' : ROTULO}
    </Botao>
  )
}
