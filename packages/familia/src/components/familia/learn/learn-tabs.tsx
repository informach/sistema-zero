import { type PageTab, PageTabs } from '@/components/familia/page-tabs'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'

export type LearnTab = 'cursos' | 'bibliotecas' | 'oficinas' | 'certificados' | 'percurso'

const TABS: readonly PageTab<LearnTab>[] = [
  { key: 'cursos', href: FAMILIA_ROUTES.aprender, label: 'Cursos e trilhas' },
  { key: 'bibliotecas', href: FAMILIA_ROUTES.bibliotecas, label: 'Bibliotecas de atividades' },
  { key: 'oficinas', href: FAMILIA_ROUTES.oficinas, label: 'Oficinas ao vivo' },
  { key: 'certificados', href: FAMILIA_ROUTES.certificados, label: 'Certificados' },
  { key: 'percurso', href: FAMILIA_ROUTES.percurso, label: 'Seu percurso' },
]

/**
 * As cinco abas de Aprender (Mesa da família, lote 4, pranchas Aprender a Percurso): Cursos e
 * trilhas, Bibliotecas de atividades, Oficinas ao vivo, Certificados e Seu percurso, iguais nas
 * cinco páginas. Trilha organiza cursos; biblioteca de atividades é outra estrutura, com licença
 * própria: as abas não misturam as duas.
 */
export function LearnTabs({
  current,
  temCrianca = true,
}: {
  current: LearnTab
  /** Sem perfil de criança (redesenho de 12/12/2026), as bibliotecas das crianças não aparecem. */
  temCrianca?: boolean
}) {
  const tabs =
    temCrianca || current === 'bibliotecas' ? TABS : TABS.filter((tab) => tab.key !== 'bibliotecas')
  return <PageTabs wrap label="Aprender" tabs={tabs} current={current} />
}
