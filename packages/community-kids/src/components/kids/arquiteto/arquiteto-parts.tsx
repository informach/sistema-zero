import { AGE_BAND_DEFINITIONS, type AgeBand } from '@sistemazero/core/age-bands'
import { parentShowsStreak } from '@sistemazero/core/parent-controls'
import { Flame, Zap } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { GamificationMeView } from '@/lib/types'

/**
 * Peças comuns da apresentação do Arquiteto (13–14 anos, proposta visual de 11/12/2026): a mesma
 * plataforma, mais densa e com menos mascote. O estilo mora em `app/arquiteto.css`, escopado em
 * `[data-band="arquiteto"]`; aqui ficam só as peças com estrutura própria.
 */

/** O selo da faixa com a idade: "Arquiteto · 13 e 14 anos". */
export function ArqFaixa({ band, nome }: { band: AgeBand; nome: string }) {
  return (
    <span className="aq-faixa">
      <i aria-hidden />
      {nome} · {AGE_BAND_DEFINITIONS[band].ageLabel}
    </span>
  )
}

/** Dias seguidos, XP e moedas no alto das páginas (os mesmos números do pé do menu). */
export function ArqStats({
  gamification,
  className,
}: {
  gamification: GamificationMeView | null
  className?: string
}) {
  if (!gamification) return null
  const dias = gamification.streak.current
  const moedas = gamification.coins?.unlimited ? '∞' : gamification.coins?.balance
  return (
    <div className={cn('aq-stats', className)}>
      {parentShowsStreak(gamification) ? (
        <span className="aq-stat aq-stat--fogo">
          <Flame className="size-5" strokeWidth={2} aria-hidden />
          <span className="sr-only">Dias seguidos:</span>
          {dias}
        </span>
      ) : null}
      <span className="aq-stat aq-stat--xp">
        <Zap className="size-5" strokeWidth={2} aria-hidden />
        {gamification.xp.toLocaleString('pt-BR')} XP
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
