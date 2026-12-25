'use client'

import {
  Balao,
  Botao,
  Cartao,
  Figura,
  Recado,
  TituloDaParte,
  Zappy,
} from '@sistemazero/member-shell/components/kids'
import { Image, Send } from 'lucide-react'
import Link from 'next/link'
import { useEnvioDireto } from '@/lib/use-envio-direto'
import { useFaixa } from '../moldura/faixa'
import { Familia } from '../moldura/familia'
import { conviteDeMostrar } from './enderecos'

/** O convite para mostrar um jogo, no alto do Mural e quando ainda não há nenhum. */

/** Como esta pessoa mostra um jogo: escolhendo aqui, direto do Estúdio, ou ainda não pode. */
export type Mostrar = (() => void) | 'estudio' | null

function BotaoDeMostrar({ mostrar }: { mostrar: Exclude<Mostrar, null> }) {
  const faixa = useFaixa()
  return mostrar === 'estudio' ? (
    <Botao como={Link} papel="seguir" icone={Send} grande href="/estudio" prefetch={false}>
      Pôr um jogo no Mural
    </Botao>
  ) : (
    <Botao papel="seguir" icone={Image} grande onClick={mostrar}>
      {conviteDeMostrar(faixa)}
    </Botao>
  )
}

export function Convite({ mostrar }: { mostrar: Mostrar }) {
  const faixa = useFaixa()
  const direto = useEnvioDireto()
  if (faixa === 'faisca') return <ConviteDaFaisca mostrar={mostrar} />
  if (!mostrar) return null
  const titulo = mostrar === 'estudio' ? 'Mostre um jogo seu' : 'Mostre um jogo seu!'
  const frase =
    mostrar === 'estudio'
      ? 'Ponha no Mural uma criação do Estúdio, e a turma vai poder jogar e comentar.'
      : direto
        ? 'Com a permissão da família, seu jogo aparece depois da checagem.'
        : faixa === 'explorador'
          ? 'Um adulto da sua família olha antes de aparecer aqui.'
          : 'Um adulto da sua família libera antes de aparecer no Mural.'
  return (
    <Cartao
      como="section"
      aria-labelledby="mural-mostrar"
      className="flex flex-wrap items-center gap-(--fx-vao)"
    >
      <Figura>
        <Zappy pose="happy" />
      </Figura>
      <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-1">
        <TituloDaParte
          id="mural-mostrar"
          ouvir={faixa === 'explorador' ? ['Mostre um jogo seu!', frase] : null}
        >
          {titulo}
        </TituloDaParte>
        <p className="kz-apoio m-0">{frase}</p>
      </div>
      <BotaoDeMostrar mostrar={mostrar} />
    </Cartao>
  )
}

const TOQUE = 'Toque num jogo para brincar!'

/** Na Faísca o convite principal é brincar; mostrar o próprio jogo vem ao lado. */
function ConviteDaFaisca({ mostrar }: { mostrar: Mostrar }) {
  return (
    <div className="flex flex-wrap items-center gap-(--fx-vao)">
      <Balao pose="happy" ouvir={[TOQUE]} largo className="min-w-0 flex-[1_1_24rem]">
        {TOQUE}
      </Balao>
      {typeof mostrar === 'function' ? (
        <Botao papel="outro" icone={Image} grande onClick={mostrar}>
          {conviteDeMostrar('faisca')}
        </Botao>
      ) : null}
    </div>
  )
}

/** Ninguém mostrou um jogo ainda. Quem pode mostrar é convidado a ser a primeira pessoa. */
export function SemJogos({ mostrar }: { mostrar: Mostrar }) {
  const faixa = useFaixa()
  const direto = useEnvioDireto()
  const faisca = faixa === 'faisca'
  const titulo = faisca
    ? 'Os jogos vão aparecer aqui'
    : faixa === 'explorador'
      ? 'O Mural está esperando o primeiro jogo'
      : 'Os projetos dos criadores vão aparecer aqui!'
  const frase = !mostrar
    ? 'Quando alguém mostrar um jogo, ele aparece aqui.'
    : faisca
      ? null
      : mostrar === 'estudio'
        ? 'Pode ser o seu.'
        : direto
          ? 'Pode ser o seu! Escolha um jogo para a gente conferir.'
          : 'Pode ser o seu! Um adulto da sua família olha antes.'
  return (
    <Recado
      daPagina
      titulo={titulo}
      figura={<Familia arte="brincar" faixa={faixa} />}
      ouvir={[titulo, ...(frase ? [frase] : [])]}
      acoes={
        faisca ? (
          <Botao como={Link} papel="seguir" grande href="/estudio" prefetch={false}>
            Fazer um jogo
          </Botao>
        ) : mostrar ? (
          <BotaoDeMostrar mostrar={mostrar} />
        ) : null
      }
    >
      {frase}
    </Recado>
  )
}
