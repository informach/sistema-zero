import { clsx } from 'clsx'
import { Image } from 'lucide-react'
import type { ReactNode } from 'react'
import { Desenho } from './icone'
import type { Icone } from './tipos'

/**
 * A arte de um jogo, um desenho, um modelo ou um curso, sempre com o canto do cartão. Sem arte,
 * fica o desenho do assunto. É 4 por 3; outra medida vem pelo `className` (`aspect-[16/10]`).
 */
export function Foto({
  src,
  alt = '',
  icone = Image,
  figura,
  className,
}: {
  src: string | null | undefined
  /** Só quando a imagem conta algo que não está escrito ao lado. */
  alt?: string
  /** O desenho de quando ainda não há arte. */
  icone?: Icone
  /** No lugar do desenho: a imagem da ferramenta onde a criação foi feita. */
  figura?: ReactNode
  className?: string
}) {
  return (
    <span className={clsx('kz-foto', className)}>
      {src ? <img src={src} alt={alt} loading="lazy" /> : (figura ?? <Desenho icone={icone} />)}
    </span>
  )
}
