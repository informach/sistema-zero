import type { CreativeToolId } from '@sistemazero/core/journey'
import { Lock, Play, Sparkles } from 'lucide-react'
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import type { HomeCreation } from '@/lib/home-model'
import { CriacaoLadrilho, FAISCA_FERRAMENTA } from '../home/faisca-home'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { ToolArt } from '../tool-art'
import { FaiscaPedacoNaoVeio } from './faisca-estados'
import { FAISCA_COR, FaiscaBloco, FaiscaBotao, FaiscaCabecalho, ZappyFala } from './faisca-parts'
import { MaisCriacoes } from './mais-criacoes'

/**
 * O título de cada escolha do Criar da Faísca é o botão grande da galeria que ela abre
 * (`CREATOR_GALLERY_BAND_COPY` do ui, faixa Faísca): a criança toca em "Criar um jogo" e encontra
 * "Criar um jogo" do outro lado. ⚠️ O arquivo do ui é `'use client'`: importado aqui, num Server
 * Component, cada constante viraria referência de cliente. Por isso a cópia, que
 * `tests/faisca-criar.test.tsx` confere contra a do ui.
 */
export const FAISCA_ESCOLHA: Record<CreativeToolId, string> = {
  pinta: 'Desenhar',
  molda: 'Montar',
  'estudio-completo': 'Criar um jogo',
  pensa: 'Nova ideia',
}

/** As cores de um bloco que não abre: cinza escuro o bastante para o texto branco (AA). */
const CINZA = { '--fx-cor': '#5b6785', '--fx-degrau': '#434d66' } as CSSProperties

const QUANTAS: Readonly<Record<number, string>> = { 2: 'das duas', 3: 'das três', 4: 'das quatro' }

export type FaiscaEscolha = {
  id: CreativeToolId
  /** "no Pinta": a ferramenta embaixo do verbo. */
  frase: string
  /**
   * `abre`: leva à ferramenta (ou às trilhas, onde vêm os blocos). `adulto`: fora do acesso da
   * conta, chama um adulto. `fechada`: a consulta falhou e o bloco não leva a lugar nenhum.
   */
  estado: { tipo: 'abre'; href: string } | { tipo: 'adulto' } | { tipo: 'fechada' }
}

/** O desenho do bloco: só a imagem aprovada da ferramenta (C7), num ladrilho branco sem relevo. */
function desenho(id: CreativeToolId, apagado = false): ReactNode {
  return (
    <span className="fx-peca fx-peca--plana h-28 w-[6.5rem] rounded-[1.6rem] sm:h-36 sm:w-32 sm:rounded-[1.9rem]">
      <ToolArt
        tool={id}
        className={apagado ? 'size-16 opacity-60 sm:size-24' : 'size-16 sm:size-24'}
      />
    </span>
  )
}

/**
 * As escolhas do Criar da Faísca, em 2×2 em todas as telas: a mesma ordem e a mesma forma do
 * desenho do bloco Criar no Início (proposta de 16/12/2026, com o Pensa).
 */
export function FaiscaEscolhas({ escolhas }: { escolhas: readonly FaiscaEscolha[] }) {
  return (
    <nav aria-label="Escolha o que fazer" className="grid grid-cols-2 gap-4 md:gap-7">
      {escolhas.map((escolha) => {
        const titulo = FAISCA_ESCOLHA[escolha.id]
        const { parte } = FAISCA_FERRAMENTA[escolha.id]
        if (escolha.estado.tipo === 'abre')
          return (
            <FaiscaBloco
              key={escolha.id}
              href={escolha.estado.href}
              parte={parte}
              titulo={titulo}
              frase={escolha.frase}
              desenho={desenho(escolha.id)}
              className="h-full min-h-48 md:min-h-56"
            />
          )
        if (escolha.estado.tipo === 'adulto')
          return (
            <ChamarAdulto
              key={escolha.id}
              gatilho={(abrir) => (
                <button
                  type="button"
                  onClick={abrir}
                  className="fx-bloco h-full min-h-48 cursor-pointer text-left md:min-h-56 lg:min-h-72"
                  style={CINZA}
                >
                  <span className="grid flex-1 place-items-center self-stretch px-4 pt-5 [zoom:0.72] lg:px-5 lg:pt-6 lg:[zoom:1]">
                    <Trancado>{desenho(escolha.id, true)}</Trancado>
                  </span>
                  <span className="self-stretch px-5 pt-3 pb-5 lg:px-6 lg:pt-4 lg:pb-6">
                    <span className="sz-display block text-2xl lg:text-3xl">{titulo}</span>
                    <span className="mt-1 block font-extrabold text-lg">Chamar um adulto</span>
                  </span>
                </button>
              )}
            />
          )
        return (
          <div
            key={escolha.id}
            className="fx-bloco h-full min-h-48 md:min-h-56 lg:min-h-72"
            style={CINZA}
          >
            <span className="grid flex-1 place-items-center px-4 pt-5 [zoom:0.72] lg:[zoom:1]">
              {desenho(escolha.id, true)}
            </span>
            <span className="px-5 pt-3 pb-5 lg:px-6 lg:pb-6">
              <span className="sz-display block text-2xl lg:text-3xl">{titulo}</span>
              <span className="mt-1 block font-extrabold text-lg">Agora não abre</span>
            </span>
          </div>
        )
      })}
    </nav>
  )
}

/** O cadeado no canto do desenho de quem está fora do acesso da conta. */
function Trancado({ children }: { children: ReactNode }) {
  return (
    <span className="relative inline-grid">
      {children}
      <span
        aria-hidden
        className="absolute -right-3 -bottom-3 grid size-12 place-items-center rounded-full bg-(--sz-ink) text-white shadow-[0_0_0_4px_#fff]"
      >
        <Lock className="size-6" strokeWidth={2.5} />
      </span>
    </span>
  )
}

/** A miniatura do Continuar: a da criação ou, sem ela, a ferramenta no bloco da cor dela. */
function MiniaturaDoContinuar({ criacao }: { criacao: HomeCreation }) {
  if (criacao.coverImageUrl)
    return (
      <span className="block h-16 w-24 shrink-0 overflow-hidden rounded-[1.1rem] bg-white shadow-[0_0_0_2px_var(--sz-line)] sm:h-24 sm:w-40 sm:rounded-[1.25rem] md:h-28 md:w-44">
        <img src={criacao.coverImageUrl} alt="" className="size-full object-cover" />
      </span>
    )
  const cor = FAISCA_COR[criacao.tool ? FAISCA_FERRAMENTA[criacao.tool].parte : 'criar'].cor
  return (
    <span
      className="grid h-16 w-24 shrink-0 place-items-center rounded-[1.1rem] sm:h-24 sm:w-40 sm:rounded-[1.25rem] md:h-28 md:w-44"
      style={{ background: cor }}
    >
      <span className="fx-peca fx-peca--plana size-12 rounded-[0.9rem] sm:size-16 sm:rounded-[1.1rem]">
        {criacao.tool ? <ToolArt tool={criacao.tool} className="size-8 sm:size-11" /> : null}
      </span>
    </span>
  )
}

/** Continuar: as mesmas peças do Início ("Criação", o nome e o botão verde). */
export function FaiscaContinuar({ criacao }: { criacao: HomeCreation }) {
  return (
    <section
      aria-labelledby="faisca-criar-continuar"
      className="kids-carta flex flex-wrap items-center gap-4 p-4 sm:gap-5 md:gap-6 md:p-5"
    >
      <MiniaturaDoContinuar criacao={criacao} />
      <div className="flex min-w-0 flex-[1_1_8rem] flex-col gap-1 sm:flex-[1_1_12rem] sm:gap-1.5">
        <span className="font-black text-(--sz-action) text-sm uppercase tracking-[0.08em]">
          Criação
        </span>
        <h2 id="faisca-criar-continuar" className="sz-display break-words text-2xl sm:text-3xl">
          {criacao.title}
        </h2>
      </div>
      <FaiscaBotao
        href={criacao.href}
        grande
        className="max-sm:w-full max-sm:justify-center"
        icone={<Play className="size-7" fill="currentColor" aria-hidden />}
      >
        Continuar
      </FaiscaBotao>
    </section>
  )
}

/** Parte das criações veio e parte não (estados da Faísca, 16/12/2026). */
export const ALGUMAS_NAO_VIERAM = 'Algumas criações não vieram agora.'

export const CRIACOES_NAO_CARREGARAM = 'Suas criações não vieram agora. Elas continuam guardadas.'

/** A frase da primeira vez, no molde do vazio das galerias ("Ainda não tem desenho aqui"). */
export function criacoesVazias(escolhas: number): string {
  const quantas = QUANTAS[escolhas]
  return quantas
    ? `Ainda não tem criação aqui. Escolha uma ${quantas} e faça a primeira!`
    : 'Ainda não tem criação aqui. Escolha lá em cima e faça a primeira!'
}

/**
 * Minhas criações: os mesmos cartões do Início, as ferramentas misturadas e da mais nova para a mais
 * antiga, com um só "Ver mais criações". Renomear e apagar continuam nas galerias.
 */
export function FaiscaMinhasCriacoes({
  criacoes,
  completo,
  escolhas,
}: {
  /** `null`: a leitura falhou inteira. */
  criacoes: readonly HomeCreation[] | null
  completo: boolean
  escolhas: number
}) {
  const falhou = criacoes === null || (!completo && criacoes.length === 0)
  return (
    <section aria-labelledby="faisca-criar-criacoes" className="flex flex-col gap-5">
      <h2 id="faisca-criar-criacoes" className="sz-display text-4xl">
        Minhas criações
      </h2>
      {falhou ? (
        <FaiscaPedacoNaoVeio titulo={CRIACOES_NAO_CARREGARAM} />
      ) : criacoes.length === 0 ? (
        <div className="kids-carta flex items-center gap-5 p-6">
          <span
            aria-hidden
            className="grid size-20 shrink-0 place-items-center rounded-[1.5rem] bg-[#efe8ff] text-[#6d3bf5]"
          >
            <Sparkles className="size-11" />
          </span>
          <p className="sz-display text-2xl leading-tight">{criacoesVazias(escolhas)}</p>
        </div>
      ) : (
        <>
          <MaisCriacoes
            itens={criacoes.map((criacao) => (
              <CriacaoLadrilho key={`${criacao.href}|${criacao.title}`} creation={criacao} />
            ))}
          />
          {completo ? null : <FaiscaPedacoNaoVeio titulo={ALGUMAS_NAO_VIERAM} />}
        </>
      )}
    </section>
  )
}

/**
 * O que o Ouvir do topo lê: a tela inteira (o título, a fala do Zappy, as escolhas, Minhas
 * criações e o recado da primeira vez ou da falha). ⚠️ Nunca os nomes das criações: foram escritos
 * pela criança e o Ouvir da plataforma manda o texto ao serviço de voz.
 */
export function falaDoCriar(
  fala: string,
  escolhas: readonly Pick<FaiscaEscolha, 'id'>[],
  recado: string | null,
): string[] {
  return [
    'Criar',
    fala,
    ...escolhas.map((escolha) => FAISCA_ESCOLHA[escolha.id]),
    'Minhas criações',
    ...(recado ? [recado] : []),
  ]
}

/**
 * O Criar da Faísca (proposta de 16/12/2026, guiada pelo guia de perfis pedagógicos): o topo de
 * sempre, a fala do Zappy com as escolhas, o Continuar, as escolhas em 2×2 e Minhas criações.
 * O Ouvir do topo lê a tela inteira, sem os nomes das criações (são da criança: não vão ao
 * serviço de voz).
 */
export function FaiscaCriar({
  fala,
  escolhas,
  criacoes,
  completo,
  apoios,
}: {
  fala: string
  escolhas: readonly FaiscaEscolha[]
  criacoes: readonly HomeCreation[] | null
  completo: boolean
  apoios: ReactNode
}) {
  const recente = criacoes?.[0] ?? null
  const recado =
    criacoes === null || (!completo && criacoes.length === 0)
      ? CRIACOES_NAO_CARREGARAM
      : criacoes.length === 0
        ? criacoesVazias(escolhas.length)
        : completo
          ? null
          : ALGUMAS_NAO_VIERAM
  return (
    <div className="flex flex-col gap-7 md:gap-8">
      <FaiscaCabecalho titulo="Criar" fala={falaDoCriar(fala, escolhas, recado)} extra={apoios} />
      <ZappyFala texto={fala} tamanho="size-20 md:size-28" className="max-w-3xl" />
      {recente ? <FaiscaContinuar criacao={recente} /> : null}
      <FaiscaEscolhas escolhas={escolhas} />
      <FaiscaMinhasCriacoes criacoes={criacoes} completo={completo} escolhas={escolhas.length} />
    </div>
  )
}

/**
 * Os cartões do Criar do Explorador (proposta visual de 11/12/2026, prancha P8): o desenho da
 * ferramenta numa faixa de cor no alto de um cartão branco, com o nome e a frase embaixo.
 */
export function FaiscaFerramentas({
  ferramentas,
}: {
  ferramentas: readonly { id: CreativeToolId; nome: string; frase: string; href: string | null }[]
}) {
  return (
    <ul className="m-0 grid list-none gap-5 p-0 sm:grid-cols-2 xl:grid-cols-4">
      {ferramentas.map((ferramenta) => {
        const { cor } = FAISCA_COR[FAISCA_FERRAMENTA[ferramenta.id].parte]
        const corpo = (
          <>
            <span
              className="grid h-40 place-items-center [zoom:0.72]"
              style={{ background: `color-mix(in oklab, ${cor} 16%, white)` }}
            >
              <span className="fx-peca fx-peca--plana h-32 w-[7.5rem] rounded-[1.75rem]">
                <ToolArt tool={ferramenta.id} className="size-24" />
              </span>
            </span>
            <span className="flex flex-col gap-1.5 p-5">
              <span className="sz-display text-3xl">{ferramenta.nome}</span>
              <span className="font-bold text-(--sz-ink-muted)">{ferramenta.frase}</span>
            </span>
          </>
        )
        return (
          <li key={ferramenta.id}>
            {ferramenta.href ? (
              <Link
                href={ferramenta.href}
                prefetch={false}
                className="fx-carta flex h-full flex-col overflow-hidden"
              >
                {corpo}
              </Link>
            ) : (
              <div className="fx-carta flex h-full flex-col overflow-hidden opacity-55">
                {corpo}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
