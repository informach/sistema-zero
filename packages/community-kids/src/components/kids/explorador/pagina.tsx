import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import type { ZappyGreeting } from '@sistemazero/member-shell/lib/zappy-greeting'
import { ArrowLeft, ChevronRight, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import type { CSSProperties, ReactNode, Ref } from 'react'
import { cn } from '@/lib/cn'
import { FaiscaApoios } from '../faisca/faisca-apoios'
import { corDa, type FaiscaParte } from '../faisca/faisca-parts'
import { KidsMascot, type MascotExpression } from '../mascot'

/**
 * As peças das páginas do Explorador (7–8 anos, proposta de 24/12/2026): o topo com o Ouvir e os
 * Apoios, o herói de duas metades com UM botão amarelo, o título de seção, o ladrilho e a página
 * com um recado. Partem das primitivas `fx-*` da Faísca, um passo menores. Todo Ouvir daqui lê
 * frases da plataforma, nunca o nome de uma criação ou de uma criança.
 */

/** Uma cor da plataforma, ou uma cor solta com o degrau calculado. */
export function tom(cor: FaiscaParte | `#${string}`): CSSProperties {
  return cor.startsWith('#')
    ? ({
        '--fx-cor': cor,
        '--fx-degrau': `color-mix(in oklab, ${cor} 72%, black)`,
      } as CSSProperties)
    : corDa(cor as FaiscaParte)
}

/** O quadradinho da cor com o ícone. No amarelo, tinta escura. */
export function Ladrilho({
  icone: Icone,
  cor,
  className = 'size-12',
}: {
  icone: LucideIcon
  cor: FaiscaParte | `#${string}`
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid shrink-0 place-items-center rounded-2xl bg-(--fx-cor) text-white shadow-[inset_0_-4px_0_rgb(0_0_0/0.18)] [&>svg]:size-[54%]',
        cor === 'ajuda' && 'text-(--sz-ink)',
        className,
      )}
      style={tom(cor)}
    >
      <Icone strokeWidth={2.4} />
    </span>
  )
}

/** O alto da página: voltar, o título com o Ouvir e, à direita, o que a página pôs e os Apoios. */
export function ExploradorTopo({
  titulo,
  fala,
  saudacao,
  voltar,
  direita,
  direitaSoNoLargo = false,
}: {
  titulo: string
  fala: readonly string[]
  saudacao?: ZappyGreeting | null | undefined
  voltar?: { href: string; rotulo: string } | undefined
  direita?: ReactNode
  /** O que fica à direita some no celular e no tablet (os números do Início, que voltam nos cartões). */
  direitaSoNoLargo?: boolean
}) {
  return (
    <LinhaDoTopo
      volta={voltar ? <VoltarPara {...voltar} soSeta /> : null}
      titulo={titulo}
      fala={fala}
      saudacao={saudacao}
      direita={direita}
      direitaSoNoLargo={direitaSoNoLargo}
    />
  )
}

/**
 * A linha do alto, a mesma em toda página do Explorador: a volta, o título, o Ouvir, o que a tela
 * puser à direita e os Apoios. No celular o título divide a linha com a volta, o Ouvir e os Apoios,
 * os três só com o desenho, e o resto do lado direito desce para a linha de baixo. O título nunca
 * parte uma palavra comum ao meio; a palavra enorme de um nome inventado pode.
 */
export function LinhaDoTopo({
  volta,
  titulo,
  fala,
  saudacao,
  direita,
  direitaSoNoLargo = false,
  semApoios = false,
  menor = false,
  tituloRef,
}: {
  volta?: ReactNode
  titulo: string
  /** Só frases da plataforma: um nome escrito pela criança não entra no Ouvir. */
  fala: readonly string[]
  saudacao?: ZappyGreeting | null | undefined
  direita?: ReactNode
  direitaSoNoLargo?: boolean
  semApoios?: boolean
  /** O título de uma tela aberta dentro da mesma página (um jogo, uma conversa). */
  menor?: boolean
  /** Quem troca de tela sem trocar de página leva o foco para o título. */
  tituloRef?: Ref<HTMLHeadingElement>
}) {
  const maior = Math.max(...titulo.split(/\s+/).map((palavra) => palavra.length))
  const palavraEnorme = maior > 14
  return (
    <header>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-3 sm:gap-x-4">
        {volta}
        <h1
          ref={tituloRef}
          tabIndex={tituloRef ? -1 : undefined}
          className={cn(
            'sz-display m-0 max-w-full leading-tight outline-none break-words max-sm:flex-1',
            maior > 11 ? 'text-[1.5rem]' : 'text-[1.875rem]',
            menor ? 'sm:text-3xl md:text-4xl' : 'sm:text-4xl md:text-5xl',
            palavraEnorme ? 'min-w-0 max-sm:basis-full' : 'max-sm:min-w-min sm:min-w-0',
          )}
          data-explorador-titulo
        >
          {titulo}
        </h1>
        <ZappyOuvirButton
          textos={fala}
          saudacao={saudacao}
          className="fx-ouvir fx-ouvir--topo min-h-13 shrink-0 px-5"
        />
        <div className="contents sm:ml-auto sm:flex sm:min-w-0 sm:flex-wrap sm:items-center sm:justify-end sm:gap-2.5">
          {direita ? (
            <div
              className={cn(
                'order-last w-full flex-wrap items-center gap-2 sm:order-none sm:w-auto sm:gap-2.5',
                direitaSoNoLargo ? 'hidden lg:flex' : 'flex',
              )}
            >
              {direita}
            </div>
          ) : null}
          {semApoios ? null : <FaiscaApoios compactoNoCelular />}
        </div>
      </div>
    </header>
  )
}

/**
 * O caminho de volta, sempre no alto: a seta no quadrado branco e o nome do lugar. Ao lado do título
 * da página (`soSeta`), o nome fica para o leitor de tela e para a dica do ponteiro.
 */
export function VoltarPara({
  href,
  rotulo,
  soSeta = false,
}: {
  href: string
  rotulo: string
  soSeta?: boolean
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      title={soSeta ? rotulo : undefined}
      className="inline-flex min-h-13 w-fit items-center gap-3.5 font-black text-(--sz-ink) text-lg"
    >
      <span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-white shadow-[0_0_0_2px_var(--sz-line),0_4px_0_2px_var(--sz-card-step)]">
        <ArrowLeft className="size-6" strokeWidth={3} aria-hidden />
      </span>
      <span className={soSeta ? 'sr-only' : undefined}>{rotulo}</span>
    </Link>
  )
}

/** O título de uma parte da página, com o que vem ao lado e o "Ver todas". */
export function ExploradorSecao({
  id,
  titulo,
  aoLado,
  verMais,
  children,
  className,
}: {
  id: string
  titulo: string
  aoLado?: ReactNode
  verMais?: { href: string; rotulo: string } | null
  children: ReactNode
  className?: string
}) {
  return (
    <section aria-labelledby={id} className={cn('flex flex-col gap-4', className)}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 id={id} className="sz-display text-3xl">
          {titulo}
        </h2>
        {aoLado}
        {verMais ? <LinkComSeta {...verMais} className="ml-auto" /> : null}
      </div>
      {children}
    </section>
  )
}

export function LinkComSeta({
  href,
  rotulo,
  className,
}: {
  href: string
  rotulo: string
  className?: string
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className={cn(
        'inline-flex min-h-11 items-center gap-1 font-black text-(--sz-action-step) text-lg',
        className,
      )}
    >
      {rotulo}
      <ChevronRight className="size-5" strokeWidth={3} aria-hidden />
    </Link>
  )
}

export function OuvirRedondo({
  textos,
  rotulo = 'Ouvir',
}: {
  textos: readonly string[]
  rotulo?: string
}) {
  return <ZappyOuvirButton textos={textos} rotulo={rotulo} compacto className="fx-ouvir shrink-0" />
}

/**
 * O herói da página: a cor com o que fazer agora de um lado e a cena do outro, com o Zappy falando
 * por cima dela. No celular a cena vem em cima. O botão amarelo da página é o dele.
 */
export function ExploradorHeroi({
  id,
  nivel = 2,
  parte,
  selo,
  titulo,
  sub,
  arte,
  fala,
  pose = 'happy',
  ouvir,
  children,
  acoes,
  compacto = false,
}: {
  id: string
  /** 1 quando o herói traz o título da página (o Curso). */
  nivel?: 1 | 2
  parte: FaiscaParte
  selo?: { icone: LucideIcon; texto: string } | null
  titulo: string
  sub?: string | null
  arte: string
  /** O que o Zappy diz na cena (e o Ouvir lê junto). */
  fala?: string | null
  pose?: MascotExpression
  ouvir: readonly string[]
  children?: ReactNode
  acoes: ReactNode
  /** No celular e no tablet, só a faixa com o convite: a cena aparece na tela larga. */
  compacto?: boolean
}) {
  const SeloIcone = selo?.icone
  const Titulo = nivel === 1 ? 'h1' : 'h2'
  return (
    <section
      aria-labelledby={id}
      className="fx-hero relative flex flex-col-reverse lg:grid lg:min-h-[24rem] lg:grid-cols-2"
      style={corDa(parte)}
    >
      <div className="flex min-w-0 flex-col justify-center gap-4 p-5 pb-6 md:gap-[1.125rem] md:p-8">
        <div
          className={cn(
            'flex items-center gap-3',
            compacto && 'max-lg:absolute max-lg:top-4 max-lg:right-4',
          )}
        >
          {selo && SeloIcone ? (
            <p className="m-0 inline-flex min-h-9 min-w-0 items-center gap-2 rounded-full bg-black/22 px-4 py-1 font-black">
              <SeloIcone className="size-5 shrink-0" strokeWidth={2.4} aria-hidden />
              <span className="min-w-0">{selo.texto}</span>
            </p>
          ) : null}
          <span className="ml-auto shrink-0">
            <OuvirRedondo textos={ouvir} />
          </span>
        </div>
        <Titulo
          id={id}
          className={cn(
            'sz-display m-0 text-4xl leading-[1.05] [overflow-wrap:anywhere] lg:text-5xl',
            compacto && 'max-lg:pr-16',
          )}
        >
          {titulo}
        </Titulo>
        {sub ? <p className="m-0 font-extrabold text-xl leading-snug">{sub}</p> : null}
        {children}
        <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          {acoes}
        </div>
      </div>
      <div className={cn('relative min-h-44 md:min-h-80 lg:min-h-72', compacto && 'max-lg:hidden')}>
        <img src={arte} alt="" className="absolute inset-0 size-full object-cover" />
        {fala ? (
          <div className="absolute top-3 left-3 flex max-w-[calc(100%-1.5rem)] items-center gap-3 md:top-5 md:left-5">
            <KidsMascot expression={pose} className="size-16 shrink-0 md:size-24" />
            <p className="fx-balao m-0 min-w-0 px-4 py-2 font-extrabold text-base md:px-5 md:py-3 md:text-lg">
              {fala}
            </p>
          </div>
        ) : null}
      </div>
    </section>
  )
}

/** A barra amarela sobre a cor, com "3 de 8 etapas" escrito. */
export function BarraSobreCor({
  feitos,
  total,
  texto,
}: {
  feitos: number
  total: number
  texto: string
}) {
  return (
    <span className="flex w-full items-center gap-3">
      <span
        role="img"
        aria-label={texto}
        className="block h-3.5 min-w-14 flex-1 overflow-hidden rounded-full bg-white/28"
      >
        <span
          className="block h-full rounded-full bg-(--sz-yellow)"
          style={{ width: `${total > 0 ? Math.min(100, Math.round((feitos / total) * 100)) : 0}%` }}
        />
      </span>
      <span aria-hidden className="whitespace-nowrap font-black">
        {texto}
      </span>
    </span>
  )
}

/** Um recado de página inteira: o Zappy (ou a capa), a frase, o Ouvir e os botões. */
export function ExploradorRecado({
  id,
  pose = 'speaking',
  arte,
  icone,
  acima,
  titulo,
  texto,
  children,
  nivel = 2,
}: {
  id: string
  pose?: MascotExpression
  arte?: string | null
  /** Um desenho próprio no lugar do Zappy. */
  icone?: ReactNode
  /** Uma figura pequena acima do título (o cadeado). */
  acima?: ReactNode
  titulo: string
  texto?: string | null
  children?: ReactNode
  nivel?: 1 | 2
}) {
  const Titulo = nivel === 1 ? 'h1' : 'h2'
  return (
    <section
      aria-labelledby={id}
      className="fx-carta grid items-center gap-6 p-6 md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] md:gap-10 md:p-11"
    >
      {arte ? (
        <img
          src={arte}
          alt=""
          className="aspect-square w-full max-w-72 justify-self-center rounded-3xl object-cover max-md:max-w-52"
        />
      ) : (
        (icone ?? (
          <KidsMascot expression={pose} className="size-40 justify-self-center md:size-72" />
        ))
      )}
      <div className="flex min-w-0 flex-col items-start gap-4">
        {acima}
        <div className="flex items-center gap-4">
          <Titulo id={id} className="sz-display m-0 text-3xl leading-tight md:text-[2.6rem]">
            {titulo}
          </Titulo>
          <OuvirRedondo textos={[titulo, texto ?? '']} />
        </div>
        {texto ? <p className="m-0 font-extrabold text-xl leading-snug">{texto}</p> : null}
        {children ? <div className="flex flex-wrap gap-3">{children}</div> : null}
      </div>
    </section>
  )
}
