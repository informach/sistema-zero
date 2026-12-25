'use client'

import { Botao, Recado } from '@sistemazero/member-shell/components/kids'
import { Blocks, House, Image, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { KidsBand } from '../kids-band'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { useFaixa } from '../moldura/faixa'
import { type ArteDaFamilia, Familia } from '../moldura/familia'
import { MURAL } from '../mural/enderecos'
import { voltarPara } from '../nav'

/**
 * O Mural e o Clube fechados, ou o Clube desligado pela família, na Faísca e no Explorador. Sem
 * compra e sem plano: a criança lê o que acontece com os jogos dela e para onde pode ir.
 */
function Fechado({
  lugar,
  titulo,
  frase,
  arte,
  children,
}: {
  lugar: 'Mural' | 'Clube dos Criadores'
  titulo: string
  frase: string
  arte: ArteDaFamilia
  children: ReactNode
}) {
  const faixa = useFaixa()
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <AltoDaPagina
        titulo={lugar}
        fala={[`${lugar}.`, `${titulo}.`]}
        voltar={lugar === 'Mural' ? null : voltarPara(MURAL)}
      />
      <Recado
        daPagina
        titulo={titulo}
        figura={<Familia arte={arte} faixa={faixa} />}
        ouvir={[`${titulo}.`, frase]}
        acoes={children}
      >
        {frase}
      </Recado>
    </KidsBand>
  )
}

function Ir({
  para,
  icone,
  outro = false,
  children,
}: {
  para: string
  icone: LucideIcon
  outro?: boolean
  children: string
}) {
  return (
    <Botao
      como={Link}
      papel={outro ? 'outro' : 'seguir'}
      icone={icone}
      grande={!outro}
      href={para}
      prefetch={false}
    >
      {children}
    </Botao>
  )
}

/** Na Faísca um adulto vê junto; o Explorador já pode mostrar o jogo do lado dele. */
function AindaNaoAbre({ lugar }: { lugar: 'Mural' | 'Clube' }) {
  const faisca = useFaixa() === 'faisca'
  return (
    <Fechado
      lugar={lugar === 'Mural' ? 'Mural' : 'Clube dos Criadores'}
      arte="adulto"
      titulo={`O ${lugar} ainda não abre para você`}
      frase={
        faisca
          ? 'Um adulto pode ver com você.'
          : 'Seus jogos continuam guardados, e você pode mostrar para a sua família.'
      }
    >
      {faisca ? (
        <>
          <ChamarAdulto grande />
          <Ir para="/" icone={House} outro>
            Ir para o Início
          </Ir>
        </>
      ) : (
        <>
          <Ir para="/estudio" icone={Blocks}>
            Ver meus jogos
          </Ir>
          <ChamarAdulto rotulo="Mostrar para um adulto" />
        </>
      )}
    </Fechado>
  )
}

export function MuralFechado() {
  return <AindaNaoAbre lugar="Mural" />
}

export function ClubeFechado() {
  return <AindaNaoAbre lugar="Clube" />
}

export function ClubeDesligado() {
  return (
    <Fechado
      lugar="Clube dos Criadores"
      arte="familia"
      titulo="O Clube está desligado para você agora"
      frase="É um combinado da sua família. O Mural e os seus jogos continuam abertos."
    >
      <Ir para={MURAL} icone={Image}>
        Ir para o Mural
      </Ir>
      <Ir para="/estudio" icone={Blocks} outro>
        Ver meus jogos
      </Ir>
    </Fechado>
  )
}
