import { clsx } from 'clsx'
import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { Desenho } from './icone'
import { Ladrilho } from './ladrilho'
import type { CorDeFuncao } from './regua'
import type { Icone } from './tipos'

/**
 * O que ajuda sem precisar ficar à vista: abre e fecha no lugar. Com `icone`, é uma linha da
 * página ("Explorar outros percursos"); sem ele, um link dentro de um cartão ("Relembrar por onde
 * continuar").
 */
export function Recolhivel({
  titulo,
  icone,
  cor = 'verde',
  aberto = false,
  className,
  children,
}: {
  titulo: ReactNode
  icone?: Icone
  cor?: CorDeFuncao
  aberto?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <details
      open={aberto}
      className={clsx('kz-recolhivel', icone && 'kz-carta kz-recolhivel--linha', className)}
    >
      <summary>
        {icone ? <Ladrilho icone={icone} cor={cor} /> : <Desenho icone={ChevronDown} traco={3} />}
        <b className={icone ? 'kz-nome' : undefined}>{titulo}</b>
        {icone ? <Desenho icone={ChevronDown} traco={3} /> : null}
      </summary>
      <div className="kz-recolhivel__dentro">{children}</div>
    </details>
  )
}
