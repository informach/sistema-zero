import type { CorDeFuncao } from '@sistemazero/member-shell/components/kids'
import { Compass, type LucideIcon, Puzzle, Shapes, Trophy } from 'lucide-react'

type Desenho = Readonly<{ icone: LucideIcon; cor: CorDeFuncao }>

const PROVAS: readonly (readonly [RegExp, Desenho])[] = [
  [/diagn[óo]stico/i, { icone: Compass, cor: 'teal' }],
  [/canguru/i, { icone: Puzzle, cor: 'azul' }],
  [/mirim/i, { icone: Shapes, cor: 'verde' }],
  [/obmep|simulado|^(segunda )?prova|^avaliação/i, { icone: Trophy, cor: 'roxo' }],
]

/** O desenho de cada prova, o mesmo em toda lista. Sem ser prova, `null`: vale o da matéria. */
export const desenhoDaProva = (titulo: string): Desenho | null =>
  PROVAS.find(([nome]) => nome.test(titulo))?.[1] ?? null
