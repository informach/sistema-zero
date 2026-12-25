'use client'

import {
  Apoios as ApoiosBase,
  Balao as BalaoBase,
  Botao,
  Cabecalho as CabecalhoBase,
  Espera as EsperaBase,
  Festa as FestaBase,
  falaDosApoios,
  Janela as JanelaBase,
  type PropsDaJanela,
  Recado as RecadoBase,
  TelaDoAdulto as TelaDoAdultoBase,
  TituloDaParte as TituloDaParteBase,
} from '@sistemazero/ui/kids'
import { type ComponentProps, type ReactNode, useEffect, useState } from 'react'
import type { ZappyExpression } from './lesson-ui/mascot'
import { ZappyAnimated } from './lesson-ui/mascot-animated'
import { ZappyOuvirButton } from './zappy-ouvir-button'

/**
 * As peças do design system com o Zappy animado e a voz dele. É daqui que as telas do Kids importam:
 * o que tem personagem ou Ouvir ganha os dois; o resto é a peça do `@sistemazero/ui/kids`, igual.
 *
 * ⚠️ `ouvir` recebe só frases FIXAS da plataforma, porque elas vão ao serviço de voz. O que a
 * criança escreveu (nome de criação, recado) nunca entra: passe `null` ou só a parte fixa.
 */
export {
  Abas,
  AvisoCurto,
  Barra,
  Botao,
  BotaoComFigura,
  BotaoDeDesenho,
  Campo,
  Cartao,
  CartaoDeCriacao,
  Convite,
  type CorDeFuncao,
  Desenho,
  desde,
  Escolhas,
  Estrelas,
  FaixaDeResposta,
  Fechar,
  Figura,
  Guardado,
  Interruptor,
  ItemDoMenu,
  Ladrilho,
  Linha,
  Lista,
  medidaDaFaixa,
  Parada,
  Placa,
  Porta,
  passo,
  Selo,
  tinta,
  Voltar,
} from '@sistemazero/ui/kids'

type Frases = readonly string[] | null | undefined

function Voz({ frases, redondo = true }: { frases: Frases; redondo?: boolean }) {
  return frases?.length ? <ZappyOuvirButton textos={frases} compacto={redondo} /> : null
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
  ...resto
}: SemVoz<PropsDaJanela, 'figuraEhZappy'> & { pose?: ZappyExpression }) {
  return (
    <JanelaBase
      {...resto}
      figura={figura ?? (pose ? <Zappy pose={pose} /> : undefined)}
      figuraEhZappy={!figura}
      ouvir={<Voz frases={ouvir} />}
    />
  )
}

/** Vazio, erro, fechado ou sem internet: o Zappy pensando, a frase e o próximo passo. */
export function Recado({
  pose = 'thinking',
  figura,
  ouvir,
  ...resto
}: SemVoz<ComponentProps<typeof RecadoBase>, never> & { pose?: ZappyExpression }) {
  return (
    <RecadoBase
      {...resto}
      figura={figura ?? <Zappy pose={pose} />}
      ouvir={<Voz frases={ouvir} />}
    />
  )
}

export function Festa({
  pose = 'celebrating',
  figura,
  ouvir,
  ...resto
}: SemVoz<ComponentProps<typeof FestaBase>, 'figura'> & {
  pose?: ZappyExpression
  figura?: ReactNode
}) {
  return (
    <FestaBase {...resto} figura={figura ?? <Zappy pose={pose} />} ouvir={<Voz frases={ouvir} />} />
  )
}

export function Cabecalho({
  ouvir,
  ...resto
}: SemVoz<ComponentProps<typeof CabecalhoBase>, never>) {
  return <CabecalhoBase {...resto} ouvir={<Voz frases={ouvir} redondo={false} />} />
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

const DEMORA_MS = 8_000

/**
 * A espera, na cor do lugar que abre. Depois de 8 segundos conta que está demorando e, com
 * `onTentar`, oferece "Tentar de novo".
 */
export function Espera({
  onTentar,
  children,
  acoes,
  ...resto
}: Omit<ComponentProps<typeof EsperaBase>, 'zappy'> & { onTentar?: () => void }) {
  const [demorou, setDemorou] = useState(false)
  useEffect(() => {
    const relogio = setTimeout(() => setDemorou(true), DEMORA_MS)
    return () => clearTimeout(relogio)
  }, [])
  return (
    <EsperaBase
      {...resto}
      zappy={<Zappy pose="thinking" />}
      acoes={
        acoes ??
        (demorou && onTentar ? (
          <Botao papel="denovo" onClick={onTentar}>
            Tentar de novo
          </Botao>
        ) : undefined)
      }
    >
      {demorou ? 'Está demorando um pouco. O que você fez continua guardado.' : children}
    </EsperaBase>
  )
}
