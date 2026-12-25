import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { KidsMascot, type MascotExpression } from '../mascot'

/**
 * As peças da apresentação da Faísca (5–6 anos), da proposta visual aprovada em 11/12/2026.
 * Cada parte da plataforma tem a sua cor (a mesma do ladrilho do menu). As telas já usam as peças do
 * design system; estas ficam para as que ainda faltam passar (oficinas, entrada e bibliotecas).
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

export function corDa(parte: FaiscaParte): CSSProperties {
  const { cor, degrau } = FAISCA_COR[parte]
  return { '--fx-cor': cor, '--fx-degrau': degrau } as CSSProperties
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
        <ZappyOuvirButton textos={[texto]} rotulo="Ouvir o Zappy" />
      </div>
    </div>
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
