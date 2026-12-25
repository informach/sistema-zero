'use client'

import { Botao, Cartao, Ladrilho } from '@sistemazero/member-shell/components/kids'
import { Mail } from 'lucide-react'
import Link from 'next/link'
import { useFaixa } from '../moldura/faixa'
import { Familia } from '../moldura/familia'

/** O caminho para uma pessoa da equipe, sempre com as mesmas palavras. */
export function FalarComAEquipe({ cheio = false }: { cheio?: boolean }) {
  return (
    <Botao como={Link} papel="outro" icone={Mail} href="/recados" prefetch={false} cheio={cheio}>
      Falar com a equipe
    </Botao>
  )
}

/** No fim da primeira página, do Construtor em diante. */
export function NaoAchou() {
  const faixa = useFaixa()
  return (
    <Cartao
      como="section"
      aria-labelledby="ajuda-nao-achou"
      className="flex flex-wrap items-center gap-[calc(var(--fx-vao)*.7)]"
    >
      <Familia arte="recado" faixa={faixa} className="h-26 w-auto" />
      <div className="min-w-0 flex-1 basis-60">
        <h2 id="ajuda-nao-achou" className="kz-secao m-0">
          Não achou o que precisava?
        </h2>
        <p className="kz-apoio mt-1 mb-0">
          {faixa === 'inventor'
            ? 'Conte o que você queria, o que acontece e o que já tentou. A resposta chega em Recados.'
            : 'Mande a sua dúvida para a equipe. A resposta chega em Recados.'}
        </p>
      </div>
      <FalarComAEquipe />
    </Cartao>
  )
}

/** Toda explicação termina com uma saída para quem não conseguiu. */
export function AindaTemDuvida() {
  return (
    <Cartao
      como="section"
      aria-labelledby="ajuda-duvida"
      className="flex flex-wrap items-center gap-[calc(var(--fx-vao)*.6)]"
    >
      <Ladrilho icone={Mail} cor="noite" />
      <h2 id="ajuda-duvida" className="kz-nome m-0 min-w-0 flex-1">
        Ainda tem dúvida?
      </h2>
      <span className="max-sm:w-full">
        <FalarComAEquipe cheio />
      </span>
    </Cartao>
  )
}
