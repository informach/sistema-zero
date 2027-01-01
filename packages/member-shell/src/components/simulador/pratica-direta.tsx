'use client'

import type { ExploradorGameProps } from '../activity-library/games/explorador/tipos'
import { RodadaDaDigitacao } from './digitacao'
import { RodadaDaOficinaNoJogo } from './oficina'
import { praticaDireta } from './programas'

type Props = Pick<
  ExploradorGameProps<'simulador'>,
  'config' | 'play' | 'onPlay' | 'onSay' | 'disabled'
> & { id?: string }

/** A mesma rodada nas aulas, bibliotecas e demonstrações. Missões mistas usam a mesa completa. */
export function rodadaDePratica(props: Props) {
  const c = props.config
  const direta = praticaDireta(c)
  if (direta === 'Digitação') return <RodadaDaDigitacao key={c.id} {...props} />
  if (direta) return <RodadaDaOficinaNoJogo key={c.id} {...props} />
  return null
}
