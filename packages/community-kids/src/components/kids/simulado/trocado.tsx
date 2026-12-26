'use client'

import { Botao, Placa, Recado, Voltar } from '@sistemazero/member-shell/components/kids'
import { BarraDoJogo, TelaDoJogo } from '@sistemazero/ui/kids/jogo'
import { Map as Mapa } from 'lucide-react'
import Link from 'next/link'

const TITULO = 'Este simulado foi trocado por um novo'
const FRASE = 'O resultado do anterior continua guardado.'

/** A tentativa de uma prova que saiu do ar: a mesma moldura da prova, com um caminho para seguir. */
export function SimuladoTrocado({
  volta: { href, label },
}: {
  volta: Readonly<{ href: string; label: string }>
}) {
  return (
    <TelaDoJogo
      data-simulado-trocado=""
      barra={
        <BarraDoJogo
          rotulo="Este simulado"
          voltar={<Voltar como={Link} href={href} prefetch={false} rotulo={label} />}
          placa={<Placa cor="azul" nome="Simulado" />}
        />
      }
    >
      <Recado
        titulo={TITULO}
        ouvir={[`${TITULO}.`, FRASE]}
        acoes={
          <Botao como={Link} href={href} prefetch={false} papel="seguir" icone={Mapa}>
            Ir para o mapa
          </Botao>
        }
      >
        {FRASE}
      </Recado>
    </TelaDoJogo>
  )
}
