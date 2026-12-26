'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  Botao,
  type CorDeFuncao,
  desde,
  Janela,
  Linha,
  Lista,
} from '@sistemazero/member-shell/components/kids'
import { Archive, CircleHelp, Eye, type LucideIcon, Route, Sparkles, Volume2 } from 'lucide-react'
import Link from 'next/link'

type Novidade = { icone: LucideIcon; cor: CorDeFuncao; nome: string; frase: string }

const TITULO = 'Tem novidade por aqui!'

const DO_EXPLORADOR: readonly Novidade[] = [
  {
    icone: Route,
    cor: 'verde',
    nome: 'O caminho ganhou unidades',
    frase: 'Cada unidade da trilha tem o seu baú.',
  },
  {
    icone: Archive,
    cor: 'roxo',
    nome: 'Tirar daqui',
    frase: 'O que você tira espera 30 dias na caixa.',
  },
  {
    icone: Volume2,
    cor: 'azul',
    nome: 'Mais botões de Ouvir',
    frase: 'O Zappy lê a página com você.',
  },
]

const DAS_OUTRAS: readonly Novidade[] = [
  {
    icone: Route,
    cor: 'verde',
    nome: 'Trilhas em Aprender',
    frase: 'Escolha uma trilha para ver as aulas e as atividades.',
  },
  {
    icone: Sparkles,
    cor: 'roxo',
    nome: 'Ferramentas em Criar',
    frase:
      'As ferramentas do seu perfil ficam em Criar. Alguns vídeos ainda mostram a versão antiga.',
  },
  {
    icone: CircleHelp,
    cor: 'amarelo',
    nome: 'Como fazer',
    frase: 'Precisa de uma dica? Veja por onde começar.',
  },
]

/** A Faísca (5 e 6 anos) vê as novidades em figuras; as outras, em linhas com nome e frase. */
const DA_FAISCA = [
  ['/ilustra/jogos-novos.svg', 'Jogos novos'],
  ['/ilustra/quarto-novo.svg', 'Quarto novo'],
] as const

/** O que mudou desde a última visita. Aparece uma vez por visita. */
export function Novidades({ faixa, onFechar }: { faixa: AgeBand | null; onFechar: () => void }) {
  if (faixa === 'faisca')
    return (
      <Janela
        titulo={TITULO}
        pose="celebrating"
        ouvir={[TITULO, ...DA_FAISCA.map(([, nome]) => `${nome}.`)]}
        onFechar={onFechar}
        acoes={(fechar) => (
          <>
            <Botao como={Link} papel="seguir" icone={Eye} href="/trilhas" onClick={fechar}>
              Quero ver
            </Botao>
            <Botao papel="outro" onClick={fechar}>
              Agora não
            </Botao>
          </>
        )}
      >
        <ul className="kz-novidades">
          {DA_FAISCA.map(([figura, nome]) => (
            <li key={nome}>
              <img src={figura} alt="" />
              <span className="kz-nome">{nome}</span>
            </li>
          ))}
        </ul>
      </Janela>
    )
  const demais = faixa !== null && !desde(faixa, 'construtor') ? DO_EXPLORADOR : DAS_OUTRAS
  return (
    <Janela
      titulo={TITULO}
      frase={demais === DO_EXPLORADOR ? 'Veja o que chegou para você:' : undefined}
      pose="celebrating"
      ouvir={[TITULO, ...demais.map(({ nome, frase }) => `${nome}. ${frase}`)]}
      onFechar={onFechar}
      acoes={(fechar) => (
        <>
          <Botao papel="seguir" onClick={fechar}>
            Continuar
          </Botao>
          <Botao como={Link} papel="outro" icone={CircleHelp} href="/como-fazer" onClick={fechar}>
            Ver a ajuda
          </Botao>
        </>
      )}
    >
      <Lista>
        {demais.map((novidade) => (
          <Linha key={novidade.nome} {...novidade} />
        ))}
      </Lista>
    </Janela>
  )
}
