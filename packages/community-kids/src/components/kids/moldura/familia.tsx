import type { AgeBand } from '@sistemazero/core/age-bands'
import { desde } from '@sistemazero/ui/kids'
import { cn } from '@/lib/cn'

/** As artes em que Dedé e Debinha aparecem: elas crescem com a faixa. */
const COM_IDADE = [
  'adulto',
  'brincar',
  'familia',
  'ferias',
  'noite',
  'premio',
  'rosto-dede',
  'rosto-debinha',
] as const
const SEM_IDADE = ['julio', 'recado', 'rosto-helena', 'rosto-julio'] as const

export type ArteDaFamilia = (typeof COM_IDADE)[number] | (typeof SEM_IDADE)[number]

/**
 * O endereço da arte na idade certa: crianças até o Construtor, 11 anos no Inventor, 13 no
 * Arquiteto, 16 no Visionário e adultos no Realizador. Nunca uma criança para um adolescente.
 */
export function arteDaFamilia(arte: ArteDaFamilia, faixa: AgeBand | null): string {
  const cresce = (COM_IDADE as readonly string[]).includes(arte)
  const idade = cresce && faixa && desde(faixa, 'inventor') ? `-${faixa}` : ''
  return `/ilustra/cenas/${arte}${idade}.webp`
}

/** Helena, Júlio, Dedé e Debinha no desenho flat 2D dos cursos. A Vivi não aparece no Kids. */
export function Familia({
  arte,
  faixa,
  className,
}: {
  arte: ArteDaFamilia
  faixa: AgeBand | null
  className?: string
}) {
  return <img src={arteDaFamilia(arte, faixa)} alt="" className={cn('kz-familia', className)} />
}
