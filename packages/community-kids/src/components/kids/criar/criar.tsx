'use client'

import {
  Balao,
  Botao,
  Linha,
  Lista,
  Recado,
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import { Blocks, Flag, FolderOpen, Plus } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import type { AcervoItem } from '@/lib/home-data-read'
import type { nextBandToolsNotice } from '@/lib/next-band-tools'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { useFaixa, useJovem } from '../moldura/faixa'
import { MedalhaDaFaixa, temMedalha } from '../moldura/medalha-da-faixa'
import { Continuar } from './continuar'
import { Escolhas, O_QUE_FAZER } from './escolhas'
import { abreAqui, type Escolha, FERRAMENTA, motivo } from './ferramentas'
import { MinhasCriacoes } from './minhas-criacoes'
import { Orientacao } from './orientacao'

const PRIMEIRA = 'Aqui você cria do seu jeito. Escolha uma e faça a primeira!'
const PONTE =
  'Novo na sua faixa: a Ponte! No Estúdio, troque Blocos por Ponte. Cada bloco aparece ao lado da linha que faz a mesma coisa. Você usa se quiser, e os blocos continuam valendo.'
const QUANTAS = ['', 'delas', 'das duas', 'das três', 'das quatro'] as const

/**
 * O que o Ouvir do alto lê: a página inteira até o Explorador e, depois, o título e a frase. Nunca o
 * nome de uma criação, que foi escrito pela criança.
 */
export function falaDoCriar(
  frase: string,
  escolhas: readonly Escolha[],
  faixa: ReturnType<typeof useFaixa>,
  primeiraVez: boolean,
): string[] {
  if (faixa !== 'faisca' && faixa !== 'explorador') return ['Criar', frase]
  return [
    'Criar',
    faixa === 'faisca' ? frase : primeiraVez ? PRIMEIRA : O_QUE_FAZER,
    ...escolhas.map((escolha) => {
      const { faisca, explorador } = FERRAMENTA[escolha.id]
      const abre = escolha.estado === 'abre'
      if (faixa === 'faisca') return faisca
      return `${explorador.titulo}. ${abre ? `${explorador.frase}.` : motivo(escolha, faixa)}`
    }),
    'Minhas criações',
  ]
}

/**
 * Criar, nas sete faixas: a última criação para continuar, as quatro ferramentas e Minhas criações. O
 * botão amarelo é o Continuar; sem criação nenhuma, é o de criação nova.
 */
export function Criar({
  frase,
  escolhas,
  criacoes,
  completo,
  etiquetas,
  comZappy = false,
  comPonte = false,
  proximaFaixa = null,
  numeros,
  porFerramenta,
  children,
}: {
  frase: string
  escolhas: readonly Escolha[]
  /** Da mais nova para a mais antiga. `null`: a leitura falhou inteira. */
  criacoes: readonly AcervoItem[] | null
  completo: boolean
  etiquetas?: Readonly<Record<string, string>>
  comZappy?: boolean
  /** A Ponte é a novidade do Inventor. */
  comPonte?: boolean
  /** O que chega na próxima faixa, para esta família. */
  proximaFaixa?: ReturnType<typeof nextBandToolsNotice>
  numeros?: ReactNode
  /** Do Visionário em diante: Minhas criações, uma parte por ferramenta. */
  porFerramenta?: ReactNode
  /** O pé da página. */
  children?: ReactNode
}) {
  const faixa = useFaixa()
  const jovem = useJovem()
  const crianca = faixa === 'faisca' || faixa === 'explorador'
  const ultima = criacoes?.find(abreAqui)
  const mostrarMedalha = faixa === 'construtor' || faixa === 'inventor'
  const avisoNaLista = !crianca && !mostrarMedalha ? proximaFaixa : null
  const primeiraVez = criacoes !== null && completo && !criacoes.length
  const primeiraAberta = escolhas.find(({ estado }) => estado === 'abre')
  return (
    <>
      <AltoDaPagina
        titulo="Criar"
        frase={frase}
        fala={falaDoCriar(frase, escolhas, faixa, primeiraVez)}
        numeros={numeros}
      >
        {crianca || !primeiraAberta ? null : (
          <Botao
            como={Link}
            papel={ultima ? 'outro' : 'seguir'}
            icone={Plus}
            href={FERRAMENTA[primeiraAberta.id].href}
            prefetch={false}
          >
            {faixa === 'construtor' || faixa === 'inventor' ? 'Novo projeto' : 'Nova criação'}
          </Botao>
        )}
      </AltoDaPagina>
      {faixa === 'faisca' ? (
        <Balao pose="speaking" ouvir={[frase]}>
          {frase}
        </Balao>
      ) : faixa === 'explorador' && primeiraVez ? (
        <Balao pose="happy" ouvir={[PRIMEIRA]}>
          {PRIMEIRA}
        </Balao>
      ) : null}
      {ultima ? <Continuar criacao={ultima} /> : null}
      {jovem || faixa === null ? <Orientacao faixa={faixa} /> : null}
      <Escolhas
        escolhas={escolhas}
        comZappy={comZappy}
        semTitulo={faixa === 'explorador' && primeiraVez}
      />
      {mostrarMedalha && proximaFaixa ? (
        <section className="kz-proxima-faixa">
          {temMedalha(proximaFaixa.faixa) ? <MedalhaDaFaixa faixa={proximaFaixa.faixa} /> : null}
          <div className="min-w-0 flex-1">
            <TituloDaParte ouvir={[`${proximaFaixa.titulo}.`, proximaFaixa.frase]}>
              {proximaFaixa.titulo}
            </TituloDaParte>
            <p>{proximaFaixa.frase}</p>
          </div>
        </section>
      ) : null}
      {comPonte ? (
        <div className="flex flex-wrap items-center gap-(--fx-vao)">
          <Balao pose="happy" largo ouvir={[PONTE]} className="flex-[1_1_22rem]">
            {PONTE}
          </Balao>
          <Botao como={Link} papel="outro" icone={Blocks} href="/estudio" prefetch={false}>
            Abrir o Estúdio
          </Botao>
        </div>
      ) : null}
      {porFerramenta ??
        (faixa === 'faisca' && primeiraVez ? (
          <PrimeiraCriacao quantas={escolhas.length} />
        ) : (
          <MinhasCriacoes criacoes={criacoes} completo={completo} etiquetas={etiquetas} />
        ))}
      {!crianca && (avisoNaLista || (!porFerramenta && !primeiraVez)) ? (
        <Lista>
          {porFerramenta || primeiraVez ? null : (
            <Linha
              como={Link}
              href="/criar/acervo"
              prefetch={false}
              icone={FolderOpen}
              cor="cinza"
              nome={jovem ? 'Organizar e arquivar criações' : 'Ver por ferramenta'}
              frase="Mudar o nome, fazer uma cópia e tirar."
            />
          )}
          {avisoNaLista ? (
            <Linha icone={Flag} cor="verde" nome={avisoNaLista.titulo} frase={avisoNaLista.frase} />
          ) : null}
        </Lista>
      ) : null}
      {children}
    </>
  )
}

/** A primeira vez da Faísca: o lugar das criações já diz o que fazer. */
function PrimeiraCriacao({ quantas }: { quantas: number }) {
  const titulo = 'Ainda não tem criação aqui'
  const frase = `Escolha uma ${QUANTAS[quantas] ?? 'delas'} e faça a primeira!`
  return (
    <section id="acervo" aria-label="Minhas criações">
      <Recado titulo={titulo} pose="happy" ouvir={[`${titulo}.`, frase]}>
        {frase}
      </Recado>
    </section>
  )
}
