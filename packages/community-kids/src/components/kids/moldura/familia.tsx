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
  'corpo-dede',
  'corpo-debinha',
] as const
const SEM_IDADE = ['julio', 'recado', 'rosto-helena', 'rosto-julio'] as const

export type ArteDaFamilia = (typeof COM_IDADE)[number] | (typeof SEM_IDADE)[number]

/** O corpo inteiro de quando são crianças, dividido com os jogos das bibliotecas. */
const DE_CRIANCA: Partial<Record<ArteDaFamilia, string>> = {
  'corpo-dede': '/ilustra/dede-flat.webp',
  'corpo-debinha': '/ilustra/debinha-flat.webp',
}

/**
 * O endereço da arte na idade certa: crianças até o Construtor, 11 anos no Inventor, 13 no
 * Arquiteto, 16 no Visionário e adultos no Realizador. Nunca uma criança para um adolescente.
 */
export function arteDaFamilia(arte: ArteDaFamilia, faixa: AgeBand | null): string {
  const cresce = (COM_IDADE as readonly string[]).includes(arte)
  if (cresce && faixa && desde(faixa, 'inventor')) return `/ilustra/cenas/${arte}-${faixa}.webp`
  return DE_CRIANCA[arte] ?? `/ilustra/cenas/${arte}.webp`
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
