import { type PageTab, PageTabs } from '@/components/familia/page-tabs'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'

export type LearnTab = 'cursos' | 'bibliotecas'

const TABS: readonly PageTab<LearnTab>[] = [
  { key: 'cursos', href: FAMILIA_ROUTES.aprender, label: 'Cursos e trilhas' },
  { key: 'bibliotecas', href: FAMILIA_ROUTES.bibliotecas, label: 'Bibliotecas de atividades' },
]

/**
 * As duas áreas de Aprender (proposta Família: "Cursos e trilhas por interesse; bibliotecas de
 * atividades em aba própria, com guias"). Trilha organiza cursos; biblioteca de atividades é outra
 * estrutura, com licença própria: as abas não misturam as duas.
 */
export function LearnTabs({ current }: { current: LearnTab }) {
  return <PageTabs label="Aprender" tabs={TABS} current={current} />
}
