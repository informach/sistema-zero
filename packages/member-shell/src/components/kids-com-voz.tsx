'use client'

import {
  Apoios as ApoiosBase,
  Balao as BalaoBase,
  Cabecalho as CabecalhoBase,
  Destaque as DestaqueBase,
  Espera as EsperaBase,
  EsperaCurta as EsperaCurtaBase,
  Festa as FestaBase,
  falaDosApoios,
  Janela as JanelaBase,
  type PropsDaJanela,
  Recado as RecadoBase,
  TelaDoAdulto as TelaDoAdultoBase,
  TituloDaParte as TituloDaParteBase,
} from '@sistemazero/ui/kids'
import { type ComponentProps, type ReactNode, useEffect, useState } from 'react'
import type { ZappyGreeting } from '../lib/zappy-greeting'
import type { ZappyExpression } from './lesson-ui/mascot'
import { ZappyAnimated } from './lesson-ui/mascot-animated'
import { ZappyOuvirButton } from './zappy-ouvir-button'

/** As peças que têm personagem ou Ouvir. As telas importam de `./kids`, que junta com as outras. */

type Frases = readonly string[] | null | undefined

function Voz({ frases, compacto = true }: { frases: Frases; compacto?: boolean }) {
  return frases?.length ? <ZappyOuvirButton textos={frases} compacto={compacto} /> : null
}

/** O Zappy animado, do tamanho do lugar onde ele está. Com "Menos movimento", fica parado. */
export function Zappy({ pose = 'speaking' }: { pose?: ZappyExpression }) {
  return <ZappyAnimated expression={pose} className="size-full" />
}

type SemVoz<P, Nomes extends PropertyKey> = Omit<P, Nomes | 'ouvir'> & { ouvir: Frases }

/** Uma fala do Zappy (ou de `quem`), com o Ouvir redondo dentro. */
export function Balao({
  pose,
  quem,
  ouvir,
  ...resto
}: SemVoz<ComponentProps<typeof BalaoBase>, 'quem'> & {
  pose?: ZappyExpression
  /** Alguém da família no lugar do Zappy. */
  quem?: ReactNode
}) {
  return (
    <BalaoBase {...resto} quem={quem ?? <Zappy pose={pose} />} ouvir={<Voz frases={ouvir} />} />
  )
}

/** A janela com o Zappy no movimento certo. Com `figura`, a arte do assunto entra no lugar dele. */
export function Janela({
  pose,
  figura,
  ouvir,
  ouvirComPalavra = false,
  ...resto
}: SemVoz<PropsDaJanela, 'figuraEhZappy'> & { pose?: ZappyExpression; ouvirComPalavra?: boolean }) {
  return (
    <JanelaBase
      {...resto}
      figura={figura ?? (pose ? <Zappy pose={pose} /> : undefined)}
      figuraEhZappy={!figura}
      ouvir={<Voz frases={ouvir} compacto={!ouvirComPalavra} />}
    />
  )
}

/**
 * Vazio, erro, fechado ou sem internet: o Zappy pensando, a frase e o próximo passo. Com `figura`, a
 * cena do assunto entra no lugar dele.
 */
export function Recado({
  pose = 'thinking',
  figura,
  ouvir,
  ...resto
}: SemVoz<ComponentProps<typeof RecadoBase>, 'figuraEhZappy'> & { pose?: ZappyExpression }) {
  return (
    <RecadoBase
      {...resto}
      figura={figura ?? <Zappy pose={pose} />}
      figuraEhZappy={!figura}
      ouvir={ouvir?.length ? <ZappyOuvirButton textos={ouvir} /> : null}
    />
  )
}

export function Festa({
  pose = 'celebrating',
  figura,
  ouvir,
  ouvirComTexto = false,
  ...resto
}: SemVoz<ComponentProps<typeof FestaBase>, 'figura' | 'figuraEhZappy'> & {
  pose?: ZappyExpression
  figura?: ReactNode
  ouvirComTexto?: boolean
}) {
  return (
    <FestaBase
      {...resto}
      figura={figura ?? <Zappy pose={pose} />}
      figuraEhZappy={!figura}
      ouvir={ouvir?.length ? <ZappyOuvirButton textos={ouvir} compacto={!ouvirComTexto} /> : null}
    />
  )
}

export function Cabecalho({
  ouvir,
  saudacao,
  ...resto
}: SemVoz<ComponentProps<typeof CabecalhoBase>, never> & {
  /** O "Oi" do Início: o nome da pessoa tem voz própria. */
  saudacao?: ZappyGreeting | null
}) {
  return (
    <CabecalhoBase
      {...resto}
      ouvir={ouvir?.length ? <ZappyOuvirButton textos={ouvir} saudacao={saudacao} /> : null}
    />
  )
}

/**
 * O bloco do alto da página. Com `pose`, o Zappy aparece no círculo até o Inventor. O nome de uma
 * criação não vai em `ouvir`: use uma frase fixa ("Sua criação está esperando você.").
 */
export function Destaque({
  pose,
  ouvir,
  ...resto
}: SemVoz<ComponentProps<typeof DestaqueBase>, 'figura'> & { pose?: ZappyExpression }) {
  return (
    <DestaqueBase
      {...resto}
      figura={pose ? <Zappy pose={pose} /> : undefined}
      ouvir={ouvir?.length ? <Voz frases={ouvir} /> : undefined}
    />
  )
}

/** O Ouvir de cada parte só existe até o Explorador: passe `null` do Construtor em diante. */
export function TituloDaParte({
  ouvir,
  ...resto
}: SemVoz<ComponentProps<typeof TituloDaParteBase>, never>) {
  return <TituloDaParteBase {...resto} ouvir={<Voz frases={ouvir} />} />
}

/** O recado grande para o adulto ler de longe. Do Arquiteto em diante não existe. */
export function TelaDoAdulto({
  ouvir,
  ...resto
}: SemVoz<ComponentProps<typeof TelaDoAdultoBase>, never>) {
  return <TelaDoAdultoBase {...resto} ouvir={<Voz frases={ouvir} />} />
}

/** O botão Apoios e a janela dele, que o Zappy lê. */
export function Apoios(props: Omit<ComponentProps<typeof ApoiosBase>, 'ouvir'>) {
  return <ApoiosBase {...props} ouvir={<Voz frases={falaDosApoios(props.faixa)} />} />
}

/** A espera de uma tela ou de um bloco. Quem usa decide a demora (`moldura/esperas.tsx` do Kids). */
export function Espera({ ouvir, ...resto }: SemVoz<ComponentProps<typeof EsperaBase>, 'zappy'>) {
  // Mostrar o mesmo pôster desde o primeiro quadro. Em aberturas rápidas,
  // o player de animações não precisa disputar a rede com a tela que vai aparecer.
  const [animar, setAnimar] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setAnimar(true), 1600)
    return () => window.clearTimeout(timer)
  }, [])
  return (
    <EsperaBase
      {...resto}
      zappy={<ZappyAnimated className="size-full" expression="thinking" animated={animar} />}
      ouvir={<Voz frases={ouvir} />}
    />
  )
}

/** Um pedaço pequeno que espera, com o Zappy quando é ele quem está fazendo. */
export function EsperaCurta({
  comZappy = false,
  ...resto
}: Omit<ComponentProps<typeof EsperaCurtaBase>, 'zappy'> & { comZappy?: boolean }) {
  return <EsperaCurtaBase {...resto} zappy={comZappy ? <Zappy pose="thinking" /> : undefined} />
}
