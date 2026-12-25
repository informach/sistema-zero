import { clsx } from 'clsx'
import { Desenho } from './icone'
import type { CorDeFuncao } from './regua'
import { type Icone, tinta } from './tipos'

/** O quadrado colorido com desenho: no menu, nas portas, nos botões de apoio e nas escolhas. */
export function Ladrilho({
  icone,
  cor,
  className,
}: {
  icone: Icone
  cor: CorDeFuncao
  className?: string
}) {
  return (
    <span className={clsx('kz-ladrilho', className)} style={tinta(cor)} aria-hidden>
      <Desenho icone={icone} />
    </span>
  )
}
