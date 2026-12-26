import { Ladrilho } from '@sistemazero/member-shell/components/kids'
import { BadgeCheck } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useFaixa } from '../moldura/faixa'
import { Familia } from '../moldura/familia'

/** O rosto de quem da equipe escreveu. Sem o nome (na lista), é a Helena, que recebe os pedidos. */
export function RostoDaEquipe({
  nome = null,
  grande = false,
  className,
}: {
  nome?: string | null
  /** Na Faísca, com uma mensagem por tela e na lista. */
  grande?: boolean
  className?: string
}) {
  const faixa = useFaixa()
  const primeiro = nome
    ?.trim()
    .split(/\s+/)[0]
    ?.normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
  if (primeiro && !['helena', 'julio', 'equipe', 'a'].includes(primeiro))
    return <Ladrilho icone={BadgeCheck} cor="azul" />
  return (
    <Familia
      arte={primeiro === 'julio' ? 'rosto-julio' : 'rosto-helena'}
      faixa={faixa}
      className={cn(
        'flex-none rounded-full object-cover',
        grande ? 'size-[calc(var(--fx-ladrilho)*2)]' : 'size-[calc(var(--fx-ladrilho)*1.3)]',
        className,
      )}
    />
  )
}
