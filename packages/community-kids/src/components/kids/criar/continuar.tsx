'use client'

import { Botao, ContinuarCriacao, Quando } from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import Link from 'next/link'
import type { HomeCreation } from '@/lib/home-model'
import { OuvirTexto } from '../convivio/quem-fez'
import { useFaixa, useJovem } from '../moldura/faixa'
import { ToolArt } from '../tool-art'
import { ferramentaDe } from './cartao-da-criacao'
import { FERRAMENTA } from './ferramentas'
import { nomeDaCriacao } from './nome'

/** A última criação, com o botão amarelo da página. */
export function Continuar({ criacao }: { criacao: HomeCreation }) {
  const faixa = useFaixa()
  const jovem = useJovem()
  const id = ferramentaDe(criacao)
  const { nome: ferramenta, cor, mexeu } = FERRAMENTA[id]
  const nome = nomeDaCriacao(criacao, faixa)
  const onde = jovem ? `, no ${ferramenta}.` : '.'
  return (
    <ContinuarCriacao
      faixa={faixa}
      id="criar-continuar"
      cor={cor}
      nome={nome}
      frase={
        faixa === 'faisca' ? null : (
          <Quando
            de={criacao.updatedAt}
            antes={`Você mexeu ${mexeu} `}
            depois={onde}
            sem={`Você mexeu ${mexeu}${onde}`}
          />
        )
      }
      capa={criacao.coverImageUrl}
      figura={<ToolArt tool={id} className="w-2/5" />}
      ouvir={
        faixa === 'faisca' ? (
          <OuvirTexto texto={nome} rotulo={`Ouvir o nome ${nome}`} />
        ) : jovem ? null : (
          <ZappyOuvirButton
            textos={['Continue de onde parou.']}
            compacto
            rotulo="Ouvir: continuar"
          />
        )
      }
      acoes={
        <Botao como={Link} papel="seguir" grande href={criacao.href} prefetch={false}>
          Continuar
        </Botao>
      }
    />
  )
}
