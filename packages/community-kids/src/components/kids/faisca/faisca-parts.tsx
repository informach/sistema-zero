import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import type { ZappyGreeting } from '@sistemazero/member-shell/lib/zappy-greeting'
import { Pointer, Star } from 'lucide-react'
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { KidsMascot, type MascotExpression } from '../mascot'

/**
 * As peças da apresentação da Faísca (5–6 anos), da proposta visual aprovada em 11/12/2026.
 * Cada parte da plataforma tem a sua cor (a mesma do ladrilho do menu), e as telas são feitas de
 * heróis coloridos, blocos de cor com desenho e a fala do Zappy com o botão de ouvir.
 *
 * As cores são as da paleta e das identidades que já existem; o degrau é o tom escuro de cada uma.
 */
export const FAISCA_COR = {
  inicio: { cor: 'var(--sz-action)', degrau: 'var(--sz-action-step)' },
  aprender: { cor: '#0b7a54', degrau: '#005639' },
  criar: { cor: '#6d3bf5', degrau: '#4a1fc4' },
  espaco: { cor: '#b55a00', degrau: '#7a3b00' },
  ajuda: { cor: '#ffc02e', degrau: '#b98100' },
  pinta: { cor: '#6d3bf5', degrau: '#4a1fc4' },
  molda: { cor: '#0e7c86', degrau: '#095a61' },
  estudio: { cor: '#1b5cf3', degrau: '#1343b8' },
  pensa: { cor: '#b55a00', degrau: '#7a3b00' },
  rosa: { cor: '#c8246f', degrau: '#8e1650' },
} as const
export type FaiscaParte = keyof typeof FAISCA_COR

/** A parte de cada destino do menu da Faísca e do Explorador (a cor do ladrilho e do herói da página). */
export const FAISCA_PARTE_DO_MENU: Readonly<Record<string, FaiscaParte>> = {
  '/': 'inicio',
  '/trilhas': 'aprender',
  '/criar': 'criar',
  '/mural-dos-criadores': 'rosa',
  '/comunidade': 'rosa',
  '/perfil': 'espaco',
  '/arquipelago': 'molda',
}

export function corDa(parte: FaiscaParte): CSSProperties {
  const { cor, degrau } = FAISCA_COR[parte]
  return { '--fx-cor': cor, '--fx-degrau': degrau } as CSSProperties
}

/** O título da página com o Ouvir ao lado (um Ouvir por tela, lendo a tela inteira). */
export function FaiscaCabecalho({
  titulo,
  fala,
  saudacao,
  extra,
  compactoNoCelular = false,
}: {
  titulo: string
  /** O que o Ouvir lê: o título e as escolhas da tela. */
  fala: readonly string[]
  saudacao?: ZappyGreeting | null | undefined
  extra?: ReactNode
  /**
   * No celular, tudo numa linha: o título um passo menor e o Ouvir redondo (o Aprender, canvas
   * de 15/12/2026). A partir do `sm`, o cabeçalho de sempre.
   */
  compactoNoCelular?: boolean
}) {
  const pilula = 'fx-ouvir min-h-14 px-6 text-xl [&_svg]:size-6'
  return (
    <header
      className={cn(
        'flex items-center gap-4',
        compactoNoCelular ? 'max-sm:gap-2.5 sm:flex-wrap' : 'flex-wrap',
      )}
    >
      <h1
        className={cn(
          'sz-display text-5xl md:text-6xl',
          compactoNoCelular && 'max-sm:text-[2.625rem] max-sm:leading-none',
        )}
      >
        {titulo}
      </h1>
      {compactoNoCelular ? (
        <>
          <ZappyOuvirButton
            textos={fala}
            saudacao={saudacao}
            compacto
            className="fx-ouvir sm:hidden"
          />
          <ZappyOuvirButton
            textos={fala}
            saudacao={saudacao}
            className={cn(pilula, 'max-sm:hidden')}
          />
        </>
      ) : (
        <ZappyOuvirButton textos={fala} saudacao={saudacao} className={pilula} />
      )}
      {extra ? <div className="ml-auto flex items-center gap-3">{extra}</div> : null}
    </header>
  )
}

/** O Zappy falando: a figura, o balão e o Ouvir dentro do balão. */
export function ZappyFala({
  texto,
  pose = 'speaking',
  tamanho = 'size-28',
  className,
}: {
  texto: string
  pose?: MascotExpression
  tamanho?: string
  className?: string
}) {
  return (
    <div className={cn('flex min-w-0 flex-wrap items-center gap-2', className)}>
      <KidsMascot expression={pose} className={tamanho} />
      <div className="fx-balao min-w-0 flex-1 basis-56">
        <p className="min-w-0 flex-1 basis-40 break-words font-extrabold text-xl leading-snug md:text-2xl">
          {texto}
        </p>
        <ZappyOuvirButton textos={[texto]} rotulo="Ouvir o Zappy" className="fx-ouvir shrink-0" />
      </div>
    </div>
  )
}

/** As estrelas: acesas em amarelo, apagadas em cinza, com o número dito pelo leitor de tela. */
export function FaiscaEstrelas({
  acesas,
  total = 3,
  className = 'size-8',
  paraGanhar = false,
}: {
  acesas: number
  total?: number
  className?: string
  /**
   * As apagadas viram estrelas "para ganhar" (contorno dourado tracejado), e não o cinza que lê
   * como "falhou". O Início da Faísca usa (15/12/2026); as outras telas seguem como eram.
   */
  paraGanhar?: boolean
}) {
  return (
    <span
      role="img"
      aria-label={`${acesas} de ${total} estrelas acesas`}
      data-para-ganhar={paraGanhar || undefined}
      className="inline-flex items-center gap-1.5"
    >
      {Array.from({ length: total }, (_, index) => (
        <Star
          // biome-ignore lint/suspicious/noArrayIndexKey: posição fixa da estrela
          key={index}
          aria-hidden
          data-acesa={index < acesas}
          className={cn('fx-estrela', className)}
          fill="currentColor"
          strokeWidth={1.5}
        />
      ))}
    </span>
  )
}

/** Bloco de cor clicável: o desenho em cima, o nome em branco e a mãozinha de entrar embaixo. */
export function FaiscaBloco({
  href,
  parte,
  titulo,
  frase,
  desenho,
  acao,
  className,
}: {
  href: string
  parte: FaiscaParte
  titulo: string
  frase?: string
  desenho: ReactNode
  /** Substitui a mãozinha (o Ouvir dos temas da ajuda). */
  acao?: ReactNode
  className?: string
}) {
  const { cor } = FAISCA_COR[parte]
  return (
    <Link
      href={href}
      prefetch={false}
      className={cn('fx-bloco min-h-56 lg:min-h-72', className)}
      style={corDa(parte)}
    >
      {/* No tablet em pé os três blocos ficam lado a lado: o desenho encolhe junto. */}
      <span className="grid flex-1 place-items-center px-4 pt-5 [zoom:0.72] lg:px-5 lg:pt-6 lg:[zoom:1]">
        {desenho}
      </span>
      <span className="flex items-center gap-3 px-5 pt-3 pb-5 lg:px-6 lg:pt-4 lg:pb-6">
        <span className="min-w-0 flex-1">
          <span className="sz-display block text-2xl lg:text-3xl">{titulo}</span>
          {frase ? (
            <span className="mt-1 block font-extrabold text-lg opacity-95">{frase}</span>
          ) : null}
        </span>
        {acao ?? (
          <span
            aria-hidden
            className="fx-peca hidden size-14 shrink-0 rounded-[1.1rem] lg:grid"
            style={{ color: cor }}
          >
            {/* Marco C (C2b): a mãozinha de entrar no lugar da seta. */}
            <Pointer className="size-7" strokeWidth={2.5} />
          </span>
        )}
      </span>
    </Link>
  )
}

/** O ícone grande branco sobre a cor (desenho dos blocos). */
export function PecaIcone({ children, cor }: { children: ReactNode; cor: string }) {
  return (
    <span className="fx-peca size-28 rounded-[1.9rem]" style={{ color: cor }}>
      {children}
    </span>
  )
}

/** Botão grande da Faísca, como link. */
export function FaiscaBotao({
  href,
  children,
  icone,
  branco = false,
  amarelo = false,
  grande = false,
  parte = 'aprender',
  className,
}: {
  href: string
  children: ReactNode
  icone?: ReactNode
  branco?: boolean
  /** O amarelo da marca com tinta escura: a ação principal sobre um herói colorido. */
  amarelo?: boolean
  grande?: boolean
  /** A cor do botão (o verde do "Continuar" é o de Aprender). */
  parte?: FaiscaParte
  className?: string
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      style={branco || amarelo ? undefined : corDa(parte)}
      className={cn(
        'fx-botao',
        branco && 'fx-botao--branco',
        amarelo && 'fx-botao--amarelo',
        grande && 'fx-botao--g',
        className,
      )}
    >
      {icone}
      <span className="min-w-0 break-words">{children}</span>
    </Link>
  )
}
