import type { CSSProperties } from 'react'
import { KidsAvatar } from '@/components/kids/kids-avatar'
import { cn } from '@/lib/cn'
import { knownTier, tierInfo } from '@/lib/league-info'

/**
 * Avatar da criança nas listas, cabeçalhos e cartões, com a AURA na cor da divisão da liga.
 *
 * Trilhas por faixa (G1 e U1): a cor em volta do avatar diz a divisão da liga da semana (Bronze a
 * Diamante), no lugar do posto da Jornada, que saiu. O anel é uma SOMBRA no próprio círculo
 * (`.kids-aura` no `creator-theme.css`): acompanha a forma que o `className` der (círculo ou o
 * quadrado arredondado do perfil) e não muda o tamanho de nada. Sem divisão (fora da liga, ou a
 * leitura que não a traz), sem anel.
 */
export function AvatarWithAura({
  photoUrl,
  name,
  division,
  size = 'md',
  className,
  label,
}: {
  photoUrl?: string | null
  /** Nome de quem é o avatar: a inicial aparece enquanto não há foto. */
  name?: string | null
  /** A divisão da liga (`bronze` … `diamante`); sem ela (ou desconhecida), sem anel. */
  division?: string | null
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
  label?: string
}) {
  const aura = knownTier(division) ? tierInfo(division).color : null
  return (
    <KidsAvatar
      photoUrl={photoUrl}
      name={name}
      size={size}
      label={label}
      className={cn(aura && `kids-aura kids-aura-${size}`, className)}
      style={aura ? ({ '--kids-aura-cor': aura } as CSSProperties) : undefined}
    />
  )
}
