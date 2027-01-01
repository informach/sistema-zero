'use client'

import {
  Balao,
  Botao,
  BotaoDeAbertura,
  Cartao,
  Conquista,
  desde,
  Grade,
  Linha,
  Progresso,
  Recado,
  tinta,
} from '@sistemazero/member-shell/components/kids'
import { ArrowRight, ChevronDown } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { trackInitials } from '@/lib/band-tracks'
import { andamentoDa, lerConquistas } from '@/lib/conquistas'
import type { GamificationMeView } from '@/lib/types'
import { useFaixa } from '../moldura/faixa'
import { Parte } from '../moldura/parte'

type Medalhas = GamificationMeView['badges']

/** O que a página conta: as medalhas chegam do servidor e a frase de cada uma é montada aqui. */
function useConquistas(medalhas: Medalhas, comDias: boolean) {
  const faixa = useFaixa()
  return useMemo(
    () => lerConquistas(medalhas, { comDias, comProximaFaixa: faixa !== 'realizador' }),
    [medalhas, comDias, faixa],
  )
}

/** Quantas de "Para descobrir" abrem a página: a lista inteira passa de trinta. */
const PRIMEIRAS = 4

export const frases = (faixa: string | null, ...textos: string[]) =>
  faixa === 'faisca' || faixa === 'explorador' ? textos : null

/** As últimas três conquistas, em Meu espaço. */
export function AcabouDeGanhar({ medalhas, comDias }: { medalhas: Medalhas; comDias: boolean }) {
  const faixa = useFaixa()
  const { ganhas } = useConquistas(medalhas, comDias)
  if (!ganhas.length) return null
  return (
    <Parte
      id="acabou-de-ganhar"
      titulo="Acabou de ganhar"
      ouvir={frases(faixa, 'Acabou de ganhar', ...ganhas.slice(0, 3).map(({ nome }) => nome))}
      lado={
        <Botao
          como={Link}
          href="/perfil/conquistas"
          prefetch={false}
          papel="outro"
          icone={ArrowRight}
        >
          Ver todas
        </Botao>
      }
    >
      <Grade colunas={3} className="[&>:nth-child(n+3)]:max-xl:hidden">
        {ganhas.slice(0, 3).map(({ slug, icone, cor, nome, frase }) => (
          <Linha key={slug} icone={icone} cor={cor} nome={nome} frase={frase} />
        ))}
      </Grade>
    </Parte>
  )
}

/** Quem ainda não ganhou nenhuma: o Zappy convida para a primeira aula. */
export function PrimeiraConquista({ acao = 'Ir para as aulas' }: { acao?: string }) {
  const titulo = 'Sua primeira conquista está perto'
  const frase = 'Termine uma aula e ela aparece aqui.'
  return (
    <Recado
      pose="happy"
      titulo={titulo}
      ouvir={[titulo, frase]}
      acoes={
        <Botao como={Link} href="/trilhas" prefetch={false} papel="seguir">
          {acao}
        </Botao>
      }
    >
      {frase}
    </Recado>
  )
}

/**
 * Minhas conquistas, do Explorador em diante: o que a pessoa ganhou e, em tracejado, como ganhar o
 * que falta. Do Construtor em diante entram os selos de trilha e a barra de quanto falta, quando
 * esta tela sabe contar.
 */
export function Conquistas({
  medalhas,
  comDias,
  dias,
  trilhas,
  faltaPouco,
}: {
  medalhas: Medalhas
  comDias: boolean
  dias: number
  /** As trilhas completas; `null` quando não vieram. */
  trilhas: readonly { id: string; nome: string }[] | null
  faltaPouco: string | null
}) {
  const faixa = useFaixa()
  const [todas, setTodas] = useState(false)
  const { ganhas, faltam } = useConquistas(medalhas, comDias)
  const comConta = faixa !== null && desde(faixa, 'construtor')
  const contas = { dias: comDias ? dias : null, trilhas: trilhas?.length ?? null }
  return (
    <>
      {ganhas.length ? null : <PrimeiraConquista />}
      {ganhas.length && faltaPouco ? (
        <Balao pose="happy" ouvir={[faltaPouco]}>
          {faltaPouco}
        </Balao>
      ) : null}
      {comConta && trilhas?.length ? (
        <Parte id="selos-de-trilha" titulo="Selos de trilha">
          <Grade colunas={3}>
            {trilhas.map(({ id, nome }) => (
              <Linha
                key={id}
                figura={
                  <span aria-hidden className="kz-iniciais">
                    {trackInitials(nome)}
                  </span>
                }
                nome={nome}
                frase="Trilha completa"
              />
            ))}
          </Grade>
        </Parte>
      ) : null}
      {ganhas.length ? (
        <Parte id="ja-ganhou" titulo="Você já ganhou" ouvir={frases(faixa, 'Você já ganhou')}>
          <Grade colunas={4}>
            {ganhas.map(({ slug, icone, cor, nome, frase }) => (
              <Conquista key={slug} icone={icone} cor={cor} nome={nome} frase={frase} />
            ))}
          </Grade>
        </Parte>
      ) : null}
      {faltam.length ? (
        <Parte
          id="para-descobrir"
          titulo="Para descobrir"
          ouvir={frases(faixa, 'Para descobrir', 'Veja o que fazer para ganhar cada uma.')}
          lado={
            faltam.length > PRIMEIRAS && !todas ? (
              <Botao
                papel="outro"
                icone={ChevronDown}
                como={BotaoDeAbertura}
                onAbrir={() => setTodas(true)}
              >
                Ver todas
              </Botao>
            ) : null
          }
        >
          <Grade colunas={4}>
            {(todas ? faltam : faltam.slice(0, PRIMEIRAS)).map((item) => {
              const conta = comConta ? andamentoDa(item.slug, contas) : null
              return (
                <Conquista
                  key={item.slug}
                  falta
                  icone={item.icone}
                  cor={item.cor}
                  nome={item.nome}
                  frase={item.frase}
                >
                  {conta ? (
                    <Progresso
                      {...conta}
                      cor="azul"
                      rotulo={item.nome}
                      conta={`${conta.feito} de ${conta.total}`}
                    />
                  ) : null}
                </Conquista>
              )
            })}
          </Grade>
        </Parte>
      ) : null}
    </>
  )
}

/** Na Faísca: cinco por linha, só o desenho e o nome. As que faltam ficam tracejadas. */
export function ConquistasNaFaisca({
  medalhas,
  comDias,
}: {
  medalhas: Medalhas
  comDias: boolean
}) {
  const [todas, setTodas] = useState(false)
  const { ganhas, faltam } = useConquistas(medalhas, comDias)
  const itens = [...ganhas, ...faltam]
  if (!itens.length) return null
  return (
    <Cartao className="kz-parte-no-cartao">
      <Parte
        id="minhas-conquistas"
        titulo="Minhas conquistas"
        ouvir={['Minhas conquistas', ...ganhas.map(({ nome }) => nome)]}
        lado={
          itens.length > 5 && !todas ? (
            <Botao
              papel="outro"
              icone={ChevronDown}
              como={BotaoDeAbertura}
              onAbrir={() => setTodas(true)}
            >
              Ver mais
            </Botao>
          ) : null
        }
      >
        <ul className="kz-medalhas">
          {(todas ? itens : itens.slice(0, 5)).map(({ slug, icone: Icone, cor, nome, ganhaEm }) => (
            <li key={slug} data-falta={ganhaEm === null ? '' : undefined}>
              <span aria-hidden style={tinta(cor)}>
                <Icone strokeWidth={2.4} />
              </span>
              <b>
                {nome}
                {ganhaEm === null ? <span className="sr-only">, ainda não ganhou</span> : null}
              </b>
            </li>
          ))}
        </ul>
      </Parte>
    </Cartao>
  )
}
