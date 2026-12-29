'use client'

import { Botao, Recado } from '@sistemazero/member-shell/components/kids'
import { Blocks, House, Image, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { KidsBand } from '../kids-band'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { useFaixa, useJovem } from '../moldura/faixa'
import { type ArteDaFamilia, Familia } from '../moldura/familia'
import { altoDoCaminho } from '../moldura/lugares'
import { MURAL } from '../mural/enderecos'

/**
 * O Mural e o Clube fechados, ou o Clube desligado pela família, nas sete faixas. Sem compra e sem
 * plano: a pessoa lê o que acontece com os jogos dela e para onde pode ir.
 */
function Fechado({
  semVoltar = false,
  titulo,
  frase,
  arte,
  children,
}: {
  semVoltar?: boolean
  titulo: string
  frase: string
  arte: ArteDaFamilia
  children: ReactNode
}) {
  const faixa = useFaixa()
  const alto = altoDoCaminho(usePathname() ?? MURAL, faixa)
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <AltoDaPagina
        titulo={alto.titulo}
        fala={[`${alto.titulo}.`, `${titulo}.`]}
        voltar={semVoltar ? null : alto.voltar}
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

/** Na Faísca um adulto vê junto; até o Inventor a criança pode mostrar os jogos em casa. */
function AindaNaoAbre({ lugar }: { lugar: 'Mural' | 'Clube' }) {
  const faisca = useFaixa() === 'faisca'
  const jovem = useJovem()
  return (
    <Fechado
      semVoltar={faisca && lugar === 'Clube'}
      arte={jovem ? 'brincar' : 'adulto'}
      titulo={`O ${lugar} ainda não abre para você`}
      frase={
        faisca
          ? 'Um adulto pode ver com você.'
          : jovem
            ? `Seus jogos continuam guardados. Com a Comunidade dos Criadores, o ${lugar} abre para você ${lugar === 'Mural' ? 'mostrar e comentar' : 'conversar'}.`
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
  const jovem = useJovem()
  const realizador = useFaixa() === 'realizador'
  const continua = 'O Mural e os seus jogos continuam abertos.'
  return (
    <Fechado
      arte={jovem ? 'brincar' : 'familia'}
      titulo="O Clube está desligado para você agora"
      frase={realizador ? continua : `É um combinado da sua família. ${continua}`}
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
