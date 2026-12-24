'use client'

import type { CreativeToolId } from '@sistemazero/core/journey'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { quandoMexeu } from '@sistemazero/ui/creator-gallery-band-explorador'
import { nomeDaSugestao } from '@sistemazero/ui/creator-gallery-band-nomes'
import {
  Blocks,
  BookOpen,
  Box,
  Cloud,
  FolderOpen,
  Layers,
  Lightbulb,
  Lock,
  type LucideIcon,
  MoreHorizontal,
  Pencil,
  Play,
  RotateCw,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useSyncExternalStore } from 'react'
import { cn } from '@/lib/cn'
import type { HomeCreation } from '@/lib/home-model'
import { corDa, type FaiscaParte } from '../faisca/faisca-parts'
import { KidsMascot } from '../mascot'
import { ToolArt } from '../tool-art'
import { MostrarParaUmAdulto } from './ferramenta-fechada'
import { JanelaDoExplorador } from './janela'
import { ExploradorSecao, ExploradorTopo, Ladrilho, OuvirRedondo } from './pagina'

/**
 * O Criar do Explorador (7–8 anos, proposta de 24/12/2026): a última criação para continuar, as
 * quatro ferramentas com verbo e figura e as criações de todas elas juntas. O Ouvir lê só frases da
 * plataforma; o nome de uma criação tem o próprio, com a voz do aparelho.
 */

type Escolha = {
  titulo: string
  frase: string
  arte: string
  Icone: LucideIcon
  parte: FaiscaParte
  /** "O Molda", no começo de uma frase. */
  nome: string
  /** "no Molda", no meio dela. */
  onde: string
  href: string
}

export const EXPLORADOR_ESCOLHA: Record<CreativeToolId, Escolha> = {
  'estudio-completo': {
    titulo: 'Criar um jogo',
    frase: 'No Estúdio, com blocos',
    arte: 'h-robo',
    Icone: Blocks,
    parte: 'estudio',
    nome: 'O Estúdio',
    onde: 'no Estúdio',
    href: '/estudio',
  },
  pinta: {
    titulo: 'Desenhar',
    frase: 'No Pinta',
    arte: 'd-gatoheroi',
    Icone: Pencil,
    parte: 'pinta',
    nome: 'O Pinta',
    onde: 'no Pinta',
    href: '/pinta',
  },
  molda: {
    titulo: 'Montar em 3D',
    frase: 'No Molda, com peças',
    arte: 'm-castelo',
    Icone: Box,
    parte: 'molda',
    nome: 'O Molda',
    onde: 'no Molda',
    href: '/molda',
  },
  pensa: {
    titulo: 'Planejar uma ideia',
    frase: 'No Pensa, com figuras',
    arte: 'p-sapo',
    Icone: Lightbulb,
    parte: 'pensa',
    nome: 'O Pensa',
    onde: 'no Pensa',
    href: '/pensa',
  },
}

const TIPO: Record<CreativeToolId, string> = {
  'estudio-completo': 'Jogo',
  pinta: 'Desenho',
  molda: 'Modelo',
  pensa: 'Ideia',
}

/**
 * `abre`: leva à ferramenta. `cursos`: o Estúdio ainda sem blocos. `adulto`: fora do acesso da
 * conta. `falhou`: não deu para conferir agora.
 */
export type EstadoDaEscolha = 'abre' | 'cursos' | 'adulto' | 'falhou'
export type EscolhaDoCriar = { id: CreativeToolId; estado: EstadoDaEscolha }

const O_QUE_FAZER = 'O que você quer fazer?'
const PRIMEIRA = 'Aqui você cria do seu jeito. Escolha uma e faça a primeira!'
const GUARDADAS = ['Suas criações vão ficar aqui', 'Tudo o que você fizer fica guardado.'] as const
const NAO_VIERAM = ['Suas criações não vieram agora.', 'Elas continuam guardadas.'] as const

/** O motivo escrito na escolha que não abre. */
export function motivoDaEscolha(id: CreativeToolId, estado: EstadoDaEscolha): string | null {
  if (estado === 'adulto') return `${EXPLORADOR_ESCOLHA[id].nome} não faz parte do seu acesso.`
  if (estado === 'falhou') return `${EXPLORADOR_ESCOLHA[id].nome} não abriu agora.`
  if (estado === 'cursos') return 'Os blocos chegam nos cursos.'
  return null
}

/** O nome como a criança lê: o Pinta e o Molda guardam o arquivo sem acento e com hífen. */
export function nomeDaCriacao({ title, tool }: Pick<HomeCreation, 'title' | 'tool'>): string {
  if (tool !== 'pinta' && tool !== 'molda') return title
  const sugerido = nomeDaSugestao(title)
  if (sugerido) return sugerido
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(title)) return title
  const lido = title.replaceAll('-', ' ')
  return lido.charAt(0).toLocaleUpperCase('pt-BR') + lido.slice(1)
}

const nada = () => () => {}
/** "ontem": a data no relógio de quem lê (o servidor ainda não sabe qual é). */
function useQuando(iso: string): string | null {
  return useSyncExternalStore(
    nada,
    () => (Number.isFinite(Date.parse(iso)) ? quandoMexeu(Date.parse(iso)) : null),
    () => null,
  )
}

function Figura({ criacao, className }: { criacao: HomeCreation; className?: string }) {
  return criacao.coverImageUrl ? (
    <img
      src={criacao.coverImageUrl}
      alt=""
      className={cn('size-full bg-white object-contain', className)}
    />
  ) : (
    <span className={cn('grid size-full place-items-center bg-(--sz-ground-alt)', className)}>
      <ToolArt tool={criacao.tool ?? 'estudio-completo'} className="size-24 max-w-3/5" />
    </span>
  )
}

function Continuar({ criacao }: { criacao: HomeCreation }) {
  const tool = criacao.tool ?? 'estudio-completo'
  const { Icone, parte, titulo: _titulo, href: _href, ...ferramenta } = EXPLORADOR_ESCOLHA[tool]
  const quando = useQuando(criacao.updatedAt)
  const mexeu = tool === 'pensa' ? 'Você mexeu nela' : 'Você mexeu nele'
  return (
    <section
      aria-labelledby="criar-continuar"
      className="fx-hero grid min-h-80 grid-cols-2 max-sm:hidden"
      style={corDa(parte)}
    >
      <div className="flex min-w-0 flex-col justify-center gap-4 p-6 md:p-8">
        <div className="flex items-center gap-3">
          <p className="m-0 inline-flex min-h-9 items-center gap-2 rounded-full bg-black/22 px-4 font-black">
            <Icone className="size-5 shrink-0" strokeWidth={2.4} aria-hidden />
            {TIPO[tool]} · {ferramenta.nome.slice(2)}
          </p>
          <span className="ml-auto">
            <OuvirRedondo textos={['Continue de onde parou.']} rotulo="Ouvir: continuar" />
          </span>
        </div>
        <h2
          id="criar-continuar"
          className="sz-display m-0 text-4xl leading-[1.05] [overflow-wrap:anywhere] lg:text-5xl"
        >
          {nomeDaCriacao(criacao)}
        </h2>
        <p className="m-0 font-extrabold text-xl">{quando ? `${mexeu} ${quando}.` : `${mexeu}.`}</p>
        <Link
          href={criacao.href}
          prefetch={false}
          className="fx-botao fx-botao--g fx-botao--amarelo w-fit"
        >
          <Play className="size-7" fill="currentColor" aria-hidden />
          Continuar
        </Link>
      </div>
      <div className="relative min-h-72 bg-white">
        <Figura criacao={criacao} className="absolute inset-0" />
      </div>
    </section>
  )
}

function CartaoDaEscolha({ id }: { id: CreativeToolId }) {
  const { titulo, frase, arte, Icone, parte, href } = EXPLORADOR_ESCOLHA[id]
  return (
    <Link
      href={href}
      prefetch={false}
      className="fx-bloco flex h-full min-h-0 flex-col-reverse overflow-hidden md:grid md:min-h-48 md:grid-cols-[3fr_2fr]"
      style={corDa(parte)}
    >
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-4 pt-3 pb-5 md:p-6">
        <span className="mb-2 grid size-13 place-items-center rounded-2xl bg-white text-(--sz-ink) shadow-[inset_0_-4px_0_rgb(0_0_0/0.12)] max-md:hidden">
          <Icone className="size-7" strokeWidth={2.4} aria-hidden />
        </span>
        <span className="sz-display text-xl leading-tight sm:text-2xl lg:text-3xl">{titulo}</span>
        <span className="font-extrabold max-sm:sr-only sm:text-lg">{frase}</span>
      </span>
      <span className="block min-h-0 overflow-hidden max-md:aspect-[5/3] md:h-full">
        <img
          src={`/ilustra/explorador/${arte}.svg`}
          alt=""
          className={cn('size-full object-cover', id === 'pinta' && 'bg-white object-contain p-2')}
        />
      </span>
    </Link>
  )
}

function EscolhaFechada({ id, estado }: EscolhaDoCriar) {
  const router = useRouter()
  const { titulo } = EXPLORADOR_ESCOLHA[id]
  const motivo = motivoDaEscolha(id, estado) ?? ''
  return (
    <div className="fx-carta flex h-full flex-col justify-between gap-4 p-4 md:p-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Ladrilho
          icone={estado === 'falhou' ? Cloud : estado === 'cursos' ? BookOpen : Lock}
          cor="#5f6c84"
          className="size-13"
        />
        <div className="min-w-0 flex-[1_1_8rem]">
          <h3 className="sz-display m-0 text-2xl">{titulo}</h3>
          <p className="m-0 font-bold text-(--sz-ink-muted) text-lg leading-snug">{motivo}</p>
        </div>
        <OuvirRedondo textos={[titulo, motivo]} rotulo={`Ouvir: ${titulo}`} />
      </div>
      {estado === 'adulto' ? (
        <MostrarParaUmAdulto className="w-full justify-center" />
      ) : estado === 'cursos' ? (
        <Link
          href="/trilhas"
          prefetch={false}
          className="fx-botao fx-botao--ex fx-botao--branco w-full justify-center"
        >
          <BookOpen className="size-6" strokeWidth={2.4} aria-hidden />
          Ver os cursos
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => router.refresh()}
          className="fx-botao fx-botao--ex fx-botao--branco w-full justify-center"
        >
          <RotateCw className="size-6" strokeWidth={2.6} aria-hidden />
          Tentar de novo
        </button>
      )}
    </div>
  )
}

/** "⋯" de uma criação: abrir, ouvir o nome e o caminho da galeria, onde se cuida dela. */
function OpcoesDaCriacao({ criacao, onClose }: { criacao: HomeCreation; onClose: () => void }) {
  const tool = criacao.tool ?? 'estudio-completo'
  const { onde, href, parte } = EXPLORADOR_ESCOLHA[tool]
  const nome = nomeDaCriacao(criacao)
  const dica = `Para mudar o nome, copiar ou tirar, abra a galeria ${onde}.`
  return (
    <JanelaDoExplorador
      titulo={nome}
      texto={dica}
      ouvir={[dica]}
      arte={
        <span className="block h-24 w-32 overflow-hidden rounded-2xl">
          <Figura criacao={criacao} />
        </span>
      }
      onClose={onClose}
      acoes={
        <>
          <Link
            href={criacao.href}
            prefetch={false}
            className="fx-botao fx-botao--ex flex-1 justify-center"
            style={corDa(parte)}
          >
            <Play className="size-6" fill="currentColor" aria-hidden />
            Abrir
          </Link>
          <Link
            href={href}
            prefetch={false}
            className="fx-botao fx-botao--ex fx-botao--branco flex-1 justify-center"
          >
            <FolderOpen className="size-6" strokeWidth={2.4} aria-hidden />
            Ver {onde}
          </Link>
        </>
      }
    >
      <ZappyOuvirButton
        textos={[nome]}
        textoLivre
        rotulo="Ouvir o nome"
        className="fx-ouvir min-h-13 w-fit px-5"
      />
    </JanelaDoExplorador>
  )
}

function Criacao({ criacao, onOpcoes }: { criacao: HomeCreation; onOpcoes: () => void }) {
  const tool = criacao.tool ?? 'estudio-completo'
  const { Icone, parte } = EXPLORADOR_ESCOLHA[tool]
  const nome = nomeDaCriacao(criacao)
  const quando = useQuando(criacao.updatedAt)
  return (
    <article className="fx-carta relative flex h-full items-center gap-3 p-2.5 transition-transform hover:-translate-y-0.5 motion-reduce:transition-none sm:flex-col sm:items-stretch sm:gap-0">
      <div className="relative aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-[1.25rem] sm:w-full">
        <Figura criacao={criacao} />
        <span
          className="absolute top-2.5 left-2.5 inline-flex min-h-8 items-center gap-1.5 rounded-full bg-(--fx-cor) px-3 font-black text-sm text-white shadow-[0_0_0_2px_#fff] max-sm:hidden"
          style={corDa(parte)}
        >
          <Icone className="size-4" strokeWidth={2.6} aria-hidden />
          {TIPO[tool]}
        </span>
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:px-2 sm:pt-3 sm:pb-1">
        <h3 className="sz-display m-0 min-w-0 flex-1 text-[1.375rem] leading-tight [overflow-wrap:anywhere]">
          <Link href={criacao.href} prefetch={false} className="after:absolute after:inset-0">
            {nome}
          </Link>
          <span className="block font-(family-name:--font-sans) font-bold text-(--sz-ink-muted) text-base sm:hidden">
            {quando ? `${TIPO[tool]} · ${quando}` : TIPO[tool]}
          </span>
        </h3>
        <button
          type="button"
          aria-label={`Opções de ${nome}`}
          aria-haspopup="dialog"
          onClick={onOpcoes}
          className="relative z-1 grid size-13 shrink-0 place-items-center rounded-2xl bg-(--sz-ground-alt) text-(--sz-ink)"
        >
          <MoreHorizontal className="size-7" strokeWidth={3} aria-hidden />
        </button>
      </div>
    </article>
  )
}

function CriacoesNaoVieram({ algumas = false }: { algumas?: boolean }) {
  const router = useRouter()
  const [titulo, texto] = algumas
    ? ['Algumas criações não vieram agora.', NAO_VIERAM[1]]
    : NAO_VIERAM
  return (
    <div role="status" className="fx-carta flex flex-wrap items-center gap-5 p-5 md:px-6">
      <KidsMascot expression="thinking" className="size-24 shrink-0" />
      <div className="min-w-0 flex-[1_1_14rem]">
        <h3 className="sz-display m-0 text-2xl">{titulo}</h3>
        <p className="m-0 font-bold text-(--sz-ink-muted) text-lg">{texto}</p>
      </div>
      <OuvirRedondo textos={[titulo, texto]} rotulo="Ouvir o recado" />
      <button type="button" onClick={() => router.refresh()} className="fx-botao fx-botao--ex">
        <RotateCw className="size-6" strokeWidth={2.6} aria-hidden />
        Tentar de novo
      </button>
    </div>
  )
}

export function CriarDoExplorador({
  escolhas,
  criacoes,
  completo,
}: {
  escolhas: readonly EscolhaDoCriar[]
  /** Da mais nova para a mais antiga. `null`: a leitura falhou inteira. */
  criacoes: readonly HomeCreation[] | null
  completo: boolean
}) {
  const [opcoes, setOpcoes] = useState<HomeCreation | null>(null)
  const lista = criacoes ?? []
  const falhou = !lista.length && (criacoes === null || !completo)
  const ultima = lista[0]
  const primeiraVez = !lista.length && !falhou
  return (
    <>
      <ExploradorTopo
        titulo="Criar"
        fala={[
          'Criar',
          primeiraVez ? PRIMEIRA : O_QUE_FAZER,
          ...escolhas.map(({ id, estado }) => {
            const { titulo, frase } = EXPLORADOR_ESCOLHA[id]
            return `${titulo}. ${motivoDaEscolha(id, estado) ?? `${frase}.`}`
          }),
        ]}
      />
      {ultima ? <Continuar criacao={ultima} /> : null}
      <section aria-labelledby="criar-escolhas" className="flex flex-col gap-4">
        {primeiraVez ? (
          <>
            <h2 id="criar-escolhas" className="sr-only">
              {O_QUE_FAZER}
            </h2>
            <div className="flex max-w-[51rem] items-center gap-3">
              <KidsMascot expression="speaking" className="size-20 shrink-0 md:size-32" />
              <div className="fx-balao flex min-w-0 flex-1 items-center gap-3">
                <p className="m-0 min-w-0 flex-1 font-extrabold text-lg leading-snug md:text-xl">
                  {PRIMEIRA}
                </p>
                <OuvirRedondo textos={[PRIMEIRA]} rotulo="Ouvir o Zappy" />
              </div>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-3 max-sm:sr-only">
            <h2 id="criar-escolhas" className="sz-display m-0 text-3xl">
              {O_QUE_FAZER}
            </h2>
            <OuvirRedondo textos={[O_QUE_FAZER]} rotulo="Ouvir a pergunta" />
          </div>
        )}
        <ul className="m-0 grid list-none grid-cols-2 gap-x-3 gap-y-5 p-0 sm:gap-6">
          {escolhas.map((escolha) => (
            <li key={escolha.id} className={escolha.estado === 'abre' ? '' : 'max-md:col-span-2'}>
              {escolha.estado === 'abre' ? (
                <CartaoDaEscolha id={escolha.id} />
              ) : (
                <EscolhaFechada {...escolha} />
              )}
            </li>
          ))}
        </ul>
      </section>
      <div id="acervo" className="scroll-mt-6">
        {primeiraVez ? (
          <section
            aria-labelledby="criar-guardadas"
            className="fx-carta flex flex-wrap items-center gap-5 p-5 md:px-6"
          >
            <Ladrilho icone={Layers} cor="#46536e" className="size-16" />
            <div className="min-w-0 flex-[1_1_14rem]">
              <h2 id="criar-guardadas" className="sz-display m-0 text-2xl">
                {GUARDADAS[0]}
              </h2>
              <p className="m-0 font-bold text-(--sz-ink-muted) text-lg">{GUARDADAS[1]}</p>
            </div>
            <OuvirRedondo textos={GUARDADAS} rotulo="Ouvir: suas criações" />
          </section>
        ) : (
          <ExploradorSecao
            id="criar-criacoes"
            titulo="Minhas criações"
            verMais={lista.length ? { href: '/criar/acervo', rotulo: 'Ver todas' } : null}
          >
            {lista.length ? (
              <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                {/* No celular a última criação abre a lista; nas telas maiores ela é o herói. */}
                {lista.slice(0, 7).map((criacao, i) => (
                  <li
                    key={`${criacao.href}|${criacao.itemId ?? i}`}
                    className={cn(i === 0 && 'sm:hidden', i > 3 && 'max-sm:hidden')}
                  >
                    <Criacao criacao={criacao} onOpcoes={() => setOpcoes(criacao)} />
                  </li>
                ))}
              </ul>
            ) : null}
            {falhou ? <CriacoesNaoVieram /> : completo ? null : <CriacoesNaoVieram algumas />}
          </ExploradorSecao>
        )}
      </div>
      {opcoes ? <OpcoesDaCriacao criacao={opcoes} onClose={() => setOpcoes(null)} /> : null}
    </>
  )
}
