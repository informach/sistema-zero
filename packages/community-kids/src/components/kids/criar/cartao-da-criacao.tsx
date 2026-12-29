'use client'

import {
  Botao,
  CartaoDeCriacao,
  Foto,
  Janela,
  Quando,
} from '@sistemazero/member-shell/components/kids'
import { FolderOpen } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import type { FerramentaComCriacoes } from '@/lib/ferramentas-do-criar'
import type { HomeCreation } from '@/lib/home-model'
import { OuvirTexto } from '../convivio/quem-fez'
import { useFaixa } from '../moldura/faixa'
import { ToolArt } from '../tool-art'
import { abreAqui, FERRAMENTA } from './ferramentas'
import { nomeDaCriacao } from './nome'

export const ferramentaDe = ({ tool }: Pick<HomeCreation, 'tool'>): FerramentaComCriacoes =>
  tool ?? 'estudio-completo'

/** A miniatura que a ferramenta guardou; sem ela, a imagem da ferramenta. */
export function FotoDaCriacao({
  criacao,
  className,
}: {
  criacao: Pick<HomeCreation, 'coverImageUrl' | 'tool'>
  className?: string
}) {
  return (
    <Foto
      src={criacao.coverImageUrl}
      figura={<ToolArt tool={ferramentaDe(criacao)} className="w-2/5" />}
      className={className}
    />
  )
}

/** "⋯" no Explorador: abrir, ouvir o nome e o caminho da galeria, onde se cuida dela. */
function Opcoes({
  criacao,
  nome,
  onFechar,
}: {
  criacao: HomeCreation
  nome: string
  onFechar: () => void
}) {
  const { nome: ferramenta, href } = FERRAMENTA[ferramentaDe(criacao)]
  const dica = `Para mudar o nome, copiar ou tirar, abra a galeria no ${ferramenta}.`
  return (
    <Janela
      titulo={nome}
      frase={dica}
      ouvir={[dica]}
      figura={<FotoDaCriacao criacao={criacao} className="w-44" />}
      onFechar={onFechar}
      acoes={
        <>
          <Botao como={Link} papel="seguir" href={criacao.href} prefetch={false}>
            Continuar
          </Botao>
          <Botao como={Link} papel="outro" icone={FolderOpen} href={href} prefetch={false}>
            Ver no {ferramenta}
          </Botao>
        </>
      }
    >
      <OuvirTexto texto={nome} rotulo="Ouvir o nome" />
    </Janela>
  )
}

/**
 * Uma criação em Criar e em Minhas criações. O cartão abre a ferramenta; mudar o nome, copiar e tirar
 * ficam na galeria dela. O nome foi escrito pela criança: quem lê é a voz do aparelho.
 */
export function CartaoDaCriacao({
  criacao,
  etiqueta,
}: {
  criacao: HomeCreation
  /** Depois da data: "3 dúvidas abertas". */
  etiqueta?: string
}) {
  const faixa = useFaixa()
  const [opcoes, setOpcoes] = useState(false)
  const { nome: ferramenta, cor, tipo } = FERRAMENTA[ferramentaDe(criacao)]
  const nome = nomeDaCriacao(criacao, faixa)
  const abre = abreAqui(criacao)
  return (
    <>
      <CartaoDeCriacao
        nome={nome}
        tipo={faixa === 'faisca' || faixa === 'explorador' ? tipo : ferramenta}
        corDoTipo={cor}
        foto={<FotoDaCriacao criacao={criacao} />}
        abrir={(foto, classe, rotulo) =>
          abre ? (
            <Link href={criacao.href} prefetch={false} className={classe} aria-label={rotulo}>
              {foto}
            </Link>
          ) : (
            <span className={`${classe} cursor-default`}>{foto}</span>
          )
        }
        quando={
          faixa === 'faisca' ? null : !abre ? (
            `O ${ferramenta} não abre agora`
          ) : (
            <Quando
              de={criacao.updatedAt}
              depois={etiqueta ? `, ${etiqueta}` : ''}
              sem={etiqueta}
            />
          )
        }
        lado={
          faixa === 'faisca' ? <OuvirTexto texto={nome} rotulo={`Ouvir o nome ${nome}`} /> : null
        }
        opcoes={
          faixa === 'explorador' && abre
            ? { aberto: opcoes, onAbrir: () => setOpcoes(true) }
            : undefined
        }
      />
      {opcoes ? <Opcoes criacao={criacao} nome={nome} onFechar={() => setOpcoes(false)} /> : null}
    </>
  )
}
