/**
 * As abas do editor do curso (melhoria do admin, Lote 11: Habilidades e Saúde entraram; trilhas por
 * faixa, U4: Faixa e marcações).
 */
export type CourseTab =
  | 'estrutura'
  | 'faixa'
  | 'ferramentas'
  | 'projetos'
  | 'habilidades'
  | 'saude'
  | 'beneficios'

const COURSE_TABS: readonly CourseTab[] = [
  'estrutura',
  'faixa',
  'ferramentas',
  'projetos',
  'habilidades',
  'saude',
  'beneficios',
]

/** A aba pedida no endereço (`?aba=saude`), se for uma das abas do curso. */
export function courseTabOf(value: string | null | undefined): CourseTab {
  return COURSE_TABS.find((tab) => tab === value) ?? 'estrutura'
}
