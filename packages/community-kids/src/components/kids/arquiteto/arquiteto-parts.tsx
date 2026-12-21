import { AGE_BAND_DEFINITIONS, type AgeBand } from '@sistemazero/core/age-bands'
import { parentShowsStreak } from '@sistemazero/core/parent-controls'
import { Flame, Zap } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/cn'
import type { GamificationMeView } from '@/lib/types'

/**
 * Peças comuns da apresentação do Arquiteto (13–14 anos, proposta visual de 11/12/2026): a mesma
 * plataforma, mais densa e com menos mascote. O estilo mora em `app/arquiteto.css`, escopado em
 * `[data-band="arquiteto"]`; aqui ficam só as peças com estrutura própria.
 */

/** A cor do ladrilho de cada parte do menu (as mesmas cores das partes nas outras faixas). */
export const ARQ_MENU_COR: Readonly<Record<string, string>> = {
  '/': '#1b5cf3',
  '/trilhas': '#0b7a54',
  '/criar': '#6d3bf5',
  '/oficinas': '#0e7c86',
  '/comunidade': '#c8246f',
  '/perfil': '#b55a00',
  '/arquipelago': '#0e7c86',
}

export function arqCor(href: string): CSSProperties | undefined {
  const cor = ARQ_MENU_COR[href]
  return cor ? ({ '--aq-cor': cor } as CSSProperties) : undefined
}

/** O ladrilho pequeno atrás do ícone do menu. */
export function ArqTile({ href, children }: { href: string; children: ReactNode }) {
  return (
    <span className="aq-tile" style={arqCor(href)} aria-hidden>
      {children}
    </span>
  )
}

/** O selo da faixa com a idade: "Arquiteto · 13 e 14 anos". */
export function ArqFaixa({ band, nome }: { band: AgeBand; nome: string }) {
  return (
    <span className="aq-faixa">
      <i aria-hidden />
      {nome} · {AGE_BAND_DEFINITIONS[band].ageLabel}
    </span>
  )
}

/** Dias seguidos, XP e moedas no alto das páginas (os mesmos números do rodapé do menu). */
export function ArqStats({
  gamification,
  className,
  menu = false,
}: {
  gamification: GamificationMeView | null
  className?: string
  /** Os três chips do rodapé do menu (no escuro, um passo menores). */
  menu?: boolean
}) {
  if (!gamification) return null
  const dias = gamification.streak.current
  const moedas = gamification.coins?.unlimited ? '∞' : gamification.coins?.balance
  return (
    <div className={cn('aq-stats', menu && 'aq-stats--menu', className)}>
      {parentShowsStreak(gamification) ? (
        <span className="aq-stat aq-stat--fogo">
          <Flame className="size-5" strokeWidth={2} aria-hidden />
          <span className="sr-only">Dias seguidos:</span>
          {dias}
        </span>
      ) : null}
      <span className="aq-stat aq-stat--xp">
        <Zap className="size-5" strokeWidth={2} aria-hidden />
        {gamification.xp.toLocaleString('pt-BR')}
        {menu ? <span className="sr-only"> XP</span> : ' XP'}
      </span>
      {moedas !== undefined ? (
        <span className="aq-stat aq-stat--moeda">
          <span className="aq-moeda" aria-hidden />
          <span className="sr-only">Moedas Zappy:</span>
          {typeof moedas === 'number' ? moedas.toLocaleString('pt-BR') : moedas}
        </span>
      ) : null}
    </div>
  )
}
