import { usePecasDoKids } from '@sistemazero/ui/kids'
import type { JSX, ReactNode } from 'react'
import { cn, IconFile } from '#ui'
import type { ProFileKind, ProFileTone } from './proFileKinds'

/** No Kids, a sigla no lugar do desenho genérico de arquivo. */
const SIGLA: Partial<Record<ProFileTone, string>> = { css: 'CSS', html: 'HTML' }

/** O ladrilho que diz que arquivo é: a cor e a sigla da linguagem, ou um desenho. */
export function LadrilhoDoArquivo({
  kind,
  menor = false,
  icone = <IconFile />,
}: {
  kind: Pick<ProFileKind, 'tone' | 'short'>
  menor?: boolean
  /** Quando não há sigla: a pasta, o cadeado da configuração. */
  icone?: ReactNode
}): JSX.Element {
  const kids = usePecasDoKids()
  const sigla = kind.short || (kids ? SIGLA[kind.tone] : undefined)
  return (
    <span
      aria-hidden="true"
      data-sigla={sigla}
      className={cn('sz-pro-tile', menor && 'sz-pro-tile--sm', `sz-pro-tile--${kind.tone}`)}
    >
      {sigla ?? icone}
    </span>
  )
}
